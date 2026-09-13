import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { AuthUser } from '@/types/domain';

/*
 * 인증 스토어.
 *
 * persist 미들웨어로 localStorage 에 저장해 새로고침 후에도 로그인이 유지된다.
 *
 * 토큰을 localStorage 에 두는 것은 XSS 에 노출된다는 약점이 있다.
 * 프론트엔드가 별도 도메인(Vercel)이라 HttpOnly 쿠키를 쓰기 어려워 택한 방식이다.
 * 대신 다음을 지킨다.
 *   - 토큰 유효기간을 짧게 유지한다(기본 2시간)
 *   - 사용자 입력을 innerHTML 로 렌더링하지 않는다(React 기본 동작이 이를 막아 준다)
 *   - 권한 판정을 프론트엔드 role 값에만 의존하지 않는다(백엔드에서 재검증)
 */

interface AuthState {
  token: string | null;
  user: AuthUser | null;

  login: (token: string, user: AuthUser) => void;
  logout: () => void;

  isAuthenticated: () => boolean;
  /**
   * 관리자 여부.
   *
   * 화면 노출 제어에만 쓴다. 이 값을 조작해도 서버가 인가를 다시 검증하므로
   * 관리자 API 는 호출되지 않는다.
   */
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,

      login: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),

      isAuthenticated: () => Boolean(get().token),
      isAdmin: () => get().user?.role === 'ADMIN',
    }),
    { name: 'negasake-auth' },
  ),
);
