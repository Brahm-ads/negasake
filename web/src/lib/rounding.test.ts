import { describe, expect, it } from 'vitest';

import { calculateEarnedPoint, divideAndRound } from './rounding';

/*
 * 반올림은 서버(Java BigDecimal + RoundingMode)와 값이 어긋나면 바로 신뢰를 잃는다.
 * "50P 적립"이라 표시하고 49P 가 들어오면 사용자는 계산을 의심한다.
 * 그래서 경계값을 고정해 두고 검증한다.
 */

describe('divideAndRound — Java RoundingMode 와 동일해야 한다', () => {
  it('나머지가 없으면 모드와 무관하게 같은 값', () => {
    for (const mode of ['CEILING', 'HALF_UP', 'FLOOR', 'HALF_DOWN'] as const) {
      expect(divideAndRound(300, 100, mode)).toBe(3);
    }
  });

  // 2.5 — 정확히 0.5 경계. HALF_UP 과 HALF_DOWN 이 갈리는 지점이다.
  it('양수 0.5 경계', () => {
    expect(divideAndRound(250, 100, 'CEILING')).toBe(3);
    expect(divideAndRound(250, 100, 'HALF_UP')).toBe(3);
    expect(divideAndRound(250, 100, 'HALF_DOWN')).toBe(2);
    expect(divideAndRound(250, 100, 'FLOOR')).toBe(2);
  });

  it('양수 0.5 미만', () => {
    expect(divideAndRound(240, 100, 'CEILING')).toBe(3);
    expect(divideAndRound(240, 100, 'HALF_UP')).toBe(2);
    expect(divideAndRound(240, 100, 'HALF_DOWN')).toBe(2);
    expect(divideAndRound(240, 100, 'FLOOR')).toBe(2);
  });

  it('양수 0.5 초과', () => {
    expect(divideAndRound(260, 100, 'CEILING')).toBe(3);
    expect(divideAndRound(260, 100, 'HALF_UP')).toBe(3);
    expect(divideAndRound(260, 100, 'HALF_DOWN')).toBe(3);
    expect(divideAndRound(260, 100, 'FLOOR')).toBe(2);
  });

  /*
   * 음수는 CEILING/FLOOR 가 "0 쪽"이 아니라 "수직선 방향"으로 동작한다.
   * Math.round(-2.5) 가 -2 를 주는 것과 달리 Java HALF_UP 은 -3 이다.
   * 적립에는 음수가 없지만 회수·정정 계산에 재사용될 수 있어 고정해 둔다.
   */
  it('음수 0.5 경계 — Java 와 같아야 한다', () => {
    expect(divideAndRound(-250, 100, 'CEILING')).toBe(-2);
    expect(divideAndRound(-250, 100, 'FLOOR')).toBe(-3);
    expect(divideAndRound(-250, 100, 'HALF_UP')).toBe(-3);
    expect(divideAndRound(-250, 100, 'HALF_DOWN')).toBe(-2);
  });

  it('0 으로 나누면 오류', () => {
    expect(() => divideAndRound(1, 0, 'FLOOR')).toThrow();
  });
});

describe('calculateEarnedPoint', () => {
  it('적립 대상 금액이나 적립률이 0 이하면 0', () => {
    expect(calculateEarnedPoint(0, 5, 'HALF_UP')).toBe(0);
    expect(calculateEarnedPoint(10000, 0, 'HALF_UP')).toBe(0);
    expect(calculateEarnedPoint(-1000, 5, 'HALF_UP')).toBe(0);
  });

  it('나누어떨어지는 경우', () => {
    // 100,000원 × 5% = 5,000P
    expect(calculateEarnedPoint(100_000, 5, 'FLOOR')).toBe(5_000);
  });

  /*
   * 부동소수점 곱셈을 피한 이유를 고정하는 테스트.
   *
   * 4900 * 0.07 은 JavaScript 에서 342.99999999999994 가 되어
   * Math.floor 를 적용하면 342 가 나온다. 서버 BigDecimal 은 343 을 준다.
   * 정수 곱셈(4900 × 7 = 34300) 후 나누면 343 으로 일치한다.
   */
  it('부동소수점 오차가 결과를 바꾸지 않는다', () => {
    expect(calculateEarnedPoint(4_900, 7, 'FLOOR')).toBe(343);
    expect(calculateEarnedPoint(4_900, 7, 'CEILING')).toBe(343);
  });

  it('모드별로 다른 결과 — 12,345원 × 3% = 370.35P', () => {
    expect(calculateEarnedPoint(12_345, 3, 'FLOOR')).toBe(370);
    expect(calculateEarnedPoint(12_345, 3, 'HALF_DOWN')).toBe(370);
    expect(calculateEarnedPoint(12_345, 3, 'HALF_UP')).toBe(370);
    expect(calculateEarnedPoint(12_345, 3, 'CEILING')).toBe(371);
  });

  it('요구사항 예시 — 적립 50P 로 자격 충족', () => {
    // 보유 200P + 적립 50P >= 요구 250P
    // 1,000원 × 5% = 50P
    expect(calculateEarnedPoint(1_000, 5, 'FLOOR')).toBe(50);
  });
});
