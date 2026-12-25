import dns from 'dns';
import { BlockList, isIP, LookupFunction } from 'net';
import { AiFetchError } from '../../domain/fetch-error';

// Admins type addresses and pages link anywhere: the worker must never reach the machines
// around it. Loopback, private, link-local, metadata, test and multicast ranges are refused.
const refused = new BlockList();
(
  [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16],
    ['172.16.0.0', 12],
    ['192.0.0.0', 24],
    ['192.0.2.0', 24],
    ['192.168.0.0', 16],
    ['198.18.0.0', 15],
    ['198.51.100.0', 24],
    ['203.0.113.0', 24],
    ['224.0.0.0', 3],
  ] as const
).forEach(([net, prefix]) => refused.addSubnet(net, prefix, 'ipv4'));
// Only 2000::/3 is public IPv6. Inside it, 6to4 and Teredo can carry a private IPv4 address.
const publicIpv6 = new BlockList();
publicIpv6.addSubnet('2000::', 3, 'ipv6');
(
  [
    ['2001::', 32],
    ['2001:db8::', 32],
    ['2002::', 16],
  ] as const
).forEach(([net, prefix]) => refused.addSubnet(net, prefix, 'ipv6'));

export const isPublicAddress = (address: string): boolean => {
  const family = isIP(address);
  if (family === 4) return !refused.check(address, 'ipv4');
  return (
    family === 6 &&
    publicIpv6.check(address, 'ipv6') &&
    !refused.check(address, 'ipv6')
  );
};

// An address typed into the URL skips the DNS lookup, so it is checked here.
export const assertPublicUrl = (raw: string): void => {
  const { protocol, port, hostname } = new URL(raw);
  const host = hostname.replace(/^\[|\]$/g, '');
  if (
    !['http:', 'https:'].includes(protocol) ||
    !['', '80', '443'].includes(port) ||
    (isIP(host) && !isPublicAddress(host))
  ) {
    throw new AiFetchError('refused-address', `Address not allowed: ${raw}`);
  }
};

// Used by the connection itself, so the address that was checked is the one that is used.
export const publicLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '');
    const refusedOne = addresses.find(
      ({ address }) => !isPublicAddress(address),
    );
    if (refusedOne || !addresses.length) {
      return callback(
        new AiFetchError(
          'refused-address',
          `${hostname} points to a private address`,
        ),
        '',
      );
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};
