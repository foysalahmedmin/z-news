import {
  assertPublicUrl,
  isPublicAddress,
  publicLookup,
} from '../adapters/http/address-guard';

describe('address guard', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.20.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '255.255.255.255',
    '::1',
    '::',
    'fe80::1',
    'fd00::1',
    '::ffff:127.0.0.1',
    '::ffff:8.8.8.8',
    '64:ff9b::7f00:1',
    '2002:7f00:1::',
    'example.com',
  ])('refuses %s', (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });

  it.each(['8.8.8.8', '172.32.0.1', '2606:4700:4700::1111'])(
    'accepts %s',
    (address) => {
      expect(isPublicAddress(address)).toBe(true);
    },
  );

  it.each([
    'http://127.0.0.1/',
    'http://2130706433/',
    'http://0x7f.1/',
    'http://[::1]/',
    'http://[::ffff:10.0.0.1]/',
    'https://example.com:8443/',
    'ftp://example.com/',
    'file:///etc/passwd',
  ])('refuses the URL %s', (url) => {
    expect(() => assertPublicUrl(url)).toThrow('Address not allowed');
  });

  it('accepts normal web addresses', () => {
    expect(() => assertPublicUrl('https://example.com/a?b=1')).not.toThrow();
  });

  it('refuses a name that points to this machine', async () => {
    const error = await new Promise((resolve) =>
      publicLookup('localhost', { all: true }, resolve),
    );
    expect(error).toMatchObject({ kind: 'refused-address' });
  });
});
