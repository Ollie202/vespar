import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/gno-rpc': {
        target: 'http://127.0.0.1:26657',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/gno-rpc/, ''),
      },
      '/gnoweb': {
        target: 'http://127.0.0.1:8888',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/gnoweb/, ''),
      },
    },
  },
})
