// Base44-compatible entity layer on top of Supabase.
// Every entity lives in public.records (entity, id, created_date, updated_date,
// created_by_id, created_by, data jsonb). Row-level security decides who sees what,
// exactly like the RLS rules the app had on Base44.
// This file is shared by the browser app and the Supabase Edge Functions.

const COLUMNS = new Set(['id', 'created_date', 'updated_date', 'created_by_id', 'created_by']);
const ARRAY_FIELDS = new Set(['image_ids', 'tags', 'accepted_answers', 'options', 'synonyms', 'region_stats']);
const PAGE = 1000;

const fieldRef = (key, asText = true) => (COLUMNS.has(key) ? key : `data${asText ? '->>' : '->'}${key}`);

export const flatten = (row) =>
  row
    ? {
        ...(row.data || {}),
        id: row.id,
        created_date: row.created_date,
        updated_date: row.updated_date,
        created_by_id: row.created_by_id,
        created_by: row.created_by,
      }
    : row;

const strip = (record) => {
  const data = { ...(record || {}) };
  for (const key of COLUMNS) delete data[key];
  return data;
};

const quote = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

function applyQuery(builder, query) {
  let q = builder;
  for (const [key, raw] of Object.entries(query || {})) {
    if (raw === undefined) continue;
    if (key === '$or' && Array.isArray(raw)) {
      const parts = raw.flatMap((clause) =>
        Object.entries(clause).map(([k, v]) => `${fieldRef(k)}.eq.${quote(v)}`),
      );
      if (parts.length) q = q.or(parts.join(','));
      continue;
    }
    const isOps = raw && typeof raw === 'object' && !Array.isArray(raw) && Object.keys(raw).some((k) => k.startsWith('$'));
    if (!isOps) {
      if (raw === null) q = q.is(fieldRef(key), null);
      else if (Array.isArray(raw)) q = q.filter(fieldRef(key, false), 'eq', JSON.stringify(raw));
      else q = q.eq(fieldRef(key), String(raw));
      continue;
    }
    for (const [op, value] of Object.entries(raw)) {
      if (op === '$in' || op === '$nin') {
        const values = (value || []).map(String);
        if (!values.length) {
          if (op === '$in') q = q.eq('id', '__none__');
          continue;
        }
        if (ARRAY_FIELDS.has(key)) {
          const parts = values.map((v) => `data->${key}.cs.${JSON.stringify([v]).replace(/,/g, '\\,')}`);
          q = op === '$in' ? q.or(parts.join(',')) : q.not(`data->${key}`, 'cs', JSON.stringify(values));
        } else if (op === '$in') q = q.in(fieldRef(key), values);
        else q = q.not(fieldRef(key), 'in', `(${values.map(quote).join(',')})`);
      } else if (op === '$ne') q = q.neq(fieldRef(key), String(value));
      else if (op === '$eq') q = q.eq(fieldRef(key), String(value));
      else if (['$gt', '$gte', '$lt', '$lte'].includes(op)) {
        const fn = op.slice(1);
        q = COLUMNS.has(key) ? q[fn](key, value) : q.filter(`data->${key}`, fn, JSON.stringify(value));
      } else if (op === '$exists') q = value ? q.not(fieldRef(key), 'is', null) : q.is(fieldRef(key), null);
    }
  }
  return q;
}

function applySort(builder, sort) {
  if (!sort) return builder.order('created_date', { ascending: false });
  const desc = sort.startsWith('-');
  const key = desc ? sort.slice(1) : sort;
  return builder.order(COLUMNS.has(key) ? key : `data->${key}`, { ascending: !desc, nullsFirst: false });
}

const fail = (error, status) => {
  const err = new Error(error?.message || 'Request failed');
  err.status = status || (error?.code === 'PGRST116' ? 404 : 400);
  err.data = error;
  throw err;
};

