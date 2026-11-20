# AUDITORÍA TÉCNICA, FUNCIONAL Y DE SEGURIDAD DEL SISTEMA "INGENIA UNDC / GEDIPI"

> **Proyecto:** Plataforma de Gestión Digital de Investigación, Producción Intelectual y Ferias Tecnológicas (`INGENIA UNDC / GEDIPI`)  
> **Institución:** Universidad Nacional de Cañete (UNDC) — Vicepresidencia de Investigación / Facultad de Ingeniería / Unidad de Investigación  
> **Fecha de Auditoría:** 16 de noviembre de 2026  
> **Alcance:** Auditoría integral en modo **SOLO LECTURA** sobre Frontend (React 18 + TypeScript + Vite + Tailwind CSS), Backend (Node.js + Express + TypeScript) y Base de Datos PostgreSQL (`ingenia_undc`).  
> **Estado General:** **OPERATIVO EN ENTORNO LOCAL / PRE-PRODUCCIÓN** (`npm test`: 84/84 PASS | `npm run backend:verify`: 12/12 tablas OK | `npm run build`: 0 errores).

---

## 1. INVENTARIO Y STACK TECNOLÓGICO

### 1.1 Frontend (`package.json`)
Definido en [package.json](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/package.json):

| Categoría | Paquete / Tecnología | Versión Declarada | Propósito en el Sistema |
| :--- | :--- | :---: | :--- |
| **Lenguaje** | TypeScript | `^5.7.3` | Tipado estático estricto en modelos, servicios, vistas y etapas |
| **Librería UI** | React / React DOM | `^18.3.1` | SPA con `React.lazy`, `Suspense` y `startTransition` |
| **Empaquetador** | Vite + `@vitejs/plugin-react` | `^6.0.7` / `^4.3.4` | Bundling modular con `manualChunks` (`vite v6.4.5` observado en build) |
| **Estilos CSS** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.17` / `^10.4.20` / `^10.4.49` | Sistema de diseño institucional UNDC con `darkMode: 'class'` |
| **Utilidades CSS** | `clsx` + `tailwind-merge` | `^2.1.1` / `^2.6.0` | Composición segura de clases dinámicas |
| **Iconografía** | `lucide-react` | `^0.469.0` | Iconos vectoriales en dashboards, stepper, modales y formatos |
| **Tipados** | `@types/react` / `@types/react-dom` | `^18.3.18` / `^18.3.5` | Definiciones TypeScript para React 18 |

**Scripts declarados en Frontend:** `dev` (`vite`), `dev:full` (ejecución conjunta Frontend + Backend), `backend:verify`, `test` (`node tests/run-tests.js`), `build` (`tsc && vite build`).

### 1.2 Backend (`backend/package.json`)
Definido en [backend/package.json](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/package.json):

| Categoría | Paquete / Tecnología | Versión Declarada | Propósito en el Sistema |
| :--- | :--- | :---: | :--- |
| **Runtime / Lenguaje** | Node.js + TypeScript | `^22.10.7` (`@types/node`) / `^5.7.3` | Servidor API REST tipado |
| **Framework HTTP** | Express + `@types/express` | `^4.21.2` / `^4.17.21` | Enrutamiento REST, middleware CORS, JSON (`25mb`) y subida de archivos |
| **Driver PostgreSQL** | `pg` + `@types/pg` | `^8.13.1` / `^8.11.11` | Pool de conexiones y consultas parametrizadas a `ingenia_undc` |
| **Seguridad / CORS** | `cors` + `crypto` nativo (Node.js) | `^2.8.5` | Control de orígenes CORS, hash `scrypt` y firma HMAC-SHA256 |
| **Configuración** | `dotenv` | `^16.4.7` | Carga de variables de entorno desde `.env` |
| **Ejecución TS** | `tsx` | `^4.19.2` | Watch mode (`dev`) y scripts de diagnóstico (`verify-db`) |

### 1.3 Variables de Entorno y Estado de PostgreSQL (`ingenia_undc`)
Según las plantillas [.env.example](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/.env.example) y [backend/.env.example](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/.env.example):

| Variable | Uso / Valor de Referencia | Observación de Auditoría |
| :--- | :--- | :--- |
| `PORT` | `4000` | Puerto de escucha del servidor Express |
| `DB_HOST` / `DB_PORT` | `localhost` / `5432` | Instancia PostgreSQL local |
| `DB_USER` / `DB_PASSWORD` | `postgres` / *(oculto por seguridad)* | Credenciales de conexión al motor |
| `DB_NAME` | `ingenia_undc` | Nombre obligatorio de la base de datos |
| `DATABASE_URL` | `postgresql://<user>:<pass>@localhost:5432/ingenia_undc` | Cadena de conexión unificada |
| `VITE_API_URL` | `http://localhost:4000/api` | URL base consumida por el cliente React |
| `FRONTEND_URL` | `http://localhost:3000` | Origen permitido por la política CORS |
| `JWT_SECRET` / `STRICT_AUTH` | *(Opcional en `.env` actual)* | Usados en [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L23-L140); ver Hallazgos de Seguridad |

