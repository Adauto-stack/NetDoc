import "dotenv/config";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL
  ?? process.env.SUPABASE_DB_URL
  ?? (process.env.SUPABASE_URL?.startsWith("postgres") ? process.env.SUPABASE_URL : undefined);

if (!connectionString) {
  throw new Error(
    "Configure DATABASE_URL (ou SUPABASE_DB_URL) com a URL PostgreSQL do Supabase.",
  );
}

const pool = new Pool({ connectionString });

export default pool;
