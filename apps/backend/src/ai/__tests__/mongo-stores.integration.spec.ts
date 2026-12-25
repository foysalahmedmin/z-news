/**
 * The stores against a real MongoDB, where the unique indexes and conditional updates do
 * the work. Runs only with AI_TEST_DATABASE_URL; the database it names is emptied.
 */
import mongoose from 'mongoose';
import { AiArticle } from '../../modules/ai-article/ai-article.model';
import { AiCommand } from '../../modules/ai-command/ai-command.model';
import { AiRun } from '../../modules/ai-run/ai-run.model';
import {
  AiSetting,
  AiWorkerState,
} from '../../modules/ai-setting/ai-setting.model';
import { AiSource } from '../../modules/ai-source/ai-source.model';
import { createArticleStore } from '../adapters/mongo/article-store.adapter';
import { createCommandQueue } from '../adapters/mongo/command-queue.adapter';
import { createRunStore } from '../adapters/mongo/run-store.adapter';
import { createSettingStore } from '../adapters/mongo/setting-store.adapter';
import { createSourceStore } from '../adapters/mongo/source-store.adapter';
import { dueSlots } from '../domain/slot.util';
import { articleAt, settingsWith } from './fakes';

const url = process.env.AI_TEST_DATABASE_URL;
const models = [
  AiArticle,
  AiCommand,
  AiRun,
  AiSetting,
  AiSource,
  AiWorkerState,
];

const NOON = new Date('2026-11-16T06:00:00Z');
const after = (minutes: number) => new Date(NOON.getTime() + minutes * 60_000);
const [midnight, noon] = dueSlots(
  settingsWith().schedule,
  after(-13 * 60),
  NOON,
);
const id = () => new mongoose.Types.ObjectId().toString();