**Estado vivo de PostgreSQL verificado (`npm run backend:verify`):**
- **Motor:** `PostgreSQL 17.11 on x86_64-windows`
- **Base de datos:** `ingenia_undc` (puerto `5432`, usuario `postgres`)
- **Tablas encontradas:** `12 / 12` esperadas (`missingTables: []`)
- **Prueba CRUD en vivo:** Inserción, lectura, actualización y eliminación en `resoluciones_firmadas_decanato` ejecutadas con éxito (`OK`).

---

## 2. ARQUITECTURA Y MAPA DE MÓDULOS

### 2.1 Patrón Arquitectónico
El sistema implementa una **Arquitectura Híbrida Optimista (Local-First Cache + REST API + Persistencia Dual PostgreSQL)** con sincronización **Delta `O(1)`**:
1. **Capa de Presentación (SPA React 18):** Carga diferida por módulos (`React.lazy` + `Suspense`) y transiciones concurrentes (`startTransition`) en [src/App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx).
2. **Capa de Estado y Reglas de Negocio (`DBService`):** Singleton en [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) que mantiene las 9 colecciones en memoria/`localStorage` para respuesta inmediata (`0 ms`) mientras calcula *diffs* O(1) por entidad (`PATCH /api/sync/:collection/:id`) y sincroniza en segundo plano contra Express. Si el backend no está disponible, opera en modo local resiliente.
3. **Capa API REST (Express):** Expuesta en [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts), con autenticación HMAC-SHA256 + `scrypt`, almacenamiento de archivos físicos en disco (`backend/uploads/`) y auditoría criptográfica SHA-256 en la tabla `bitacora_auditoria_oti`.
4. **Capa de Datos (PostgreSQL `ingenia_undc`):** Esquema relacional híbrido con columnas tipadas (`PK`, `FK`, `CHECK`, `UNIQUE`) combinadas con columnas `JSONB` (`datos_adicionales`) para reconstruir íntegramente el estado del frontend sin pérdida de atributos dinámicos.

### 2.2 Diagrama de Arquitectura

```mermaid
graph TD
    subgraph "Cliente Frontend (Vite + React 18 :3000)"
        UI["Vistas, Dashboards de 12 Roles y Modales (React.lazy + Suspense)"]
        SIM["Motor Similitud RCO 503-2025 (src/utils/similitud.ts)"]
        DBSVC["DBService Singleton (src/services/db.ts) + localStorage"]
        UI -->|"startTransition + acciones"| DBSVC
        UI -->|"Análisis heurístico"| SIM
    end

    subgraph "Servidor Backend (Node.js + Express :4000)"
        MW["Middleware CORS + JSON 25MB + verifyMutationAuthMiddleware"]
        AUTH["POST /api/auth/login (scrypt + JWT HMAC-SHA256)"]
        SYNC["Delta Sync PATCH /api/sync/:col/:id & POST /api/sync/:col"]
        FILES["POST /api/files/upload & GET /api/files/:filename"]
        HEALTH["GET /api/health & GET /api/health/db"]
        FS["Almacenamiento Físico (backend/uploads/)"]
        MW --> AUTH
        MW --> SYNC
        MW --> FILES
        MW --> HEALTH
        FILES -->|"Escritura / Lectura en disco"| FS
    end

    subgraph "Base de Datos PostgreSQL 17.11 (:5432)"
        PG[("ingenia_undc (12 Tablas Relacionales + JSONB)")]
        OTI["bitacora_auditoria_oti (SHA-256)"]
    end

    DBSVC -->|"Bootstrap GET /api/state"| MW
    DBSVC -->|"Login / Delta PATCH / Upload"| MW
    AUTH -->|"Consulta usuarios + scrypt"| PG
    SYNC -->|"Upsert/Delete transaccional"| PG
    FILES -->|"Registro SHA-256"| OTI
    SYNC -->|"Auditoría automática"| OTI
    HEALTH -->|"SELECT + CRUD test"| PG
```

### 2.3 Mapa de Directorios y Responsabilidad de Archivos

