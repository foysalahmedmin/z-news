import { AiFetchError } from '../domain/fetch-error';
import { createSourceTestService } from '../services/collector/source-test.service';
import { articleAt, createFakeFetcher, sourceWith } from './fakes';

const signal = new AbortController().signal;

const setup = (paths: string[]) => {
  const fetcher = createFakeFetcher();
  fetcher.list.mockResolvedValue({
    items: paths.map((path) => ({ url: `https://a.com/${path}` })),
    feed_state: [],
    errors: [],
  });
  return { fetcher, test: createSourceTestService({ fetcher }) };
};

describe('test fetch', () => {
  it('reads five articles at most and leaves the text out', async () => {
    const { fetcher, test } = setup(['1', '1', '2', '3', '4', '5', '6']);
    const result = await test(sourceWith('a'), signal);

    expect(result.found).toBe(6);
    expect(result.items).toHaveLength(5);
    expect(fetcher.fetchArticle).toHaveBeenCalledTimes(5);
    expect(result.items[0].article).toMatchObject({ title: 'A title' });
    expect(result.items[0].article).not.toHaveProperty('body_text');
  });

  it('shows what is wrong with a single page or with the whole source', async () => {
    const { fetcher, test } = setup(['1', '2']);
    fetcher.fetchArticle
      .mockRejectedValueOnce(new AiFetchError('unusable', 'No text'))
      .mockResolvedValueOnce(articleAt('https://a.com/2'));
    const { items } = await test(sourceWith('a'), signal);
    expect(items[0]).toEqual({ url: 'https://a.com/1', error: 'No text' });
    expect(items[1].article).toBeDefined();

    fetcher.list.mockRejectedValue(new AiFetchError('robots', 'Not allowed'));
    await expect(test(sourceWith('a'), signal)).rejects.toThrow('Not allowed');
  });
});
