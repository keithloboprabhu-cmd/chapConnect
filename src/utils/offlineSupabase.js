// Stand-in for the Supabase client when no credentials are configured, so the
// app runs locally without a backend.
//
// Tables that have no fallback of their own (the profile and the user's
// matches) are kept in localStorage, so onboarding and the dashboard work.
// Every other table answers the way a failed request would ({ data: null,
// error }), which sends crmStore / messageBoardStore / messageRelayStore down
// the localStorage paths they already have. Auth reports no session, so
// App.jsx builds a local guest.

const LOCAL_TABLES = ['user_profiles', 'student_matches'];
const OFFLINE_ERROR = { message: 'Supabase is not configured', code: 'OFFLINE' };
const storageKey = (table) => `cc_offline_${table}`;

function readTable(table) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(table)) || '[]');
  } catch {
    return [];
  }
}

function writeTable(table, rows) {
  try {
    localStorage.setItem(storageKey(table), JSON.stringify(rows));
  } catch (e) {
    console.error(`[offline] could not persist ${table}`, e);
  }
}

// Chainable query builder covering the PostgREST calls the app makes. Column
// lists and embedded joins in select() are ignored: whole rows come back.
function localQuery(table) {
  let action = 'select';
  let payload = null;
  let onConflict = null;
  let returnRows = false;
  let single = null; // null | 'single' | 'maybe'
  let orderBy = null;
  let limitTo = null;
  let rangeFrom = 0;
  const filters = [];

  const run = () => {
    let rows = readTable(table);
    const matches = (row) => filters.every((f) => f(row));
    let result;

    if (action === 'select') {
      result = rows.filter(matches);
    } else if (action === 'insert' || action === 'upsert') {
      const now = new Date().toISOString();
      result = [];
      for (const incoming of [].concat(payload)) {
        const key = onConflict || 'id';
        const idx = action === 'upsert' && incoming[key] != null ? rows.findIndex((r) => r[key] === incoming[key]) : -1;
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], ...incoming };
          result.push(rows[idx]);
        } else {
          const row = { id: crypto.randomUUID(), created_at: now, ...incoming };
          rows.push(row);
          result.push(row);
        }
      }
      writeTable(table, rows);
    } else if (action === 'update') {
      result = [];
      rows = rows.map((r) => {
        if (!matches(r)) return r;
        const next = { ...r, ...payload };
        result.push(next);
        return next;
      });
      writeTable(table, rows);
    } else if (action === 'delete') {
      result = rows.filter(matches);
      writeTable(table, rows.filter((r) => !matches(r)));
    }

    if (action !== 'select' && !returnRows) return { data: null, error: null };

    if (orderBy) {
      const { column, ascending } = orderBy;
      result = [...result].sort((a, b) => (a[column] > b[column] ? 1 : a[column] < b[column] ? -1 : 0) * (ascending ? 1 : -1));
    }
    if (rangeFrom || limitTo != null) result = result.slice(rangeFrom, limitTo == null ? undefined : rangeFrom + limitTo);

    if (single) {
      if (result.length === 1) return { data: result[0], error: null };
      if (single === 'maybe' && result.length === 0) return { data: null, error: null };
      return { data: null, error: { message: `Expected one row, got ${result.length}`, code: 'PGRST116' } };
    }
    return { data: result, error: null };
  };

  const builder = {
    select() { if (action !== 'select') returnRows = true; return builder; },
    insert(rows) { action = 'insert'; payload = rows; return builder; },
    upsert(rows, opts) { action = 'upsert'; payload = rows; onConflict = opts?.onConflict || null; return builder; },
    update(values) { action = 'update'; payload = values; return builder; },
    delete() { action = 'delete'; return builder; },
    eq(col, val) { filters.push((r) => r[col] === val); return builder; },
    neq(col, val) { filters.push((r) => r[col] !== val); return builder; },
    in(col, vals) { filters.push((r) => vals.includes(r[col])); return builder; },
    order(column, opts) { orderBy = { column, ascending: opts?.ascending !== false }; return builder; },
    limit(n) { limitTo = n; return builder; },
    range(from, to) { rangeFrom = from; limitTo = to - from + 1; return builder; },
    single() { single = 'single'; return builder; },
    maybeSingle() { single = 'maybe'; return builder; },
    then(resolve, reject) { return Promise.resolve().then(run).then(resolve, reject); },
  };
  return builder;
}

// Any chain on a table we don't mirror resolves to the offline error.
function failingQuery() {
  const result = Promise.resolve({ data: null, error: OFFLINE_ERROR, count: null, status: 0 });
  const builder = new Proxy({}, {
    get(_, prop) {
      if (prop === 'then' || prop === 'catch' || prop === 'finally') return result[prop].bind(result);
      return () => builder;
    },
  });
  return builder;
}

export const offlineClient = {
  from: (table) => (LOCAL_TABLES.includes(table) ? localQuery(table) : failingQuery()),
  rpc: () => failingQuery(),
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithOAuth: async () => ({ data: null, error: { message: 'Google sign-in needs Supabase credentials. Continue as a guest instead.' } }),
    signOut: async () => ({ error: null }),
  },
};