| Ruta / Módulo | Responsabilidad Exacta |
| :--- | :--- |
| [src/main.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/main.tsx) | Punto de entrada React; monta `<App />` protegido por `<ErrorBoundary>`. |
| [src/App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx) | Enrutador principal de vistas/etapas, guard RBAC `canAccessView` (12 roles), carga `React.lazy`, límites `<Suspense>` y wrappers `startTransition`. |
| [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) | Motor de persistencia híbrida (`localStorage` + PostgreSQL), detección de cambios Delta `O(1)`, autenticación cliente/JWT y lógica normativa (Etapas 1–7, FINFO, Art. 7, Art. 25, Art. 42, Anexo 9). |
| [src/utils/similitud.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/utils/similitud.ts) | Filtro normativo RCO N° 503-2025 (`aplicarExclusionesNormativasRCO503`) y cálculo de similitud contra repositorio histórico. |
| `src/components/layout/` | [Header.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Header.tsx) (perfil, cambio de rol demo, toggle Dark Mode), `Sidebar.tsx`, `Stepper.tsx`, `ToastContainer.tsx`. |
| `src/components/dashboards/` | Dashboards especializados por rol: `TesistaDashboard`, `UnidadInvestigacionDashboard`, `LogisticaDashboard`, `JuradoDashboard`, `DecanatoDashboard`, `AsesorDashboard`, `ComiteInvestigacionDashboard`, `MesaPartesDashboard`, `BibliotecaDashboard`. |
| `src/components/views/` | `LoginView`, `AuditoriaProcesosView`, `ProcesoFinfoView`, `ProcesoTitulacionView`. |
| `src/components/etapa1` – `etapa7` / `finfo` | Paneles por etapa del flujo UNDC (p. ej. `SolicitudAsesorSTDForm`, `SubidaProyectoTesistaPanel`, `SubidaInformeFinalPanel`, `ConstanciaEntregaFinalPanel`). |
| `src/components/analytics/` & `modals/` | `AnalyticsCharts.tsx` (gráficos ejecutivos) y `DocumentViewerModal.tsx` (visor e impresión de formatos oficiales). |
| [tailwind.config.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tailwind.config.js) / [src/index.css](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/index.css) | Configuración `darkMode: 'class'`, paleta institucional UNDC y reglas `@media print` / `.printable-document-container`. |
| [vite.config.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/vite.config.ts) | Puerto `3000`, `chunkSizeWarningLimit: 600` y fragmentación `manualChunks`. |
| [init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/init.sql) & [backend/sql/init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql) | DDL completo de las 12 tablas PostgreSQL e índices institucionales. |
| [backend/src/config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts) | Pool `pg` (`max: 20`), creación automática idempotente de `ingenia_undc` y ejecución de `init.sql`. |
| [backend/src/seed.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/seed.ts) | Poblado inicial transaccional con hashes `scrypt` para cuentas semilla y sanitización de `datos_adicionales`. |
| [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts) | Servidor Express completo: autenticación, diagnóstico BD, endpoints REST, Delta Sync y gestión física de archivos. |
| [backend/src/verify-db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/verify-db.ts) | Script CLI de verificación integral (`npm run backend:verify`). |
| [tests/run-tests.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tests/run-tests.js) | Suite automatizada de 84 pruebas distribuidas en 11 suites funcionales y normativas. |

---

## 3. FLUJO DEL SISTEMA END-TO-END

### 3.1 Bootstrap e Hidratación desde PostgreSQL
Al arrancar el cliente (`DBService`), la aplicación carga instantáneamente el caché desde `localStorage` y dispara en segundo plano la consulta `GET /api/state` hacia Express:
- El backend consulta en paralelo (`Promise.all`) las tablas principales de `ingenia_undc`, **sanitizando** la colección `usuarios` mediante `sanitizeUserRecord()` ([backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L124-L128)) para remover `passwordHash` antes de enviarla al navegador.
- Cada cambio posterior de estado en el frontend ejecuta `syncKeyToPostgres()`, que compara hashes/snapshots previos para identificar únicamente registros insertados, modificados o eliminados (`O(1)` delta) y enviarlos vía `PATCH /api/sync/:collection/:id`.

```mermaid
sequenceDiagram
    autonumber
    participant U as Usuario (React 18 UI)
    participant DB as DBService (src/services/db.ts)
    participant LS as localStorage Cache
    participant API as Express API (:4000)
    participant PG as PostgreSQL (ingenia_undc)

    U->>DB: Carga inicial de App.tsx
    DB->>LS: Lectura inmediata de caché local
    LS-->>U: Render instantáneo (0 ms)
    DB->>API: GET /api/state
    API->>PG: SELECT paralelo de 9 colecciones
    PG-->>API: Filas JSONB
    API->>API: sanitizeUserRecord() (oculta passwordHash)
    API-->>DB: JSON hidratado de ingenia_undc
    DB->>LS: Actualiza caché local y notifica suscriptores

    U->>DB: Mutación (p. ej. aprobar expediente)
    DB->>LS: Persiste estado optimista
    DB->>DB: Detección Delta (diff por ID)
    DB->>API: PATCH /api/sync/:collection/:id (Bearer Token)
    API->>API: verifyMutationAuthMiddleware()
    API->>PG: UPSERT en tabla + INSERT bitacora_auditoria_oti (SHA-256)
    PG-->>API: 200 OK
    API-->>DB: Confirmación { ok: true, mode }
```

