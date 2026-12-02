/**
 * Resolución centralizada de la URL base de la API REST.
 *
 * Prioridad:
 *  1. Override en runtime: globalThis.__GEDIPI_API_URL__
 *  2. Variable de build: VITE_API_URL (p. ej. "/api" o "https://api.midominio.edu.pe/api")
 *  3. En navegador: "/api" (mismo origen; Vite proxy en dev, Nginx proxy en producción)
 *  4. Fuera del navegador (tests en Node): "http://localhost:4000/api"
 */
function readViteApiUrl(): string {
  try {
    return String((import.meta as any).env?.VITE_API_URL || '').trim();
  } catch {
    return '';
  }
}

export function resolveBackendApiUrl(): string {
  const customOverride = (globalThis as any).__GEDIPI_API_URL__;
  if (typeof customOverride === 'string' && customOverride.trim()) {
    return customOverride.trim().replace(/\/+$/, '');
  }
  const envUrl = readViteApiUrl();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location) {
    return '/api';
  }
  return 'http://localhost:4000/api';
}

/** Convierte una ruta "/api/..." del backend en una URL usable según la base configurada. */
export function buildApiUrl(apiPath: string): string {
  const base = resolveBackendApiUrl();
  if (apiPath.startsWith('/api/')) return `${base}${apiPath.slice(4)}`;
  if (apiPath.startsWith('/')) return `${base}${apiPath}`;
  return `${base}/${apiPath}`;
}
