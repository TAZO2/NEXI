import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,              // 👈 تقدر تغير البورت لو عايز
    open: true,              // يفتح المتصفح أوتوماتيك
    historyApiFallback: true // 👈 أهم حاجة للـ React Router
  },
  preview: {
    port: 5173,
    historyApiFallback: true // 👈 عشان كمان بعد build يفضل شغال
  }
})
