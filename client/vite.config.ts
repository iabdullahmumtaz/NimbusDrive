import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = process.env.VITE_API_URL || env.VITE_API_URL || 'http://localhost:6014';

  return {
    plugins: [react()],
    server: {
      port: 5014,
      proxy: {
        '/api': { target: api, changeOrigin: true },
      },
    },
  };
});