### 3.2 Autenticación y RBAC para los 12 Roles
1. **Validación Backend (`POST /api/auth/login`):** Implementada en [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L473-L575). Verifica credenciales contra la tabla `usuarios` usando `verifyPasswordScrypt()` (`crypto.scryptSync` + `crypto.timingSafeEqual`, con fallback retrocompatible temporal para contraseñas semilla) y emite un token JWT firmado con **HMAC-SHA256** (expiración 12 horas) mediante `signAuthToken()`.
2. **Guard de Vistas (`canAccessView`):** En [src/App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L92-L108), controla el acceso de los **12 roles** (`TESISTA`, `ASESOR`, `COMITE_INVESTIGACION`, `UNIDAD_INVESTIGACION`, `DECANATO`, `JURADO`, `MESA_PARTES`, `BIBLIOTECA`, `VICERRECTORADO`, `LOGISTICA`, `ADMIN_TI`, `ADMIN_GEDIPI`) hacia vistas sensibles como `auditoria` (`ADMIN_TI`, `ADMIN_GEDIPI`, `UNIDAD_INVESTIGACION`, `VICERRECTORADO`), `finfo` (`LOGISTICA`, `ADMIN_GEDIPI`, `UNIDAD_INVESTIGACION`, `VICERRECTORADO`, `TESISTA`) o `formatos`.

### 3.3 Proceso 1: Titulación por Tesis (7 Etapas / 10 Pasos) y Reglas Normativas UNDC
El flujo central de expedientes articula las 7 etapas normativas (`etapa1` a `etapa7`) reflejadas en [ProcesoTitulacionView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/views/ProcesoTitulacionView.tsx) y gobernadas por `DBService`:
- **Etapa 1 — Designación de Asesor (RCU N° 068-2026):**
  - Validación de cupo máximo por asesor (**máximo 3 proyectos simultáneos**) mediante `validarCupoAsesorUNDC()` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3366-L3400)).
  - Soporte de **Asesor Externo** (`registrarAsesorExternoEtapa1()`, [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3406-L3418)) con vínculo institucional registrado.
- **Etapa 2 y 3 — Proyecto de Tesis, Control de Similitud (RCO N° 503-2025) y Revisión:**
  - Declaración jurada de uso ético de Inteligencia Artificial (Ley N° 31814) con `registrarDeclaracionUsoIA()` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3424-L3440)).
  - Motor de exclusiones normativas en `aplicarExclusionesNormativasRCO503()` ([src/utils/similitud.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/utils/similitud.ts#L32-L84)): excluye citas textuales con comillas, bibliografía/referencias y coincidencias menores a 10 palabras antes de computar la similitud en `calcularSimilitudPropuesta()`.
- **Etapa 4 y 5 — Designación de Jurado (Art. 42) e Informe Final (Art. 25):**
  - `proponerTernaComite()` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1721-L1824)) valida conformación de terna y previene conflicto de interés respecto al asesor.
  - **Inhibición y reemplazo por accesitario:** `declararInhibicionJuradoTitular()` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3447-L3526)).
  - **Control SLA de 15 días hábiles:** `verificarYAlertarVencimientoSLAJurado15Dias()` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3533-L3592)) detecta vencimientos y genera memorando de demérito/alerta al jurado.
- **Etapa 6 y 7 — Sustentación, Resolución Decanal y Cierre (Anexo 9):**
  - Generación de resoluciones en `resoluciones_firmadas_decanato` y verificación de **Constancia de No Adeudo (Anexo 9)** con las **6 firmas de dependencias** mediante `getAnexo9NoAdeudo()` y `actualizarFirmaDependenciaAnexo9()` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3597-L3712)).

### 3.4 Proceso 2: Feria Tecnológica FINFO + CEPLAN + SIAF-SP
El flujo de logística y presupuesto investigativo (`ProcesoFinfoView.tsx` y `LogisticaDashboard.tsx`) gestiona en `ferias_finfo_logistica` las convocatorias FINFO, vinculación con metas operativas **CEPLAN** y ejecución de requerimientos/certificaciones presupuestales **SIAF-SP**.

```mermaid
sequenceDiagram
    autonumber
    participant T as Tesista
    participant AS as Asesor (Cupo <= 3)
    participant UI as Unidad Inv. / Comité
    participant J as Jurado Evaluador (SLA 15d)
    participant DEC as Decanato
    participant DEP as 6 Dependencias (Anexo 9)

    T->>AS: Etapa 1: Solicita Asesor (STD + RCU 068-2026)
    AS-->>UI: Acepta asesoría (valida cupo <= 3)
    T->>UI: Etapa 2-3: Sube Proyecto + Decl. IA (Ley 31814)
    UI->>UI: Aplica exclusiones RCO 503-2025 (Anexo 2)
    UI->>J: Etapa 4: Propone Terna Art. 42 + Resolución
    DEC-->>J: Emite Resolución de Jurado
    J->>J: Etapa 5: Evalúa Informe (SLA 15d / Inhibición Art. 25)
    J->>DEC: Etapa 6: Acta de Sustentación aprobada
    DEP->>T: Etapa 7: Firma 6 dependencias Anexo 9 + Repositorio Biblioteca
```

---

