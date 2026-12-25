import httpStatus from 'http-status';
import { TAiSourceConfig } from '../../ai/domain/ai.type';
import AppError from '../../builder/app-error';
import { recordAudit } from '../ai-audit-log/ai-audit-log.service';
import { TAiActor, TAiAuditChange } from '../ai-audit-log/ai-audit-log.type';
import { changesOf } from '../ai-audit-log/ai-audit-log.util';
import * as AiCommandRepository from '../ai-command/ai-command.repository';
import { assertWorkerOnline } from '../ai-setting/ai-setting.service';
import * as AiSourceRepository from './ai-source.repository';
import { TAiSource, TAiSourcePayload } from './ai-source.type';

// Selectors are saved as a whole: one that is left out is removed.
const NO_SELECTORS = {
  link: undefined,
  title: undefined,
  content: undefined,
  published_at: undefined,
  exclude: undefined,
};

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

const assertHasAddress = (
  source: Pick<
    Partial<TAiSource>,
    'feed_urls' | 'sitemap_urls' | 'listing_urls'
  >,
) => {
  if (
    !source.feed_urls?.length &&
    !source.sitemap_urls?.length &&
    !source.listing_urls?.length
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Give at least one feed, sitemap or listing page',
    );
  }
};

const audit = (
  actor: TAiActor,
  action: string,
  id: string,
  more: { changes?: TAiAuditChange[]; reason?: string } = {},
) =>
  recordAudit(actor, {
    action: `ai-source.${action}`,
    entity_type: 'ai-source',
    entity_id: id,
    ...more,
  });

const found = <T>(source: T | null): T => {
  if (!source) throw new AppError(httpStatus.NOT_FOUND, 'Source not found');
  return source;
};

export const createSource = async (
  actor: TAiActor,
  payload: TAiSourcePayload & { homepage_url: string },
) => {
  assertHasAddress(payload);
  const host = hostOf(payload.homepage_url);
  const source = await AiSourceRepository.create({
    ...payload,
    host,
    allowed_hosts: payload.allowed_hosts?.length
      ? payload.allowed_hosts
      : [host],
    created_by: actor._id,
  });
  await audit(actor, 'create', source.id, { changes: changesOf({}, payload) });
  return await getSource(source.id);
};

export const getSource = async (id: string) =>
  found(await AiSourceRepository.findDetail(id));

export const getSources = async ({
  health_status,
  is_deleted,
  ...query
}: Record<string, unknown>) =>
  await AiSourceRepository.findPaginated(query, {
    is_deleted: is_deleted === 'true',
    ...(health_status ? { 'health.status': health_status } : {}),
  });

export const updateSource = async (
  actor: TAiActor,
  id: string,
  payload: TAiSourcePayload,
) => {
  const current = found(await AiSourceRepository.findById(id)).toObject();
  const host = hostOf(payload.homepage_url ?? current.homepage_url);
  const moved = host !== current.host;

  const fields: Partial<TAiSource> = { ...payload };
  if (payload.allowed_hosts && !payload.allowed_hosts.length) {
    fields.allowed_hosts = [host];
  }
  if (moved) {
    // Another outlet has other terms: they have to be read again.
    fields.host = host;
    fields.allowed_hosts = payload.allowed_hosts?.length
      ? payload.allowed_hosts
      : [host];
    fields.terms_reviewed = null;
    fields.is_enabled = false;
  } else if (payload.is_enabled && !current.terms_reviewed) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Review the outlet's terms before switching it on",
    );
  }
  assertHasAddress({ ...current, ...payload });

  const changes = changesOf(current, {
    ...fields,
    ...(payload.selectors && {
      selectors: { ...NO_SELECTORS, ...payload.selectors },
    }),
  });
  if (changes.length) {
    found(
      await AiSourceRepository.updateById(id, {
        ...fields,
        // With other settings the whole feed is of interest again, changed or not.
        feed_state: [],
        updated_by: actor._id,
      }),
    );
    await audit(actor, 'update', id, { changes });
  }
  return await getSource(id);
};

// Someone read the outlet's terms. This also unblocks a source that refused us.
export const reviewTerms = async (
  actor: TAiActor,
  id: string,
  note: string,
) => {
  found(
    await AiSourceRepository.updateById(id, {
      terms_reviewed: { by: actor._id, at: new Date(), note },
      'health.status': 'unchecked',
      'health.consecutive_failures': 0,
      'health.consecutive_denials': 0,
      updated_by: actor._id,
    }),
  );
  await audit(actor, 'review-terms', id, { reason: note });
  return await getSource(id);
};

export const deleteSource = async (actor: TAiActor, id: string) => {
  found(
    await AiSourceRepository.updateById(id, {
      is_deleted: true,
      is_enabled: false,
      updated_by: actor._id,
    }),
  );
  await audit(actor, 'delete', id);
};

export const restoreSource = async (actor: TAiActor, id: string) => {
  found(
    await AiSourceRepository.updateById(
      id,
      { is_deleted: false, updated_by: actor._id },
      { is_deleted: true },
    ),
  );
  await audit(actor, 'restore', id);
  return await getSource(id);
};

export const deleteSourcePermanent = async (actor: TAiActor, id: string) => {
  const source = found(
    await AiSourceRepository.findById(id, { is_deleted: true }),
  );
  await AiSourceRepository.deleteById(id);
  await audit(actor, 'delete-permanent', id, {
    changes: [{ field: 'name', before: source.name, after: null }],
  });
};

const requestTest = async (
  actor: TAiActor,
  source: Partial<TAiSourceConfig> & { homepage_url: string },
) => {
  assertHasAddress(source);
  await assertWorkerOnline();
  const command = await AiCommandRepository.create({
    type: 'source.test',
    requested_by: actor._id,
    payload: {
      homepage_url: source.homepage_url,
      feed_urls: source.feed_urls ?? [],
      sitemap_urls: source.sitemap_urls ?? [],
      listing_urls: source.listing_urls ?? [],
      allowed_hosts: source.allowed_hosts?.length
        ? source.allowed_hosts
        : [hostOf(source.homepage_url)],
      selectors: source.selectors,
      live_url_patterns: source.live_url_patterns ?? [],
    },
  });
  return { command_id: command.id as string };
};

// Tries settings that are not saved yet.
export const testSourceConfig = requestTest;

export const testSource = async (actor: TAiActor, id: string) =>
  await requestTest(
    actor,
    found(await AiSourceRepository.findById(id)).toObject(),
  );
