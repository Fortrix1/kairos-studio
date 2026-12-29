import { and, desc, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { clicks, contactRequests, InsertUser, leads, sessions, users } from "../drizzle/schema";
import { ENV } from './_core/env';

// The managed database closes a connection after about 340 seconds without
// traffic, and TCP keep-alive does not prevent it. Keep this pool when changing
// the file: it closes idle connections first, so a request after a quiet period
// does not pick up a connection the server already dropped.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

/**
 * Parse DATABASE_URL explicitly instead of passing it to mysql2 as `uri`.
 *
 * Why: mysql2's URI parser is fragile with TiDB Cloud URLs pasted from the
 * console — passwords containing `@`, `#`, `%`, `+` etc. break host/user
 * parsing, and TiDB Starter usernames must include the per-instance prefix
 * (`<prefix>.root`). Parsing here lets us:
 *  - decodeURIComponent the user/password (fixes special-char passwords),
 *  - accept a bare `root` user plus TIDB_USER_PREFIX on Render, or derive
 *    nothing and use the URL user as-is when it already has a dot,
 *  - always enable TLS for TiDB public endpoints (4000) unless disabled.
 */
function parseDatabaseUrl(raw: string): mysql.PoolOptions {
  const url = new URL(raw.trim());
  const database = decodeURIComponent(url.pathname.replace(/^\//, "")) || undefined;
  let user = decodeURIComponent(url.username || "root");
  const password = decodeURIComponent(url.password || "");
  const host = url.hostname;
  const port = url.port ? Number(url.port) : 3306;

  // TiDB Cloud Starter: username must be "<prefix>.root". If the pasted URL
  // only has "root", prepend TIDB_USER_PREFIX (Render env) when provided.
  const prefix = (process.env.TIDB_USER_PREFIX ?? "").trim();
  if (prefix && user === "root") user = `${prefix}.root`;
  else if (prefix && !user.includes(".")) user = `${prefix}.${user}`;

  const isTiDbPort = port === 4000;
  const tlsDisabled = process.env.DATABASE_TLS === "false";
  const urlHasSsl = url.searchParams.has("ssl");

  const opts: mysql.PoolOptions = {
    host,
    port,
    user,
    password: password || undefined,
    database,
    connectionLimit: 10,
    // mysql2 closes idle connections only when maxIdle is below connectionLimit.
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  };

  // TiDB public endpoints (port 4000) require TLS. Respect an explicit
  // ?ssl=... in the URL; otherwise enable TLSv1.2 for TiDB ports / hosts.
  if (!tlsDisabled && !urlHasSsl && (isTiDbPort || /\.tidbcloud\.com$/i.test(host) || /\.tidb\.com$/i.test(host))) {
    opts.ssl = { minVersion: "TLSv1.2" };
  } else if (!tlsDisabled && urlHasSsl) {
    try {
      const parsedSsl = JSON.parse(url.searchParams.get("ssl") ?? "{}");
      if (parsedSsl && typeof parsedSsl === "object") opts.ssl = parsedSsl;
    } catch {
      opts.ssl = { minVersion: "TLSv1.2" };
    }
  }

  return opts;
}

function createDb(uri: string) {
  const pool = mysql.createPool(parseDatabaseUrl(uri));

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

function getAffectedRows(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const affectedRows = (header as { affectedRows?: unknown } | null)?.affectedRows;
  return typeof affectedRows === "number" ? affectedRows : 0;
}

function isDuplicateEntryError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (candidate.code === "ER_DUP_ENTRY" || candidate.errno === 1062) return true;
    current = candidate.cause;
  }
  return false;
}

function safeDbErrorCode(error: unknown): string {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && /^[A-Z0-9_]{1,40}$/.test(candidate.code)) {
      return candidate.code;
    }
    if (typeof candidate.errno === "number" && Number.isInteger(candidate.errno)) {
      return `ERRNO_${candidate.errno}`;
    }
    current = candidate.cause;
  }
  return "UNKNOWN";
}

