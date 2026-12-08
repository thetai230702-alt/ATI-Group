
declare module "sql.js-httpvfs" {
  export type SqlResult = {
    columns: string[];
    values: unknown[][];
  };

  export type HttpVfsWorker = {
    db: {
      exec: (
        sql: string,
        params?: unknown[]
      ) => Promise<SqlResult[]>;
    };
  };

  export type DbConfig =
    | {
        from: "inline";
        config: {
          serverMode: "full";
          url: string;
          requestChunkSize: number;
        };
      }
    | {
        from: "jsonconfig";
        configUrl: string;
      };

  export function createDbWorker(
    configs: DbConfig[],
    workerUrl: string,
    wasmUrl: string,
    maxBytesToRead?: number,
  ): Promise<HttpVfsWorker>;
}
