import { Link, Navigate, Route, Routes } from 'react-router-dom';

import { AdminDashboard } from './AdminDashboard';

/**
 * 관리자 백오피스 레이아웃.
 *
 * 이 파일과 하위 컴포넌트는 별도 청크로 분리된다(App.tsx 의 lazy import).
 * 여기서 무거운 의존성을 추가해도 고객 화면 로딩에는 영향이 없다.
 */
export function AdminLayout() {
  return (
    <div className="admin">
      <aside className="admin-nav">
        <Link to="/" className="brand">
          negasake
        </Link>
        <nav>
          <Link to="/admin">대시보드</Link>
          <Link to="/admin/products">상품</Link>
          <Link to="/admin/sets">세트</Link>
          <Link to="/admin/slot-policy">슬롯 정책</Link>
        </nav>
      </aside>

      <main className="admin-main">
        <Routes>
          <Route index element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}
