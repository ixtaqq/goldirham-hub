import { defineConfig } from "vite";
import { fill } from "./src/render.js";

export default defineConfig({
  plugins: [{ name: "goldirham-render", transformIndexHtml: { order: "pre", handler: fill } }],
  build: { target: "es2022" },
});
