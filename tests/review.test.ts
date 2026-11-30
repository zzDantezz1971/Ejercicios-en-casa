import { describe, expect, it } from 'vitest';
import { shouldAskReview } from '../src/domain/review';

const now = new Date('2026-12-10T10:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 864e5).toISOString();

describe('valoración en Google Play', () => {
  it('no se pide antes del 2.º entrenamiento', () => {
    expect(shouldAskReview(0, [], now)).toBe(false);
    expect(shouldAskReview(1, [], now)).toBe(false);
    expect(shouldAskReview(2, [], now)).toBe(true);
    expect(shouldAskReview(12, undefined, now)).toBe(true);
  });
  it('como mucho una vez cada 90 días', () => {
    expect(shouldAskReview(20, [daysAgo(30)], now)).toBe(false);
    expect(shouldAskReview(20, [daysAgo(89)], now)).toBe(false);
    expect(shouldAskReview(20, [daysAgo(91)], now)).toBe(true);
  });
  it('3 veces en total', () => {
    expect(shouldAskReview(50, [daysAgo(400), daysAgo(300), daysAgo(200)], now)).toBe(false);
    expect(shouldAskReview(50, [daysAgo(300), daysAgo(200)], now)).toBe(true);
  });
});
