import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// Development-də "/api" ilə başlayan sorğular backend-ə (5000) yönləndirilir.
// Beləliklə frontend və backend brauzer üçün EYNİ ünvanda olur:
//   - CORS problemi olmur
//   - refresh token cookie-si problemsiz işləyir
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure(proxy) {
          // Origin başlığını silirik: backend bunu server-server sorğusu kimi qəbul edir,
          // Vite hansı portda açılsa da CORS xətası olmur.
          proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
        },
      },
    },
  },
})