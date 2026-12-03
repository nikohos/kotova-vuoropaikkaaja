import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' tekee buildista toimivan myös alikansiossa (esim. GitHub Pages).
export default defineConfig({
  plugins: [react()],
  base: './',
});
