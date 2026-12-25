import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import pkg from './package.json'; // Import your package.json

// https://vitejs.dev/config/
export default defineConfig({
  base: pkg.appBase,
  plugins: [
    react(),
    tailwindcss()
  ]
});