import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { RequireAdmin } from '@/components/RequireAdmin';
import { ShopLayout } from '@/features/shop/ShopLayout';
import { SetListPage } from '@/features/shop/SetListPage';

/*
 * 관리자 화면은 지연 로딩으로 분리한다.
 *
 * 일반 고객은 관리자 번들을 내려받지 않는다. 관리자 화면에는 상품·세트·옵션 그룹
 * 관리용 폼과 표가 들어가 번들이 커지는데, 그 비용을 쇼핑 화면 첫 로딩에
 * 얹을 이유가 없다.
 *
 * vite.config.ts 의 manualChunks 가 이 경계를 한 번 더 보강한다.
 */
const AdminLayout = lazy(() =>
  import('@/features/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 고객 쇼핑몰 */}
        <Route path="/" element={<ShopLayout />}>
          <Route index element={<SetListPage />} />
        </Route>

        {/*
          관리자.
          RequireAdmin 이 권한을 확인하고, 통과한 뒤에야 lazy 컴포넌트가 로딩된다.
          권한 검사를 Suspense 안쪽에 두면 권한 없는 사용자도 번들을 내려받게 된다.
        */}
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <Suspense fallback={<div className="page-loading">관리자 화면을 불러오는 중…</div>}>
                <AdminLayout />
              </Suspense>
            </RequireAdmin>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
