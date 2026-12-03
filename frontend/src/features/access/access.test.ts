import { describe, expect, it } from 'vitest';
import { formatPhone, isValidPhone, normalizePhone, waHref } from './device';
import { bringList, EMERGENCY, helpMessage, notifyMessage, safeMessage, stepsFor } from './emergency-content';
import { accessFlags, DEFAULT_PREFS, isAcknowledged } from './store';
import { selectActions } from '@/data/preparedness';

describe('phone helpers', () => {
  it('normalises Indonesian numbers to international digits', () => {
    expect(normalizePhone('0812-3456-7890')).toBe('6281234567890');
    expect(normalizePhone('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizePhone('812 3456 7890')).toBe('6281234567890');
    expect(normalizePhone('0062 812 3456 7890')).toBe('6281234567890');
  });
  it('validates length and formats for display', () => {
    expect(isValidPhone('0812')).toBe(false);
    expect(isValidPhone('081234567890')).toBe(true);
    expect(formatPhone('+6281234567890')).toBe('0812-3456-7890');
  });
  it('builds a WhatsApp deep link with an encoded message', () => {
    expect(waHref('0812 3456 7890', 'Halo & aman')).toBe('https://wa.me/6281234567890?text=Halo%20%26%20aman');
    expect(waHref(null, 'x')).toBe('https://wa.me/?text=x');
  });
});

describe('emergency content', () => {
  it('has 4–5 pictured steps with short simple wording for every hazard', () => {
    for (const h of Object.keys(EMERGENCY) as (keyof typeof EMERGENCY)[]) {
      const steps = stepsFor(h, false);
      expect(steps.length).toBeGreaterThanOrEqual(4);
      expect(steps.length).toBeLessThanOrEqual(5);
      for (const s of steps) expect(s.simple.split(/\s+/).length).toBeLessThanOrEqual(5);
    }
  });
  it('uses wheelchair-aware wording for physical needs', () => {
    expect(stepsFor('quake', true)[0].text).not.toBe(stepsFor('quake', false)[0].text);
  });
  it('adds the user’s own aids to the bring list', () => {
    const list = bringList(['physical'], ['wheelchair']);
    expect(list.some((x) => /kursi roda/i.test(x))).toBe(true);
  });
  it('labels drill messages and includes location & aids', () => {
    const base = {
      hazard: 'flood' as const,
      location: 'Samarinda',
      link: 'https://maps.google.com/?q=-0.5,117.1',
      precise: true,
      needs: ['physical' as const],
      aids: ['wheelchair' as const],
    };
    expect(notifyMessage({ ...base, drill: true })).toMatch(/LATIHAN/);
    const help = helpMessage({ ...base, drill: false });
    expect(help).not.toMatch(/LATIHAN/);
    expect(help).toMatch(/maps\.google\.com/);
    expect(help).toMatch(/Kursi roda/);
    expect(safeMessage({ ...base, hazard: null, drill: false })).toMatch(/sudah aman/);
  });
});

describe('access state', () => {
  it('derives flags from needs & prefs, and reduce-motion disables the flash', () => {
    const f = accessFlags({ needs: ['deaf'], prefs: { ...DEFAULT_PREFS, flash: true, reduceMotion: true } });
    expect(f.active && f.deaf).toBe(true);
    expect(f.flash).toBe(false);
  });
  it('expires acknowledgements after 12 hours', () => {
    const old = new Date(Date.now() - 13 * 3600_000).toISOString();
    expect(isAcknowledged({ a: new Date().toISOString() }, 'a')).toBe(true);
    expect(isAcknowledged({ a: old }, 'a')).toBe(false);
  });
});

describe('inclusive preparedness actions', () => {
  const levels = { flood: 'high', fire: 'low', smoke: 'low', weather: 'moderate' } as const;
  it('never shows accessibility actions to users without that need', () => {
    const ids = selectActions(levels, [], undefined, 40).map((a) => a.id);
    expect(ids.some((id) => id.startsWith('a'))).toBe(false);
  });
  it('prioritises matching accessibility actions', () => {
    const ids = selectActions(levels, ['mobility'], 'now', 6).map((a) => a.id);
    expect(ids).toContain('a7');
  });
});
