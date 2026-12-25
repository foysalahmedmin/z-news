/**
 * Roles and request checks of all ai-* routes. The services are mocked; the validators,
 * the policies and the error handler are the real ones.
 */
import express from 'express';
import { Server } from 'http';
import supertest from 'supertest';
import error from '../../../middlewares/error.middleware';
import * as AiAuditLogServices from '../../ai-audit-log/ai-audit-log.service';
import AiAuditLogRoutes from '../../ai-audit-log/ai-audit-log.route';
import * as AiCommandServices from '../../ai-command/ai-command.service';
import AiCommandRoutes from '../../ai-command/ai-command.route';
import * as AiRunServices from '../../ai-run/ai-run.service';
import AiRunRoutes from '../../ai-run/ai-run.route';
import * as AiSourceServices from '../../ai-source/ai-source.service';
import AiSourceRoutes from '../../ai-source/ai-source.route';
import AiSettingRoutes from '../ai-setting.route';
import * as AiSettingServices from '../ai-setting.service';

jest.mock('../../ai-audit-log/ai-audit-log.service');
jest.mock('../../ai-command/ai-command.service');
jest.mock('../../ai-run/ai-run.service');
jest.mock('../../ai-source/ai-source.service');
jest.mock('../ai-setting.service');
jest.mock('../../../middlewares/auth.middleware', () =>
  jest.fn((...roles: string[]) => (req: any, res: any, next: any) => {
    if (!roles.includes(req.headers['x-role'])) return res.sendStatus(403);
    req.user = { _id: 'user', role: req.headers['x-role'] };
    next();
  }),
);

const app = express();
app.use(express.json());
app.use('/ai-setting', AiSettingRoutes);
app.use('/ai-source', AiSourceRoutes);
app.use('/ai-run', AiRunRoutes);
app.use('/ai-command', AiCommandRoutes);
app.use('/ai-audit-log', AiAuditLogRoutes);
app.use(error);

const id = '64b000000000000000000009';
const source = {
  name: 'Example',
  homepage_url: 'https://example.com',
  feed_urls: ['https://example.com/rss'],
};

// One server on the loopback address only: a random port on all addresses can be one that
// another program of the computer already uses on 127.0.0.1.
let server: Server;
beforeAll((done) => {
  server = app.listen(0, '127.0.0.1', () => done());
});
afterAll((done) => {
  server.close(done);
});

type TMethod = 'get' | 'post' | 'patch' | 'delete';

const call = (method: TMethod, path: string, role: string, body?: object) =>
  supertest(server)[method](path).set('x-role', role).send(body);

beforeEach(() => {
  const list = { data: [], meta: {} } as never;
  jest.mocked(AiSourceServices.getSources).mockResolvedValue(list);
  jest.mocked(AiRunServices.getRuns).mockResolvedValue(list);
  jest.mocked(AiAuditLogServices.getAuditLogs).mockResolvedValue(list);
});

describe('roles', () => {
  it.each<[TMethod, string]>([
    ['get', '/ai-setting'],
    ['get', '/ai-source'],
    ['get', `/ai-source/${id}`],
    ['get', '/ai-run'],
    ['get', `/ai-run/${id}`],
    ['get', `/ai-command/${id}`],
  ])('editors may read: %s %s', async (method, path) => {
    expect((await call(method, path, 'editor')).status).toBe(200);
    expect((await call(method, path, 'author')).status).toBe(403);
  });

  it.each<[TMethod, string, number, object]>([
    ['patch', '/ai-setting', 200, { enabled: true }],
    ['post', '/ai-setting/stop', 200, {}],
    ['post', '/ai-source', 201, source],
    ['post', '/ai-source/test', 202, { ...source, name: undefined }],
    ['post', `/ai-source/${id}/test`, 202, {}],
    ['post', `/ai-source/${id}/terms`, 200, { note: 'Free to use' }],
    ['post', `/ai-source/${id}/restore`, 200, {}],
    ['patch', `/ai-source/${id}`, 200, { is_enabled: true }],
    ['delete', `/ai-source/${id}`, 200, {}],
    ['delete', `/ai-source/${id}/permanent`, 200, {}],
    ['post', '/ai-run', 202, {}],
    ['post', `/ai-run/${id}/cancel`, 202, {}],
    ['get', '/ai-audit-log', 200, {}],
  ])('only admins: %s %s', async (method, path, status, body) => {
    expect((await call(method, path, 'editor', body)).status).toBe(403);
    expect((await call(method, path, 'admin', body)).status).toBe(status);
  });
});

describe('request checks', () => {
  it.each([
    [{ schedule: { times: ['8:00'] } }],
    [{ schedule: { times: ['08:00', '08:00'] } }],
    [{ schedule: { timezone: 'Asia/Nowhere' } }],
    [{ collector: { min_request_gap_ms: 0 } }],
    [{ version: 9 }],
    [{ stop_requested_at: null }],
  ])('PATCH /ai-setting refuses %j', async (body) => {
    expect((await call('patch', '/ai-setting', 'admin', body)).status).toBe(
      400,
    );
    expect(AiSettingServices.updateSetting).not.toHaveBeenCalled();
  });

  it('sorts the times of the day', async () => {
    await call('patch', '/ai-setting', 'admin', {
      schedule: { times: ['20:00', '08:00'] },
    });
    expect(AiSettingServices.updateSetting).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'user', role: 'admin' }),
      { schedule: { times: ['08:00', '20:00'] } },
    );
  });

  it.each([
    [{ ...source, homepage_url: 'ftp://example.com' }],
    [{ ...source, feed_urls: ['javascript:alert(1)'] }],
    [{ ...source, allowed_hosts: ['localhost'] }],
    [{ ...source, allowed_hosts: ['127.0.0.1'] }],
    [{ ...source, is_enabled: true }],
    [{ ...source, health: { status: 'ok' } }],
  ])('POST /ai-source refuses %j', async (body) => {
    expect((await call('post', '/ai-source', 'admin', body)).status).toBe(400);
    expect(AiSourceServices.createSource).not.toHaveBeenCalled();
  });

  it('reads a host out of whatever was pasted', async () => {
    await call('post', '/ai-source', 'admin', {
      ...source,
      allowed_hosts: ['https://WWW.Example.com/news', 'বাংলা.com'],
    });
    expect(AiSourceServices.createSource).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        allowed_hosts: ['www.example.com', 'xn--54b7fta0cc.com'],
      }),
    );
  });

  it('refuses a malformed id', async () => {
    expect((await call('get', '/ai-run/abc', 'admin')).status).toBe(400);
    expect(AiCommandServices.getCommand).not.toHaveBeenCalled();
  });
});
