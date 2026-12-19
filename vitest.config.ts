import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/main.ts',
        'src/sw.ts',
        'src/scenes/**',
        'src/ui/**',
        'src/platform/phaserConfig.ts'
      ],
      thresholds: {
        lines: 95,
        branches: 90,
        functions: 95,
        statements: 95
      }
    }
  }
});
