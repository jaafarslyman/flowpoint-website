// Measure the date-picker bundle (component + shared date logic it imports), minified + gzipped.
import { build } from "vite";
import { gzipSync } from "node:zlib";

const result = await build({
  configFile: false,
  logLevel: "silent",
  build: {
    write: false,
    minify: "esbuild",
    target: "es2022",
    lib: { entry: "src/scripts/datepicker.ts", formats: ["es"], fileName: "picker" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const output = Array.isArray(result) ? result[0].output : result.output;
const chunk = output.find((o) => o.type === "chunk");
if (!chunk) throw new Error("No chunk produced");
const code = chunk.code;
const gz = gzipSync(Buffer.from(code), { level: 9 }).length;
console.log(JSON.stringify({ minBytes: code.length, minKB: +(code.length / 1024).toFixed(2), gzipBytes: gz, gzipKB: +(gz / 1024).toFixed(2) }));
if (gz > 8192) {
  console.error("Picker bundle is over 8KB gzipped");
  process.exit(1);
}
