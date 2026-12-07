import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH lets the same build work at a domain root ("/") or under a
// sub-path such as GitHub Pages ("/EllingtonHub/").
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
});
