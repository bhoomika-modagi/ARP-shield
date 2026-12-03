import { describe, it, expect } from 'vitest';
import { resolveWsUrl } from './wsUrl';

describe('resolveWsUrl', () => {
  it('turns a relative path into ws:// on http pages', () => {
    expect(resolveWsUrl('/ws', { protocol: 'http:', host: 'localhost:3000' })).toBe('ws://localhost:3000/ws');
  });

  it('turns a relative path into wss:// on https pages', () => {
    expect(resolveWsUrl('/ws', { protocol: 'https:', host: 'shield.example.com' })).toBe('wss://shield.example.com/ws');
  });

  it('leaves absolute URLs untouched', () => {
    expect(resolveWsUrl('ws://backend:8080/ws', { protocol: 'https:', host: 'x' })).toBe('ws://backend:8080/ws');
  });
});
