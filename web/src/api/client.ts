import { useAuthStore } from '@/stores/authStore';

/**
 * API 기본 주소.
 *
 * 개발에서는 비워 두고 Vite 프록시(/api → localhost:8080)를 태운다.
 * 그러면 브라우저에서 같은 출처로 보여 CORS 를 신경 쓸 필요가 없다.
 * 운영에서는 .env.production 의 VITE_API_BASE_URL 에 api 서브도메인을 넣는다.
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/** 서버가 반환한 오류. 화면에 그대로 보여 줄 수 있는 메시지를 담는다. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * 인증 헤더를 붙여 요청한다.
 *
 * 401 이면 저장된 토큰을 지운다. 만료된 토큰으로 계속 재시도하면
 * 사용자는 "로그인했는데 아무것도 안 된다"는 상태에 갇힌다.
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = useAuthStore.getState().token;

  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });

  if (res.status === 401) {
    useAuthStore.getState().logout();
  }
  return res;
}

/** JSON 응답을 파싱한다. 실패 시 서버 메시지를 담은 ApiError 를 던진다. */
export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, init);

  if (!res.ok) {
    let message = '요청을 처리할 수 없습니다.';
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // 본문이 JSON 이 아니면 기본 메시지를 쓴다.
    }
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}
