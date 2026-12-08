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
    workerPromise = createDbWorker(
      [{
        from: 'inline',
        config: {
          serverMode: 'full',
          url: `${base}data/dictionary_en_vi.db`,
          requestChunkSize: 4096,
        },
      }],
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
