// Buzz loads the bundle from a blob URL, so the output must import nothing.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const check = process.argv.includes("--check");
const { version } = JSON.parse(readFileSync(`${root}package.json`, "utf8"));

const result = await build({
  entryPoints: [`${root}src/index.js`],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  // Classic JSX: Buzz gives plugins React through ctx.react, not an import.
  jsx: "transform",
  jsxFactory: "h",
  jsxFragment: "Fragment",
  loader: { ".png": "dataurl", ".svg": "dataurl" },
  define: { __VERSION__: JSON.stringify(version) },
  legalComments: "none",
  minify: false,
  write: false,
  banner: {
    js: `// Antigravity (ACP) for Buzz ${version}. Built from src/ by scripts/build.mjs; edit the sources, not this file.`,
  },
});

const code = result.outputFiles[0].text;
// A bare or relative import would fail when Buzz loads the module.
if (/^\s*import\s|\bimport\s*\(/m.test(code)) {
  console.error("plugin.js must not import anything");
  process.exit(1);
}
// The Marketplace checks the repository root. Existing installs track plugin/.
const bundle = Buffer.from(code);
for (const [path, bytes] of [
  ["plugin/plugin.js", bundle],
  ["plugin.js", bundle],
  ["manifest.json", readFileSync(`${root}plugin/manifest.json`)],
  ["icon.png", readFileSync(`${root}plugin/icon.png`)],
]) {
  const out = `${root}${path}`;
  if (!check) {
    writeFileSync(out, bytes);
  } else if (!existsSync(out) || !readFileSync(out).equals(bytes)) {
    console.error(`${path} is missing or out of date. Run npm run build.`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(check ? "Both plugin paths are up to date" : "Built the plugin at the root and in plugin/");
