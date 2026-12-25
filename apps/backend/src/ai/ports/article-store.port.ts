import { TAiNewArticle } from '../domain/ai.type';

export type TArticleStore = {
  // Those of the given address hashes that belong to a stored article.
  findKnown(url_hashes: string[]): Promise<Set<string>>;
  countForDay(source_id: string, day_key: string): Promise<number>;
  // False when the page is stored already; its new addresses are then remembered.
  add(article: TAiNewArticle): Promise<boolean>;
};
