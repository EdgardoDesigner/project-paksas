import { Pool } from "pg";

// Satu pool koneksi dipakai ulang lintas hot-reload di mode development.
const globalForPg = globalThis as unknown as { __sinbarPool?: Pool };

export const pool =
  globalForPg.__sinbarPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.__sinbarPool = pool;
}
