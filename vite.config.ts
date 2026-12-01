import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 开发：/api 代理到本地 Spring Boot（8080），同源，无需 CORS/Cookie 特殊处理
// 生产：vite build 产出 dist/，交由后端或 Nginx 同源托管
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8080', changeOrigin: true },
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});
