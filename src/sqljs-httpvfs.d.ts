declare module "sql.js-httpvfs" {
  export type SqlResult = { columns: string[]; values: unknown[][] };
  export type HttpVfsWorker = {
    db: { exec: (sql: string, params?: unknown[]) => Promise<SqlResult[]> };
  };
  export function createDbWorker(
    configs: Array<{ from: "inline"; config: { serverMode: "full"; url: string; requestChunkSize: number } }>,
    workerUrl: string,
    wasmUrl: string,
    maxBytesToRead?: number,
  ): Promise<HttpVfsWorker>;
}