export function createEntityHandler(supabase, entity) {
  const table = () => supabase.from('records');

  async function fetchRows(query, { sort, limit = 50, skip = 0, fields } = {}) {
    const want = Math.max(0, Number(limit) || 50);
    const rows = [];
    let offset = Number(skip) || 0;
    while (rows.length < want + 1) {
      const size = Math.min(PAGE, want + 1 - rows.length);
      let q = table().select('*').eq('entity', entity);
      q = applySort(applyQuery(q, query), sort).range(offset, offset + size - 1);
      const { data, error } = await q;
      if (error) fail(error);
      rows.push(...data);
      if (data.length < size) break;
      offset += size;
    }
    const has_more = rows.length > want;
    let items = rows.slice(0, want).map(flatten);
    if (Array.isArray(fields) && fields.length) {
      items = items.map((item) => Object.fromEntries(['id', ...fields].map((f) => [f, item[f]])));
    }
    return { items, has_more };
  }

  return {
    async filter(query = {}, options = {}) {
      if (typeof options === 'string') options = { sort: options, limit: arguments[2] };
      return fetchRows(query, options);
    },
    async list(sort, limit = 1000) {
      if (sort && typeof sort === 'object') return (await fetchRows({}, sort)).items;
      return (await fetchRows({}, { sort, limit })).items;
    },
    async get(id) {
      const { data, error } = await table().select('*').eq('entity', entity).eq('id', id).maybeSingle();
      if (error) fail(error);
      if (!data) fail({ message: `${entity} not found` }, 404);
      return flatten(data);
    },
    async count(query = {}) {
      const { count, error } = await applyQuery(
        table().select('id', { count: 'exact', head: true }).eq('entity', entity),
        query,
      );
      if (error) fail(error);
      return count || 0;
    },
    async aggregate({ query = {}, groupBy } = {}) {
      const { items } = await fetchRows(query, { limit: 20000 });
      const counts = new Map();
      for (const item of items) {
        const value = item[groupBy] ?? null;
        counts.set(value, (counts.get(value) || 0) + 1);
      }
      return { rows: [...counts.entries()].map(([value, count]) => ({ [groupBy]: value, count })) };
    },
    async create(record) {
      const { data, error } = await table().insert({ entity, data: strip(record) }).select('*').single();
      if (error) fail(error);
      return flatten(data);
    },
    async bulkCreate(records) {
      if (!records?.length) return [];
      const out = [];
      for (let i = 0; i < records.length; i += 500) {
        const chunk = records.slice(i, i + 500).map((record) => ({ entity, data: strip(record) }));
        const { data, error } = await table().insert(chunk).select('*');
        if (error) fail(error);
        out.push(...data.map(flatten));
      }
      return out;
    },
    async update(id, patch) {
      const { data, error } = await supabase.rpc('record_update', { p_entity: entity, p_id: id, p_patch: strip(patch) });
      if (error) fail(error);
      if (!data?.length) fail({ message: `${entity} not found` }, 404);
      return flatten(data[0]);
    },
    async bulkUpdate(rows) {
      if (!rows?.length) return [];
      const payload = rows.map((row) => ({ ...strip(row), id: row.id }));
      const { data, error } = await supabase.rpc('records_bulk_update', { p_entity: entity, p_rows: payload });
      if (error) fail(error);
      return (data || []).map(flatten);
    },
    async delete(id) {
      const { error } = await table().delete().eq('entity', entity).eq('id', id);
      if (error) fail(error);
      return { success: true };
    },
    async deleteMany(query = {}) {
      const { error, count } = await applyQuery(
        table().delete({ count: 'exact' }).eq('entity', entity),
        query,
      );
      if (error) fail(error);
      return { deleted: count || 0 };
    },
    subscribe() {
      return () => {};
    },
  };
}

export function createEntities(supabase) {
  const cache = new Map();
  return new Proxy(
    {},
    {
      get(_, name) {
        if (typeof name !== 'string') return undefined;
        if (!cache.has(name)) cache.set(name, createEntityHandler(supabase, name));
        return cache.get(name);
      },
    },
  );
}
