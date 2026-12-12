import { describe, expect, it } from 'vitest';
import { detectPlatform } from '@/features/pwa/install-state';
import { CODE_LENGTH, formatCode, generateCode, normalizeCode, parseMember } from './model';

const member = {
  id: 'device-1234',
  name: 'Ibu Sari',
  relation: 'Ibu',
  ageGroup: 'adult',
  status: 'safe',
  statusAt: '2026-12-12T01:00:00.000Z',
  updatedAt: '2026-12-12T01:00:00.000Z',
};

describe('family circle invite codes', () => {
  it('generates readable codes of the right length', () => {
    for (let i = 0; i < 50; i++) {
      const c = generateCode();
      expect(c).toHaveLength(CODE_LENGTH);
      expect(c).not.toMatch(/[01ILO]/);
      expect(normalizeCode(c)).toBe(c);
    }
  });

  it('normalises typed codes and invite links', () => {
    expect(normalizeCode('qa7xk-29mpz')).toBe('QA7XK29MPZ');
    expect(normalizeCode(' QA7XK 29MPZ ')).toBe('QA7XK29MPZ');
    expect(normalizeCode('https://siaga.app/app/family?join=QA7XK29MPZ')).toBe('QA7XK29MPZ');
    expect(formatCode('QA7XK29MPZ')).toBe('QA7XK-29MPZ');
  });

  it('rejects wrong lengths and ambiguous characters', () => {
    expect(normalizeCode('ABC')).toBeNull();
    expect(normalizeCode('QA7XK29MP0')).toBeNull(); // 0 is not in the alphabet
    expect(normalizeCode('')).toBeNull();
  });
});

describe('family circle payload validation', () => {
  it('accepts a well-formed member state', () => {
    expect(parseMember({ ...member, pos: { lat: -6.2, lon: 106.8, precise: true, at: member.updatedAt } })?.name).toBe(
      'Ibu Sari',
    );
  });

  it('rejects malformed or hostile payloads', () => {
    expect(parseMember(null)).toBeNull();
    expect(parseMember({ ...member, status: 'pwned' })).toBeNull();
    expect(parseMember({ ...member, name: 'x'.repeat(200) })).toBeNull();
    expect(parseMember({ ...member, pos: { lat: 999, lon: 0, precise: true, at: member.updatedAt } })).toBeNull();
    expect(parseMember({ ...member, battery: { level: 7, charging: false } })).toBeNull();
  });
});

describe('install platform detection', () => {
  it('recognises the main browsers', () => {
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36')).toBe('android-chrome');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36')).toBe('android-samsung');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0')).toBe('desktop-chromium');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('desktop-firefox');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15')).toBe('desktop-safari');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 Instagram 350.0')).toBe('in-app');
  });
});
