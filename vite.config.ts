import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  build: {
    // Оптимизация размера бандла
    rollupOptions: {
      output: {
        manualChunks: {
          // Разделение vendor библиотек для лучшего кэширования
          'react-vendor': ['react', 'react-dom'],
          'supabase-vendor': ['@supabase/supabase-js'],
        },
      },
    },
    // Увеличение лимита для предупреждений о размере
    chunkSizeWarningLimit: 1000,
  },
});
