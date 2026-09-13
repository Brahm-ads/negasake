/**
 * 세트 목록 화면.
 *
 * 아직 골격만 있다. 백엔드 API 가 준비되면 세트 목록을 조회해
 * FIXED / CUSTOM / HYBRID 유형별로 진입 경로를 나눈다.
 */
export function SetListPage() {
  return (
    <section>
      <h1>사케 세트</h1>
      <p className="hint">
        세트를 골라 직접 구성해 보세요. 병을 담으면 총액과 필요 포인트가 바로 계산됩니다.
      </p>

      <div className="placeholder">
        <p>세트 목록 API 연동 예정입니다.</p>
        <ul>
          <li>Type A — 관리자 고정 세트 (수량만 선택)</li>
          <li>Type B — 커스텀 세트 (전체 상품에서 선택)</li>
          <li>Type C — 하이브리드 세트 (고정분 + 옵션 그룹)</li>
        </ul>
      </div>
    </section>
  );
}
