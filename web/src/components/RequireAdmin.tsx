import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuthStore } from '@/stores/authStore';

/**
 * 관리자 전용 라우터 가드.
 *
 * <p>이것은 <b>화면 노출 제어</b>일 뿐 보안 경계가 아니다. 브라우저에서 실행되는
 * 코드이므로 사용자가 localStorage 의 role 값을 바꿔 통과할 수 있다.
 * 실제 방어는 백엔드의 인가 검증이며, 관리자 API 는 ADMIN 권한 없이는 403 을 반환한다.</p>
 *
 * <p>그럼에도 이 가드를 두는 이유는 두 가지다. 권한 없는 사용자가 빈 관리자 화면을
 * 보고 혼란스러워하는 것을 막고, 관리자 번들을 내려받지 않게 한다.</p>
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  // selector 로 필요한 값만 구독한다. 스토어 전체를 구독하면
  // 무관한 필드가 바뀔 때도 이 컴포넌트가 다시 그려진다.
  const isAuthenticated = useAuthStore((s) => Boolean(s.token));
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN');

  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return <>{children}</>;
}
