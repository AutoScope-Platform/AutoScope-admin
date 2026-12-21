import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// In development the console calls `/api/...` on its own origin and Vite forwards it to the
// server in VITE_API_TARGET, so the API does not need to allow localhost for cross-origin calls.
// In production set VITE_API_BASE_URL to the API's address (and add the console's address to
// the API's CORS_ORIGINS).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_API_TARGET || 'https://20-106-252-207.sslip.io';
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { '/api': { target, changeOrigin: true, secure: true } },
    },
  };
});
