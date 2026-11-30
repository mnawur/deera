import { defineConfig } from 'vite';
// الوضع «artifact»: حزمة واحدة دون تقسيم لتعمل داخل معاينة claude.ai
export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    outDir: mode === 'artifact' ? 'dist-artifact' : 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
    copyPublicDir: mode !== 'artifact',
    rollupOptions: mode === 'artifact' ? { output: { inlineDynamicImports: true } } : {},
  },
}));
