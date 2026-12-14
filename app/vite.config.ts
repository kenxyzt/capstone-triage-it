import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base relatif supaya build bisa dibuka dari GitHub Pages maupun subfolder mana pun
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "dist", sourcemap: false },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
} as never);
