import { UserProfileValidation } from '../user-profile.validator';

const isValid = (body: Record<string, unknown>) =>
  UserProfileValidation.updateUserProfileSchema.safeParse({ body }).success;

describe('updateUserProfileSchema', () => {
  it('accepts empty links, so one can be filled in or cleared alone', () => {
    expect(
      isValid({
        bio: 'Reader',
        website: '',
        social_links: { twitter: 'https://x.com/reader', facebook: '' },
      }),
    ).toBe(true);
  });

  it('rejects links that are not http(s)', () => {
    expect(isValid({ website: 'example.com' })).toBe(false);
    expect(isValid({ website: 'javascript:alert(1)' })).toBe(false);
  });
});
