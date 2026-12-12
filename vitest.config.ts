import {defineConfig} from 'vitest/config';

export default defineConfig({
    test: {
        include: ['test/**/*.test.ts'],
        // Blockly needs a DOM to create SVG elements and fields.
        environment: 'jsdom'
    }
});
