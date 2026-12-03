import { describe, it, expect } from 'vitest';
import { isRandomizedMac, resolveMacVendor, getOuiPrefix } from './macVendor';

describe('macVendor utility', () => {
  it('detects randomized / locally administered MAC addresses', () => {
    // 2nd character: 2, 6, A, E -> true
    expect(isRandomizedMac('02:00:00:00:00:00')).toBe(true);
    expect(isRandomizedMac('DA:A1:19:22:33:44')).toBe(true); // 2nd char 'A'
    expect(isRandomizedMac('16:22:33:44:55:66')).toBe(true); // 2nd char '6'
    expect(isRandomizedMac('DE:AD:BE:EF:00:01')).toBe(true); // 2nd char 'E'
    expect(isRandomizedMac('0e:11:22:33:44:55')).toBe(true); // lowercase 'e'

    // Globally unique / standard MAC addresses -> false
    expect(isRandomizedMac('00:1A:2B:3C:4D:5E')).toBe(false);
    expect(isRandomizedMac('B8:27:EB:12:34:56')).toBe(false);
    expect(isRandomizedMac('D8:50:E6:77:88:99')).toBe(false);
    expect(isRandomizedMac('00:0C:29:33:44:55')).toBe(false);
    expect(isRandomizedMac(null)).toBe(false);
    expect(isRandomizedMac('')).toBe(false);
  });

  it('normalizes OUI prefix accurately', () => {
    expect(getOuiPrefix('00:1A:2B:3C:4D:5E')).toBe('00:1A:2B');
    expect(getOuiPrefix('b8-27-eb-12-34-56')).toBe('B8:27:EB');
    expect(getOuiPrefix('DEADBEEF0001')).toBe('DE:AD:BE');
    expect(getOuiPrefix('')).toBe('');
  });

  it('resolves vendor names according to requirements', () => {
    expect(resolveMacVendor('00:1A:2B:3C:4D:5E')).toBe('Apple Inc.');
    expect(resolveMacVendor('B8:27:EB:12:34:56')).toBe('Raspberry Pi');
    expect(resolveMacVendor('DE:AD:BE:EF:00:01')).toBe('Unknown / Hacker');
    expect(resolveMacVendor('00:1A:A1:11:22:33')).toBe('Cisco Systems');
    expect(resolveMacVendor('D8:50:E6:77:88:99')).toBe('Dell Inc.');
    expect(resolveMacVendor('00:0C:29:33:44:55')).toBe('VMware, Inc.');

    // Randomized address without explicit OUI
    expect(resolveMacVendor('DA:A1:19:22:33:44')).toBe('Private / Randomized MAC');

    // Unknown regular MAC with fallback
    expect(resolveMacVendor('00:99:88:77:66:55', 'Custom Device')).toBe('Custom Device');
    expect(resolveMacVendor('00:99:88:77:66:55')).toBe('Unknown Vendor');
  });
});
