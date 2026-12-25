import {
  createEventValidationSchema,
  updateEventValidationSchema,
} from '../event.validator';

const id = '507f1f77bcf86cd799439011';

describe('event validation', () => {
  it('lets a saved event lose its category and its end', () => {
    const { body } = updateEventValidationSchema.parse({
      params: { id },
      body: { category: null, expired_at: null },
    });

    expect(body).toMatchObject({ category: null, expired_at: null });
  });

  it('keeps the end of a new event', () => {
    const { body } = createEventValidationSchema.parse({
      body: {
        name: 'Election',
        slug: 'election',
        expired_at: '2027-01-01T00:00:00.000Z',
      },
    });

    expect(body.expired_at).toEqual(new Date('2027-01-01T00:00:00.000Z'));
  });
});
