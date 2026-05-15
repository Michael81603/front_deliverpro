import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_API_ORIGIN = 'http://127.0.0.1:8000';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiOrigin = env.VITE_API_ORIGIN || DEFAULT_API_ORIGIN;
  const useDevProxy = (env.VITE_DEV_PROXY || 'true').toLowerCase() !== 'false';

  return {
    base: './',
    plugins: [react()],
    server: {
      port: 5173,
      proxy: useDevProxy
        ? {
            '/api': {
              target: apiOrigin,
              changeOrigin: true,
              secure: apiOrigin.startsWith('https://'),
              timeout: 120000,
              proxyTimeout: 120000,
            },
            '/ws': {
              target: apiOrigin,
              changeOrigin: true,
              ws: true,
              secure: apiOrigin.startsWith('https://'),
              timeout: 120000,
              proxyTimeout: 120000,
            },
          }
        : undefined,
    },
  };
});