## 4. AUDITORÍA DE BASE DE DATOS (`ingenia_undc`) Y ENDPOINTS API

### 4.1 Modelo Entidad-Relación y Tablas PostgreSQL (`init.sql`)
El esquema definido en [init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/init.sql) activa `pgcrypto` y define **12 tablas** con claves foráneas y columnas `datos_adicionales JSONB`:

| # | Tabla PostgreSQL | PK | Relaciones / Restricciones Clave | Filas Verificadas (`verify-db`) |
| :-: | :--- | :--- | :--- | :---: |
| 1 | `usuarios` | `id` | `UNIQUE(email)`, `CHECK(estado IN ('ACTIVO','INACTIVO'))`, `rol` | `18` |
| 2 | `solicitudes_usuario_gedipi` | `id` | `CHECK(estado IN ('PENDIENTE','APROBADA','RECHAZADA'))` | `2` |
| 3 | `expedientes_titulacion` | `id` | `FK asesor_id -> usuarios(id)` (`ON DELETE SET NULL`), `etapa_actual (1..7)`, `UNIQUE(codigo)` | `4` |
| 4 | `jurados_asignados` | `id` | `FK expediente_id -> expedientes_titulacion(id)` (`ON DELETE CASCADE`) | `3` |
| 5 | `informes_parciales` | `id` | `FK expediente_id -> expedientes_titulacion(id)` (`ON DELETE CASCADE`) | `9` |
| 6 | `sustentaciones_y_cierre` | `id` | `FK expediente_id -> expedientes_titulacion(id)` (`ON DELETE CASCADE`) | `2` |
| 7 | `tramites_std_notificaciones` | `id` | `FK usuario_destino_id -> usuarios(id)`, `FK expediente_id -> expedientes_titulacion(id)` | `6` |
| 8 | `ferias_finfo_logistica` | `id` | Gestión FINFO, CEPLAN y SIAF-SP | `1` |
| 9 | `resoluciones_firmadas_decanato` | `paso_id` | Resoluciones emitidas por Decanato con hash de firma | `0` |
| 10 | `bitacora_auditoria_oti` | `id` | Registro inmutable de acciones con hash SHA-256 (`hash_sha256`) | `16` |
| 11 | `catalogo_docentes_undc` | `id` | Catálogo oficial de docentes e investigadores UNDC | `6` |
| 12 | `repositorio_tesis_historicas` | `id` | Corpus histórico local para cálculo de similitud RCO 503-2025 | `4` |

```mermaid
erDiagram
    usuarios ||--o{ expedientes_titulacion : "asesora (asesor_id)"
    usuarios ||--o{ tramites_std_notificaciones : "recibe (usuario_destino_id)"
    expedientes_titulacion ||--o{ jurados_asignados : "tiene (expediente_id)"
    expedientes_titulacion ||--o{ informes_parciales : "registra (expediente_id)"
    expedientes_titulacion ||--o{ sustentaciones_y_cierre : "cierra (expediente_id)"
    expedientes_titulacion ||--o{ tramites_std_notificaciones : "genera (expediente_id)"

    usuarios {
        varchar id PK
        varchar email UK
        varchar rol
        varchar estado
        varchar password_hash
        jsonb datos_adicionales
    }
    expedientes_titulacion {
        varchar id PK
        varchar codigo UK
        varchar asesor_id FK
        int etapa_actual
        varchar estado
        jsonb datos_adicionales
    }
    jurados_asignados {
        varchar id PK
        varchar expediente_id FK
        varchar rol_jurado
        jsonb datos_adicionales
    }
    informes_parciales {
        varchar id PK
        varchar expediente_id FK
        varchar estado
        jsonb datos_adicionales
    }
    sustentaciones_y_cierre {
        varchar id PK
        varchar expediente_id FK
        jsonb datos_adicionales
    }
    tramites_std_notificaciones {
        varchar id PK
        varchar usuario_destino_id FK
        varchar expediente_id FK
        jsonb datos_adicionales
    }
    solicitudes_usuario_gedipi {
        varchar id PK
        varchar estado
        jsonb datos_adicionales
    }
    ferias_finfo_logistica {
        varchar id PK
        jsonb datos_adicionales
    }
    resoluciones_firmadas_decanato {
        varchar paso_id PK
        varchar numero_resolucion
        varchar firmante
        jsonb datos_adicionales
    }
    bitacora_auditoria_oti {
        varchar id PK
        varchar coleccion
        varchar hash_sha256
        timestamp created_at
    }
    catalogo_docentes_undc {
        varchar id PK
        jsonb datos_adicionales
    }
    repositorio_tesis_historicas {
        varchar id PK
        jsonb datos_adicionales
    }
```

### 4.2 Catálogo Completo de Endpoints REST (`backend/src/server.ts`)

