import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// base relatif supaya build bisa dibuka dari GitHub Pages maupun subfolder mana pun
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "dist", sourcemap: false },
  test: {
    environment: "node",
    environmentOptions: { jsdom: { url: "http://localhost/" } },
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/engine/**", "src/lib/**"],
      reporter: ["text", "html"],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
