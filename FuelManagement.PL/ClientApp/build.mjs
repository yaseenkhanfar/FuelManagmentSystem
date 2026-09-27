import { build } from "esbuild";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const project = dirname(fileURLToPath(import.meta.url));
const output = resolve(project, "../wwwroot/react");
const development = process.argv.includes("--development");
const result = await build({
  absWorkingDir: project,
  entryPoints: ["src/main.jsx"],
  bundle: true,
  splitting: true,
  format: "esm",
  outdir: "../wwwroot/react",
  entryNames: "app",
  chunkNames: "chunks/[name]-[hash]",
  jsx: "automatic",
  write: false,
  minify: !development,
  define: {
    "process.env.NODE_ENV": JSON.stringify(
      development ? "development" : "production",
    ),
  },
});
// Only replace files in this build's dedicated output directory. Keep other
// wwwroot assets (CSS, fonts, logo and favicon) untouched.
const emitted = new Set(result.outputFiles.map((file) => resolve(file.path)));
for (const file of result.outputFiles) {
  await mkdir(dirname(file.path), { recursive: true });
  await writeFile(file.path, file.contents);
}
for (const directory of [output, resolve(output, "chunks")]) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isFile() && entry.name.endsWith(".js") && !emitted.has(file)) {
      await unlink(file);
    }
  }
}
await writeFile(
  resolve(project, "../wwwroot/index.html"),
  `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FLUENTA</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><meta name="theme-color" content="#f4f5f3"><link rel="stylesheet" href="/app.css"><script type="module" src="/react/app.js"></script></head><body><div id="root"></div></body></html>\n`,
);