| Método | Ruta | Middleware Auth | Propósito y Comportamiento Observado | Ubicación |
| :---: | :--- | :---: | :--- | :--- |
| `GET` | `/api/health` | Público | Verifica conexión rápida a `ingenia_undc` y hora del servidor | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L369-L393) |
| `GET` | `/api/health/db` | Público | Ejecuta 4 pruebas diagnósticas reales (conexión, 12 tablas, CRUD y estado frontend) | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L396-L399) |
| `GET` | `/api/state` | Público | Hidrata las 9 colecciones desde PostgreSQL sanitizando `usuarios` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L402-L470) |
| `POST` | `/api/auth/login` | Público | Valida credenciales (`scrypt` + fallback semilla) y emite JWT HMAC-SHA256 | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L473-L575) |
| `PATCH` | `/api/sync/:collection/:id` | `verifyMutationAuthMiddleware` | Sincronización Delta `O(1)`: Upsert o Delete de un único registro + bitácora OTI | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L860-L907) |
| `POST` | `/api/sync/:collection` | `verifyMutationAuthMiddleware` | Reemplazo batch transaccional de una colección completa | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L910-L960) |
| `POST` | `/api/reset` | `verifyMutationAuthMiddleware` | Restaura semillas iniciales en PostgreSQL | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L963-L975) |
| `POST` | `/api/files/upload` | `verifyMutationAuthMiddleware` | Guarda archivo en `backend/uploads/` (con `contentBase64` o stub `%PDF-1.4`) y registra SHA-256 en OTI | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L978-L1036) |
| `GET` | `/api/files/:filename` | Público | Descarga segura desde `backend/uploads/` sanitizando `path.basename` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1038-L1056) |
| `GET` | `/api/expedientes` | Público | Lista expedientes ordenados por fecha de creación | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1059-L1066) |
| `POST` | `/api/expedientes` | Público *(Sin middleware)* | Crea o inserta un expediente individual en `expedientes_titulacion` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1068-L1089) |
| `GET` | `/api/finfo` | Público | Consulta registros de ferias y logística `ferias_finfo_logistica` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1091-L1098) |
| `GET` | `/api/std` | Público | Consulta trámites y notificaciones `tramites_std_notificaciones` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1100-L1107) |
| `GET` | `/api/auditoria-oti` | Público | Consulta eventos de `bitacora_auditoria_oti` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1109-L1116) |
| `GET` | `/api/docentes` | Público | Consulta `catalogo_docentes_undc` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1118-L1125) |
| `GET` | `/api/repositorio-tesis` | Público | Consulta `repositorio_tesis_historicas` | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1127-L1134) |

---

## 5. AUDITORÍA DE SEGURIDAD, RENDIMIENTO Y ESTABILIDAD UI

### 5.1 Controles Positivos Implementados
- **Criptografía de Contraseñas y Tokens:** Uso de `crypto.scryptSync` + comparación en tiempo constante `crypto.timingSafeEqual` ([backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L35-L74)) y emisión de JWT HMAC-SHA256 (`signAuthToken` / `verifyAuthToken`, líneas 84–122).
- **Sanitización de Colección de Usuarios:** `GET /api/state` filtra campos sensibles mediante `sanitizeUserRecord()`, evitando exposición de `passwordHash`.
- **Prevención de SQL Injection y Path Traversal:** Todas las consultas PostgreSQL usan marcadores parametrizados (`$1`, `$2`, ...); la descarga de archivos en `/api/files/:filename` sanea el nombre con `path.basename` + whitelist regex (`[^a-zA-Z0-9._-]`).
- **Trazabilidad OTI SHA-256:** Las operaciones sincronizadas generan huellas SHA-256 en `bitacora_auditoria_oti` y cabeceras `X-GEDIPI-Security-Audit: SHA256-OTI-Active`.
- **Rendimiento Frontend/Sync:** Sincronización Delta `O(1)` (`PATCH /api/sync/:collection/:id`), división de chunks en [vite.config.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/vite.config.ts) y `React.lazy` por módulo.
- **Estabilidad React 18 (`startTransition` + `Suspense`):** Todas las transiciones de vista, cambio de rol, login, selección de expediente y apertura de modales en [src/App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L148-L262) están envueltas en `startTransition`, eliminando el error *"A component suspended while responding to synchronous input"*, respaldado por límites `<Suspense>` dedicados (líneas 514–713).
- **Modo Oscuro e Impresión Institucional:** Configuración `darkMode: 'class'` en [tailwind.config.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tailwind.config.js) con bloqueo explícito de hoja blanca (`#ffffff` / `#0f172a`) en `.printable-document-container` y `@media print` en [src/index.css](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/index.css).

### 5.2 Matriz de Hallazgos Remanentes por Severidad

