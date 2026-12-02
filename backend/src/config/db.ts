import { Pool, PoolConfig } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Carga backend/.env (funciona tanto desde src/ con tsx como desde dist/ compilado).
// En Docker/Dokploy no hay .env: las variables llegan por el entorno del contenedor.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Configuración de conexión a PostgreSQL.
 *
 * Opción 1 (recomendada en producción): DATABASE_URL=postgresql://usuario:clave@host:5432/base
 * Opción 2: variables sueltas DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
 *
 * Si DATABASE_URL está definida, tiene prioridad y las DB_* se ignoran.
 * DB_SSL=true activa SSL (sin verificar certificado) para bases gestionadas externas.
 */
interface ResolvedDbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl: boolean;
  source: 'DATABASE_URL' | 'DB_*';
}

function resolveDbConfig(): ResolvedDbConfig {
  const ssl = String(process.env.DB_SSL || '').toLowerCase() === 'true';
  const rawUrl = String(process.env.DATABASE_URL || '').trim().replace(/^["']|["']$/g, '');

  if (rawUrl) {
    try {
      const url = new URL(rawUrl);
      return {
        host: url.hostname,
        port: parseInt(url.port || '5432', 10),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: decodeURIComponent(url.pathname.replace(/^\//, '')) || 'ingenia_undc',
        ssl: ssl || url.searchParams.get('sslmode') === 'require',
        source: 'DATABASE_URL',
      };
    } catch {
      console.error('[PostgreSQL] DATABASE_URL no es una URL válida; se usarán las variables DB_*.');
    }
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ingenia_undc',
    ssl,
    source: 'DB_*',
  };
}

const dbConfig = resolveDbConfig();

export const TARGET_DB_NAME = dbConfig.database;

function buildPoolConfig(database: string, overrides: Partial<PoolConfig> = {}): PoolConfig {
  return {
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    database,
    ssl: dbConfig.ssl ? { rejectUnauthorized: false } : undefined,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 4000,
    ...overrides,
  };
}

export let pool = new Pool(buildPoolConfig(TARGET_DB_NAME));

let isDbReady = false;
let lastDbError: string | null = null;

export const getDbStatus = () => isDbReady;
export const getLastDbError = () => lastDbError;
export const getActiveDbConfig = () => ({
  host: dbConfig.host,
  port: dbConfig.port,
  user: dbConfig.user,
  database: TARGET_DB_NAME,
  source: dbConfig.source,
  connectionString: `postgresql://${dbConfig.user}:****@${dbConfig.host}:${dbConfig.port}/${TARGET_DB_NAME}`,
});

/**
 * Crea la base de datos si no existe (requiere que el usuario tenga permiso CREATEDB).
 * En Dokploy la base ya la crea el servicio PostgreSQL, así que normalmente no se usa.
 */
async function createDatabaseIfMissing(): Promise<void> {
  const adminPool = new Pool(buildPoolConfig('postgres', { max: 1 }));
  try {
    const res = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [TARGET_DB_NAME]);
    if (res.rowCount === 0) {
      console.log(`[PostgreSQL] Creando base de datos "${TARGET_DB_NAME}"...`);
      await adminPool.query(`CREATE DATABASE "${TARGET_DB_NAME.replace(/"/g, '""')}"`);
      console.log(`[PostgreSQL] Base de datos "${TARGET_DB_NAME}" creada.`);
    }
  } finally {
    await adminPool.end().catch(() => {});
  }
}

function findInitSqlPath(): string | undefined {
  const candidates = [
    path.resolve(__dirname, '../../sql/init.sql'),
    path.resolve(process.cwd(), 'backend/sql/init.sql'),
    path.resolve(process.cwd(), 'sql/init.sql'),
  ];
  return candidates.find(p => fs.existsSync(p));
}

/**
 * Verifica la conexión, crea la BD si falta y aplica sql/init.sql + sql/migrations/*.sql
 * (scripts idempotentes). Si falla, el backend sigue en modo resiliente (sin BD).
 */
export async function ensureDatabaseInitialized(): Promise<boolean> {
  console.log(
    `[PostgreSQL] Conectando a ${dbConfig.host}:${dbConfig.port}/${TARGET_DB_NAME} ` +
      `como "${dbConfig.user}" (config: ${dbConfig.source})`
  );

  try {
    let client;
    try {
      client = await pool.connect();
    } catch (err: any) {
      // 3D000 = la base de datos no existe
      if (err?.code !== '3D000') throw err;
      await createDatabaseIfMissing();
      client = await pool.connect();
    }

    try {
      const sqlPath = findInitSqlPath();
      if (sqlPath) {
        await client.query(fs.readFileSync(sqlPath, 'utf-8'));
        console.log(`[PostgreSQL] Esquema relacional base verificado/aplicado en "${TARGET_DB_NAME}".`);

        const migrationsDir = path.join(path.dirname(sqlPath), 'migrations');
        if (fs.existsSync(migrationsDir)) {
          const migFiles = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
          for (const mf of migFiles) {
            await client.query(fs.readFileSync(path.join(migrationsDir, mf), 'utf-8'));
            console.log(`[PostgreSQL] Migración incremental "${mf}" aplicada en "${TARGET_DB_NAME}".`);
          }
        }
      } else {
        console.warn('[PostgreSQL] No se encontró init.sql en las rutas esperadas.');
      }

      isDbReady = true;
      lastDbError = null;
      return true;
    } finally {
      client.release();
    }
  } catch (error: any) {
    isDbReady = false;
    lastDbError = error?.message || String(error);
    console.warn(
      `[PostgreSQL Offline] No se pudo conectar a "${TARGET_DB_NAME}" en ${dbConfig.host}:${dbConfig.port} ` +
        `(${lastDbError}). Revise DATABASE_URL o DB_* en backend/.env. Modo resiliente activado.`
    );
    return false;
  }
}
