import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
    environment: "node",
    testTimeout: 30_000,
    // Each file builds a fresh PGlite DB and runs every migration in beforeEach; under parallel load that can pass 10 s.
    hookTimeout: 30_000,
  },
});