| ID | Severidad | Hallazgo Técnico | Evidencia Exacta | Impacto |
| :-: | :---: | :--- | :--- | :--- |
| **SEC-01** | **ALTA** | `verifyMutationAuthMiddleware` opera en modo permisivo (`Institutional-Session`) y solo rechaza peticiones sin token cuando `STRICT_AUTH === 'true'`; además `POST /api/expedientes` y los `GET` sensibles (`/api/state`, `/api/auditoria-oti`, `/api/files/:filename`) no exigen JWT. | [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L130-L152), [L402](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L402), [L1038](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1038), [L1068](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1068), [L1109](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1109) | Permite mutaciones o lectura de expedientes/auditoría sin token si no se activa `STRICT_AUTH=true`. |
| **SEC-02** | **ALTA** | Secreto `JWT_SECRET` tiene un valor por defecto codificado en fuente (`'undc-gedipi-institutional-hmac-secret-2026'`) si no se define en `.env`. | [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L23) | Riesgo de falsificación de tokens HMAC si se despliega sin variable `JWT_SECRET` propia. |
| **SEC-03** | **ALTA** | Contraseñas semilla en texto plano (`['undc.2026', 'undc2026', '123456']`) aceptadas como fallback tanto en cliente (`loginByCredentials`) como en servidor (`verifyPasswordScrypt`), sumado al selector rápido de cambio de rol en UI sin re-autenticación. | [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L368), [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L63-L66) | Útil para demostración académica, pero inaceptable para un entorno de producción real. |
| **MED-01** | **MEDIA** | La subida real en `POST /api/files/upload` soporta bytes (`contentBase64`), pero varios paneles frontend invocan `subirArchivoRealServidor({ filename, expedienteId, categoria })` sin leer el binario con `FileReader`, generando un archivo stub `%PDF-1.4` en `backend/uploads/`. Asimismo, JSON base64 (`25mb`) es menos eficiente que `multipart/form-data`. | [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L978-L1036), [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L293-L330) | El archivo guardado existe físicamente y tiene hash SHA-256, pero no siempre contiene las páginas reales del PDF seleccionado por el usuario. |
| **MED-02** | **MEDIA** | Monolito en `DBService` (`3,799` líneas en un solo archivo mezclando persistencia, red y lógica de negocio de 7 etapas + FINFO) y duplicación de semillas entre `src/data/initialData.ts` y `backend/src/seedData.ts`. | [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) | Dificulta mantenibilidad modular y pruebas unitarias aisladas por dominio. |
| **MED-03** | **MEDIA** | `resolveWorkingAdminPool()` prueba contraseñas candidatas locales cuando `NODE_ENV !== 'production'` y autoescribe `.env` si falta. Requiere asegurar `NODE_ENV=production` en despliegue. | [backend/src/config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L67-L91), [L157-L179](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L157-L179) | Protegido correctamente bajo `NODE_ENV === 'production'`, pero dependiente de configuración de entorno. |
| **BAJ-01** | **BAJA** | `reiniciarDatosPrueba()` invoca `fetch('/reset', { method: 'POST' })` sin adjuntar `this.getAuthHeaders()`, por lo que fallará con `401` al habilitar `STRICT_AUTH=true`. | [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3791-L3795) | Falla el reset remoto si se activa autenticación estricta. |
| **BAJ-02** | **BAJA** | La suite `tests/run-tests.js` (84 pruebas) verifica reglas en JavaScript independiente sin importar los componentes TSX ni ejecutar pruebas HTTP E2E con Supertest/Playwright. | [tests/run-tests.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tests/run-tests.js) | Cobertura de lógica funcional excelente, pero sin regresión automatizada sobre endpoints Express reales o DOM React. |

---

## 6. ESTADO DE FUNCIONALIDADES Y PRUEBAS AUTOMATIZADAS

### 6.1 Matriz de Madurez Funcional

| Módulo / Capacidad | Estado Actual | Detalle de Implementación Observada |
| :--- | :---: | :--- |
| **Persistencia PostgreSQL (`ingenia_undc`) y Delta Sync `O(1)`** | **100% Operativo** | 12 tablas activas, bootstrap vía `GET /api/state`, upserts/deletes `PATCH /api/sync/:collection/:id`. |
| **Autenticación `scrypt` + JWT HMAC-SHA256** | **Operativo (Modo Híbrido)** | `POST /api/auth/login` funcional contra PostgreSQL; mantiene compatibilidad con `STRICT_AUTH=false` y selector de rol demo. |
| **Flujo Titulación UNDC (Etapas 1–7, RCU 068-2026, Art. 25, Art. 42, Anexo 9)** | **100% Operativo** | Validación de cupo <= 3, asesor externo, declaración IA (Ley 31814), terna, inhibición/accesitario, SLA 15d y 6 firmas de Anexo 9. |
| **UI/UX, Dark Mode, Impresión y Estabilidad React 18** | **100% Operativo** | `startTransition` + `<Suspense>`, tema claro/oscuro persistente, visor `DocumentViewerModal` conectado a formatos oficiales. |
| **Almacenamiento Físico de Documentos (`/api/files/*`)** | **Parcialmente Operativo** | Infraestructura física real en `backend/uploads/` + SHA-256 lista; falta que los inputs `<input type="file">` del frontend codifiquen o envíen `multipart/form-data` con los bytes reales del PDF en todos los formularios. |
| **Motor de Similitud (RCO N° 503-2025)** | **Prototipo Algorítmico Local** | Implementa exclusiones normativas reales (<10 palabras, comillas, bibliografía) contra `repositorio_tesis_historicas`, pero **no** conecta con API comercial de Turnitin. |
| **Integraciones Externas (STD, SIAF-SP, CEPLAN, RENATI/SUNEDU, Firma Digital PKI)** | **Simulado / Interno** | Los trámites STD, certificaciones SIAF-SP/CEPLAN y firmas de resoluciones operan dentro de tablas propias de `ingenia_undc`, sin integración SOAP/REST con sistemas externos del Estado. |

