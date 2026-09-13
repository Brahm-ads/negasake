import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  /*
   * '@/' 별칭.
   *
   * tsconfig.json 의 paths 는 타입 검사에만 쓰인다. 실제 번들링은 Vite 가 하므로
   * 여기에도 같은 별칭을 등록해야 한다. 한쪽만 설정하면 타입 검사는 통과하는데
   * 빌드에서 "Rollup failed to resolve import" 로 실패한다.
   */
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    port: 5173,
    /*
     * 개발 중 /api 요청을 백엔드로 넘긴다.
     *
     * 프록시를 쓰면 브라우저에서는 같은 출처(localhost:5173)로 보이므로
     * 개발 단계에서 CORS 를 신경 쓰지 않아도 된다.
     * 운영에서는 프론트엔드가 별도 도메인이므로 VITE_API_BASE_URL 로 절대 주소를 준다.
     */
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },

  build: {
    /*
     * 관리자 화면을 별도 청크로 분리한다.
     *
     * 라우터의 lazy() 만으로도 분리되지만, 관리자에서 쓰는 무거운 의존성이
     * 고객 화면 청크에 섞여 들어가는 것을 막기 위해 수동으로 한 번 더 나눈다.
     */
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/features/admin/')) return 'admin';
          if (id.includes('node_modules/react-router')) return 'router';
          if (id.includes('node_modules/react') || id.includes('node_modules/zustand')) {
            return 'vendor';
          }
          return undefined;
        },
      },
    },
  },
});
