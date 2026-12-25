import { AiArticle } from '../../../modules/ai-article/ai-article.model';
import { TArticleStore } from '../../ports/article-store.port';

const KEPT_MS = 30 * 24 * 60 * 60 * 1000;

export const createArticleStore = (): TArticleStore => ({
  async findKnown(url_hashes) {
    const wanted = { $in: url_hashes };
    const articles = await AiArticle.find({
      $or: [{ url_hash: wanted }, { alias_hashes: wanted }],
    })
      .select('url_hash alias_hashes')
      .lean();
    return new Set(
      articles.flatMap((article) => [
        article.url_hash,
        ...article.alias_hashes,
      ]),
    );
  },

  async countForDay(source, day_key) {
    return await AiArticle.countDocuments({ source, day_key });
  },

  async add({ url_hash, alias_hashes, ...article }) {
    const { upsertedCount } = await AiArticle.updateOne(
      { url_hash },
      {
        $setOnInsert: {
          ...article,
          expire_at: new Date(article.fetched_at.getTime() + KEPT_MS),
        },
        $addToSet: { alias_hashes: { $each: alias_hashes } },
      },
      { upsert: true, runValidators: true },
    );
    return upsertedCount === 1;
  },
});
