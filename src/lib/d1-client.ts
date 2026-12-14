import type { D1QueryDescriptor, FilterOp, OrderSpec } from './d1-engine';

type QueryResult<T = any> = {
  data: T;
  error: { message: string; code?: string } | null;
  count?: number | null;
};

async function runDescriptor<T = any>(desc: D1QueryDescriptor): Promise<QueryResult<T>> {
  if (typeof window === 'undefined') {
    if (process.env.HOSTINGER_EXPORT === '1') {
      return {
        data: (desc.mode === 'single' || desc.mode === 'maybeSingle' ? null : []) as T,
        error: null,
        count: 0,
      };
    }
    const { executeD1Query } = await import('./d1-engine');
    return executeD1Query(desc) as Promise<QueryResult<T>>;
  }

  const res = await fetch('/api/db', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(desc),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      data: (desc.mode === 'single' || desc.mode === 'maybeSingle' ? null : []) as T,
      error: { message: json?.error?.message || json?.error || `Database HTTP ${res.status}` },
      count: 0,
    };
  }
  return json as QueryResult<T>;
}

class D1QueryBuilder<T = any[]> implements PromiseLike<QueryResult<T>> {
  private desc: D1QueryDescriptor;

  constructor(table: string) {
    this.desc = {
      table,
      action: 'select',
      select: '*',
      filters: [],
      orders: [],
      mode: 'many',
      returning: false,
    };
  }

  select(columns = '*', options?: { count?: 'exact'; head?: boolean }): D1QueryBuilder<any[]> {
    if (this.desc.action === 'insert' || this.desc.action === 'update' || this.desc.action === 'upsert') {
      this.desc.returning = true;
      this.desc.select = columns;
    } else {
      this.desc.action = 'select';
      this.desc.select = columns;
      if (options) this.desc.selectOptions = options;
    }
    return this as unknown as D1QueryBuilder<any[]>;
  }

  insert(payload: any): D1QueryBuilder<any[]> {
    this.desc.action = 'insert';
    this.desc.payload = payload;
    return this as unknown as D1QueryBuilder<any[]>;
  }

  update(payload: any): D1QueryBuilder<any[]> {
    this.desc.action = 'update';
    this.desc.payload = payload;
    return this as unknown as D1QueryBuilder<any[]>;
  }

  upsert(payload: any, options?: { onConflict?: string }): D1QueryBuilder<any[]> {
    this.desc.action = 'upsert';
    this.desc.payload = payload;
    if (options?.onConflict) this.desc.onConflict = options.onConflict;
    return this as unknown as D1QueryBuilder<any[]>;
  }

  delete(): D1QueryBuilder<any> {
    this.desc.action = 'delete';
    return this as unknown as D1QueryBuilder<any>;
  }

  eq(column: string, value: any): this {
    (this.desc.filters as FilterOp[]).push({ type: 'eq', column, value });
    return this;
  }

  neq(column: string, value: any): this {
    (this.desc.filters as FilterOp[]).push({ type: 'neq', column, value });
    return this;
  }

  in(column: string, value: any[]): this {
    (this.desc.filters as FilterOp[]).push({ type: 'in', column, value });
    return this;
  }

  ilike(column: string, value: string): this {
    (this.desc.filters as FilterOp[]).push({ type: 'ilike', column, value });
    return this;
  }

  contains(column: string, value: Record<string, any>): this {
    (this.desc.filters as FilterOp[]).push({ type: 'contains', column, value });
    return this;
  }

  or(expr: string): this {
    (this.desc.filters as FilterOp[]).push({ type: 'or', column: '', value: null, expr });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): this {
    (this.desc.orders as OrderSpec[]).push({
      column,
      ascending: options?.ascending !== false,
    });
    return this;
  }

  limit(count: number): this {
    this.desc.limit = count;
    return this;
  }

  single(): D1QueryBuilder<any> {
    this.desc.mode = 'single';
    return this as unknown as D1QueryBuilder<any>;
  }

  maybeSingle(): D1QueryBuilder<any> {
    this.desc.mode = 'maybeSingle';
    return this as unknown as D1QueryBuilder<any>;
  }

  then<TResult1 = QueryResult<T>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return runDescriptor<T>(this.desc).then(onfulfilled, onrejected);
  }
}

export function createD1SupabaseClient() {
  const noopChannel: any = {
    on: (..._args: any[]) => noopChannel,
    subscribe: (..._args: any[]) => noopChannel,
    unsubscribe: async () => 'ok',
  };

  return {
    from(table: string) {
      return new D1QueryBuilder<any[]>(table);
    },
    auth: {
      async getUser(_token?: string): Promise<{ data: { user: any }; error: any }> {
        return { data: { user: null }, error: null };
      },
      async getSession(): Promise<{ data: { session: any }; error: any }> {
        return { data: { session: null }, error: null };
      },
      async signOut(): Promise<{ error: any }> {
        return { error: null };
      },
    },
    channel(_name: string) {
      return noopChannel;
    },
    async removeChannel(_ch: any) {
      return 'ok';
    },
  };
}
