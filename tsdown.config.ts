import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  outputOptions: { entryFileNames: "index.js" },
  banner: { js: "#!/usr/bin/env node" },
  clean: true,
  minify: false,
  shims: true,
  noExternal: ["commander", "picocolors", "cli-table3"],
});
