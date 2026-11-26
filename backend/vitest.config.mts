import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: { NODE_ENV: 'test', JWT_SECRET: 'test-secret', CLOUDINARY_CLOUD_NAME: '' },
    testTimeout: 60000,
    hookTimeout: 120000,
    fileParallelism: false,
  },
});