### 6.2 Resultados Exactos de Verificación Ejecutados

1. **Suite de Pruebas Automatizadas (`npm test`):**
   - **Estado:** `PASS` (Código de salida `0`).
   - **Resumen observado:** `Total de pruebas ejecutadas: 84`, `Pruebas superadas (PASS): 84`, `Pruebas fallidas (FAIL): 0` (Suites 1 a 11 cubriendo flujo completo de Etapas 1–7, RBAC, RCU 068-2026, RCO 503-2025, Art. 25 y Anexo 9).
2. **Verificación Integral de Base de Datos (`npm run backend:verify`):**
   - **Estado:** `RESULTADO GLOBAL DE VERIFICACIÓN (ingenia_undc): OK (100% OPERATIVO)` (Código de salida `0`).
   - **Motor / Tablas:** `PostgreSQL 17.11 on x86_64-windows`, `expectedCount: 12`, `foundCount: 12`, `missingTables: []`, CRUD completo en `resoluciones_firmadas_decanato` (`insert: OK`, `select: OK`, `update: OK`, `deleteCleanup: OK`).
3. **Compilación TypeScript + Bundle de Producción (`npm run build`):**
   - **Estado:** `PASS` (`tsc && vite build`, código de salida `0`).
   - **Salida observada:** `vite v6.4.5 building for production... ✓ 1665 modules transformed. ✓ built in 9.45s` (`dist/index.html 1.17 kB`, chunks optimizados `AnalyticsCharts`, `document-viewer`, `vendor-react`, `core-data`, `ProcesoTitulacionView`).
4. **Compilación Backend (`npm --prefix backend run build`):**
   - **Estado:** `PASS` (Código de salida `0`).

---

## 7. HOJA DE RUTA DE MEJORAS PRIORIZADAS

### Corto Plazo (Endurecimiento Pre-Producción — Prioridad Crítica/Alta)
1. **Activar Autenticación Estricta End-to-End (`SEC-01`, `SEC-02`, `SEC-03`):**
   - Configurar `NODE_ENV=production`, `STRICT_AUTH=true` y un `JWT_SECRET` aleatorio de 256 bits en `.env` (eliminando el secreto fallback en código fuente).
   - Proteger con `verifyMutationAuthMiddleware` (y verificación de rol RBAC en servidor) los endpoints `GET /api/state`, `GET/POST /api/expedientes`, `GET /api/auditoria-oti` y `GET /api/files/:filename`, además de añadir `getAuthHeaders()` en `reiniciarDatosPrueba()`.
   - Deshabilitar bajo bandera `VITE_DEMO_MODE=false` el cambio rápido de rol sin contraseña y remover el fallback de contraseñas semilla en texto plano tras migrar todos los usuarios a hashes `scrypt`.
2. **Completar Carga Binaria Real de PDFs (`MED-01`):**
   - Incorporar `multer` en Express para `POST /api/files/upload` vía `multipart/form-data` (límite por streaming sin inflar JSON un 33% en Base64) y actualizar los formularios de Etapas 1–7 para enviar el `File` real seleccionado por el tesista/jurado.

### Mediano Plazo (Calidad de Ingeniería y Observabilidad — Prioridad Media)
3. **Refactorizar `DBService` por Dominios (`MED-02`):**
   - Dividir [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) en servicios cohesivos (`AuthService`, `SyncEngine`, `TitulacionEtapasService`, `FinfoService`, `NormativaUndcService`) y centralizar las semillas compartidas en un módulo único.
4. **Pruebas de Integración HTTP y E2E (`BAJ-02`):**
   - Migrar progresivamente a **Vitest + Supertest** (probando endpoints reales contra una BD de pruebas y reglas TS importadas directamente) y agregar pruebas de humo E2E con **Playwright** para validar login, `startTransition`, Dark Mode y subida de archivos.

### Largo Plazo (Escalamiento Institucional UNDC)
5. **Integración Institucional Real:** Conectar mediante adaptadores desacoplados los módulos de firma electrónica PKI (RENIEC/INDECOPI), el Sistema de Trámite Documentario (STD) oficial de la UNDC, pasarela de similitud Turnitin/iThenticate y exportación directa OAI-PMH hacia el repositorio institucional **RENATI / ALICIA (CONCYTEC)**.
