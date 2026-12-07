const fs = require("node:fs");
const path = require("node:path");
const sourceDir = path.resolve(__dirname, "../node_modules/sql.js-httpvfs/dist");
const publicDir = path.resolve(__dirname, "../public");
fs.mkdirSync(publicDir, { recursive: true });
for (const file of ["sqlite.worker.js", "sql-wasm.wasm"]) {
  const source = path.join(sourceDir, file);
  if (!fs.existsSync(source)) { console.warn(`[ATI Dictionary] Missing ${source}; run npm install sql.js-httpvfs.`); continue; }
  fs.copyFileSync(source, path.join(publicDir, file));
  console.log(`[ATI Dictionary] Copied ${file} to public/`);
}
