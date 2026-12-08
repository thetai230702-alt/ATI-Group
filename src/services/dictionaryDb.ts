import { createDbWorker } from 'sql.js-httpvfs'

type SqlResult = { columns: string[]; values: unknown[][] }
export type DictionaryWorker = {
  db: { exec: (sql: string, params?: unknown[]) => Promise<SqlResult[]> }
}

let workerPromise: Promise<DictionaryWorker> | null = null

/** One shared SQLite worker for the quick dictionary and the full dictionary. */
export function getDictionaryWorker(): Promise<DictionaryWorker> {
  if (!workerPromise) {
    const base = import.meta.env.BASE_URL
    // sql.js-httpvfs 0.8.12 does not expose fileLength in its full-mode
    // config type. The worker below is patched to honor databaseLengthBytes.
    // Supplying the exact size avoids relying on a HEAD response that Vercel
    // may Brotli-compress without a Content-Length header.
    const databaseConfig = {
      from: 'inline' as const,
      config: {
        serverMode: 'full' as const,
        url: `${base}data/dictionary_en_vi.db`,
        requestChunkSize: 4096,
        databaseLengthBytes: 44953600,
      },
    }

    workerPromise = createDbWorker(
      [databaseConfig],
      `${base}sqlite.worker.js`,
      `${base}sql-wasm.wasm`,
    ) as Promise<DictionaryWorker>
    workerPromise = workerPromise.catch((error) => {
      // Allow a later attempt if the initial network/worker startup failed.
      workerPromise = null
      throw error
    })
  }
  return workerPromise
}
