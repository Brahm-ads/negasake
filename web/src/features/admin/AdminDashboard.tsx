/**
 * 관리자 대시보드.
 *
 * 골격만 있다. 상품·세트·옵션 그룹·슬롯 정책 관리 화면을 이 아래에 붙인다.
 */
export function AdminDashboard() {
  return (
    <section>
      <h1>관리자</h1>
      <div className="placeholder">
        <p>관리 기능 구현 예정입니다.</p>
        <ul>
          <li>상품 관리 — 브랜드, 용량, 단가, 재고, 적립 제외 지정</li>
          <li>세트 관리 — 유형별 구성, 총 슬롯 수, 요구 포인트</li>
          <li>옵션 그룹 — 하이브리드 세트의 선택 후보와 슬롯 수</li>
          <li>슬롯 정책 — 용량별 소모 슬롯 수</li>
        </ul>
      </div>
    </section>
  );
}
