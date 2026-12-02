import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/dashboard/',
  resolve: {
    alias: {
      '@medguard/shared': path.resolve(import.meta.dirname, '../packages/shared/src'),
    },
  },
  plugins: [react(), tailwindcss()],
});
