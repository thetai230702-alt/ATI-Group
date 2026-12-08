const fs = require("node:fs");
const path = require("node:path");
const sourceDir = path.resolve(__dirname, "../node_modules/sql.js-httpvfs/dist");
const publicDir = path.resolve(__dirname, "../public");
fs.mkdirSync(publicDir, { recursive: true });
for (const file of ["sqlite.worker.js", "sql-wasm.wasm"]) {
  const source = path.join(sourceDir, file);
  if (!fs.existsSync(source)) { console.warn(`[ATI Dictionary] Missing ${source}; run npm install sql.js-httpvfs.`); continue; }
  const destination = path.join(publicDir, file);
  fs.copyFileSync(source, destination);

  // sql.js-httpvfs 0.8.12 only forwards databaseLengthBytes in chunked mode.
  // ATI uses one full SQLite file, so patch the worker to honor the explicit
  // databaseLengthBytes value supplied by dictionaryDb.ts in full mode too.
  if (file === "sqlite.worker.js") {
    const workerSource = fs.readFileSync(destination, "utf8");
    const original = 'fileLength:"chunked"===e.serverMode?e.databaseLengthBytes:void 0';
    const patched = 'fileLength:e.databaseLengthBytes??("chunked"===e.serverMode?e.databaseLengthBytes:void 0)';
    if (workerSource.includes(original)) {
      fs.writeFileSync(destination, workerSource.replace(original, patched));
    } else if (!workerSource.includes(patched)) {
      throw new Error("[ATI Dictionary] Could not apply the SQLite fileLength compatibility patch.");
    }
  }

  console.log(`[ATI Dictionary] Copied ${file} to public/`);
}
