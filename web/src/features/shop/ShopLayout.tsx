import { Link, Outlet } from 'react-router-dom';

import { useAuthStore } from '@/stores/authStore';

/** 고객 쇼핑몰 공통 레이아웃. */
export function ShopLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="shop">
      <header className="shop-header">
        <Link to="/" className="brand">
          negasake
        </Link>
        <nav>
          {user ? (
            <>
              <span className="nickname">{user.nickname}</span>
              {/* 관리자에게만 백오피스 진입점을 보여 준다 */}
              {user.role === 'ADMIN' && <Link to="/admin">관리자</Link>}
              <button type="button" onClick={logout}>
                로그아웃
              </button>
            </>
          ) : (
            <span className="hint">로그인이 필요합니다</span>
          )}
        </nav>
      </header>

      <main className="shop-main">
        <Outlet />
      </main>

      <footer className="shop-footer">
        <small>negasake</small>
      </footer>
    </div>
  );
}
