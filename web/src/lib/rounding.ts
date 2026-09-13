import type { RoundingMode } from '@/types/domain';

/**
 * 적립 포인트 계산.
 *
 * <p>서버(Java {@code BigDecimal} + {@code RoundingMode})와 <b>같은 값</b>을 산출해야 한다.
 * 화면에 "50P 적립"이라 표시하고 주문 후 49P 가 들어오면 신뢰를 잃는다.</p>
 *
 * <h3>주의할 점</h3>
 *
 * <p>1. {@code Math.round} 를 쓰면 안 된다. Java 의 {@code HALF_UP} 은 절댓값이 큰 쪽으로
 * 올리지만 {@code Math.round(-0.5)} 는 {@code -0} 을 반환한다(0 쪽으로 올림).
 * 적립 포인트는 음수가 되지 않아 실제 문제는 드물지만, 회수·정정 계산에 재사용되면 어긋난다.</p>
 *
 * <p>2. 부동소수점 곱셈을 피한다. {@code 2500 * 0.05} 는 정확히 {@code 125} 지만
 * {@code 4900 * 0.07} 은 {@code 342.99999999999994} 가 되어 내림 시 342 가 나온다.
 * 서버가 {@code BigDecimal} 로 343 을 계산하면 1P 가 어긋난다.
 * 그래서 백분율을 정수로 다뤄 <b>먼저 곱하고 나중에 나눈다</b>.</p>
 *
 * <pre>
 *   금액 × 백분율 / 100  →  4900 × 7 = 34300,  34300 / 100 = 343
 * </pre>
 *
 * <p>정수 곱셈은 2^53 까지 정확하므로 금액이 90조 원을 넘지 않는 한 오차가 없다.</p>
 */
export function calculateEarnedPoint(
  eligibleAmount: number,
  ratePercent: number,
  mode: RoundingMode,
): number {
  if (eligibleAmount <= 0 || ratePercent <= 0) return 0;

  // 정수 곱셈으로 분자를 만든 뒤 100 으로 나눈다. 중간에 소수를 만들지 않는다.
  const numerator = Math.round(eligibleAmount * ratePercent);
  return divideAndRound(numerator, 100, mode);
}

/**
 * `numerator / divisor` 를 지정한 모드로 반올림한다.
 *
 * <p>나눗셈 결과를 실수로 만들지 않고 몫과 나머지로 판정한다.
 * 실수로 바꾸면 {@code 0.5} 경계에서 부동소수점 오차가 결과를 뒤집을 수 있다.</p>
 */
export function divideAndRound(
  numerator: number,
  divisor: number,
  mode: RoundingMode,
): number {
  if (divisor === 0) throw new Error('divisor 는 0 이 될 수 없습니다.');

  const negative = numerator < 0 !== divisor < 0;
  const absNum = Math.abs(numerator);
  const absDiv = Math.abs(divisor);

  const quotient = Math.floor(absNum / absDiv);
  const remainder = absNum % absDiv;

  if (remainder === 0) {
    return negative ? -quotient : quotient;
  }

  // 절댓값 기준으로 올릴지 결정한 뒤 부호를 되돌린다.
  // Java RoundingMode 가 CEILING/FLOOR 를 제외하면 모두 절댓값 기준으로 동작한다.
  let roundUpAbs: boolean;

  switch (mode) {
    case 'CEILING':
      // 수직선에서 양의 방향. 양수는 올리고 음수는 0 쪽으로 버린다.
      roundUpAbs = !negative;
      break;
    case 'FLOOR':
      // 수직선에서 음의 방향. 양수는 버리고 음수는 절댓값을 올린다.
      roundUpAbs = negative;
      break;
    case 'HALF_UP':
      // 정확히 0.5 면 절댓값이 큰 쪽으로.
      roundUpAbs = remainder * 2 >= absDiv;
      break;
    case 'HALF_DOWN':
      // 정확히 0.5 면 절댓값이 작은 쪽으로.
      roundUpAbs = remainder * 2 > absDiv;
      break;
  }

  const result = roundUpAbs ? quotient + 1 : quotient;
  return negative ? -result : result;
}
