import * as AiAuditLogServices from '../../ai-audit-log/ai-audit-log.service';
import * as AiCommandRepository from '../../ai-command/ai-command.repository';
import * as AiSettingServices from '../../ai-setting/ai-setting.service';
import { AiSource } from '../ai-source.model';
import * as AiSourceRepository from '../ai-source.repository';
import * as AiSourceServices from '../ai-source.service';

jest.mock('../ai-source.repository');
jest.mock('../../ai-audit-log/ai-audit-log.service');
jest.mock('../../ai-command/ai-command.repository');
jest.mock('../../ai-setting/ai-setting.service');

const repository = jest.mocked(AiSourceRepository);
const audit = jest.mocked(AiAuditLogServices.recordAudit);
const commands = jest.mocked(AiCommandRepository);

const actor = { _id: '64b000000000000000000001', role: 'admin' as const };
const reviewed = { by: actor._id, at: new Date(), note: 'Feeds are free' };

const stored = (fields: Record<string, unknown> = {}) => {
  const source = new AiSource({
    name: 'Example',
    homepage_url: 'https://www.example.com/',
    host: 'example.com',
    feed_urls: ['https://example.com/rss'],
    allowed_hosts: ['example.com'],
    ...fields,
  });
  repository.findById.mockResolvedValue(source);
  repository.updateById.mockResolvedValue(source);
  repository.findDetail.mockResolvedValue(source.toObject() as never);
  return source.id as string;
};

const saved = () => repository.updateById.mock.calls[0][1];

describe('createSource', () => {
  it('derives the host and stays off until the terms are read', async () => {
    const id = stored();
    repository.create.mockResolvedValue({ id } as never);

    await AiSourceServices.createSource(actor, {
      name: 'Example',
      homepage_url: 'https://www.example.com/bn',
      feed_urls: ['https://example.com/rss'],
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'example.com',
        allowed_hosts: ['example.com'],
      }),
    );
    expect(new AiSource().is_enabled).toBe(false);
    expect(audit).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({ action: 'ai-source.create', entity_id: id }),
    );
  });

  it('needs an address to read from', async () => {
    await expect(
      AiSourceServices.createSource(actor, {
        homepage_url: 'https://example.com',
        feed_urls: [],
      }),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe('updateSource', () => {
  it('is switched on only after the terms were read', async () => {
    const id = stored();
    await expect(
      AiSourceServices.updateSource(actor, id, { is_enabled: true }),
    ).rejects.toMatchObject({ status: 400 });
    expect(repository.updateById).not.toHaveBeenCalled();

    stored({ terms_reviewed: reviewed });
    await AiSourceServices.updateSource(actor, id, { is_enabled: true });
    expect(saved()).toMatchObject({ is_enabled: true, feed_state: [] });
  });

  it('asks for a new review when the outlet changes', async () => {
    const id = stored({ terms_reviewed: reviewed, is_enabled: true });

    await AiSourceServices.updateSource(actor, id, {
      homepage_url: 'https://other.org',
    });

    expect(saved()).toMatchObject({
      host: 'other.org',
      allowed_hosts: ['other.org'],
      terms_reviewed: null,
      is_enabled: false,
    });
  });

  it('removes a selector that is left out', async () => {
    const id = stored({ selectors: { title: 'h1', content: 'article' } });
    await AiSourceServices.updateSource(actor, id, {
      selectors: { content: 'article' },
    });

    expect(saved()).toMatchObject({ selectors: { content: 'article' } });
    expect(audit).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        changes: [
          { field: 'selectors.title', before: 'h1', after: undefined },
        ],
      }),
    );
  });

  it('keeps at least one address', async () => {
    const id = stored();
    await expect(
      AiSourceServices.updateSource(actor, id, { feed_urls: [] }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('answers 404 for an unknown source', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(
      AiSourceServices.updateSource(actor, actor._id, { priority: 1 }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe('reviewTerms', () => {
  it('saves who read them and lets a blocked source try again', async () => {
    const id = stored();
    await AiSourceServices.reviewTerms(actor, id, 'Feeds are free to use');

    expect(saved()).toMatchObject({
      terms_reviewed: { by: actor._id, note: 'Feeds are free to use' },
      'health.status': 'unchecked',
      'health.consecutive_denials': 0,
    });
  });
});

describe('testSource', () => {
  it('hands the saved addresses to the worker', async () => {
    const id = stored();
    commands.create.mockResolvedValue({ id: 'command' } as never);

    await expect(AiSourceServices.testSource(actor, id)).resolves.toEqual({
      command_id: 'command',
    });
    expect(commands.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'source.test',
        payload: expect.objectContaining({
          feed_urls: ['https://example.com/rss'],
          allowed_hosts: ['example.com'],
        }),
      }),
    );
  });

  it('says so when no worker is running', async () => {
    const id = stored();
    jest
      .mocked(AiSettingServices.assertWorkerOnline)
      .mockRejectedValueOnce(new Error('The AI worker is not running'));

    await expect(AiSourceServices.testSource(actor, id)).rejects.toThrow(
      'not running',
    );
    expect(commands.create).not.toHaveBeenCalled();
  });
});