function buildUserWrite(user: InsertUser): {
  values: InsertUser;
  updateSet: Record<string, unknown>;
} {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const values: InsertUser = {
    openId: user.openId,
  };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod", "teamRole"] as const;
  type TextField = (typeof textFields)[number];

  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };

  textFields.forEach(assignNullable);

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = 'admin';
    updateSet.role = 'admin';
  }

  if (!values.lastSignedIn) {
    values.lastSignedIn = new Date();
  }

  if (Object.keys(updateSet).length === 0) {
    updateSet.lastSignedIn = new Date();
  }

  return { values, updateSet };
}

export async function upsertUser(user: InsertUser): Promise<void> {
  const { values, updateSet } = buildUserWrite(user);
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error(`[Database] Failed to upsert user (${safeDbErrorCode(error)})`);
    throw error;
  }
}

// First-time JWT/Preview sync: insert only when absent so a concurrent OAuth or
// first sync on another instance is never overwritten.
export async function createUserIfAbsent(
  user: InsertUser,
): Promise<{ inserted: boolean }> {
  const { values } = buildUserWrite(user);
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }
  try {
    await db.insert(users).values(values);
    return { inserted: true };
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      return { inserted: false };
    }
    console.error(`[Database] Failed to create user (${safeDbErrorCode(error)})`);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Conditional role update: called only when teamRole changes or 401 clears it,
// so unchanged refreshes never write DB or invalidate other instances' TTL.
// The existing unique openId bounds this update to at most one row.
export async function updateUserTeamRole(
  openId: string,
  expectedRole: string | null,
  teamRole: string | null,
  lastSignedIn: Date,
): Promise<{ updated: boolean }> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.update(users).set({ teamRole, lastSignedIn }).where(and(
    eq(users.openId, openId),
    expectedRole === null ? isNull(users.teamRole) : eq(users.teamRole, expectedRole),
  ));
  return { updated: getAffectedRows(result) === 1 };
}

// TODO: add feature queries here as your schema grows.

/** Record a silent product/service click for an anonymous session. */
export async function trackClick(input: {
  sessionId: string;
  demo: string;
  itemId: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db
    .insert(sessions)
    .values({ id: input.sessionId, demo: input.demo })
    .onDuplicateKeyUpdate({ set: { lastSeenAt: new Date() } });
  await db.insert(clicks).values({
    sessionId: input.sessionId,
    demo: input.demo,
    itemId: input.itemId,
  });
}

/** Distinct clicked item ids for a session, in first-click order. */
export async function getSessionClicks(sessionId: string): Promise<string[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ itemId: clicks.itemId })
    .from(clicks)
    .where(eq(clicks.sessionId, sessionId))
    .orderBy(clicks.createdAt);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    if (!seen.has(r.itemId)) {
      seen.add(r.itemId);
      out.push(r.itemId);
    }
  }
  return out;
}

export async function getSessionCreatedAt(sessionId: string): Promise<Date | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select({ createdAt: sessions.createdAt })
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);
  return rows[0]?.createdAt ?? null;
}

export async function insertLead(values: {
  sessionId: string;
  demo: string;
  name: string | null;
  email: string;
  primaryItemId: string | null;
  similarItemId: string | null;
  viewedItemIds: string[];
  respondedInSec: number | null;
  emails: { label: string; delay: string; subject: string; body: string }[];
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const [result] = await db.insert(leads).values(values);
  return { id: (result as { insertId?: number }).insertId ?? 0 };
}

export async function listLeads(limit = 25) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(leads).orderBy(desc(leads.createdAt)).limit(limit);
}

export async function countLeads() {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ id: leads.id }).from(leads);
  return rows.length;
}

export async function insertContactRequest(values: {
  name: string;
  email: string;
  businessType?: string | null;
  website?: string | null;
  message?: string | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const [result] = await db.insert(contactRequests).values({
    name: values.name,
    email: values.email,
    businessType: values.businessType ?? null,
    website: values.website ?? null,
    message: values.message ?? null,
  });
  return { id: (result as { insertId?: number }).insertId ?? 0 };
}
