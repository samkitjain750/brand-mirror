import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    'process.env.NODE_ENV': JSON.stringify(mode),
    'process.env.DRAGGABLE_DEBUG': JSON.stringify(''),
  },
  optimizeDeps: {
    include: ['react-rnd', 'react-draggable', 'jspdf', 'jspdf-autotable', 'html-to-image', 'xlsx'],
    esbuildOptions: {
      define: {
        'process.env.NODE_ENV': JSON.stringify(mode),
        'process.env.DRAGGABLE_DEBUG': JSON.stringify(''),
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          if (id.includes('recharts') || id.includes('d3-')) {
            return 'vendor-charts';
          }
          if (id.includes('framer-motion')) {
            return 'vendor-motion';
          }
          if (
            id.includes('xlsx') ||
            id.includes('jspdf') ||
            id.includes('html-to-image') ||
            id.includes('html2canvas')
          ) {
            return 'vendor-export';
          }
          if (
            id.includes('react-rnd') ||
            id.includes('react-draggable') ||
            id.includes('@dnd-kit')
          ) {
            return 'vendor-editor';
          }
          if (id.includes('@radix-ui')) {
            return 'vendor-radix';
          }
          if (
            id.includes('react-dom') ||
            id.includes('react-router') ||
            id.includes('/react/')
          ) {
            return 'vendor-react';
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
}));
