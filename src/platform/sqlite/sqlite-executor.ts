export type SqliteBindValue = string | number | null;

export type SqliteExecutor = {
  execute(sql: string, params?: SqliteBindValue[]): Promise<void>;
  query<T extends Record<string, unknown>>(
    sql: string,
    params?: SqliteBindValue[],
  ): Promise<T[]>;
  persist?(): Promise<void>;
};