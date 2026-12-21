import { describe, it, expect } from 'vitest';
import { generateTransferRoomToken, parseReceiveTokenFromHash } from '../p2pTransfer';

describe('p2pTransfer helpers', () => {
  it('generates 24-char hexadecimal room tokens', () => {
    const t1 = generateTransferRoomToken();
    const t2 = generateTransferRoomToken();
    expect(t1).toMatch(/^[0-9a-f]{24}$/);
    expect(t2).toMatch(/^[0-9a-f]{24}$/);
    expect(t1).not.toBe(t2);
  });

  it('parses valid #receive= hash tokens', () => {
    expect(parseReceiveTokenFromHash('#receive=0123456789abcdef01234567')).toBe(
      '0123456789abcdef01234567'
    );
  });

  it('rejects empty, short, or injected hash tokens', () => {
    expect(parseReceiveTokenFromHash('')).toBeNull();
    expect(parseReceiveTokenFromHash('#other=1234567890abcdef')).toBeNull();
    expect(parseReceiveTokenFromHash('#receive=short')).toBeNull();
    expect(parseReceiveTokenFromHash('#receive=<script>alert(1)</script>')).toBeNull();
  });
});
