import {defineConfig} from 'vite';

// The library is consumed as TypeScript source by @sailfish/gui, so the build
// exists to produce the standalone browser bundle used by the playgrounds and
// the Playwright test pages (dist/vertical.js, a classic <script> IIFE).
export default defineConfig({
    build: {
        lib: {
            entry: 'vertical.ts',
            name: 'Blockly',
            formats: ['iife'],
            fileName: () => 'vertical.js'
        },
        outDir: 'dist',
        emptyOutDir: true,
        sourcemap: true
    }
});
