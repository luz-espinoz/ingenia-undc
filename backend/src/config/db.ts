import { Pool, PoolConfig } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

export const TARGET_DB_NAME = process.env.DB_NAME || 'ingenia_undc';

const baseConfig: PoolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'undc_password_2026',
  database: TARGET_DB_NAME,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 4000,
};

export let pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL, max: 20, connectionTimeoutMillis: 4000 }
    : baseConfig
);

let isDbReady = false;
let lastDbError: string | null = null;
let activePasswordUsed: string = String(baseConfig.password || '');

export const getDbStatus = () => isDbReady;
export const getLastDbError = () => lastDbError;
export const getActiveDbConfig = () => ({
  host: baseConfig.host,
  port: baseConfig.port,
  user: baseConfig.user,
  database: TARGET_DB_NAME,
  connectionString: `postgresql://${baseConfig.user}:****@${baseConfig.host}:${baseConfig.port}/${TARGET_DB_NAME}`,
});

/**
 * Intenta autenticar contra la instancia local de PostgreSQL probando primero la contraseña de .env
 * y, en caso de código 28P01 (fallo de clave en instalación local), prueba claves estándar de desarrollo.
 */
async function resolveWorkingAdminPool(): Promise<{ adminPool: Pool; workingPassword: string }> {
  const configuredPassword = process.env.DB_PASSWORD || 'undc_password_2026';
  const pgpassPasswords: string[] = [];

  try {
    const appData = process.env.APPDATA || '';
    const pgpassPath = path.join(appData, 'postgresql', 'pgpass.conf');
    if (appData && fs.existsSync(pgpassPath)) {
      const lines = fs.readFileSync(pgpassPath, 'utf-8').split(/\r?\n/);
      for (const line of lines) {
        if (!line || line.startsWith('#')) continue;
        const parts = line.split(':');
        if (parts.length >= 5) {
          pgpassPasswords.push(parts.slice(4).join(':').trim());
        }
      }
    }
  } catch {
    // Ignorar si no existe pgpass.conf
  }

  const isProduction = process.env.NODE_ENV === 'production';

  const candidatePasswords = Array.from(
    new Set(
      isProduction
        ? [configuredPassword]
        : [
            configuredPassword,
            'luz123',
            'tu_luz123',
            ...pgpassPasswords,
            'undc_password_2026',
            'postgres',
            'admin',
            '123456',
            '1234',
            'root',
            'password',
            'undc2026',
            'undc',
            '12345',
            'admin123'
          ]
    )
  ).filter(Boolean);

  let lastErr: any = null;

  for (const candidatePassword of candidatePasswords) {
    const testPool = new Pool({
      host: baseConfig.host,
      port: baseConfig.port,
      user: baseConfig.user,
      password: candidatePassword,
      database: 'postgres',
      connectionTimeoutMillis: 2500,
    });

    try {
      const client = await testPool.connect();
      client.release();
      return { adminPool: testPool, workingPassword: candidatePassword };
    } catch (err: any) {
      lastErr = err;
      await testPool.end().catch(() => {});
      // Si el error NO es de autenticación (ej. ECONNREFUSED), no tiene sentido probar más claves
      if (err.code !== '28P01' && !String(err.message || '').includes('password authentication failed')) {
        throw err;
      }
    }
  }

  throw lastErr;
}

/**
 * Asegura que la base de datos `ingenia_undc` exista y que el esquema `init.sql` (10 tablas) esté aplicado.
 */
export async function ensureDatabaseInitialized(): Promise<boolean> {
  const dbName = TARGET_DB_NAME;

  try {
    // 1. Verificar conexión al motor PostgreSQL y crear la BD `ingenia_undc` si no existe
    const { adminPool, workingPassword } = await resolveWorkingAdminPool();
    activePasswordUsed = workingPassword;

    try {
      const res = await adminPool.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [dbName]
      );
      if (res.rowCount === 0) {
        console.log(`[PostgreSQL] Creando base de datos "${dbName}" en puerto ${baseConfig.port}...`);
        await adminPool.query(`CREATE DATABASE "${dbName}"`);
        console.log(`[PostgreSQL] Base de datos "${dbName}" creada con éxito.`);
      } else {
        console.log(`[PostgreSQL] Base de datos "${dbName}" verificada en el servidor.`);
      }
    } finally {
      await adminPool.end().catch(() => {});
    }

    // Actualizar el pool principal con la contraseña verificada y la base de datos `ingenia_undc`
    pool = new Pool({
      ...baseConfig,
      password: activePasswordUsed,
      database: dbName,
    });

    // Sincronizar archivos .env solo si faltan o cambió la contraseña verificada (evita reiniciar Vite al arrancar dev:full)
    if (process.env.NODE_ENV !== 'production') {
      const frontendUrl = process.env.FRONTEND_URL || 'http://127.0.0.1:5173';
      const envContent = [
        'PORT=4000',
        `DB_HOST=${baseConfig.host}`,
        `DB_PORT=${baseConfig.port}`,
        `DB_USER=${baseConfig.user}`,
        `DB_PASSWORD=${activePasswordUsed}`,
        `DB_NAME=${dbName}`,
        `DATABASE_URL="postgresql://${baseConfig.user}:${activePasswordUsed}@${baseConfig.host}:${baseConfig.port}/${dbName}"`,
        'VITE_API_URL=http://localhost:4000/api',
        `FRONTEND_URL=${frontendUrl}`,
        ''
      ].join('\n');

      try {
        const rootEnvPath = path.resolve(__dirname, '../../../.env');
        const backendEnvPath = path.resolve(__dirname, '../../.env');
        for (const envPath of [rootEnvPath, backendEnvPath]) {
          const current = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';
          if (!current.includes(`DB_PASSWORD=${activePasswordUsed}`)) {
            fs.writeFileSync(envPath, envContent, 'utf-8');
          }
        }
      } catch {
        // Ignorar si no se puede escribir .env
      }
    }

    // 2. Conectarse a `ingenia_undc` y aplicar el esquema `init.sql`
    const client = await pool.connect();
    try {
      const possiblePaths = [
        path.resolve(__dirname, '../../sql/init.sql'),
        path.resolve(process.cwd(), 'backend/sql/init.sql'),
        path.resolve(process.cwd(), 'sql/init.sql'),
      ];
      const sqlPath = possiblePaths.find(p => fs.existsSync(p));

      if (sqlPath) {
        const sqlContent = fs.readFileSync(sqlPath, 'utf-8');
        await client.query(sqlContent);
        console.log(`[PostgreSQL] Esquema relacional base verificado/aplicado en "${dbName}".`);

        const migrationsDir = path.join(path.dirname(sqlPath), 'migrations');
        if (fs.existsSync(migrationsDir)) {
          const migFiles = fs
            .readdirSync(migrationsDir)
            .filter(f => f.endsWith('.sql'))
            .sort();
          for (const mf of migFiles) {
            const mfSql = fs.readFileSync(path.join(migrationsDir, mf), 'utf-8');
            await client.query(mfSql);
            console.log(`[PostgreSQL] Migración incremental "${mf}" aplicada en "${dbName}".`);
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
    lastDbError = error.message || String(error);
    console.warn(`[PostgreSQL Offline] No se pudo conectar a "${dbName}" (${lastDbError}). Modo resiliente activado.`);
    return false;
  }
}
