import { updateNewsBreakValidationSchema } from '../../news-break/news-break.validator';
import { updateNewsHeadlineValidationSchema } from '../../news-headline/news-headline.validator';
import {
  updateNewsValidationSchema,
  updateSelfNewsValidationSchema,
} from '../news.validator';

const params = { id: '0123456789abcdef01234567' };

describe('clearing optional fields', () => {
  it.each([updateNewsValidationSchema, updateSelfNewsValidationSchema])(
    'keeps null for the event and the expiry date',
    (schema) => {
      const { body } = schema.parse({
        params,
        body: { event: null, expired_at: null },
      });

      // Not 1970-01-01, which would archive the article at once.
      expect(body).toMatchObject({ event: null, expired_at: null });
    },
  );

  it.each([
    updateNewsHeadlineValidationSchema,
    updateNewsBreakValidationSchema,
  ])('keeps null for the expiry date of a headline or break', (schema) => {
    const { body } = schema.parse({ params, body: { expired_at: null } });
    expect(body.expired_at).toBeNull();
  });
});
