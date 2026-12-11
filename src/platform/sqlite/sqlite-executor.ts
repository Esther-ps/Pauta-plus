export type SqliteBindValue = string | number | null;

export type SqliteExecutor = {
  execute(sql: string, params?: SqliteBindValue[]): Promise<void>;
  query<T extends Record<string, unknown>>(
    sql: string,
    params?: SqliteBindValue[],
  ): Promise<T[]>;
  transaction?: {
    begin(): Promise<void>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
  };
  persist?(): Promise<void>;
};
