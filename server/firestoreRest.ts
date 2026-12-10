import { FIREBASE_CONFIG } from './config.ts';

export type FirestoreScalar = string | number | boolean | null;
export type FirestoreJSValue =
  | FirestoreScalar
  | FirestoreJSValue[]
  | { [key: string]: FirestoreJSValue };

interface RawFirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: RawFirestoreValue[] };
  mapValue?: { fields?: Record<string, RawFirestoreValue> };
}

interface RawFirestoreDocument {
  name?: string;
  fields?: Record<string, RawFirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export class FirestoreRestError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'FIRESTORE_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const BASE_DB_ROOT = `projects/${FIREBASE_CONFIG.projectId}/databases/${FIREBASE_CONFIG.firestoreDatabaseId || '(default)'}/documents`;
const BASE_URL = `https://firestore.googleapis.com/v1/${BASE_DB_ROOT}`;
const COMMIT_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/${FIREBASE_CONFIG.firestoreDatabaseId || '(default)'}/documents:commit`;
const QUERY_URL = `https://firestore.googleapis.com/v1/${BASE_DB_ROOT}:runQuery`;

export function buildDocName(collectionPath: string, docId: string): string {
  return `${BASE_DB_ROOT}/${collectionPath}/${docId}`;
}

export function extractDocId(fullName?: string): string {
  if (!fullName) return '';
  const idx = fullName.lastIndexOf('/');
  return idx >= 0 ? fullName.slice(idx + 1) : fullName;
}

export function encodeFirestoreValue(val: unknown): RawFirestoreValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { doubleValue: 0 };
    if (Number.isInteger(val) && Math.abs(val) <= Number.MAX_SAFE_INTEGER) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (val instanceof Date) {
    return { timestampValue: val.toISOString() };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.map((item) => encodeFirestoreValue(item)),
      },
    };
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (
      typeof obj.seconds === 'number' &&
      typeof obj.nanoseconds === 'number' &&
      Object.keys(obj).length <= 2
    ) {
      const ms = obj.seconds * 1000 + Math.floor(obj.nanoseconds / 1_000_000);
      return { timestampValue: new Date(ms).toISOString() };
    }
    const fields: Record<string, RawFirestoreValue> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export function encodeFirestoreFields(
  obj: Record<string, unknown>,
): Record<string, RawFirestoreValue> {
  const fields: Record<string, RawFirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}

export function decodeFirestoreValue(val?: RawFirestoreValue): unknown {
  if (!val) return null;
  if ('stringValue' in val) return val.stringValue ?? '';
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue ?? null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values ?? []).map((v) => decodeFirestoreValue(v));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue?.fields ?? {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

export function decodeDocument<T extends Record<string, unknown>>(
  doc: RawFirestoreDocument,
): T & { id: string } {
  const out: Record<string, unknown> = {
    id: extractDocId(doc.name),
  };
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out as T & { id: string };
}

function buildHeaders(bearerToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  return headers;
}

async function parseError(res: Response): Promise<FirestoreRestError> {
  let msg = `Firestore request failed (${res.status})`;
  let code = 'FIRESTORE_ERROR';
  try {
    const body = (await res.json()) as
      | { error?: { message?: string; status?: string } }
      | Array<{ error?: { message?: string; status?: string } }>;
    const errObj = Array.isArray(body) ? body[0]?.error : body.error;
    if (errObj?.message) msg = errObj.message;
    if (errObj?.status) code = errObj.status;
  } catch {
    // ignore json parse failure
  }
  return new FirestoreRestError(msg, res.status, code);
}

export async function getDocument<T extends Record<string, unknown>>(
  collectionPath: string,
  docId: string,
  bearerToken?: string,
): Promise<(T & { id: string }) | null> {
  const url = `${BASE_URL}/${encodeURIComponent(collectionPath)}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(bearerToken),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw await parseError(res);
  const raw = (await res.json()) as RawFirestoreDocument;
  return decodeDocument<T>(raw);
}

export async function listDocuments<T extends Record<string, unknown>>(
  collectionPath: string,
  bearerToken?: string,
  pageSize = 100,
): Promise<(T & { id: string })[]> {
  return runStructuredQuery<T>(
    {
      from: [{ collectionId: collectionPath }],
      limit: Math.min(Math.max(pageSize, 1), 300),
    },
    bearerToken,
  );
}

export async function runStructuredQuery<T extends Record<string, unknown>>(
  structuredQuery: Record<string, unknown>,
  bearerToken?: string,
): Promise<(T & { id: string })[]> {
  const res = await fetch(QUERY_URL, {
    method: 'POST',
    headers: buildHeaders(bearerToken),
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) throw await parseError(res);
  const rows = (await res.json()) as Array<{ document?: RawFirestoreDocument }>;
  const docs: (T & { id: string })[] = [];
  for (const row of rows) {
    if (row.document) {
      docs.push(decodeDocument<T>(row.document));
    }
  }
  return docs;
}

export interface CommitWriteInput {
  collection: string;
  docId: string;
  data?: Record<string, unknown>;
  serverTimestampFields?: string[];
  updateMask?: string[];
  existsPrecondition?: boolean;
  deleteDoc?: boolean;
}

export async function commitWrites(
  operations: CommitWriteInput[],
  bearerToken: string,
): Promise<void> {
  const writes = operations.map((op) => {
    const name = buildDocName(op.collection, op.docId);
    if (op.deleteDoc) {
      return {
        delete: name,
      };
    }

    const write: Record<string, unknown> = {
      update: {
        name,
        fields: encodeFirestoreFields(op.data ?? {}),
      },
    };

    if (op.updateMask && op.updateMask.length > 0) {
      write.updateMask = { fieldPaths: op.updateMask };
    }

    if (typeof op.existsPrecondition === 'boolean') {
      write.currentDocument = { exists: op.existsPrecondition };
    }

    if (op.serverTimestampFields && op.serverTimestampFields.length > 0) {
      write.updateTransforms = op.serverTimestampFields.map((fieldPath) => ({
        fieldPath,
        setToServerValue: 'REQUEST_TIME',
      }));
    }

    return write;
  });

  const res = await fetch(COMMIT_URL, {
    method: 'POST',
    headers: buildHeaders(bearerToken),
    body: JSON.stringify({ writes }),
  });

  if (!res.ok) {
    throw await parseError(res);
  }
}
