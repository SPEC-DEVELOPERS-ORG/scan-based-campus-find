import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Tests hit a real database: point DATABASE_URL at a throwaway test DB, never production.
    environment: 'node',
    fileParallelism: false,
  },
})