(url ? describe : describe.skip)('MongoDB stores', () => {
  beforeAll(async () => {
    await mongoose.connect(url!);
    await Promise.all(models.map((model) => model.init()));
  });
  beforeEach(async () => {
    await Promise.all(models.map((model) => model.collection.deleteMany({})));
  });
  afterAll(async () => {
    await mongoose.disconnect();
  });

  const a = createRunStore('a');
  const b = createRunStore('b');

  it('gives a slot to one of many workers', async () => {
    const opened = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        createRunStore(String(i)).openSlot(noon, 'queued'),
      ),
    );
    expect(opened.filter(Boolean)).toHaveLength(1);

    const claimed = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        createRunStore(String(i)).claim(NOON, after(2)),
      ),
    );
    expect(claimed.filter(Boolean)).toHaveLength(1);
  });

  it('lets one run collect at a time, the oldest first', async () => {
    await a.openSlot(noon, 'queued');
    await a.openSlot(midnight, 'queued');

    const first = await a.claim(NOON, after(2));
    expect(first?.slot_key).toBe(midnight.slot_key);
    expect(await b.claim(NOON, after(2))).toBeNull();

    expect(await a.close(first!.id, 'completed')).toBe(true);
    expect((await b.claim(NOON, after(2)))?.slot_key).toBe(noon.slot_key);
  });

  it('hands a run over when its worker is gone and shuts that worker out', async () => {
    await a.openSlot(noon, 'queued');
    const run = (await a.claim(NOON, after(2)))!;
    await a.prepare(run.id, { settings: settingsWith(), graph_version: 1 });
    expect(await b.claim(after(1), after(3))).toBeNull();

    const taken = await b.claim(after(2), after(4));
    expect(taken).toMatchObject({ id: run.id, resumes: 1, graph_version: 1 });

    const result = {
      source: 's',
      name: 's',
      status: 'ok' as const,
      found: 0,
      added: 0,
      partial: 0,
      duplicates: 0,
      failed: 0,
      duration_ms: 0,
    };
    expect(await a.renew(run.id, after(9))).toBe(false);
    await a.addSourceResult(run.id, result);
    expect(await a.close(run.id, 'failed', 'late')).toBe(false);
    expect((await b.find(run.id)).sources).toEqual([]);

    await b.addSourceResult(run.id, result);
    await b.addSourceResult(run.id, result);
    await b.prepare(run.id, {
      settings: settingsWith({ version: 9 }),
      graph_version: 1,
    });
    const now = await b.find(run.id);
    expect(now.sources).toHaveLength(1);
    expect(now.settings?.version).toBe(1);
    expect(await b.close(run.id, 'completed')).toBe(true);
  });

  it('takes a released run over at once', async () => {
    await a.openSlot(noon, 'queued');
    const run = (await a.claim(NOON, after(2)))!;
    await a.release(run.id);
    expect((await b.claim(new Date(), after(4)))?.id).toBe(run.id);
  });

  it('closes what waited too long, what is switched off and what was abandoned', async () => {
    await a.openSlot(midnight, 'queued');
    expect(await a.missOverdue(after(-30))).toEqual([midnight.slot_key]);
    await a.openSlot(noon, 'queued');
    expect(await a.missOverdue(after(-30))).toEqual([]);
    const run = (await a.claim(NOON, after(2)))!;
    expect(await b.cancelAbandoned(after(1))).toEqual([]);
    expect(await b.cancelAbandoned(after(2))).toEqual([noon.slot_key]);
    expect((await a.find(run.id)).status).toBe('cancelled');
  });

  it('stores a page once and remembers its other addresses', async () => {
    const articles = createArticleStore();
    const source = id();
    const article = (alias: string) => {
      const { published_at: _published_at, ...page } =
        articleAt('https://a.com/1');
      return {
        ...page,
        source,
        run: id(),
        url_hash: 'page',
        alias_hashes: [alias],
        published_at: NOON,
        is_published_at_guessed: false,
        fetched_at: new Date(),
        day_key: '2026-11-16',
      };
    };

    const added = await Promise.all(
      ['x', 'y', 'z'].map((alias) => articles.add(article(alias))),
    );

    expect(added.filter(Boolean)).toHaveLength(1);
    expect(await articles.countForDay(source, '2026-11-16')).toBe(1);
    expect(await articles.findKnown(['x', 'nothing'])).toEqual(
      new Set(['page', 'x', 'y', 'z']),
    );
  });

  it('hands out only sources that may be fetched', async () => {
    const terms_reviewed = { by: id(), at: NOON, note: 'free' };
    const add = (host: string, fields: object) =>
      AiSource.create({
        name: host,
        homepage_url: `https://${host}`,
        host,
        is_enabled: true,
        terms_reviewed,
        ...fields,
      });
    await add('late.com', { priority: 5 });
    await add('first.com', { priority: 1, paused_until: after(-1) });
    await add('off.com', { is_enabled: false });
    await add('unread.com', { terms_reviewed: null });
    await add('paused.com', { paused_until: after(1) });
    await add('blocked.com', { health: { status: 'blocked' } });
    await add('deleted.com', { is_deleted: true });
    // The same outlet again after it was deleted.
    await add('deleted.com', { is_enabled: false });
    await expect(add('late.com', {})).rejects.toMatchObject({ code: 11000 });

    const sources = createSourceStore();
    const ready = await sources.listReady(NOON);
    expect(ready.map(({ name }) => name)).toEqual(['first.com', 'late.com']);

    await sources.saveOutcome(ready[0].id, {
      health: { ...ready[0].health, status: 'failing' },
      feed_state: [{ url: 'feed', etag: '1' }],
    });
    expect((await sources.listReady(NOON))[0]).toMatchObject({
      health: { status: 'failing' },
      feed_state: [{ url: 'feed', etag: '1' }],
    });
  });

  it('claims a command once and gives up after three attempts', async () => {
    const queue = createCommandQueue('a');
    const { id: command } = await AiCommand.create({
      type: 'source.test',
      payload: { homepage_url: 'https://a.com' },
      requested_by: id(),
    });
    const claims = await Promise.all(
      [1, 2, 3].map(() => queue.claim(NOON, after(2))),
    );
    expect(claims.filter(Boolean)).toHaveLength(1);

    expect(await queue.claim(after(1), after(3))).toBeNull();
    expect((await queue.claim(after(2), after(4)))?.id).toBe(command);
    expect((await queue.claim(after(4), after(6)))?.id).toBe(command);
    expect(await queue.claim(after(6), after(8))).toBeNull();
    expect((await AiCommand.findById(command))?.status).toBe('failed');
  });

  it('reads default settings and never turns the clock back', async () => {
    const settings = createSettingStore('host:1');
    expect(await settings.read()).toMatchObject({ enabled: false, version: 1 });
    expect(await settings.beat(NOON)).toBeNull();
    await settings.setLastTick(NOON);
    await settings.setLastTick(after(-5));
    expect(await settings.beat(after(1))).toEqual(NOON);
  });
});
