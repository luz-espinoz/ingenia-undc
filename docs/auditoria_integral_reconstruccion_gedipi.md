# AUDITORÍA INTEGRAL Y RECONSTRUCCIÓN DEL FUNCIONAMIENTO DEL APLICATIVO DESDE CERO — SISTEMA INGENIA UNDC / GEDIPI

> [!NOTE]
> **Alcance Metodológico (Auditoría Estrictamente en Modo Solo Lectura):**  
> Toda la información documentada en este informe proviene exclusivamente de inspección estática directa sobre el código fuente real (`src/`, `backend/src/`, `backend/sql/init.sql`, `tests/run-tests.js`, archivos de configuración y documentación local), sin presuposiciones previas ni modificaciones al repositorio, archivos `.env` o base de datos PostgreSQL.  
> Donde se evalúan escenarios de ejecución (Sección 9), se distingue explícitamente entre **comportamiento comprobado por lectura directa de código** y **comportamiento esperado en runtime** (no ejecutado para garantizar 0 mutaciones).

---

## 1. RESUMEN EJECUTIVO DEL SISTEMA

### 1.1 ¿Qué es y para qué sirve este aplicativo?
Al inspeccionar el código fuente desde cero (`package.json`, `index.html`, `src/App.tsx`, `src/types/index.ts`, `src/services/db.ts`, `backend/src/server.ts` y `backend/sql/init.sql`), se determina que el sistema se denomina **INGENIA UNDC / GEDIPI** (*Plataforma de Gestión de Investigación, Desarrollo e Innovación — Sistema de la Unidad de Investigación de la Facultad de Ingeniería, Universidad Nacional de Cañete*).

Su finalidad es **digitalizar, controlar y auditar de extremo a extremo dos macroprocesos administrativos y académicos institucionales** junto con módulos complementarios de gobernanza investigativa y transparencia pública:

1. **Proceso 1 — Gestión Integral de Titulación Universitaria (7 Etapas + Anexo 9 de No Adeudo):** Desde la solicitud de creación de usuario egresado (`GEDIPI`) y validación de originalidad/duplicidad temática, pasando por designación de asesor (`RD`), presentación de anteproyecto con V°B° y control de similitud, dictamen de terna de jurados, aprobación de proyecto, seguimiento de 3 informes parciales trimestrales (`90 / 180 / 270 días`), informe final con Declaración Jurada de IA (`Ley N° 31814`), aptitud y pago TUPA, defensa pública protocolar (`Acta` y `Hoja de Conformidad`), depósito en Repositorio Institucional (`ALICIA / RENATI / UNDC`) y cierre final con semáforo de 6 sellos de No Adeudo (`Anexo 9`).
2. **Proceso 2 — Ferias Científicas y Presupuesto Público (FINFO — 10 Pasos CEPLAN / SIAF-SP):** Formulación del Plan de Trabajo FINFO por la Unidad de Investigación, articulación presupuestal POI/CEPLAN y certificación CCP por OPP (con bucle iterativo de reajuste presupuestal si resulta inviable), Resolución Decanal de aprobación, elaboración de Términos de Referencia (TDR), contratación en Oficina de Abastecimiento (Orden de Compra/Servicio), Conformidad Técnica de la Unidad y ejecución de las 4 fases del gasto público en el SIAF-SP (`Compromiso`, `Devengado`, `Girado` y `Pagado`) por Contabilidad/Tesorería y DGA.
3. **Portales de Transparencia Pública, Trámites Especiales y Gobernanza Normativa:** Consulta pública libre (Radar de Pertinencia, Proyectos Docentes, Cartelera de Sustentaciones, Padrón Docente, Repositorio Histórico y Verificación QR/SHA-256 de resoluciones y constancias), Proyectos de Investigación Docente, Trámites Especiales de Convalidación por Universidad con Licencia Denegada / Duplicado de Diploma (Caps. IX y X de la `RCU N° 068-2026-UNDC`) y Gobernanza Ética/Similitud (`RCO N° 503-2025-UNDC`, Comité de Ética y Anexo 1 OTI).

### 1.2 Stack Tecnológico y Configuración Real

| Capa | Tecnología / Paquete | Versión (`package.json`) | Archivo / Detalle clave |
| :--- | :--- | :--- | :--- |
| **Frontend UI** | React + React DOM | `^18.3.1` | [package.json](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/package.json#L19-L25) |
| **Iconografía y Estilos** | `lucide-react`, `clsx`, `tailwind-merge`, Tailwind CSS, PostCSS, Autoprefixer | `^0.469.0`, `^2.1.1`, `^2.6.0`, `^3.4.17` | [tailwind.config.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tailwind.config.js#L1-L34) (`darkMode: 'class'`) |
| **Empaquetador / Lenguaje FE** | Vite + `@vitejs/plugin-react` + TypeScript | `^6.0.7` / `^4.3.4` / `^5.7.3` | [vite.config.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/vite.config.ts#L1-L37) (puerto `3000`, `chunkSizeWarningLimit: 600`) |
| **Backend API** | Node.js + Express + `cors` + `dotenv` + `tsx` + TypeScript | `^4.21.2` / `^2.8.5` / `^16.4.7` / `^4.19.2` / `^5.7.3` | [backend/package.json](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/package.json#L1-L27) (puerto `4000`) |
| **Base de Datos** | PostgreSQL (`pg`) + Docker `postgres:16-alpine` | `pg ^8.13.1`, PG `16` | [docker-compose.yml](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/docker-compose.yml#L1-L23) (`BD: ingenia_undc`) |
| **Criptografía BE** | Módulo nativo Node `crypto` (`scryptSync`, `timingSafeEqual`, `createHmac` HS256, `createHash('sha256')`) | Nativo Node.js (`@types/node ^22.10.7`) | [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L34-L185) |
| **Pruebas Automatizadas** | Script Node ESM (`tests/run-tests.js`) con transpilador TS en memoria | Node ESM + TypeScript `ts.transpileModule` | [run-tests.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tests/run-tests.js#L1-L1252) |

### 1.3 Estructura Real de Carpetas y Función

```text
c:\Users\LUZ ANGELICA\Sistema para Unidad de Investigación\
├── index.html, package.json, tsconfig.json, vite.config.ts, tailwind.config.js, postcss.config.js, docker-compose.yml
├── public/                        # Activos estáticos servidos en raíz (/logo-undc.{png,jpg,svg}, /campus-undc.jpg, /favicon.svg)
├── docs/                          # Informes técnicos (.md/.docx) y capítulos de tesis en Markdown (03_Capitulo_III en 0B)
├── tests/
│   └── run-tests.js               # Suite de pruebas de negocio (Suites 1-13 mocks locales; Suite 14 carga real src/services/db.ts)
├── backend/
│   ├── package.json, tsconfig.json
│   ├── sql/init.sql               # DDL completo de las 16 tablas relacionales + JSONB + índices + ALTER evolutivos
│   └── src/
│       ├── config/db.ts           # Autodescubrimiento de credenciales Postgres, creación de BD, escritura .env en dev y init.sql
│       ├── seed.ts / seedData.ts  # Sembrado idempotente (o destructivo en force=true) para las 16 tablas
│       ├── verify-db.ts           # Script diagnóstico rápido de tablas/conteos (npm run backend:verify)
│       └── server.ts              # API REST Express (20 endpoints), JWT/scrypt, parser multipart manual y máquina SQL/RBAC
└── src/
    ├── main.tsx, index.css        # Montaje React.StrictMode + ErrorBoundary; estilos dark-mode y reglas @media print A4
    ├── App.tsx                    # Orquestador SPA, 22 imports React.lazy, guardia canAccessView, 4 portales/vistas y 6 modales
    ├── types/index.ts             # Modelo de dominio TypeScript (RolUsuario, 7 etapas, FINFO, Gobernanza, Trámites Especiales)
    ├── utils/similitud.ts         # Motor léxico-jaccard local BOT GEDIPI de detección de duplicidad
    ├── data/
    │   ├── initialData.ts         # Semillas iniciales del cliente (16 usuarios, expedientes, jurados, informes, FINFO, tesis)
    │   ├── docentesCatalog.ts     # Padrón de docentes ordinarios/RENACYT y líneas de investigación UNDC
    │   └── undcCatalogos.ts       # Escuelas/programas, modalidades RCU 068-2026, manuales, radar, proyectos docentes, trámites
    ├── services/
    │   └── db.ts                  # Singleton DBService (5,904 líneas): localStorage + Outbox + Delta Sync + motor validarPermiso*
    └── components/
        ├── auth/                  # LoginView (login + portal público + switcher 12 roles), LoginModal, PublicPortalPanel
        ├── layout/                # Header (búsqueda Ctrl+K, tema, alertas, role switch), Sidebar, Stepper 7 etapas
        ├── dashboards/            # 9 wrappers/dashboards por rol, 4 portales ricos (Estudiante, Docente, Admin, Decanato) y firma RD
        ├── etapa1/ ... etapa7/    # Flujos y formularios por cada etapa + 4 archivos wrapper/stub huérfanos
        ├── finfo/                 # 7 formularios paso a paso CEPLAN/OPP/Abastecimiento/SIAF + tabla trazabilidad
        ├── gedipi/                # ExpedienteSeguimientoView (línea temporal, plazos y auditoría por expediente)
        ├── views/                 # 7 vistas principales (Titulación, FINFO, STD, Auditoría OTI, Docente, Trámites, Reportes)
        ├── notifications/         # STDBandejaModal, NotificationDropdown, BuzonCorreoModal
        └── common/                # DocumentViewerModal (21 plantillas oficiales A4), GestionExpedientesModal, CentroDocumentosModal,
                                   # GobernanzaSimilitudEticaPanel, AnalyticsCharts, TurnoEstadoBanner, SelloVerificacionDigitalQR,
                                   # PdfUploadPreview (huérfano), ErrorBoundary, ToastContainer, FlujoActividadCard, etc.
```

---

## 2. ARQUITECTURA GENERAL DEL APLICATIVO

### 2.1 Patrón Arquitectónico Real: SPA Híbrida Offline-First con Doble Persistencia
El sistema **no sigue una arquitectura REST tradicional** donde el cliente consulta o muta directamente PostgreSQL y espera confirmación del servidor antes de actualizar el estado. En su lugar implementa una arquitectura **Híbrida Optimista / Offline-First** centrada en el navegador (`localStorage`) y acoplada asíncronamente a un backend Express + PostgreSQL:

1. **Fuente de verdad inmediata en cliente (`localStorage`):** Al instanciarse `new DBService()` ([db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1025-L1030)), `initDatabase()` siembra de forma síncrona 13 colecciones semilla (`INITIAL_*`) en `localStorage` si no existen aún.
2. **Hidratación asíncrona no bloqueante desde PostgreSQL:** Inmediatamente después, el constructor dispara `this.syncFromPostgres()` (`GET http://localhost:4000/api/state`). Si el backend responde `200`, sobrescribe las colecciones no vacías en `localStorage` con `isHydratingFromPostgres = true` y ejecuta `this.notify()` para re-renderizar todos los componentes suscritos ([db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1607-L1680)).
3. **Detección automática Delta $O(1)$ vs Batch y Cola Outbox:** Cada mutación de negocio llama a `safeSetItem(key, value)` ([db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1044-L1065)). Primero **escribe localmente en `localStorage`**, y en segundo plano compara `prevRaw` contra el arreglo nuevo (`syncKeyToPostgres`, [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1093-L1159)):
   - Si cambió **exactamente 1 elemento** (o 1 clave de `resoluciones`), envía `PATCH /api/sync/:collection/:id`.
   - Si cambiaron 0, >1 elementos o es una inserción sin comparación previa exitosa, envía el arreglo completo por `POST /api/sync/:collection`.
   - Si el backend devuelve error de red o HTTP `>= 500`, encola la operación en `localStorage['gedipi_sync_outbox']`, que se reintenta cada `15 s` y al evento `window.online` ([db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1198-L1309)).

```mermaid
graph TB
    subgraph Browser["Cliente Web SPA (React 18 + Vite :3000)"]
        UI["Vistas y 4 Portales Operativos / Auth LoginView"]
        APP["Orquestador App.tsx (canAccessView + 22 lazy chunks)"]
        DBS["Singleton DBService (Observer + Validadores FE)"]
        LS[("localStorage (15 llaves: estado + outbox)")]
        SS[("sessionStorage (gedipi_is_logged_in, gedipi_auth_token)")]
    end

    subgraph Backend["Servidor API REST (Express :4000)"]
        AUTH["verifyMutationAuthMiddleware (JWT HS256 opcional + headers spoofables)"]
        RBAC_BE["validarTransicionEnPostgres (Maquina SQL parcial)"]
        UPSERT["upsertSingleCollectionItem (Col. relacionales + JSONB datos_adicionales)"]
        MP["parseMultipartFormData (25 MB) / Stub PDF JSON"]
        UPLOADS[("Disco local: backend/uploads/")]
    end

    subgraph Database["PostgreSQL 16 (:5432 - BD ingenia_undc)"]
        PG[("16 Tablas Relacionales + JSONB + bitacora_auditoria_oti")]
    end

    UI -->|"Acciones usuario"| APP
    UI -->|"Mutaciones sincronas"| DBS
    APP -->|"subscribe()"| DBS
    DBS <-->|"Lectura / Escritura inmediata"| LS
    UI <-->|"Login / JWT"| SS
    DBS -->|"GET /api/state (arranque)"| AUTH
    DBS -->|"PATCH Delta O(1) / POST Batch (async)"| AUTH
    UI -->|"POST /api/auth/login & /api/files/upload"| AUTH
    AUTH --> RBAC_BE --> UPSERT --> PG
    MP --> UPLOADS
    AUTH --> MP
```

### 2.2 Autenticación, Autorización y Reglas Normativas
- **Autenticación Dual Desacoplada:**
  - *En el Backend (`server.ts`):* Existe hashing real `scrypt` con salt de 16 bytes (`hashPasswordScrypt`, `server.ts:35-39`), verificación en tiempo constante (`timingSafeEqual`, `server.ts:55`) y tokens HMAC-SHA256 con expiración de `12h` (`signAuthToken`, `server.ts:84-100`). Sin embargo, `verifyPasswordScrypt` (`server.ts:63-66`) mantiene el fallback universal `['undc.2026', 'undc2026', '123456']` para cualquier usuario si falla o coincide, y `POST /api/auth/login` (`server.ts:539`) sustituye `password` ausente por `'123456'`.
  - *En el Frontend (`App.tsx`, `LoginView.tsx`, `LoginModal.tsx`, `Header.tsx`, `db.ts`):* El login real con el backend corre en segundo plano (`fetch('/api/auth/login').catch(() => {})`) **sin esperar ni verificar su éxito** (`db.ts:1843-1857`); `LoginModal.tsx:37-51` ni siquiera verifica el campo `password`; y existen tarjetas de acceso en **1 clic sin contraseña** y un selector libre de cambio de rol (`Header.tsx` / `dbService.switchRole`) que borra el JWT de `sessionStorage` sin volver a autenticar.
- **Autorización por Capa:**
  - *Nivel Vista (`canAccessView`, [App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L101-L123)):* Bloquea etapas a roles exclusivamente logísticos (`OPP`, `DGA`, `Oficina de Abastecimiento`, `Contabilidad / Tesorería`, `OPP / DGA / Logística`), restringe `etapa-3` al `Tesista`, limita `finfo-*` a `Unidad`, `Decanato` y logística, y reserva `reportes`/`auditoria` a `Unidad` y `Decanato`.
  - *Nivel Negocio Frontend (`validarPermisoYPrecondicion` y `validarPermisoFinfo`, [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L245-L687), [L871-L959](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L871-L959)):* Impone candados por rol y precondición documental antes de ejecutar mutadores en `DBService`.
  - *Nivel Servidor (`verifyMutationAuthMiddleware` y `validarTransicionEnPostgres`, [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L130-L152), [L1170-L1332](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1170-L1332)):* Desactivado por defecto cuando no existe JWT (a menos que `STRICT_AUTH=true`) y omite validación si `actorRol === 'Usuario Autenticado'` o si la transición es una inserción nueva (`!prev`).

### 2.3 Integraciones Reales vs. Simuladas
- **Reales en código:** Persistencia PostgreSQL vía `pg.Pool`; API REST Express con transacciones ACID (`BEGIN`/`COMMIT`/`ROLLBACK`) en `/api/sync/*`; subida física binaria `multipart/form-data` (hasta `25 MB`) a disco `backend/uploads/` y descarga vía `GET /api/files/:filename`; auditoría criptográfica SHA-256 en `bitacora_auditoria_oti`; detección léxica local de similitud (`src/utils/similitud.ts`); generación/impresión A4 CSS de 21 formatos oficiales (`DocumentViewerModal.tsx`).
- **Simuladas o emuladas localmente:** Servicio de correo electrónico institucional (`BuzonCorreoModal.tsx` con lista estática en memoria y `tramites_std_notificaciones` interno), integración Turnitin / Compilatio (formulario manual de `%` o motor léxico local BOT GEDIPI contra `TESIS_REPOSITORIO_UNDC`), validación de bachiller SUNEDU (`check` / URL declarativa), publicación ALICIA / RENATI (generación local de URL Handle / DOI sin API externa de CONCYTEC/SUNEDU), SIAF-SP / CEPLAN / Banco de la Nación CCI (registros locales en `ferias_finfo_logistica` sin conectividad MEF), y firma digital con certificado/PIN en `DecanatoDashboard` / `ModalFirmaResolucionDecanal` (hash determinista JS no estándar X.509/PKI).

---

## 3. INVENTARIO COMPLETO DE MÓDULOS Y SUBMÓDULOS

### 3.1 Módulos Primarios

| Módulo / Submódulo | Propósito y Qué Hace por Dentro | Punto de Entrada (UI) | Archivos Clave | Componentes / Clases / Funciones | APIs Consumidas | Entradas / Salidas / Tablas BD | Módulos Relacionados y Permisos |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **M1. Autenticación, Portal Público y Cambio de Rol** | Gestiona acceso (credenciales + 12 roles 1 clic), primer cambio obligatorio de clave, solicitud pública de cuenta GEDIPI, verificación QR/Hash y vitrina de transparencia pública. | Pantalla inicial cuando `isLoggedIn === false`; modal "Cambiar Cuenta" en `Header`; botones de rol en `Header` y `ProcesoFinfoView`. | `src/components/auth/LoginView.tsx`, `LoginModal.tsx`, `PublicPortalPanel.tsx`, `src/components/etapa1/SolicitudUsuarioGedipiModal.tsx`, `Header.tsx`, `App.tsx` | `LoginView`, `LoginModal`, `PublicPortalPanel`, `ROLES_CATALOG`, `dbService.loginByCredentials`, `switchRole`, `crearSolicitudUsuario`, `cambiarPasswordPrimerAcceso` | `POST /api/auth/login`, `POST /api/auth/change-password`, `GET /api/public/portal`, `GET /api/verificar-documento/:codigo`, `PATCH/POST /api/sync/solicitudes` | **In:** email/DNI/código, clave, consulta pública. **Out:** `Usuario`, JWT en `sessionStorage`, modal/toast. **Tablas:** `usuarios`, `solicitudes_usuario_gedipi`, `resoluciones_firmadas_decanato`, `expedientes_titulacion`, `bitacora_auditoria_oti`, tablas públicas. | Relacionado con todos (define `currentUser`). Permisos: acceso público a login/portal; **vulnerabilidad:** switch de rol libre sin reautenticación. |
| **M2. Orquestador de Portales por Rol (4 Portales Ricos + 9 Dashboards)** | Adapta el escritorio principal al rol autenticado. Enruta a `EstudianteGedipiPortal` (Tesista), `DocenteGedipiPortal` (Asesor y Jurado), `DecanatoDashboard` (5 R.D. con firma) o `AdminBandejaPendientes` / dashboards administrativos (`Unidad`, `Comité`, `STD`, `Biblioteca`, `Logística`). | Vista `'dashboard'` por defecto en `Sidebar` y tras login. | `src/App.tsx`, `src/components/dashboards/*.tsx` | `TesistaDashboard`, `AsesorDashboard`, `JuradoDashboard`, `EstudianteGedipiPortal`, `DocenteGedipiPortal`, `UnidadInvestigacionDashboard`, `ComiteInvestigacionDashboard`, `DecanatoDashboard`, `ModalFirmaResolucionDecanal`, `MesaPartesDashboard`, `BibliotecaDashboard`, `LogisticaDashboard`, `AdminBandejaPendientes` | `POST /api/files/upload`, `PATCH/POST /api/sync/*` | **In:** Selección de expediente/paso/archivo/dictamen. **Out:** Actualización reactiva vía `dbService.subscribe`, documentos en `DocumentViewerModal`. **Tablas:** `expedientes_titulacion`, `jurados_asignados`, `informes_parciales`, `sustentaciones_y_cierre`, `ferias_finfo_logistica`, `resoluciones_firmadas_decanato`, `tramites_std_notificaciones`, `solicitudes_usuario_gedipi`. | Integra M3 (Etapas), M4 (FINFO), M7 (Visor PDF), M6 (STD) y M11 (Docente). Permisos según `currentUser.rol` en `App.tsx:318-395`. |
| **M3. Proceso 1: Titulación en 7 Etapas + Anexo 9** | Ejecuta la máquina de estados del proyecto y tesis desde Etapa 1 (Idea/Asesor) hasta Etapa 7 (Repositorio/Cierre). Contiene formularios secuenciales, evaluación de similitud BOT/Turnitin, ternas de jurado, informes trimestrales 90/180/270d, declaración de IA, control TUPA, defensa oral y Anexo 9. | `Stepper` superior o ítems `Etapa 1..7` en `Sidebar` -> `ProcesoTitulacionView`. | `src/components/views/ProcesoTitulacionView.tsx`, `src/components/etapa1..7/*.tsx`, `src/utils/similitud.ts`, `src/services/db.ts` | `Etapa1Workflow..Etapa7Workflow`, `BotDuplicidadEngine`, `RegistroPropuestaForm`, `SolicitudAsesorSTDForm`, `DerivacionMesaPartesPanel`, `InformeTecnicoAsesorForm`, `ResolucionDecanatoAsesorForm`, `SubidaProyectoTesistaPanel`, `VboAsesorPanel`, `SolicitudJuradoSTDForm`, `DerivacionComiteSTDPanel`, `SesionComiteTernaForm`, `ResolucionDecanatoJuradosForm`, `RecepcionResolucionUnidadPanel`, `DictamenJuradoIndividualForm`, `SubsanacionObservacionesPanel`, `ResolucionAprobacionProyectoForm`, `PaseEtapa4Panel`, `TarjetaInformeParcial`, `ContenedorHabilitacionInformeFinal`, `SubidaInformeFinalPanel`, `DictamenAptitudJuradoPanel`, `ValidacionTasasSTDPanel`, `ResolucionProgramacionSustentacionForm`, `ActoSustentacionCalificacionPanel`, `HojaConformidadObservacionesPanel`, `PaseEtapa7RepositorioPanel`, `SolicitudInclusionRepositorioPanel`, `BibliotecaCentralPublicacionPanel`, `ConstanciaEntregaFinalPanel` | `POST /api/files/upload`, `POST /api/tupa/validate`, `PATCH/POST /api/sync/{expedientes,jurados,informes,sustentaciones,notificaciones,resoluciones,users}` | **In:** Títulos, PDFs, porcentajes Turnitin, DJ IA, dictámenes, notas `0-20`, voucher TUPA, sellos Anexo 9. **Out:** Cambio de `etapa_actual`, `subactividad_etapa*`, notificaciones STD, resoluciones, URLs Handle/DOI. **Tablas:** `expedientes_titulacion`, `jurados_asignados`, `informes_parciales`, `sustentaciones_y_cierre`, `tramites_std_notificaciones`, `resoluciones_firmadas_decanato`, `repositorio_tesis_historicas`. | Usa M10 (`GobernanzaSimilitudEticaPanel` inyectado en Etapas 2,3,4,5,7), M6 (STD), M7 (`DocumentViewerModal`). Reglas en `validarPermisoYPrecondicion`. Restricción UI: `Tesista` bloqueado de `etapa-3` en `App.tsx:119`. |
| **M4. Proceso 2: Ferias FINFO & Logística CEPLAN / SIAF-SP** | Orquesta los 10 pasos administrativo-financieros para ferias científicas: Plan -> Derivación -> Certificación CEPLAN/OPP (con bucle reajuste Paso 4 -> Paso 1) -> RD FINFO -> Notificación DGA -> TDR -> Remisión STD -> Orden de Servicio -> Conformidad UI -> 4 fases SIAF (`Compromiso -> Devengado -> Girado -> Pagado`). | `Sidebar` -> `FINFO & CEPLAN (POI)` o `Logística & SIAF-SP` -> `ProcesoFinfoView`; también accesos en `LogisticaDashboard` / `DecanatoDashboard`. | `src/components/views/ProcesoFinfoView.tsx`, `src/components/finfo/*.tsx`, `src/services/db.ts` | `ProcesoFinfoView`, `PlanTrabajoForm`, `EvaluacionCeplanOppPanel`, `ResolucionDecanatoFinfoPanel`, `TdrRequerimientoForm`, `CotizacionOrdenServicioPanel`, `ConformidadRecepcionUIPanel`, `PagoProveedorSiafPanel`, `TrazabilidadFinfoTable`, `validarPermisoFinfo`, `obtenerEstadoTurnoFinfo` | `PATCH/POST /api/sync/ferias`, `PATCH/POST /api/sync/notificaciones`, `PATCH/POST /api/sync/resoluciones` | **In:** Metas POI, presupuesto, partidas, dictamen OPP, ítems TDR, proveedor/RUC/OCS, código SIAF/CUT/CCI. **Out:** Avance `actividad_actual_finfo` (`0..10`), estado SIAF, notificaciones STD, R.D. FINFO. **Tablas:** `ferias_finfo_logistica`, `tramites_std_notificaciones`, `resoluciones_firmadas_decanato`. | Restringido a `ROLES_CON_ACCESO_FINFO` (`Unidad de Investigación`, `Decanato`, `OPP`, `DGA`, `Oficina de Abastecimiento`, `Contabilidad / Tesorería`, `OPP / DGA / Logística`). Incluye switcher rápido de rol embebido en `ProcesoFinfoView`. |

### 3.2 Módulos Secundarios (Operativos y Complementarios)

| Módulo / Submódulo | Propósito y Qué Hace por Dentro | Punto de Entrada | Archivos / Componentes Clave | APIs / Tablas BD | Permisos |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M5. Bandeja Integral STD & Trámites** | Consulta, filtrado (por carpeta `RECIBIDOS`/`ENVIADOS`, tipo documental, código STD o rol), marcado de lectura (`marcarNotificacionLeida`) y seguimiento por expediente (`ExpedienteSeguimientoView`) con mapa de etapas, plazos y auditoría SLA. | `Sidebar` -> `Bandeja de Trámite (STD)` (`STDBandejaView`); botón "Bandeja STD" en `Header` o formularios (`STDBandejaModal`); alerta campana (`NotificationDropdown`). | `STDBandejaView.tsx`, `STDBandejaModal.tsx`, `NotificationDropdown.tsx`, `ExpedienteSeguimientoView.tsx` | `PATCH/POST /api/sync/notificaciones`. **Tablas:** `tramites_std_notificaciones`, `expedientes_titulacion`. | Visible para **todos** los roles autenticado (`canAccessView` devuelve `true` para `std-bandeja`). |
| **M6. Auditoría Forense OTI, Simulador E2E y Diagnóstico DB** | Permite ver eventos forenses SHA-256 de PostgreSQL (`GET /api/auditoria-oti`), diagnosticar las 4 comprobaciones de BD (`GET /api/health/db`), inspeccionar estado del Outbox (`gedipi_sync_outbox`), aprobar cuentas GEDIPI (`AprobacionUsuarioGedipiModal`), ejecutar `autocompletarFlujoE2E()` (en `expedientes[0]` y `ferias[0]`) y reiniciar datos de fábrica (`reiniciarDatosPrueba`). | `Sidebar` -> `Auditoría Forense OTI` (`activeView === 'auditoria'`). | `AuditoriaProcesosView.tsx`, `AprobacionUsuarioGedipiModal.tsx`, `TurnoEstadoBanner.tsx` | `GET /api/auditoria-oti`, `GET /api/health/db`, `POST /api/reset`, `PATCH/POST /api/sync/*`. **Tablas:** `bitacora_auditoria_oti`, `solicitudes_usuario_gedipi`, `usuarios`, todas las tablas en reset. | Solo `Unidad de Investigación` y `Decanato` (`ROLES_CON_ACCESO_AUDITORIA`). *Nota:* `POST /api/reset` en BE no valida rol admin. |
| **M7. Centro de Documentos y Visor Oficial A4 (21 Plantillas)** | Renderiza documentos oficiales con membrete UNDC, escudo, firmas y QR (`SelloVerificacionDigitalQR`), permitiendo impresión/PDF nativo vía `window.print()` (`@media print` A4). Catálogo de documentos accesible desde botón contador en `Header`. | Botón contador de documentos en `Header` -> `CentroDocumentosModal`; botones "Ver/Imprimir PDF" en portales, dashboards y flujos -> `LazyDocumentViewerModal`. | `CentroDocumentosModal.tsx`, `DocumentViewerModal.tsx` (143 KB, 21 `case`), `SelloVerificacionDigitalQR.tsx` | Sin API directa (toma estado en memoria / `dbService` y resuelve URLs `/api/files/:filename` si hay PDF subido). **Tabla reflejada:** `resoluciones_firmadas_decanato`. | Abierto desde `Header` o vistas permitidas al rol. |
| **M8. Reportes Estadísticos e Indicadores** | Calcula en cliente métricas de expedientes por etapa, distribución por modalidades/escuelas, cumplimiento de plazos (15 días hábiles, 2 años Art. 26) y presupuesto FINFO. | `Sidebar` -> `Reportes y Estadísticas` (`activeView === 'reportes'`). | `ReportesEstadisticosView.tsx`, `AnalyticsCharts.tsx`, `IndicadorPlazosTrimestrales.tsx` | Lectura local `dbService` (hidratado por `GET /api/state`). | Solo `Unidad de Investigación` y `Decanato`. |
| **M9. Investigación Docente, Radar de Pertinencia y Semillas Trimestrales** | Gestiona proyectos de investigación docente (regulares, canon, autofinanciados), registro de informes trimestrales (`registrarInformeTrimestralDocente`) y publicación en el Radar de Pertinencia UNDC (`publicarRadarPertinencia`). | `Sidebar` -> `Investigación Docente` (`activeView === 'investigacion-docente'`); pestaña en `DocenteGedipiPortal`. | `InvestigacionDocenteView.tsx`, `DocenteGedipiPortal.tsx`, `undcCatalogos.ts` | `PATCH/POST /api/sync/proyectosDocentes`, `PATCH/POST /api/sync/radar`. **Tablas:** `proyectos_investigacion_docente`, `radar_pertinencia`. | `Asesor / Coasesor`, `Comité de Investigación`, `Unidad de Investigación`. |
| **M10. Trámites Especiales UNDC (Caps. IX y X RCU 068-2026)** | Registra y actualiza estado de solicitudes de Convalidación por Universidad con Licencia Denegada (`CONVALIDACION_UNIV_DENEGADA`) y Duplicado de Diploma (`DUPLICADO_DIPLOMA`), con seguimiento de plazo de 10 días hábiles. | `Sidebar` -> `Trámites Especiales (Cap. IX/X)` (`activeView === 'tramites-especiales'`). | `TramitesEspecialesView.tsx`, `db.ts` (`crearTramiteEspecial`, `actualizarEstadoTramiteEspecial`) | `PATCH/POST /api/sync/tramitesEspeciales`. **Tablas:** `tramites_especiales_undc`. | `Mesa de Partes (STD)`, `Unidad de Investigación`, `Decanato`. |
| **M11. Gobernanza Similitud RCO 503-2025, Comité de Ética, Anexo 1 OTI y Art. 26** | Panel embebido en etapas 2, 3, 4, 5 y 7 que controla: vigencia 2 años + prórroga 1 año (`Art. 26`), registro de excedencias de similitud o IA no declarada, descargos del tesista, dictamen del Comité de Ética (`ARCHIVADO_CONFORME`, `CORRECCION_OBLIGATORIA`, `SANCION_ANULACION_TEMA`) y registro/evaluación de Anexo 1 OTI (confidencialidad + ORCID). | Embebido al pie de `ProcesoTitulacionView` en etapas 2, 3, 4, 5 y 7. | `GobernanzaSimilitudEticaPanel.tsx`, `db.ts` (`obtenerVigencia2AniosArt26`, `registrarExcedenciaSimilitud`, `presentarDescargoExcedencia`, `emitirDictamenComiteEtica`, `registrarAnexo1OTI`, `evaluarAnexo1OTI`) | `PATCH/POST /api/sync/gobernanzaSimilitud`, `PATCH/POST /api/sync/expedientes`. **Tablas:** `excedencias_similitud_anexo1`, `expedientes_titulacion`. | Visible en etapas permitidas; dictamen ética y Anexo 1 en UI restringidos visualmente a Comité/Unidad/Decanato (`esComiteOUnidad`), aunque métodos de `db.ts` no invocan `assertPermiso`. |
| **M12. Buzón de Correo Electrónico Institucional** | Simula una bandeja de correo (`RECIBIDOS` / `ENVIADOS`) con filtros y previsualización de adjuntos en `DocumentViewerModal`. **Atención:** construye correos de ejemplo **estáticos en código** interpolando `currentUser` (`BuzonCorreoModal.tsx:73-140`), no lee la tabla real ni envía SMTP. | Botón correo en `Header` (`onOpenBuzonCorreo`). | `BuzonCorreoModal.tsx` | Ninguna (100% simulado en memoria local del modal). | Todos los usuarios autenticados. |

### 3.3 Módulos Ocultos, Huérfanos, Desconectados o Incompletos

| Artefacto / Elemento | Ubicación Exacta | Evidencia y Causa de Desconexión / Estado Real |
| :--- | :--- | :--- |
| **Vista `'formatos'`** | [App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L574-L677), [Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx#L41) | Forma parte de `ActiveView` y `canAccessView`, pero **ningún botón de `Sidebar`, `Header` ni dashboard llama a `onSelectView('formatos')`**. Fue reemplazada funcionalmente por `CentroDocumentosModal`, quedando código muerto de 103 líneas en `App.tsx`. |
| **`GestionExpedientesModal`** | [App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L445-L448), [Header.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Header.tsx#L29-L65) | `App.tsx` pasa `onOpenGestionExpedientes`, `onResetFactoryData` y `codigoStdActivo` como props a `<Header />`. La interfaz `HeaderProps` (`Header.tsx:29-32`) los declara, pero **la función `Header` (`Header.tsx:55-65`) omite destructurarlos y no los renderiza**. Por ello `GestionExpedientesModal` nunca se abre desde la barra superior (sus `grep` muestran 0 llamadas fuera de `App.tsx:247`). |
| **JSX inalcanzable en `ProcesoTitulacionView`** | [ProcesoTitulacionView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/views/ProcesoTitulacionView.tsx#L44-L304) | Los `if (etapaNumero === 1..7)` realizan `return` temprano en líneas `44–130`. Todo el bloque inferior (`L132–304`, un diseño antiguo de pestañas y tarjetas) es **código muerto inalcanzable**. |
| **`PdfUploadPreview.tsx`** | [PdfUploadPreview.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/PdfUploadPreview.tsx#L1-L238) | Componente de carga PDF simulada **sin ninguna importación** en `src/`. |
| **4 Wrappers de re-exportación sin uso** | `Etapa1SolicitudAsesor.tsx`, `Etapa2ProyectoJurado.tsx`, `Etapa5InformeFinal.tsx`, `Etapa7RepositorioCierre.tsx` | Archivos de ~170 bytes que solo re-exportan componentes (`SolicitudAsesorSTDForm`, `SubidaProyectoTesistaPanel`, etc.) y **no son importados en ningún archivo** del proyecto. |
| **Capítulo III de tesis vacío** | [03_Capitulo_III_Hipotesis_Variables.md](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/docs/tesis/03_Capitulo_III_Hipotesis_Variables.md) | Archivo de `0 bytes` dentro de `docs/tesis/`. |

### 3.4 Procesos Automáticos, Listeners y Tareas en Segundo Plano

| Proceso Automático | Ubicación | Cuándo Se Dispara | Qué Ejecuta Internamente |
| :--- | :--- | :--- | :--- |
| **Autodescubrimiento e Inicialización BD Backend** | [backend/src/config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L46-L210), [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L2038-L2060) | Al iniciar el servidor Express (`npm run backend:dev` / `start`). | Lee `pgpass.conf` o prueba lista de contraseñas dev si falla la env var; crea BD `ingenia_undc`; en `NODE_ENV !== 'production'` **sobrescribe `.env` y `backend/.env`**; ejecuta `init.sql` y `seedInitialData(pool, false)` si tablas vacías. |
| **Siembra síncrona + Hidratación asíncrona FE** | [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1025-L1030) | Al importar por primera vez `dbService`. | Ejecuta `initDatabase()` de forma síncrona sobre `localStorage` y lanza `syncFromPostgres()` (`GET /api/state`) en paralelo. |
| **Reintento Outbox Offline (`gedipi_sync_outbox`)** | [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1198-L1261) | 3 s tras el arranque, al evento `window.addEventListener('online')`, y cada **15 segundos** (`setInterval`). | Verifica `GET /api/health`; si hay ítems pendientes en `gedipi_sync_outbox` y está online, reenvía secuencialmente cada `PATCH`/`POST` y emite toast `gedipi:toast` al completar. |
| **Detección automática Delta $O(1)$ vs Batch** | [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1112-L1159) | En cada llamada a `safeSetItem()` cuando `isHydratingFromPostgres === false`. | Compara JSON stringificado de `prevRaw` vs `data`; si varió exactamente 1 elemento llama `PATCH /api/sync/:collection/:id`; en otro caso llama `POST /api/sync/:collection`. |
| **Búsqueda de Estado DB en Header** | [Header.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Header.tsx#L68) | Ciclo de vida del `Header`. | Consulta salud backend para badge Online/Local y mantiene listener global `Ctrl+K` para búsqueda rápida. |
| **Cómputos SLA 15d, Vigencia Art. 26 y Aprobación Tácita Art. 25g** | [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L5150-L5900) | Calculados bajo demanda en renders y acciones (no hay cron job en servidor). | `calcularDiasRestantesSLA`, `obtenerVigencia2AniosArt26` (2 años + 1 prórroga), `evaluarAprobacionTacitaArt25g` (tras 15 días hábiles sin respuesta de jurado/asesor). |

---

## 4. RECONSTRUCCIÓN COMPLETA DE FLUJOS END-TO-END

### 4.1 Flujo 1: Arranque de Aplicación e Hidratación Híbrida
1. **Usuario:** Abre `http://localhost:3000` -> `index.html` carga [src/main.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/main.tsx#L1-L15).
2. **Interfaz / Arranque módulo:** `ErrorBoundary` envuelve `<App />`. Al importarse `dbService` ([db.ts:5903](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L5903)), el constructor corre síncronamente `initDatabase()`, poblando `localStorage` con `INITIAL_*` si no existe, y lanza `syncFromPostgres()` + `iniciarAutoReintentoOutbox()`.
3. **Validación / Petición API:** `syncFromPostgres()` ejecuta `GET http://localhost:4000/api/state` (sin autenticación).
4. **Backend (`server.ts:406-486`):** Adquiere conexión del pool PG, consulta las **13 tablas** en paralelo con `Promise.all`, aplica `sanitizeUserRecord` a `usuarios` (no elimina `password_personalizada` porque `L126` solo omite `password`, `password_hash`, `password_temporal`), reconstruye mapa `resoluciones` por `paso_id` y devuelve `{ ok: true, ...collections, data: collections }`.
5. **Actualización UI:** `syncFromPostgres()` activa `isHydratingFromPostgres = true` para evitar rebote hacia Postgres, escribe en `localStorage` solo colecciones con `length > 0` (`db.ts:1618-1670`) y llama `this.notify()`. Si `App.tsx` no tiene `sessionStorage['gedipi_is_logged_in'] === 'true'`, renderiza `<LoginView />`.

### 4.2 Flujo 2: Autenticación, Primer Acceso y Aprobación de Cuenta GEDIPI
- **Caso A (Login rápido o Modal):** Usuario hace clic en una de las 12 tarjetas de `ROLES_CATALOG` en [LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx#L59-L175) o ingresa correo en [LoginModal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginModal.tsx#L37-L57) (que ni lee `password`). Se ejecuta `dbService.setCurrentUser()`, guarda `gedipi_is_logged_in = 'true'` en `sessionStorage` y abre el portal. **No espera respuesta de `/api/auth/login`.**
- **Caso B (Credenciales estándar):** Usuario ingresa identificador y clave -> `dbService.loginByCredentials(identifier, passwordInput)` ([db.ts:1787-1860](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1787-L1860)) busca en `localStorage['gedipi_undc_users_v1']`, valida localmente contra `validInstitutionalPasses = ['undc.2026', 'undc2026', '123456']`, `password_temporal` o `password_personalizada`, cambia usuario en `localStorage` y dispara en segundo plano `POST /api/auth/login`.
  - **Backend (`server.ts:489-591`):** Busca usuario por email/dni/id o dentro de `datos_adicionales`, verifica clave con `verifyPasswordScrypt(password || '123456', ...)` (`L538`), firma JWT HS256 (`exp: 12h`), registra evento `LOGIN_AUTENTICADO_JWT` en `bitacora_auditoria_oti` y retorna `{ token, user }`, que el cliente guarda en `sessionStorage['gedipi_auth_token']`.
- **Caso C (Solicitud pública de usuario -> Aprobación Unidad):** Egresado envía formulario en `SolicitudUsuarioGedipiModal.tsx` -> `crearSolicitudUsuario()` crea registro `PENDIENTE` en `solicitudes_usuario_gedipi`. Unidad de Investigación abre `AprobacionUsuarioGedipiModal.tsx` -> `aprobarSolicitudUsuario()` crea nuevo `Usuario` con `debe_cambiar_clave: true` y `password_temporal` autogenerada y dispara `PATCH/POST /api/sync/users` y `/solicitudes`. Al primer login, el cambio llama a `cambiarPasswordPrimerAcceso()` (`db.ts:5423-5454`), que guarda `password_personalizada` en texto plano en JSON local y envía `POST /api/auth/change-password` (`server.ts:2006-2035`, endpoint público sin middleware JWT).

### 4.3 Flujo 3: Proceso 1 — Ciclo Completo de Titulación (Etapas 1 a 7 + Anexo 9)

```mermaid
flowchart TD
    E1A["1.1 Propuesta + BOT Similitud (Tesista)"] -->|"Alerta > umbral"| E1A
    E1A -->|"OK / Nuevo Tema"| E1B["1.2 Formato A1 + FUT a STD (Tesista)"]
    E1B --> E1C["1.3 Derivacion STD a UI (Mesa Partes)"]
    E1C --> E1D["1.4 Informe Tecnico Asesor (Unidad Inv)"]
    E1D --> E1E["1.5 RD Asesor (Decanato)"]
    E1E --> E1F["1.6 Notificacion Pase Etapa 2 (Unidad Inv)"]

    E1F --> E2A["2.1 Subida PDF Anteproyecto multipart (Tesista)"]
    E2A --> E2B["2.2 VoBo Asesor + 2.3 Validacion Similitud UI"]
    E2B --> E2C["2.4 FUT Jurado STD -> 2.5 Derivacion Comite"]
    E2C --> E2D["2.6 Propuesta Terna Art. 42 (Comite Inv)"]
    E2D --> E2E["2.7 RD Jurados (Decanato) -> 2.8 Pase Etapa 3"]

    E2E --> E3A["3.1 Dictamen Individual 3 Jurados (Etapa 3)"]
    E3A -->|"Al menos 1 OBSERVADO"| E3B["Bucle 1: Subsanacion Proyecto (Tesista)"]
    E3B --> E3A
    E3A -->|"2 o 3 DESAPROBADO"| E3C["Bucle 2: RECHAZADO -> Reinicio Etapa 1"]
    E3C -.->|"ciclo_intento_tema++"| E1A
    E3A -->|"2/3 APROBADO + 0 OBSERVADO + Sim <= 20%"| E3D["3.3 RD Aprobacion Proyecto (Decanato)"]
    E3D --> E3E["3.4 Vigencia Art. 26 (2+1 anios) & Pase Etapa 4"]

    E3E --> E4A["4.1 Informe Parcial 1 (90d) + VoBo Asesor"]
    E4A --> E4B["4.2 Informe Parcial 2 (180d) + VoBo Asesor"]
    E4B --> E4C["4.3 Informe Parcial 3 (270d) + VoBo Asesor"]
    E4C -->|"3/3 Aprobados"| E4D["4.4 Desbloqueo Etapa 5 (Unidad Inv)"]

    E4D --> E5A["5.1 Informe Final + DJ IA Ley 31814 + VoBo Asesor"]
    E5A --> E5B["5.2 Constancia Similitud Anexo 2 (Unidad Inv)"]
    E5B --> E5C["5.3 Dictamen Aptitud (Jurado Evaluador)"]
    E5C -->|"NO_APTO"| E5D["Bucle Subsanacion Informe Final (Tesista)"]
    E5D --> E5C
    E5C -->|"APTO"| E5E["5.4 Pago TUPA (POST /api/tupa/validate) + 5.5 RD Sustentacion"]
    E5E --> E5F["5.6 Citacion Pase Etapa 6 (Unidad Inv)"]

    E5F --> E6A["6.1 Defensa Oral y Acta (Jurado)"]
    E6A --> E6B["6.2 Hoja de Conformidad (Jurado) -> 6.3 Pase Etapa 7"]

    E6B --> E7A["7.1 Solicitud Repositorio (Tesista) -> 7.2 Derivacion Biblioteca"]
    E7A --> E7B["7.3 Publicacion ALICIA/RENATI + Constancia (Biblioteca)"]
    E7B --> E7C["7.4 Semaforo Anexo 9 (6 Dependencias) + Constancia Final -> CONCLUIDO"]
```

#### Detalle Técnico por Etapa (Usuario → UI → Validación → API → BD → Respuesta)
- **Etapa 1 (`Etapa1Workflow` / `EstudianteGedipiPortal`):**
  1. `RegistroPropuestaForm` + `BotDuplicidadEngine`: Tesista ingresa título/línea -> `calcularSimilitudPropuesta()` compara palabras clave contra `TESIS_REPOSITORIO_UNDC`. `registrarPropuestaInicial()` exige rol `'Tesista'`.
  2. `SolicitudAsesorSTDForm`: Ingreso de Formato A1, FUT, Asesor (normal UNDC con tope carga o Externo Art. 7) y código `radar_codigo`. *Bug hallado:* el input `<input type="file">` de Declaración Jurada Asesor Externo (`L361`) llama `subirArchivoRealServidor({ filename: f.name })` sin pasar `file: f`. Llama `enviarSolicitudAsesorSTD()` -> escribe en `expedientes` y `notificaciones` -> `PATCH /api/sync/expedientes/:id`.
  3. `DerivacionMesaPartesPanel` -> `derivarExpedienteMesaPartes()` (`Mesa de Partes (STD)` / `Unidad`): valida envío previo A1 -> pasa `subactividad_etapa1 = 'DERIVADO_UNIDAD'`.
  4. `InformeTecnicoAsesorForm` -> `emitirInformeTecnico()` (`Unidad de Investigación`): emite informe técnico.
  5. `ResolucionDecanatoAsesorForm` / `DecanatoDashboard` (`paso-d1`) -> `emitirResolucionAsesor()` (`Decanato`) + `guardarResolucionFirmadaDecanato()` -> escribe en `expedientes` y `resoluciones_firmadas_decanato`.
  6. `notificarPaseEtapa2()` (`Unidad de Investigación`): verifica `rdAsesor`, fija `etapa_actual = 2`.

- **Etapa 2 (`Etapa2Workflow` / `EstudianteGedipiPortal`):**
  1. `SubidaProyectoTesistaPanel` o modal de `EstudianteGedipiPortal`: Tesista adjunta un `File` real (`.pdf`, `<= 25 MB`, `application/pdf`). Llama `await dbService.subirArchivoRealServidor({ file, filename, expedienteId, categoria: 'PROYECTO_PDF' })` ([db.ts:1389-1592](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1389-L1592)).
     - **API / Backend (`server.ts:1563-1691`):** `POST /api/files/upload` pasa `verifyMutationAuthMiddleware`, usa parser manual de `multipart/form-data` (`parseMultipartFormData`), verifica extensión/MIME y guarda en disco `backend/uploads/<timestamp>_<baseClean>`, calcula hash SHA-256 (*bug:* `calcularHashIntegridad(fileBuffer)` serializa `Buffer` a JSON antes de hashear), registra en `bitacora_auditoria_oti` y retorna `url: http://localhost:4000/api/files/...`.
     - Luego `subirProyectoTesis()` actualiza `proyecto_url` en `expedientes` (`PATCH /api/sync/expedientes/:id`).
  2. `VboAsesorPanel` / `DocenteGedipiPortal`: Asesor firma `emitirVboAsesorProyecto()`.
  3. Unidad ejecuta `validarSimilitudEtapa2UI()` (verifica `pctSimilitud <= umbralSim`: `15%` Artículo, `30%` TSP, `20%` Tesis).
  4. `SolicitudJuradoSTDForm` -> `solicitarJuradoMesaPartesSTD()` (`Tesista`/`STD`); `DerivacionComiteSTDPanel` -> `derivarComiteInvestigacionSTD()` (`Unidad`/`STD`).
  5. `SesionComiteTernaForm` / `ComiteInvestigacionDashboard`: Comité propone terna -> `proponerTernaComite()` bloquea si Asesor o Coasesor integra la terna (`Art. 42 RCU 068-2026`, normalizando grados académicos vía `normalizePersonName`).
  6. `ResolucionDecanatoJuradosForm` / `DecanatoDashboard` (`paso-d2`) -> `emitirResolucionJuradosDecanato()` (`Decanato`) -> actualiza `expedientes`, `jurados` y `resoluciones`.
  7. `RecepcionResolucionUnidadPanel` -> `notificarPaseEtapa3()` (`Unidad`), fija `etapa_actual = 3`.

- **Etapa 3 (`Etapa3Workflow` / `DocenteGedipiPortal` / `DecanatoDashboard`):**
  1. `DictamenJuradoIndividualForm` / `DocenteGedipiPortal`: Cada miembro del jurado (`Presidente`, `Secretario`, `Vocal`) emite `APROBADO`, `OBSERVADO` o `DESAPROBADO` vía `emitirDictamenIndividualJurado()`.
     - **Bucle de Subsanación:** Si hay algún `OBSERVADO`, pasa a `estado_expediente = 'OBSERVADO'`. En `SubsanacionObservacionesPanel` llama `subsanarObservacionesProyecto()`. *Contradicción crítica:* `App.tsx:119` bloquea al `Tesista` entrar a `etapa-3`, impidiéndole ver ese panel desde el stepper, Y `subsanarObservacionesProyecto()` **auto-sobrescribe** los dictámenes observados a `'APROBADO'`.
     - **Bucle de Rechazo (`>= 2 DESAPROBADO`):** Marca `estado_expediente = 'RECHAZADO'`, permite `reiniciarExpedienteNuevoTema()` que resetea a `etapa_actual = 1` incrementando `ciclo_intento_tema` y archivando historial en `historial_temas_rechazados`.
     - **Bucle Reasignación RD / Art. 25g:** Soporta inhibición/reasignación de jurado y aplicación de aprobación tácita tras 15 días hábiles sin respuesta.
  2. `ResolucionAprobacionProyectoForm` / `DecanatoDashboard` (`paso-d3`): `emitirResolucionAprobacionProyecto()` exige los 3 votos sin `OBSERVADO`, al menos 2 `APROBADO` y `pctSimilitud <= 20%`. Calcula `fecha_aprobacion_proyecto` y `fecha_vencimiento_2_anios` (Art. 26).
  3. `PaseEtapa4Panel` -> `asentarAprobacionYEtapa4()` (`Unidad`) pasa a `etapa_actual = 4`.

- **Etapa 4 (`Etapa4Workflow` / `EstudianteGedipiPortal` / `DocenteGedipiPortal`):**
  1. Secuencia obligatoria de **3 informes parciales** (`90d`, `180d`, `270d`) en `informes_parciales`.
  2. `registrarInformeParcialTesista()` bloquea Informe 2 si Informe 1 no tiene `conformidad_asesor === 'APROBADO'`, e Informe 3 si Informe 2 no está aprobado (`db.ts:489-500`).
  3. Asesor (o Comité) evalúa vía `evaluarInformeParcialAsesor()` -> actualiza `informes_parciales`.
  4. `ContenedorHabilitacionInformeFinal`: Unidad ejecuta `desbloquearEtapa5()`, validando que los 3 informes estén `APROBADO`, pasando `etapa_actual = 5` y `habilitado_informe_final = true`.

- **Etapa 5 (`Etapa5Workflow` / `EstudianteGedipiPortal` / `DocenteGedipiPortal` / `DecanatoDashboard`):**
  1. Carga Informe Final + DJ IA (`Ley N° 31814`) + V°B° Asesor. *Bug de deadlock circular:* `SubidaInformeFinalPanel.tsx:125` exige `V°B° Asesor` antes de permitir subir el archivo al Tesista, mientras `DocenteGedipiPortal.tsx:170` exige que `informe_final_url` ya exista para mostrar el botón de V°B° al Asesor.
  2. Unidad emite `Constancia de Similitud Anexo 2` (`emitirConstanciaSimilitudAnexo2UI()`).
  3. Jurado emite Aptitud (`dictaminarAptitudJurado()`). *Bug normativo:* el parámetro `juradoRol` no se usa para registrar 3 votos individuales; un único clic de `Jurado Evaluador` marca `sust.aptitud_jurado = 'APTO'` o `'NO_APTO'`. Si es `'NO_APTO'`, `subsanarInformeFinalTesista()` (`db.ts:4370`) también lo convierte automáticamente en `'APTO'` sin revisión posterior del jurado.
  4. `ValidacionTasasSTDPanel` valida comprobante TUPA llamando `validarUnicidadVoucherTupaRemoto()` -> `POST /api/tupa/validate` (`server.ts:1976-2003`) verificando que `numero_operacion_tupa` no esté repetido en `sustentaciones_y_cierre` -> `registrarYValidarPagoTasasSTD()`.
  5. `ResolucionProgramacionSustentacionForm` / `DecanatoDashboard` (`paso-d4`) -> `emitirResolucionSustentacionDecanato()`; luego `habilitarPaseEtapa6()` -> `etapa_actual = 6`.

- **Etapa 6 (`Etapa6Workflow`):**
  1. `ActoSustentacionCalificacionPanel`: Jurado registra calificación cuantitativa (`0-20`), cualitativa y número de acta vía `calificarActoSustentacion()` (`db.ts:4640-4708`). *Bug crítico:* independientemente de la nota o si fue `'DESAPROBADO'`, marca `exp.estado_expediente = 'SUSTENTADO'`, pone `subactividad_etapa6 = 'HOJA_CONFORMIDAD_FIRMADA'` (antes de firmarla) y notifica `"¡Defensa Aprobada!"`.
  2. `HojaConformidadObservacionesPanel`: Jurado llama `firmarHojaConformidadJurados()` (*no disponible en `DocenteGedipiPortal`*).
  3. `PaseEtapa7RepositorioPanel`: Unidad llama `formalizarPaseEtapa7()`, pasando `etapa_actual = 7`.

- **Etapa 7 & Anexo 9 (`Etapa7Workflow` / `BibliotecaDashboard` / `ConstanciaEntregaFinalPanel`):**
  1. Tesista registra `SolicitudInclusionRepositorioPanel` (`solicitarInclusionRepositorioTesista()`).
  2. Unidad deriva a Biblioteca (`derivarABibliotecaCentral()`).
  3. Biblioteca (`BibliotecaCentralPublicacionPanel` o `BibliotecaDashboard`) ingresa Handle/DOI ALICIA/RENATI -> `publicarTesisYRemitirConstanciaBiblioteca()`.
  4. `ConstanciaEntregaFinalPanel` muestra el Semáforo de 6 sellos (`Anexo 9`): `oti_reniec`, `escuela_laboratorio`, `biblioteca_central`, `abastecimiento_patrimonio`, `tesoreria_tupa`, `contabilidad_subvenciones`. *Bug grave:* `getAnexo9NoAdeudo()` ([db.ts:5224-5291](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L5224-L5291)) **devuelve los 6 sellos pre-validados en `true` por defecto**. Con los 6 en `true`, Unidad llama `emitirConstanciaEntregaFinalYConcluir()`, fijando `estado_expediente = 'CONCLUIDO'`.

### 4.4 Flujo 4: Proceso 2 — Ferias FINFO & Logística (Pasos 1 a 10)

```mermaid
flowchart LR
    P1["1. Plan de Trabajo FINFO (Unidad Inv)"] --> P2["2. Derivacion a Decanato/OPP (Unidad Inv)"]
    P2 --> P3["3. Evaluacion POI / CEPLAN (OPP)"]
    P3 -->|"INVIABLE / Observado"| B4["Bucle 4: Reajuste Presupuestal (contador++)"]
    B4 --> P1
    P3 -->|"APROBADO + Cert. CCP"| P4["4. Resolucion Decanal FINFO paso-d5 (Decanato)"]
    P4 --> P5["5. Notificacion DGA via STD (Decanato/STD/UI)"]
    P5 --> P6["6. Formulacion TDR/POI (Unidad Inv)"]
    P6 --> P7["7. Remision TDR a Abastecimiento (Unidad Inv)"]
    P7 --> P8["8. Cotizacion y Orden Servicio OCS (Abastec./DGA)"]
    P8 --> P9["9. Conformidad Tecnica Bienes (Unidad Inv)"]
    P9 --> P10["10. Ejecucion SIAF: Compromiso -> Devengado -> Girado -> Pagado (Tesoreria/DGA)"]
```

- **Detalle de mutadores en `db.ts` (`L2405–L2750` aprox.):** `registrarPlanTrabajoFinfo` (Paso 1), `derivarPlanFinfoADecanatoOpp` (Paso 2), `evaluarPresupuestoCeplanOpp` (Paso 3 — si rechaza incrementa `contador_reajustes_bucle4` y regresa `actividad_actual_finfo = 1`), `emitirResolucionAprobacionFinfo` (Paso 4), `notificarResolucionFinfoADga` (Paso 5), `elaborarTdrRequerimientoFinfo` (Paso 6), `aprobarRequerimientoDgaStd` (Paso 7 — *discrepancia UI:* `TdrRequerimientoForm.tsx:254` etiqueta "Actividad 7 — Decanato / DGA", pero `validarPermisoFinfo` `FINFO_REMITIR_DGA` `db.ts:925` solo permite `'Unidad de Investigación'`), `emitirOrdenServicioFinfo` (Paso 8), `emitirConformidadTecnicaFinfo` (Paso 9), `procesarPagoSiafFinfo` (Paso 10 — fases secuenciales hasta `PAGADO`). Todo sincroniza por `PATCH /api/sync/ferias/:id` bajo `validarTransicionEnPostgres` (`server.ts:1297-1329`).

---

## 5. MAPA DE COMUNICACIÓN ENTRE MÓDULOS

```mermaid
graph LR
    subgraph Core["Nucleo Compartido"]
        DB["DBService singleton (src/services/db.ts)"]
        VAL["Validadores (validarPermisoYPrecondicion / validarPermisoFinfo)"]
        TYPES["Tipos TS (src/types/index.ts)"]
        SIM["BOT Léxico (src/utils/similitud.ts)"]
    end

    subgraph Shells["Orquestadores y Navegacion"]
        APP["App.tsx (Estado raiz + canAccessView)"]
        HDR["Header.tsx + Sidebar.tsx + Stepper.tsx"]
        PORTALES["4 Portales + 9 Dashboards"]
    end

    subgraph Flows["Subprocesos y Transversales"]
        ETAPAS["Etapa1..7Workflow"]
        FINFO["ProcesoFinfoView + finfo/*"]
        GOB["GobernanzaSimilitudEticaPanel"]
        STD["STDBandejaView / Modal / Dropdown"]
        DOC["DocumentViewerModal + CentroDocumentosModal"]
        AUD["AuditoriaProcesosView"]
    end

    API["API Express (:4000) /api/sync/*, /files/*, /auth/*, /public/*"]

    APP -->|"subscribe / getExpedientes"| DB
    HDR -->|"onRoleChange / docsCount"| DB
    PORTALES -->|"Mutaciones + TurnoEstado"| DB
    ETAPAS -->|"Mutaciones E1-E7"| DB
    FINFO -->|"Mutaciones P1-P10"| DB
    GOB -->|"Art.26 / Etica / Anexo1"| DB
    STD -->|"Marcar leido"| DB
    AUD -->|"Audit / Autocompletar / Reset"| DB
    DB --> VAL
    DB --> SIM
    DB <-->|"Fetch async + Outbox"| API
    PORTALES --> DOC
    ETAPAS --> DOC
    FINFO --> DOC
    STD --> DOC
    APP -->|"Renderiza en E2,3,4,5,7"| GOB
```

### 5.1 Mecanismos de Acoplamiento y Estado Compartido
- **Patrón Observer manual:** `DBService` mantiene `private listeners: (() => void)[] = []`. Cada componente visual registra un `useEffect(() => dbService.subscribe(...), [])`. Cualquier mutación llama `this.notify()` al final, re-evaluando el estado desde `localStorage`.
- **Evento DOM Customizado:** `window.dispatchEvent(new CustomEvent('gedipi:toast', ...))` conecta `DBService` (capa de servicio sin React) y componentes de UI con `ToastContainer.tsx`.
- **Estado de Selección de Expediente Compartido:** `localStorage['gedipi_active_exp_id']` es escrito por `App.tsx` y leído por `ProcesoTitulacionView`, pero **varios dashboards ignoran esa llave**: `Etapa1Workflow`, `MesaPartesDashboard`, `BibliotecaDashboard`, `DecanatoDashboard` y `auditoria.autocompletarFlujoE2E` toman por defecto `expedientes[0]` o el primer expediente en etapa.
- **Dependencias Circulares / Inconsistentes Verificadas:**
  1. `backend/package.json:16` declara `"gedipi-undc": "file:.."` (dependencia circular al paquete padre frontend).
  2. `backend/src/seed.ts` duplica un subconjunto de datos en `backend/src/seedData.ts` respecto a `src/data/initialData.ts` (desfase en el número de usuarios semilla: `16` en `src/data/initialData.ts` vs semillas propias de `seedData.ts`).
  3. Duplicación parcial del motor de reglas: `validarPermisoYPrecondicion` vive duplicada entre `src/services/db.ts` (`L245–687`) y `backend/src/server.ts` (`L1027–1168`), pero la versión del backend **omitió** la diferenciación de umbral por modalidad (`15%`/`30%`, dejando fijo `20%`), omitió los checks de transición para Etapas 6/7 en `validarTransicionEnPostgres` y tiene diferencia de operador en `E4_DESBLOQUEAR_ETAPA5`.

---

## 6. BASE DE DATOS Y MODELO DE DATOS (`ingenia_undc` — PostgreSQL 16)

El esquema oficial está definido en [backend/sql/init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L1-L306) y listado en `EXPECTED_TABLES` de [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L154-L171). Utiliza un **diseño híbrido relacional + JSONB**: mantiene columnas escalares indexables para consultas SQL y una columna `datos_adicionales JSONB` que almacena el objeto completo del frontend (que es lo que `GET /api/state` devuelve casi íntegramente).

### 6.1 Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
    usuarios ||--o{ solicitudes_usuario_gedipi : "usuario_creado_id (FK SET NULL)"
    expedientes_titulacion ||--|| jurados_asignados : "expediente_id UNIQUE (FK CASCADE)"
    expedientes_titulacion ||--o{ informes_parciales : "expediente_id (FK CASCADE)"
    expedientes_titulacion ||--|| sustentaciones_y_cierre : "expediente_id UNIQUE (FK CASCADE)"
    usuarios ||..o{ expedientes_titulacion : "tesista_id / asesor_id (sin FK)"
    expedientes_titulacion ||..o{ tramites_std_notificaciones : "expediente_id (sin FK)"
    expedientes_titulacion ||..o{ excedencias_similitud_anexo1 : "expediente_id (sin FK)"
    expedientes_titulacion ||..o{ resoluciones_firmadas_decanato : "codigo_expediente (sin FK)"
    radar_pertinencia ||..o{ expedientes_titulacion : "radar_codigo (sin FK)"

    usuarios {
        varchar_64 id PK
        varchar_255 nombres_apellidos
        varchar_30 codigo_dni UK
        varchar_255 email UK
        varchar_255 password_hash
        boolean debe_cambiar_clave
        varchar_80 rol
        jsonb datos_adicionales
    }

    solicitudes_usuario_gedipi {
        varchar_64 id PK
        varchar_30 dni_codigo
        varchar_255 nombres_apellidos
        varchar_40 estado
        varchar_64 usuario_creado_id FK
        jsonb datos_adicionales
    }

    expedientes_titulacion {
        varchar_64 id PK
        varchar_40 codigo_expediente UK
        varchar_20 nivel_academico
        varchar_50 modalidad
        varchar_64 tesista_id
        varchar_64 asesor_id
        text titulo_tesis
        int etapa_actual
        varchar_40 estado_general
        jsonb datos_adicionales
    }

    jurados_asignados {
        varchar_64 id PK
        varchar_64 expediente_id UK_FK
        varchar_64 presidente_id
        varchar_64 secretario_id
        varchar_64 vocal_id
        varchar_40 dictamen_presidente
        varchar_40 dictamen_secretario
        varchar_40 dictamen_vocal
        boolean aprobacion_tacita_art25g
        jsonb datos_adicionales
    }

    informes_parciales {
        varchar_64 id PK
        varchar_64 expediente_id FK
        int numero_entrega
        varchar_40 estado_asesor
        boolean aprobado_unidad_inv
        jsonb datos_adicionales
    }

    sustentaciones_y_cierre {
        varchar_64 id PK
        varchar_64 expediente_id UK_FK
        numeric_4_2 nota_final_promedio
        varchar_40 resultado_sustentacion
        varchar_60 numero_operacion_tupa
        jsonb constancia_no_adeudo_anexo9
        jsonb datos_adicionales
    }

    tramites_std_notificaciones {
        varchar_64 id PK
        varchar_64 expediente_id
        varchar_50 codigo_tramite_std
        varchar_80 remitente_rol
        varchar_80 destinatario_rol
        boolean leido
        jsonb datos_adicionales
    }

    ferias_finfo_logistica {
        varchar_64 id PK
        varchar_40 codigo_feria UK
        varchar_200 nombre_evento
        numeric_12_2 presupuesto_estimado
        int contador_reajustes_bucle4
        varchar_30 estado_siaf
        int actividad_actual
        jsonb datos_adicionales
    }

    resoluciones_firmadas_decanato {
        varchar_40 paso_id PK
        varchar_80 numero_resolucion
        varchar_50 codigo_expediente
        varchar_120 hash_digital
        jsonb datos_adicionales
    }

    bitacora_auditoria_oti {
        uuid id PK
        varchar_64 usuario_id
        varchar_80 rol_activo
        varchar_100 accion
        varchar_60 entidad_afectada
        varchar_128 hash_integridad
        jsonb detalles
    }

    catalogo_docentes_undc {
        varchar_64 id PK
        varchar_20 dni UK
        varchar_255 email UK
        boolean es_renacyt
        jsonb datos_adicionales
    }

    repositorio_tesis_historicas {
        varchar_64 id PK
        text titulo
        varchar_255 autor
        int anio
        jsonb palabras_clave
    }

    radar_pertinencia {
        varchar_64 id PK
        varchar_40 codigo_publicacion UK
        text titulo_problema
        varchar_30 estado
        jsonb datos_adicionales
    }

    proyectos_investigacion_docente {
        varchar_64 id PK
        varchar_40 codigo_proyecto UK
        varchar_80 modalidad_docente
        numeric_12_2 monto_soles
        varchar_40 estado
        jsonb datos_adicionales
    }

    tramites_especiales_undc {
        varchar_64 id PK
        varchar_50 codigo_std UK
        varchar_60 tipo_tramite
        varchar_40 estado
        jsonb datos_adicionales
    }

    excedencias_similitud_anexo1 {
        varchar_64 id PK
        varchar_40 tipo_registro
        varchar_64 expediente_id
        numeric_5_2 porcentaje_similitud
        varchar_40 estado
        jsonb datos_adicionales
    }
```

### 6.2 Catálogo Detallado de las 16 Tablas en PostgreSQL (`init.sql`)

| # | Tabla PG | Colección API `/ LocalStorage` | Columnas Principales (con tipos SQL exactos) | Restricciones, FKs e Índices | Observaciones Estructurales |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `usuarios` | `users` / `gedipi_undc_users_v1` | `id VARCHAR(64) PK`, `nombres_apellidos VARCHAR(255) NOT NULL`, `codigo_dni VARCHAR(30) UNIQUE`, `email VARCHAR(255) UNIQUE NOT NULL`, `password_hash VARCHAR(255)`, `debe_cambiar_clave BOOLEAN DEFAULT TRUE`, `rol VARCHAR(80) NOT NULL`, `escuela_profesional VARCHAR(150)`, `orcid VARCHAR(50)`, `categoria_docente VARCHAR(50)`, `es_asesor_externo BOOLEAN DEFAULT FALSE`, `asesorias_activas INT DEFAULT 0`, `datos_adicionales JSONB`, `created_at TIMESTAMPTZ` | `PK(id)`, `UNIQUE(codigo_dni)`, `UNIQUE(email)`, `idx_usuarios_rol`, `idx_usuarios_email` | `datos_adicionales` puede filtrar `password_personalizada` porque `sanitizeUserRecord` no la excluye (`server.ts:126`). |
| 2 | `solicitudes_usuario_gedipi` | `solicitudes` / `gedipi_undc_solicitudes_usuario_v1` | `id VARCHAR(64) PK`, `dni_codigo VARCHAR(30)`, `nombres_apellidos VARCHAR(255) NOT NULL`, `email_institucional VARCHAR(255)`, `escuela_profesional VARCHAR(150)`, `estado VARCHAR(40) DEFAULT 'PENDIENTE'`, `usuario_creado_id VARCHAR(64)`, `datos_adicionales JSONB`, `fecha_solicitud TIMESTAMPTZ` | `FK(usuario_creado_id -> usuarios(id) ON DELETE SET NULL)`, `idx_solicitudes_estado` | Guarda credenciales temporales en `datos_adicionales` si fueron aprobadas y sin sanitizar en `/api/state`. |
| 3 | `expedientes_titulacion` | `expedientes` / `gedipi_undc_expedientes_v1` | `id VARCHAR(64) PK`, `codigo_expediente VARCHAR(40) UNIQUE NOT NULL`, `nivel_academico VARCHAR(20)`, `modalidad VARCHAR(50)`, `tesista_id`, `coautor_id`, `asesor_id`, `coasesor_id VARCHAR(64)`, `titulo_tesis TEXT NOT NULL`, `linea_investigacion VARCHAR(150)`, `porcentaje_similitud NUMERIC(5,2)`, `estado_similitud_inicial VARCHAR(40)`, `uso_ia_declarado BOOLEAN`, `detalle_uso_ia TEXT`, `etapa_actual INT`, `estado_general`, `estado_etapa_1..7 VARCHAR(40)`, `resolucion_* VARCHAR(80)`, `porcentaje_turnitin_final NUMERIC(5,2)`, `constancia_similitud_anexo2_nro`, `constancia_sunedu_bachiller_url TEXT`, `ciclo_intento_tema INT`, `datos_adicionales JSONB NOT NULL`, `created_at`, `updated_at TIMESTAMPTZ`, + **6 columnas `ALTER TABLE`**: `radar_codigo VARCHAR(40)`, `escuela_profesional VARCHAR(180)`, `fecha_aprobacion_proyecto DATE`, `fecha_vencimiento_2_anios DATE`, `prorroga_1_anio_solicitada BOOLEAN`, `tipo_embargo_repositorio VARCHAR(40)` | `CHECK (etapa_actual BETWEEN 1 AND 7)`, `UNIQUE(codigo_expediente)`, `idx_expedientes_codigo`, `idx_expedientes_tesista`, `idx_expedientes_asesor`, `idx_expedientes_etapa` | **Total 40 columnas.** No posee FK hacia `usuarios` (`tesista_id`/`asesor_id`) ni hacia `radar_pertinencia`. El frontend lee todo desde `datos_adicionales`. |
| 4 | `jurados_asignados` | `jurados` / `gedipi_undc_jurados_v1` | `id VARCHAR(64) PK`, `expediente_id VARCHAR(64) UNIQUE`, `presidente_id`, `secretario_id`, `vocal_id`, `accesitario_1_id`, `accesitario_2_id VARCHAR(64)`, `fecha_designacion`, `fecha_limite_inhibicion_5_dias`, `fecha_limite_15_dias TIMESTAMPTZ`, `dictamen_presidente`, `dictamen_secretario`, `dictamen_vocal VARCHAR(40)`, `ronda_evaluacion INT DEFAULT 1`, `datos_adicionales JSONB NOT NULL`, + **3 columnas `ALTER TABLE`**: `vocal_2_id VARCHAR(64)`, `vocal_3_id VARCHAR(64)`, `aprobacion_tacita_art25g BOOLEAN` | `FK(expediente_id -> expedientes_titulacion(id) ON DELETE CASCADE)`, `UNIQUE(expediente_id)`, `idx_jurados_expediente` | **Total 18 columnas.** Relación `1:1` estricta por `UNIQUE(expediente_id)`. |
| 5 | `informes_parciales` | `informes` / `gedipi_undc_informes_v1` | `id VARCHAR(64) PK`, `expediente_id VARCHAR(64)`, `numero_entrega INT`, `fecha_programada TIMESTAMPTZ`, `estado_asesor VARCHAR(40)`, `aprobado_unidad_inv BOOLEAN`, `datos_adicionales JSONB NOT NULL` | `FK(expediente_id -> expedientes_titulacion(id) ON DELETE CASCADE)`, `CHECK (numero_entrega IN (1, 2, 3))`, `idx_informes_expediente` | Falta `UNIQUE(expediente_id, numero_entrega)` a nivel DDL (aunque el código intenta generar 3 filas por expediente). |
| 6 | `sustentaciones_y_cierre` | `sustentaciones` / `gedipi_undc_sustentaciones_v1` | `id VARCHAR(64) PK`, `expediente_id VARCHAR(64) UNIQUE`, `fecha_hora_sustentacion TIMESTAMPTZ`, `nota_final_promedio NUMERIC(4,2)`, `resultado_sustentacion VARCHAR(40)`, `fecha_limite_subsanacion_15_dias TIMESTAMPTZ`, `conformidad_jurado_post_sustentacion`, `constancia_entrega_ejemplares_ui`, `constancia_biblioteca_emision BOOLEAN`, `url_repositorio_alicia TEXT`, `codigo_renati VARCHAR(80)`, `constancia_no_adeudo_anexo9 JSONB`, `datos_adicionales JSONB NOT NULL`, + **1 `ALTER TABLE`**: `numero_operacion_tupa VARCHAR(60)` | `FK(expediente_id -> expedientes_titulacion(id) ON DELETE CASCADE)`, `UNIQUE(expediente_id)`, `idx_sustentaciones_expediente` | **Total 14 columnas.** Falta `UNIQUE` SQL en `numero_operacion_tupa` (la unicidad se valida solo por query en `/api/tupa/validate`). |
| 7 | `tramites_std_notificaciones` | `notificaciones` / `gedipi_undc_notificaciones_v1` | `id VARCHAR(64) PK`, `expediente_id`, `codigo_tramite_std`, `asunto`, `mensaje`, `remitente_rol`, `destinatario_rol`, `estado_entrega`, `tipo_evento`, `leido BOOLEAN`, `fecha_hora TIMESTAMPTZ`, `datos_adicionales JSONB NOT NULL` | `idx_std_destinatario`, `idx_std_expediente` | Sin FK a `expedientes_titulacion`. |
| 8 | `ferias_finfo_logistica` | `ferias` / `gedipi_undc_ferias_v1` | `id VARCHAR(64) PK`, `codigo_feria VARCHAR(40) UNIQUE NOT NULL`, `responsable_id`, `nombre_evento VARCHAR(200) NOT NULL`, `presupuesto_estimado NUMERIC(12,2)`, `viabilidad_ceplan`, `certificacion_presupuestal_opp BOOLEAN`, `contador_reajustes_bucle4 INT`, `resolucion_decanato_finfo`, `orden_servicio_nro`, `estado_siaf`, `actividad_actual INT`, `estado_flujo`, `datos_adicionales JSONB NOT NULL`, `created_at TIMESTAMPTZ` | `UNIQUE(codigo_feria)` | Almacena subdocumentos (`plan_trabajo_finfo`, `presupuesto_ceplan_opp`, `tdr_detalle_data`, `orden_compra_servicio`, `conformidad_unidad`, `expediente_siaf`) en `datos_adicionales`. |
| 9 | `resoluciones_firmadas_decanato` | `resoluciones` / `undc_decanato_resoluciones_firmadas_v1` | `paso_id VARCHAR(40) PK`, `numero_resolucion VARCHAR(80) NOT NULL`, `codigo_expediente VARCHAR(50)`, `firmante VARCHAR(150)`, `hash_digital VARCHAR(120)`, `fecha_hora_emision TIMESTAMPTZ`, `datos_adicionales JSONB NOT NULL` | `PK(paso_id)`, `idx_resoluciones_nro` | **Fallo grave de diseño:** `paso_id` (`paso-d1`..`paso-d5`) es la clave primaria global; al firmar otro expediente sobreescribe la fila del expediente anterior. |
| 10 | `bitacora_auditoria_oti` | N/A (solo API `GET /api/auditoria-oti`) | `id UUID PK DEFAULT gen_random_uuid()`, `usuario_id VARCHAR(64)`, `rol_activo VARCHAR(80)`, `accion VARCHAR(100) NOT NULL`, `entidad_afectada VARCHAR(60) NOT NULL`, `registro_id VARCHAR(64)`, `hash_integridad VARCHAR(128)`, `detalles JSONB`, `fecha_evento TIMESTAMPTZ` | `idx_bitacora_entidad`, `idx_bitacora_fecha DESC` | `seedInitialData(pool, true)` ejecuta `TRUNCATE TABLE ... CASCADE` sobre esta tabla (`seed.ts:170`), destruyendo la pista de auditoría. |
| 11 | `catalogo_docentes_undc` | N/A (solo APIs `/api/docentes`, `/api/public/portal`) | `id VARCHAR(64) PK`, `nombre`, `dni UNIQUE`, `email UNIQUE`, `categoria`, `especialidad`, `codigo_renacyt`, `orcid`, `es_renacyt BOOLEAN`, `carga_asesorias INT`, `datos_adicionales JSONB` | `UNIQUE(dni)`, `UNIQUE(email)` | Se expone con `SELECT *` en `/api/public/portal` y `/api/docentes` incluyendo `dni` y `email`. |
| 12 | `repositorio_tesis_historicas` | N/A (solo APIs `/api/repositorio-tesis`, `/api/public/portal`) | `id VARCHAR(64) PK`, `titulo TEXT NOT NULL`, `autor VARCHAR(255) NOT NULL`, `anio INT NOT NULL`, `escuela VARCHAR(150)`, `palabras_clave JSONB DEFAULT '[]'`, `url_alicia TEXT` | `PK(id)` | Única tabla sin columna `datos_adicionales`. El BOT léxico del frontend usa la copia estática `TESIS_REPOSITORIO_UNDC` en `initialData.ts`. |
| 13 | `radar_pertinencia` | `radar` / `gedipi_undc_radar_pertinencia_v1` | `id VARCHAR(64) PK`, `codigo_publicacion VARCHAR(40) UNIQUE NOT NULL`, `titulo_problema`, `linea_investigacion`, `escuela_profesional`, `descripcion`, `publicado_por`, `fecha_publicacion DATE`, `estado VARCHAR(30)`, `datos_adicionales JSONB NOT NULL`, `created_at` | `UNIQUE(codigo_publicacion)`, `idx_radar_codigo` | Consumida tanto en portal público como en Etapa 1 (`SolicitudAsesorSTDForm`). |
| 14 | `proyectos_investigacion_docente` | `proyectosDocentes` / `gedipi_undc_proyectos_docentes_v1` | `id VARCHAR(64) PK`, `codigo_proyecto VARCHAR(40) UNIQUE NOT NULL`, `docente_lider_id`, `docente_lider_nombre`, `modalidad_docente`, `tipo_financiamiento`, `monto_soles NUMERIC(12,2)`, `escuela_profesional`, `linea_investigacion`, `estado`, `datos_adicionales JSONB NOT NULL`, `created_at` | `UNIQUE(codigo_proyecto)`, `idx_proyectos_docentes_estado` | Almacena arreglos de informes trimestrales en `datos_adicionales`. |
| 15 | `tramites_especiales_undc` | `tramitesEspeciales` / `gedipi_undc_tramites_especiales_v1` | `id VARCHAR(64) PK`, `codigo_std VARCHAR(50) UNIQUE NOT NULL`, `tipo_tramite`, `solicitante_nombre`, `solicitante_dni`, `escuela_profesional`, `plazo_dias_habiles INT`, `estado`, `datos_adicionales JSONB NOT NULL`, `created_at` | `UNIQUE(codigo_std)` | Incluye `solicitante_dni` en consulta general `/api/state`. |
| 16 | `excedencias_similitud_anexo1` | `gobernanzaSimilitud` / `gedipi_undc_gobernanza_similitud_v1` | `id VARCHAR(64) PK`, `tipo_registro`, `expediente_id`, `solicitante_nombre`, `porcentaje_similitud`, `umbral_maximo`, `estado`, `datos_adicionales JSONB NOT NULL`, `created_at` | `PK(id)` | Sin FK a `expedientes_titulacion`; aloja tanto `EXCEDENCIA_ETICA` como `ANEXO_1_OTI`. |

---

## 7. INVENTARIO COMPLETO DE BACKEND Y APIs REST

Todos los endpoints se implementan en [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts) (`20` rutas totales, `CORS` abierto para `FRONTEND_URL`, `http://localhost:3000`, `http://127.0.0.1:3000`, cuerpo JSON hasta `40mb`).

| # | Método y Ruta (Líneas) | Parámetros / Payload | Auth y RBAC (`verifyMutationAuth` / `validarTransicion`) | Lógica SQL y Efectos Secundarios | Respuestas y Manejo de Errores | Consumidor Frontend |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET /api/health` (`L373–397`) | Ninguno | Público | `SELECT current_database(), NOW()` | `200` online; `503` si PG caído. | `Header`, `dbService.flushSyncOutbox()` |
| 2 | `GET /api/health/db` (`L400–403`, `L189–370`) | Ninguno | Público | Checks `a` (conexión), `b` (existencia de las 16 `EXPECTED_TABLES`), `c` (escritura/lectura temporal en `bitacora_auditoria_oti`), `d` (**estático** `'OK'`). | `200` si `ok: true`; `503` si falla PG/tablas. | `AuditoriaProcesosView`, `dbService.verificarConexionBaseDatos()` |
| 3 | `GET /api/state` (`L406–486`) | Ninguno | Público (**sin auth**) | `13` queries paralelas en `Promise.all` leyendo `datos_adicionales` (13 colecciones). Aplica `sanitizeUserRecord` (deja `password_personalizada`). | `200` `{ ok, users, ... data }`; `500` en fallo SQL. | `dbService.syncFromPostgres()` al arranque |
| 4 | `POST /api/auth/login` (`L489–591`) | `{ identifier?, email?, password? }` | Público. Fallback `password \|\| '123456'`; `verifyPasswordScrypt` acepta `'undc.2026'`, `'undc2026'`, `'123456'`. | `SELECT` usuario, migra `password_hash` con `scrypt` si faltaba, firma JWT HS256 (`12h`), `INSERT INTO bitacora_auditoria_oti` (`LOGIN_AUTENTICADO_JWT`). | `200 { token, user }`; `400` sin identificador; `401` credenciales inválidas; `500`. | `dbService.loginByCredentials()` (async fire-and-forget) |
| 5 | `PATCH /api/sync/:collection/:id` (`L1335–1391`) | Params `collection`, `id`. Body `{ item \| data, usuarioId, rol }` | `verifyMutationAuthMiddleware` + `validarTransicionEnPostgres` (bypass si no `STRICT_AUTH=true` y sin JWT -> `actorRol='Usuario Autenticado'`). | `BEGIN` -> valida transición -> `upsertSingleCollectionItem` -> `INSERT` bitácora SHA-256 (`SINCRONIZAR_DELTA_*`) -> `COMMIT` / `ROLLBACK`. | `200 { ok, mode: 'DELTA_O1', hash }`; `400`; `401`; `403`; `500`. | `dbService.syncDeltaItemToPostgres()` |
| 6 | `POST /api/sync/:collection` (`L1394–1453`) | Param `collection`. Body `{ data }` (array u objeto) | Igual que #5 | `BEGIN` -> loop `validarTransicionEnPostgres` + `upsertSingleCollectionItem` -> `INSERT` bitácora (`SINCRONIZAR_*`) -> `COMMIT` / `ROLLBACK`. **Sin detección de conflicto concurrente** (last-write-wins). | `200 { ok, syncedItems, hash }`; `400`; `401`; `403`; `500`. | `dbService.syncCollectionToPostgres()` |
| 7 | `POST /api/reset` (`L1456–1468`) | Ninguno | `verifyMutationAuthMiddleware` (**sin verificar rol admin**) | Llama `seedInitialData(pool, true)` -> ejecuta `TRUNCATE TABLE ... CASCADE` sobre **todas las 16 tablas incluyendo `bitacora_auditoria_oti`**. | `200 { ok, message }`; `500`. | `dbService.resetToInitialData()`, `reiniciarDatosPrueba()` |
| 8 | `POST /api/files/upload` (`L1563–1691`) | Multipart (`file`, `filename`, `expedienteId`, `categoria`) o JSON Base64/stub | `verifyMutationAuthMiddleware` | Si multipart: `parseMultipartFormData` máx `25 MB`. Si JSON sin Base64: crea PDF sintético `%PDF-1.4`. Valida extensión `.pdf/.zip/.docx` y MIME. Escribe en `backend/uploads/`. Registra hash en bitácora (*bug:* `JSON.stringify(fileBuffer)`). | `200 { ok, url, filename, hashSha256 }`; `400`; `413`; `500`. | `dbService.subirArchivoRealServidor()` |
| 9 | `GET /api/files/:filename` (`L1693–1712`) | Param `filename`, query `download=1` | Público (**sin auth**) | `path.basename(filename)`, verifica existencia en `UPLOADS_DIR`, envía binario `inline` o `attachment`. | Archivo binario; `404` si no existe. | URLs guardadas en `expedientes` / visor |
| 10 | `GET /api/expedientes` (`L1715–1722`) | Ninguno | Público | `SELECT datos_adicionales FROM expedientes_titulacion ORDER BY created_at ASC` | `200 { count, expedientes }`; `500`. | Consulta REST directa / integración |
| 11 | `POST /api/expedientes` (`L1724–1757`) | Body: objeto `ExpedienteTitulacion` | `verifyMutationAuthMiddleware` + `validarTransicionEnPostgres` | **Sin transacción explícita `BEGIN/COMMIT`** ni inserción en bitácora OTI. Upsert básico que omite varias columnas de cabecera (`resoluciones`, `porcentaje_similitud`, `nivel_academico`, etc.). | `200 { expediente }`; `400`; `403`; `500`. | Endpoint REST alternativo (el FE usa `/api/sync/expedientes`) |
| 12 | `GET /api/finfo` (`L1759–1766`) | Ninguno | Público | `SELECT datos_adicionales FROM ferias_finfo_logistica ORDER BY created_at ASC` | `200 { count, ferias }`; `500`. | Consulta REST directa |
| 13 | `GET /api/std` (`L1768–1775`) | Ninguno | Público | `SELECT datos_adicionales FROM tramites_std_notificaciones ORDER BY fecha_hora DESC` | `200 { count, notificaciones }`; `500`. | Consulta REST directa |
| 14 | `GET /api/auditoria-oti` (`L1777–1784`) | Ninguno | Público | `SELECT * FROM bitacora_auditoria_oti ORDER BY fecha_evento DESC LIMIT 100` | `200 { count, eventos }`; `500`. | `AuditoriaProcesosView.tsx` |
| 15 | `GET /api/docentes` (`L1786–1793`) | Ninguno | Público | `SELECT * FROM catalogo_docentes_undc ORDER BY id ASC` (expone `dni` y `email`) | `200 { count, docentes }`; `500`. | Consulta REST directa |
| 16 | `GET /api/repositorio-tesis` (`L1795–1802`) | Ninguno | Público | `SELECT * FROM repositorio_tesis_historicas ORDER BY id ASC` | `200 { count, tesis }`; `500`. | Consulta REST directa |
| 17 | `GET /api/public/portal` (`L1805–1861`) | Ninguno | Público | 7 queries en paralelo (`radar`, `expedientes`, `proyectosDocentes`, `docentes *`, `tesisHistoricas *`, `sustentaciones`, `jurados`) y construye `carteleraSustentaciones`. | `200 { radarPertinencia, expedientesPublicos, proyectosDocentes, docentes, tesisHistoricas, carteleraSustentaciones }`; `500`. | `PublicPortalPanel.tsx` / `LoginView.tsx` |
| 18 | `GET /api/verificar-documento/:codigo` (`L1864–1973`) | Param `codigo` | Público | Busca por `LIKE '%q%'` (sin longitud mínima) en `resoluciones_firmadas_decanato`, escaneo completo en memoria sobre `expedientes_titulacion`, y `bitacora_auditoria_oti`. | `200 { verificado: true, documento }`; `400`; `404`; `500`. | `PublicPortalPanel.tsx` / `SelloVerificacionDigitalQR` |
| 19 | `POST /api/tupa/validate` (`L1976–2003`) | `{ numeroOperacion, expedienteId }` | Público | Comprueba unicidad de `numero_operacion_tupa` o JSONB `comprobante_pago.numero_operacion` en `sustentaciones_y_cierre` excluyendo `expedienteId`. | `200 { ok: true, unico: true }`; `400`; `409` duplicado; `500`. | `dbService.validarUnicidadVoucherTupaRemoto()` (Etapa 5) |
| 20 | `POST /api/auth/change-password` (`L2006–2035`) | `{ userId?, email?, newPassword }` | **Sin middleware de autenticación ni verificación de clave actual** | Hashea `newPassword` (`>= 6 chars`) con `scrypt`, actualiza `usuarios.password_hash`, `debe_cambiar_clave = FALSE` y elimina `password_temporal` en JSONB. | `200 { ok: true, debe_cambiar_clave: false }`; `400`; `404`; `500`. | `dbService.cambiarPasswordPrimerAcceso()` |

---

## 8. ESTADOS, CANDADOS Y TRANSICIONES DEL SISTEMA

### 8.1 Catálogo de Estados por Entidad

- **`RolUsuario` (`src/types/index.ts:1-14`, 13 valores de unión = 12 roles operativos + legacy):** `'Tesista'`, `'Unidad de Investigación'`, `'Asesor / Coasesor'`, `'Comité de Investigación'`, `'Jurado Evaluador'`, `'Decanato'`, `'Mesa de Partes (STD)'`, `'Biblioteca Central'`, `'OPP / DGA / Logística'` *(rol unificado legacy presente en seed `user-logistica-1`)*, `'OPP'`, `'DGA'`, `'Oficina de Abastecimiento'`, `'Contabilidad / Tesorería'`.
- **`ExpedienteTitulacion.estado_expediente`:** `'BORRADOR'` (en creación/reinicio) -> `'EN_TRAMITE'` -> `'OBSERVADO'` *(bucle Etapa 3)* -> `'RECHAZADO'` *(fin de tema / reinicio a Etapa 1)* -> `'APROBADO'` -> `'SUSTENTADO'` -> `'CONCLUIDO'`.
- **`ExpedienteTitulacion.etapa_actual`:** `1 | 2 | 3 | 4 | 5 | 6 | 7` (con `CHECK BETWEEN 1 AND 7` en PostgreSQL).
- **Subactividades por Etapa:**
  - *Etapa 1:* `'REGISTRO_PROPUESTA' | 'BOT_VALIDADO' | 'INGRESADO_STD' | 'DERIVADO_UNIDAD' | 'INFORME_TECNICO_EMITIDO' | 'RESOLUCION_EMITIDA' | 'NOTIFICADO_PASE_ETAPA2'` *(además `db.ts:292,307,309` acepta estados legacy como `'PENDIENTE_DERIVACION_STD'`, `'EN_EVALUACION_ASESOR_UI'`, `'PENDIENTE_RD_ASESOR'`)*.
  - *Etapa 2:* `'PROYECTO_CARGADO' | 'VBO_ASESOR' | 'SOLICITUD_JURADO_STD' | 'ENVIADO_COMITE' | 'TERNA_PROPUESTA_COMITE' | 'RESOLUCION_DECANATO_JURADOS' | 'NOTIFICADO_JURADO_PASE_ETAPA3'`.
  - *Etapa 3:* `'REVISION_JURADOS' | 'OBSERVACIONES_SUBSANACION' | 'PROYECTO_RECHAZADO_REINICIO' | 'APROBADO_RESOLUCION_DECANATO' | 'PASE_EJECUCION_ETAPA4'`.
  - *Etapa 4:* `'INFORME_1_90D' | 'INFORME_2_180D' | 'INFORME_3_270D' | 'HABILITADO_INFORME_FINAL'`.
  - *Etapa 5:* `'CARGA_INFORME_FINAL' | 'DICTAMEN_APTITUD' | 'SUBSANACION_INFORME_FINAL' | 'VALIDACION_TASAS_STD' | 'RESOLUCION_SUSTENTACION' | 'CITACION_PASE_ETAPA6'`.
  - *Etapa 6:* `'ACTO_SUSTENTACION_PROGRAMADO' | 'ACTA_CALIFICADA' | 'HOJA_CONFORMIDAD_FIRMADA' | 'PASE_REPOSITORIO_ETAPA7'`.
  - *Etapa 7:* `'SOLICITUD_INCLUSION_REPOSITORIO' | 'DERIVADO_BIBLIOTECA' | 'PUBLICADO_REPOSITORIO_ALICIA' | 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO'`.
- **`JuradosAsignados`:** `dictamen_presidente`, `dictamen_secretario`, `dictamen_vocal` $\in$ `'PENDIENTE' | 'APROBADO' | 'OBSERVADO' | 'DESAPROBADO'`.
- **`InformeParcial`:** `numero_informe` $\in$ `1 | 2 | 3`, `estado_envio` $\in$ `'BORRADOR' | 'ENVIADO'`, `conformidad_asesor` $\in$ `'PENDIENTE' | 'APROBADO' | 'OBSERVADO'`.
- **`SustentacionesYCierre`:** `aptitud_jurado` $\in$ `'PENDIENTE' | 'APTO' | 'NO_APTO'`, `pago_tasas_validado` (`boolean`), `hoja_conformidad_firmada` (`boolean`).
- **`FeriaFinfoLogistica`:** `actividad_actual_finfo` (`0..10`), `plan_trabajo_estado` (`'PENDIENTE' | 'BORRADOR' | 'EN_REVISION' | 'APROBADO' | 'OBSERVADO'`), `presupuesto_ceplan_opp.estado` (`'PENDIENTE' | 'APROBADO' | 'INVIABLE' | 'OBSERVADO'`), `estado_pago_siaf` (`'COMPROMISO' | 'DEVENGADO' | 'GIRADO' | 'PAGADO'`).
- **Módulos Complementarios:** `SolicitudUsuarioGEDIPI.estado` (`'PENDIENTE' | 'APROBADO' | 'RECHAZADO'`), `Usuario.estado_gedipi` (`'ACTIVO' | 'PENDIENTE' | 'SUSPENDIDO'`), `TramiteEspecialUNDC.estado` (`'INGRESADO_STD' | 'EN_EVALUACION' | 'APROBADO' | 'DENEGADO'`), `ExcedenciaSimilitudRegistro` (`estado_anexo1`: `'PENDIENTE_OTI' | 'HABILITADO_OTI' | 'RECHAZADO'`; `dictamen_comite_etica`: `'PENDIENTE' | 'ARCHIVADO_CONFORME' | 'CORRECCION_OBLIGATORIA' | 'SANCION_ANULACION_TEMA'`), `RadarPertinenciaItem.estado` (`'VIGENTE' | 'CERRADO'`), `ProyectoInvestigacionDocente.estado` (`'ACTIVO' | 'EN_REVISION' | 'CONCLUIDO'`).

### 8.2 Diagramas de Máquina de Estados

```mermaid
stateDiagram-v2
    [*] --> EN_TRAMITE : E1 Propuesta / Nuevo Expediente
    EN_TRAMITE --> OBSERVADO : Jurado vota OBSERVADO (Etapa 3)
    OBSERVADO --> EN_TRAMITE : Tesista subsana proyecto
    EN_TRAMITE --> RECHAZADO : >=2 votos DESAPROBADO
    RECHAZADO --> BORRADOR : reiniciarExpedienteNuevoTema (Etapa 1, ciclo++)
    BORRADOR --> EN_TRAMITE : Nuevo ciclo Etapa 1
    EN_TRAMITE --> APROBADO : E3 RD Aprobacion Proyecto (Etapa 4..5)
    APROBADO --> SUSTENTADO : E6 calificarActoSustentacion
    SUSTENTADO --> CONCLUIDO : E7 Constancia Entrega Final + 6 sellos Anexo 9
    CONCLUIDO --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> Paso1_Plan : Plan Trabajo UI
    Paso1_Plan --> Paso2_Derivacion : UI deriva Plan
    Paso2_Derivacion --> Paso3_OPP : OPP revisa POI/CEPLAN
    Paso3_OPP --> Paso1_Plan : Bucle 4 (INVIABLE -> contador++)
    Paso3_OPP --> Paso4_RD : OPP APROBADO
    Paso4_RD --> Paso5_DGA : Decanato firma RD (paso-d5)
    Paso5_DGA --> Paso6_TDR : Notificacion DGA
    Paso6_TDR --> Paso7_STD : UI elabora TDR
    Paso7_STD --> Paso8_OCS : UI remite TDR
    Paso8_OCS --> Paso9_Conformidad : Abastecimiento/DGA emite OCS
    Paso9_Conformidad --> Paso10_SIAF : UI firma Conformidad
    Paso10_SIAF --> COMPROMISO
    COMPROMISO --> DEVENGADO : Requiere Conformidad UI
    DEVENGADO --> GIRADO
    GIRADO --> PAGADO
    PAGADO --> [*]
```

### 8.3 Divergencia Crítica de Candados entre Frontend y Backend
En el frontend (`db.ts:245-687`), `validarPermisoYPrecondicion` valida las **29 acciones** (`E1_*` a `E7_*`). En el backend (`server.ts:1027-1332`):
1. Si no hay `STRICT_AUTH=true` y no hay token JWT, `verifyMutationAuthMiddleware` asigna `actor.rol = req.headers['x-gedipi-user-role'] || req.body?.rol || 'Usuario Autenticado'`, y `'Usuario Autenticado'` **bypasea inmediatamente** `validarTransicionEnPostgres` (`server.ts:1176`).
2. `validarTransicionEnPostgres` mapea `etapa_actual === 6` a `'E5_NOTIFICAR_PASE_ETAPA6'` y `etapa_actual === 7` a `'E6_PASAR_ETAPA7'` (`server.ts:1248-1249`), **ninguno de cuyos `case` existe** en el `switch` backend de `validarPermisoYPrecondicion` (`server.ts:1049-1167`), cayendo al `default: return { permitido: true }`.
3. En `E4_DESBLOQUEAR_ETAPA5`, el frontend exige `infs.length >= 3 && infs.every(...)` (`db.ts:521`), mientras el backend evalúa `if (infs.length >= 3 && !infs.every(...))` (`server.ts:1134`): **si `infs.length < 3` el backend permite desbloquear Etapa 5**.

---

## 9. SIMULACIONES REALISTAS Y VALIDACIÓN DE FLUJOS

> [!IMPORTANT]
> **Distinción Probatoria:** Los resultados marcados como **[Comprobado Estáticamente]** reflejan lógica leída línea por línea en `src/` y `backend/src/`. Los efectos de red/BD marcados como **[Esperado en Runtime]** deducen el comportamiento si se levantaran Vite `:3000`, Express `:4000` y PostgreSQL `:5432` (no ejecutados en esta auditoría solo lectura).

### 9.1 Escenario 1: Flujo Normal Happy Path (Expediente `exp-undc-2026-001` y Nuevo Expediente)
- **Actor/Datos:** `user-tesista-1` (`Bach. Carlos Alberto Mendoza Vega`, `STD-2026-00412`) -> Nuevo título inédito `"Sistema Edge de Riego en Palto Hass - Cañete"`.
- **Recorrido comprobado estáticamente:**
  1. BOT léxico (`similitud.ts`) devuelve `< 20%` -> `enviarSolicitudAsesorSTD()` pasa candado `E1_ENVIAR_SOLICITUD_STD`, pone `subactividad_etapa1 = 'INGRESADO_STD'`.
  2. STD (`Mesa de Partes`) -> `derivarExpedienteMesaPartes()` pasa `E1_DERIVAR_STD` -> `DERIVADO_UNIDAD`.
  3. UI -> `emitirInformeTecnico()` -> Decanato (`paso-d1`) -> `emitirResolucionAsesor()` + `guardarResolucionFirmadaDecanato()` -> UI `notificarPaseEtapa2()` (`etapa_actual = 2`).
  4. Tesista selecciona `.pdf` (`<= 25 MB`) -> `subirArchivoRealServidor({ file })` dispara `POST /api/files/upload` **[Esperado en Runtime: HTTP `200`, archivo guardado en `backend/uploads/`]** -> `subirProyectoTesis()` -> Asesor `emitirVboAsesorProyecto()` -> UI `validarSimilitudEtapa2UI()` -> STD/UI `solicitarJuradoMesaPartesSTD()` / `derivarComiteInvestigacionSTD()` -> Comité `proponerTernaComite()` (Art. 42 bloquea si el Asesor estuviera en la terna) -> Decanato `paso-d2` -> UI `etapa_actual = 3`.
  5. Tres jurados votan `'APROBADO'` -> Decanato `paso-d3` (`RD Aprobación Proyecto` + `fecha_vencimiento_2_anios`) -> UI `etapa_actual = 4`.
  6. Tesista carga Informe 1 (`90d`), Asesor aprueba -> desbloquea Informe 2 (`180d`), Asesor aprueba -> desbloquea Informe 3 (`270d`), Asesor aprueba -> UI `desbloquearEtapa5()`.
  7. *Fricción detectada:* En Etapa 5, UI `SubidaInformeFinalPanel` exige V°B° de Asesor antes de subir final, pero `EstudianteGedipiPortal` permite subir `subirInformeFinalTesista()` directo; luego UI emite `Anexo 2`, Jurado declara `'APTO'`, STD valida TUPA vía `POST /api/tupa/validate` **[Esperado en Runtime: `200 unico: true`]**, Decanato emite `paso-d4`, UI pasa a Etapa 6, Jurado califica Acta + Firma Hoja Conformidad, UI pasa a Etapa 7, Tesista solicita Repositorio, UI deriva a Biblioteca, Biblioteca publica Handle/DOI, Anexo 9 tiene 6/6 sellos (pre-cargados en `true`!) y UI emite `Constancia de Entrega Final` -> `estado_expediente = 'CONCLUIDO'`.

### 9.2 Escenario 2: Errores de Validación, Seguridad y Reglas Normativas
- **Caso A (Tesista intenta emitir RD de Asesor):** Invocación a `dbService.emitirResolucionAsesor()` como `Tesista` -> **[Comprobado Estáticamente]** lanza `Error('Permiso denegado (Tesista): Solo [Decanato] puede emitir...')` (confirmado también por aserción en `tests/run-tests.js:1214-1220`).
- **Caso B (Archivo `.exe` o `> 25 MB` en carga PDF):** `subirArchivoRealServidor()` (`db.ts:1419,1435`) rechaza inmediatamente en cliente con `{ ok: false, error }` antes de red. Y si se fuerza llamada directa al servidor, `server.ts:1612-1632` devuelve HTTP `413` o `400`.
- **Caso C (Voucher TUPA duplicado):** Si se envía un `numeroOperacion` ya presente en otro `expediente_id` de `sustentaciones_y_cierre`, `POST /api/tupa/validate` (`server.ts:1991-1997`) **[Comprobado Estáticamente / Esperado en Runtime]** devuelve HTTP `409` con `expedienteConflicto`.
- **Caso D (Similitud 24% en Tesis de Pregrado):** `getUmbralSimilitudPorModalidad` retorna `20`. `validarPermisoYPrecondicion('E2_VALIDAR_SIMILITUD_UI')` y `'E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2'` deniegan con `denyLock` y bloquean avance.
- **Caso E (Falla de Login Real vs UI):** Si un atacante conoce solo el email `decanato.ingenieria@undc.edu.pe` sin saber la clave personalizada en PG, `LoginModal` (`L39-L47`) **[Comprobado Estáticamente]** ni siquiera valida `password` y otorga acceso local total como Decano.

### 9.3 Escenario 3: Cancelación, Rechazo y Bucles de Retroceso
- **Rechazo Temático Etapa 3 (`>= 2 DESAPROBADO`):** `emitirDictamenIndividualJurado` marca `estado_expediente = 'RECHAZADO'` y `subactividad_etapa3 = 'PROYECTO_RECHAZADO_REINICIO'`. Al invocar `reiniciarExpedienteNuevoTema(id, nuevoTitulo)`, **[Comprobado Estáticamente]** reinicia `etapa_actual = 1`, `ciclo_intento_tema++`, limpia resoluciones/dictámenes de ese tema y guarda el intento previo en `historial_temas_rechazados`.
- **Bucle 4 en FINFO:** En Paso 3 (`EvaluacionCeplanOppPanel`), si OPP evalúa como `'INVIABLE'` vía `evaluarPresupuestoCeplanOpp(feriaId, { viable: false, ... })`, **[Comprobado Estáticamente]** incrementa `contador_reajustes_bucle4`, cambia `plan_trabajo_estado = 'OBSERVADO'` y retrocede `actividad_actual_finfo = 1` para que la Unidad reformule presupuesto.

### 9.4 Escenario 4: Modificaciones, Subsanación y Excedencias RCO 503-2025
- **Subsanación Etapa 3 vs Trampa:** Tesista en sesión no puede abrir `etapa-3` en menú por `App.tsx:119`, lo que rompe el acceso directo a `SubsanacionObservacionesPanel` desde el stepper. Si se ejecuta `subsanarObservacionesProyecto()`, **[Comprobado Estáticamente]** muta automáticamente los dictámenes `'OBSERVADO'` a `'APROBADO'`, saltándose la nueva revisión del Jurado.
- **Vigencia Art. 26 y Comité de Ética:** `GobernanzaSimilitudEticaPanel` permite registrar descargo del tesista (`presentarDescargoExcedencia`) y dictamen del Comité de Ética (`emitirDictamenComiteEtica`), además de solicitar prórroga de 1 año (`solicitarProrroga1AnioArt26`). **[Comprobado Estáticamente]**: el panel UI restringe botones a `esComiteOUnidad`, pero los métodos en `dbService` (`L5825-5888`) no llaman `assertPermiso()`, por lo que no hay candado de negocio en servicio ni validación específica en `validarTransicionEnPostgres` para `gobernanzaSimilitud`.

### 9.5 Escenario 5: Concurrencia y Colisiones (Multi-usuario / Multi-expediente)
- **Caso A (Colisión de Resoluciones Decanales):** Decanato firma `paso-d1` para `exp-001` -> se guarda en `resoluciones_firmadas_decanato` con `PK paso_id = 'paso-d1'`. Acto seguido firma `paso-d1` para `exp-004` -> **[Comprobado Estáticamente en `init.sql:180`, `db.ts:1753`, `server.ts:442`]** la cláusula `ON CONFLICT (paso_id) DO UPDATE` y el mapa `actuales[registro.stepId]` **sobrescriben** el registro anterior.
- **Caso B (Batch Sync `POST /api/sync/:collection` en concurrencia):** Si la Unidad modifica `exp-001` y simultáneamente un Asesor modifica `exp-002`, cuando `syncKeyToPostgres` detecta >1 diferencia o cae al respaldo batch, envía todo el array `expedientes` vía `POST /api/sync/expedientes`. Al no haber `version` / ETag / bloqueo optimista, la petición más lenta **[Esperado en Runtime]** pisa los cambios recientes del otro usuario en PostgreSQL (**Lost Update**).

### 9.6 Escenario 6: Caída de Backend y Recuperación Offline Outbox
- **Durante la caída de `:4000`:** Usuario ejecuta mutación en Etapa 2 o sube PDF:
  1. `safeSetItem()` ya persistió el cambio en `localStorage` -> UI muestra éxito inmediato optimista.
  2. `syncDeltaItemToPostgres()` falla `fetch()` (`catch`) -> encola en `localStorage['gedipi_sync_outbox']`.
  3. En `subirArchivoRealServidor()` (`db.ts:1532-1554`): si el PDF pesa `<= 1.5 MB`, convierte el binario a `data:application/pdf;base64,...`, lo guarda en el expediente y lo encola en `gedipi_sync_outbox` para `POST /api/files/upload`; **si pesa `> 1.5 MB` (hasta `25 MB`)**, crea un `URL.createObjectURL(file)` (`blob:...`) **y NO lo encola en el outbox** — al recargar el navegador, ese `blob:` muere irremediablemente.
- **Recuperación:** Al volver el backend, el temporizador cada `15 s` o el evento `online` llama `flushSyncOutbox()` (`db.ts:1198-1246`), verifica `/api/health` y drena la cola secuencialmente. *Riesgo:* `enqueueSyncOutbox()` deduplica por `q.method === entry.method && q.endpoint === entry.endpoint` (`db.ts:1182`): si se encolan 2 subidas PDF offline seguidas (`POST /files/upload`), la segunda **sobreescribe** la primera en la cola.

### 9.7 Auditoría del Suite de Pruebas Automatizadas (`tests/run-tests.js`)
Al inspeccionar [tests/run-tests.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tests/run-tests.js#L1-L1252):
- **Suites 1 a 11 (con numeración hasta 11 + salto a Suite 14 en líneas `780` -> `945`):** Evalúan **funciones simuladas/reimplementadas localmente dentro del propio `run-tests.js`** (no importan el código real de React ni Express), lo cual produce **falsos positivos de seguridad** (ej. evalúa un validador ficticio de PIN de Decano cuando `ModalFirmaResolucionDecanal` real acepta cualquier cadena `>= 4` chars y `DecanatoDashboard` ignora el parámetro `_pin`).
- **Suite 14 (`L945–1233`):** Sí transpila e importa en memoria el módulo real `src/services/db.ts` (y opcionalmente `backend/dist/server.js` si ya fue compilado) con `localStorage` mockeado, probando candados reales de `validarPermisoYPrecondicion`, `validarPermisoFinfo`, `obtenerEstadoTurno*` y `emitirResolucionAsesor`. No levanta Express ni PostgreSQL en vivo.

---

## 10. INCONSISTENCIAS, RIESGOS, BUGS Y FALENCIAS CRÍTICAS

### CRÍTICO (Riesgos de Seguridad Extrema, Pérdida de Datos o Corrupción Normativa)

1. **Autenticación Bypass / Backdoor y Cambio Libre de Roles sin Credenciales**
   - **Evidencia:** [LoginModal.tsx:37–57](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginModal.tsx#L37-L57) (no valida `password`), [LoginView.tsx:59–175](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx#L59-L175) (acceso en 1 clic a los 12 roles), [db.ts:1811–1829](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1811-L1829) (`validInstitutionalPasses = ['undc.2026', 'undc2026', '123456']` aceptadas para cualquier usuario incluyendo Decano/UI), [server.ts:538–542](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L538-L542) (`password || '123456'` y `verifyPasswordScrypt` acepta esas claves maestras universales), `Header.tsx` / `ProcesoFinfoView.tsx` (`switchRole` libre sin autenticación).
   - **Consecuencia:** Cualquier persona puede suplantar al Decano, Unidad de Investigación o Tesorería sin conocer la contraseña real.

2. **Restablecimiento de Contraseña Sin Autenticación ni Clave Actual + Fuga en Texto Plano**
   - **Evidencia:** [server.ts:2006–2035](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L2006-L2035) (`POST /api/auth/change-password` carece de `verifyMutationAuthMiddleware` y no solicita contraseña actual); [db.ts:5442](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L5442) (almacena `password_personalizada` en texto plano en `localStorage`/JSONB); [server.ts:124–128](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L124-L128) (`sanitizeUserRecord` olvida excluir `password_personalizada`); `GET /api/state` (`server.ts:406`) es completamente público y entrega usuarios/solicitudes/datos personales.
   - **Consecuencia:** Account Takeover (toma de control de cualquier cuenta enviando `email + newPassword`) y exposición pública de contraseñas temporales/personalizadas y DNIs.

3. **Bypass Total de Autorización y Máquina de Estados en Backend por Defecto**
   - **Evidencia:** [server.ts:130–152](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L130-L152) (`STRICT_AUTH === 'true'` no está activo por defecto; confía en headers `X-GEDIPI-User-Role` / `body.rol` spoofables o asigna `'Usuario Autenticado'`), [server.ts:1176](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1176) (`'Usuario Autenticado'` y `'SISTEMA'` omiten toda validación en `validarTransicionEnPostgres`), [server.ts:1184](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1184) (inserciones nuevas omiten validación), y `server.ts:1248–1249` mapea Etapas 6/7 a casos ausentes del `switch`.
   - **Consecuencia:** Cualquier llamada HTTP sin JWT o falsificando cabecera `X-GEDIPI-User-Role: Decanato` puede saltar candados reglamentarios en PostgreSQL.

4. **Reset Destructivo Global (`TRUNCATE CASCADE`) Sin Autorización de Administrador ni Borrado Seguro de Auditoría**
   - **Evidencia:** [server.ts:1456–1468](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1456-L1468) -> [seed.ts:170](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/seed.ts#L170) ejecuta `TRUNCATE TABLE ... bitacora_auditoria_oti ... usuarios CASCADE`. Además `db.ts:1742` llama a `/reset` sin headers.
   - **Consecuencia:** Un usuario o petición anónima (sin `STRICT_AUTH=true`) borra **toda la base de datos institucional**, incluida la bitácora forense de auditoría OTI.

5. **Condición de Carrera en Arranque, Split-Brain de Persistencia y Colisión de PK en Resoluciones**
   - **Evidencia:** [db.ts:1025–1029](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1025-L1029) (`initDatabase` síncrono + `syncFromPostgres` asíncrono; si el backend tarda en responder o un usuario muta antes, `syncFromPostgres` sobreescribe el estado local); `safeSetItem` ([db.ts:1048–1059](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1048-L1059)) escribe en `localStorage` antes de validar en backend y nunca revierte ante HTTP `401/403`; [init.sql:180](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L180) + [db.ts:1753](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1753) usan `paso_id` (`paso-d1`..`paso-d5`) como clave única global en `resoluciones_firmadas_decanato`.
   - **Consecuencia:** Falsa confirmación visual si el servidor rechaza por `403`, pérdida silenciosa de cambios concurrentes y destrucción de resoluciones firmadas cuando existen 2 o más expedientes.

6. **Candados Normativos Rotos o Pre-Aprobados en Flujo de Titulación (`db.ts`)**
   - **Evidencia exacta:**
     - `crearNuevoExpediente` ([db.ts:2001–2014](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L2001-L2014)) pre-crea jurados asignados y `resolucion_jurado` ficticia desde Etapa 1 antes de pasar por Comité y Decanato.
     - `subsanarObservacionesProyecto` (Etapa 3) y `subsanarInformeFinalTesista` ([db.ts:4370](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L4370)) auto-aprueban al estudiante a `'APROBADO'` / `'APTO'` sin revisión posterior del Jurado.
     - `dictaminarAptitudJurado` ([db.ts:4259–4289](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L4259-L4289)) ignora `juradoRol` — un solo voto declara `'APTO'` toda la tesis en vez de exigir consenso del colegiado.
     - `calificarActoSustentacion` ([db.ts:4684–4705](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L4684-L4705)) marca `estado_expediente = 'SUSTENTADO'`, marca `HOJA_CONFORMIDAD_FIRMADA` y notifica `"¡Defensa Aprobada!"` aunque el alumno salga `'DESAPROBADO'`.
     - `getAnexo9NoAdeudo` ([db.ts:5224–5291](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L5224-L5291)) pre-inicializa las **6 dependencias de No Adeudo en `validado: true`** por defecto, anulando el candado real de cierre.

---

### ALTO (Fallas Funcionales Severas, Bloqueos de Flujo o Riesgos de Diseño)

7. **Bloqueo Circular entre `SubidaInformeFinalPanel` y `DocenteGedipiPortal` en Etapa 5**
   - **Evidencia:** [SubidaInformeFinalPanel.tsx:125–128](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/SubidaInformeFinalPanel.tsx#L125-L128) impide al Tesista subir el Informe Final sin `V°B° del Asesor`, mientras [DocenteGedipiPortal.tsx:170](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L170) solo lista `E5_VBO_FINAL` en la bandeja del Asesor cuando ya existe `exp.informe_final_url` (aunque `EstudianteGedipiPortal.tsx:963` lo permite sin V°B°).

8. **Bloqueo de Acceso a Etapa 3 para Tesista Impide Subsanar Observaciones desde el Flujo**
   - **Evidencia:** [App.tsx:119](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L119) retorna `false` para `rol === 'Tesista' && view === 'etapa-3'`, ocultando o bloqueando el ingreso al formulario `SubsanacionObservacionesPanel`.

9. **Sobrescritura Silenciosa de Archivos `.env` y Fuga de Pool de Conexiones en Arranque Backend**
   - **Evidencia:** [backend/src/config/db.ts:22,150–179](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L150-L179) prueba contraseñas por fuerza bruta dev, reasigna `pool` sin cerrar el `pool` inicial (`L22`) y **sobrescribe `.env` y `backend/.env`** en disco cada vez que arranca fuera de producción.

10. **Cálculo Incorrecto de Hash SHA-256 en Archivos Subidos (`server.ts`) y Firma Simulada en Decanato**
    - **Evidencia:** [server.ts:181–184, 1648](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L181-L184) pasa `fileBuffer` (un objeto `Buffer`) a `calcularHashIntegridad`, que ejecuta `JSON.stringify(data)` (`{"type":"Buffer","data":[...]}`), generando un hash sobre la representación JSON y **no sobre los bytes crudos del PDF** (discrepa del hash real SHA-256). Por su parte, [ModalFirmaResolucionDecanal.tsx:48–69](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L48-L69) solo verifica `pin.length >= 4` y [DecanatoDashboard.tsx:229–247](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DecanatoDashboard.tsx#L229-L247) descarta `_pin` y usa un hash FNV/Murmur casero etiquetado `SHA256:...`.

11. **Verificación de Documentos Demasiado Permisiva (`LIKE '%q%'`) y Exposición de PII Pública**
    - **Evidencia:** [server.ts:1864–1973](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1864-L1973) acepta cualquier carácter único (`GET /api/verificar-documento/2` o `a`) haciendo `LIKE '%q%'` y escaneando toda la tabla `expedientes_titulacion`, validando documentos falsos por coincidencia parcial de un dígito. Además `/api/public/portal` y `/api/docentes` (`server.ts:1788, 1811`) devuelven `SELECT *` con DNI/correo personal del padrón docente.

12. **Portal Docente y Vistas Administrativas Desalineadas de Multi-Expediente y Flujo**
    - **Evidencia:**
      - [DocenteGedipiPortal.tsx:755](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L755) al pulsar `"DESCARGAR / VER PDF ADJUNTO"` en evaluación de tesis/informes abre `FORMATO_A1` sintético en vez del PDF real subido (`proyecto_url`/`informe_final_url`).
      - `DocenteGedipiPortal` no expone la acción `firmarHojaConformidadJurados()` (Paso 6.2).
      - `Etapa1Workflow.tsx:43`, `MesaPartesDashboard.tsx:47` y `BibliotecaDashboard.tsx:43` seleccionan por defecto el primer expediente (`expedientes[0]`) ignorando `gedipi_active_exp_id`, y `BibliotecaDashboard` guarda metadatos en `sustentacion` sin completar todos los flags del flujo principal de `dbService`.

---

### MEDIO (Inconsistencias de Negocio, Pérdida Offline Parcial o Desvíos Backend/UI)

13. **Subidas PDF Simuladas Solo Texto en Formularios Secundarios y Pérdida de Archivos > 1.5 MB Offline**
    - **Evidencia:** [SolicitudAsesorSTDForm.tsx:361](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/SolicitudAsesorSTDForm.tsx#L361) y [SubidaInformeFinalPanel.tsx:132](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/SubidaInformeFinalPanel.tsx#L132) omiten enviar `file` en `subirArchivoRealServidor()`, generando stubs `%PDF-1.4` de texto en backend (`server.ts:1603`). Además, [db.ts:1532–1554](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1532-L1554) solo encola en outbox archivos offline `<= 1.5 MB`; los mayores reciben una `blob:` URL efímera sin reintento. A su vez `enqueueSyncOutbox` (`db.ts:1182`) colisiona por `method + endpoint`, pisando subidas previas pendientes.

14. **Desalineación FINFO Paso 7 (`TdrRequerimientoForm`) y Backend FINFO Parcial**
    - **Evidencia:** [TdrRequerimientoForm.tsx:254](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/finfo/TdrRequerimientoForm.tsx#L254) etiqueta el Paso 7 como *"Actividad 7 — Decanato / DGA"*, pero `validarPermisoFinfo('FINFO_REMITIR_DGA')` (`db.ts:925`) y `server.ts:1309` solo autorizan a `'Unidad de Investigación'`.

15. **URL del Backend Hardcodeada Ignorando `.env` + Sin `server.proxy` en Vite**
    - **Evidencia:** [db.ts:94](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L94) fija `const BACKEND_API_URL = 'http://localhost:4000/api';` sin leer `import.meta.env.VITE_API_URL` (pese a que `.env` y `db.ts` la escriben), y [vite.config.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/vite.config.ts) no configura proxy. Imposible desplegar fuera de `localhost` sin recompilar o editar código.

16. **Divergencia de Reglas Entre Validador Frontend y Validador Backend**
    - **Evidencia:** `server.ts:1085` usa umbral fijo `20%` (ignorando `15%` Artículo y `30%` TSP definidos en `db.ts:220-225`); `server.ts:1134` permite desbloquear Etapa 5 si `informes.length < 3`; `server.ts:1724` (`POST /api/expedientes`) omite transacción y columnas SQL respecto a `upsertSingleCollectionItem`; métodos de `Gobernanza` (`db.ts:5825-5888`) carecen de `assertPermiso` en el servicio.

17. **Discrepancia en Número Real de Roles vs Documentación/Tests**
    - **Evidencia:** `LOGIN_VIEW` / `tests/run-tests.js` hablan estrictamente de **12 roles**, mientras `RolUsuario` en [types/index.ts:1–14](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/types/index.ts#L1-L14) define **13 miembros** (incluyendo el legacy `'OPP / DGA / Logística'`, activo en `INITIAL_USERS` `user-logistica-1`), causando mapeos especiales en `matchesRol`.

---

### BAJO / OBSERVACIÓN (Deuda Técnica, Código Muerto, UI Simulada y Pruebas Engañosas)

18. **Código Muerto, Props Desconectadas y Vistas Huérfanas (`App.tsx`, `Header.tsx`, `ProcesoTitulacionView.tsx`)**
    - **Evidencia:** Vista `'formatos'` (`App.tsx:574–677`); `Header.tsx:29–65` ignora `onOpenGestionExpedientes`, `onResetFactoryData` y `codigoStdActivo` dejando inaccesible `GestionExpedientesModal`; bloque `ProcesoTitulacionView.tsx:132–304` inalcanzable; `PdfUploadPreview.tsx` (238 líneas) sin uso; 4 stubs `Etapa{1,2,5,7}*.tsx` sin uso; `docs/tesis/03_Capitulo_III_Hipotesis_Variables.md` vacío (`0 B`).
19. **Módulo de Correo Simulado y Check `d` de Diagnóstico Estático**
    - **Evidencia:** [BuzonCorreoModal.tsx:73–140](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/notifications/BuzonCorreoModal.tsx#L73-L140) genera correos ficticios fijos en código; [server.ts:198](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L198) (`d_conexion_interfaz_frontend`) responde `'OK'` estático en `/api/health/db`.
20. **Logs y Documentación Desactualizados**
    - **Evidencia:** [backend/src/config/db.ts:194](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L194) imprime `Esquema relacional (10 tablas)` cuando son **16 tablas**; `backend/src/server.ts:405` comenta `9 colecciones` cuando son **13 colecciones**; `db.ts:1760` calcula contador documental como `18 + firmadas` cuando `DocumentViewerModal` tiene **21 plantillas**; `backend/package.json:16` contiene dependencia circular `"gedipi-undc": "file:.."`.
21. **Cobertura Ilusoria en Suites 1–11 de `tests/run-tests.js`**
    - **Evidencia:** Solo la Suite 14 (`L945–1233`) prueba código real de `db.ts`; las Suites 1–11 ejecutan clones locales simplificados que ocultan los bugs de PIN, `etapa-3` para Tesista o Etapa 5/6/Anexo 9.

---

## 11. FRÁGILES PUNTOS DE INTEGRACIÓN Y DEUDA TÉCNICA PRIORIZADA

1. **Dualidad Relacional vs JSONB (`datos_adicionales`):** El backend extrae 13 colecciones directamente desde `datos_adicionales`, dejando decenas de columnas SQL relacionales (`estado_etapa_1..7`, `dictamen_presidente`, etc.) sin usarse en lectura (`GET /api/state`), generando riesgo de desincronización si alguien consulta SQL directo o usa `/api/expedientes`.
2. **Dependencia Total de `localStorage` para Verdad Operativa:** Aún con PostgreSQL arriba, múltiples sesiones o navegadores no reciben actualizaciones en tiempo real (`WebSocket`/SSE/polling de lectura) y el último batch `POST /api/sync/:collection` pisa cambios intermedios.
3. **Mutaciones Síncronas Sin Rollback ante HTTP `403`:** La interfaz da retroalimentación optimista instantánea antes de saber si PostgreSQL aceptó o rechazó la operación.

---

## 12. HOJA DE RUTA RECOMENDADA PARA ETAPA 2 (SUJETA A AUTORIZACIÓN)

> [!CAUTION]
> **Ninguno de estos cambios ha sido ejecutado.** Se presentan priorizados para su revisión y aprobación explícita antes de intervenir el código o la base de datos.

### Prioridad P0 — Crítica (Seguridad, Autorización y Cierre Normativo Real)
1. **Eliminar credenciales maestras hardcodeadas y accesos sin clave:** Retirar `validInstitutionalPasses` (`db.ts`, `server.ts`), exigir contraseña en `LoginModal` y `POST /api/auth/login`, proteger `POST /api/auth/change-password` con JWT + validación de clave actual, eliminar `password_personalizada` de texto plano y añadirla a `sanitizeUserRecord`.
2. **Activar RBAC estricto y Auth en Servidor:** Exigir JWT verificado en toda mutación (`PATCH/POST /api/sync/*`, `POST /api/files/upload`, `POST /api/expedientes`), restringir `POST /api/reset` solo a un perfil administrativo y proteger la tabla `bitacora_auditoria_oti` contra `TRUNCATE`.
3. **Corregir Candados Normativos Rotos:**
   - Inicializar los 6 sellos de `getAnexo9NoAdeudo()` en `false` por defecto.
   - Registrar los 3 votos individuales de `dictaminarAptitudJurado()`, eliminar auto-aprobación en `subsanarObservacionesProyecto()` y `subsanarInformeFinalTesista()`.
   - Distinguir `'APROBADO'` vs `'DESAPROBADO'` en `calificarActoSustentacion()`, evitando marcar como aprobado un acto reprobado.
   - No pre-generar `resolucion_jurado` dentro de `crearNuevoExpediente()`.
4. **Corregir PK de `resoluciones_firmadas_decanato`:** Usar clave compuesta `(expediente_id, paso_id)` o UUID propio para no sobrescribir resoluciones entre expedientes.

### Prioridad P1 — Alta (Coherencia Funcional, Archivos e Integridad de Datos)
5. **Desbloquear Flujos Inconsistentes de UI:** Permitir al Tesista acceso de solo subsanación cuando `estado_expediente === 'OBSERVADO'` en Etapa 3; resolver deadlock circular de V°B° en Etapa 5 entre `SubidaInformeFinalPanel` y `DocenteGedipiPortal`; enlazar el PDF real en `DocenteGedipiPortal.tsx:755` y agregar firma de Hoja de Conformidad (6.2) para Jurados; corregir etiqueta de Paso 7 FINFO en `TdrRequerimientoForm`.
6. **Corregir Hash Real de Archivos y Uploads FormData:** Cambiar `calcularHashIntegridad(fileBuffer)` para digerir bytes binarios puros de `Buffer` en `POST /api/files/upload` y pasar `file: File` real en `SolicitudAsesorSTDForm` y `SubidaInformeFinalPanel`.
7. **Sincronizar Configuración y Endurecer Endpoints Públicos:** Leer `import.meta.env.VITE_API_URL` en `db.ts`, exigir longitud mínima y coincidencia exacta (o prefijo controlado) en `GET /api/verificar-documento/:codigo`, omitir DNI/email privado en `/api/public/portal` y `/api/docentes`, y desactivar la sobrescritura automática de `.env` en `backend/src/config/db.ts`.
8. **Paridad Validador Frontend ↔ Backend y Control de Concurrencia:** Unificar reglas de umbral (`15%`/`20%`/`30%`), Etapas 6–7 y `E4_DESBLOQUEAR_ETAPA5` en un único módulo compartido (o sincronizado), agregar control optimista (`version` / `updated_at`) y manejo de rollback/re-sync si backend responde `403`/`409`.

### Prioridad P2 — Media / Baja (Mantenibilidad, Limpieza y Tests Reales)
9. **Limpieza de Código Muerto y Reconexión UI:** Conectar o retirar props ignoradas de `Header` (`GestionExpedientesModal`), eliminar la vista huérfana `'formatos'` de `App.tsx`, el bloque muerto de `ProcesoTitulacionView.tsx:132–304`, `PdfUploadPreview.tsx` y los 4 wrappers `Etapa*`.
10. **Fortalecimiento de Suite de Pruebas (`tests/run-tests.js`):** Migrar Suites 1–11 para importar y probar la lógica real de `src/` y el servidor Express real (en BD de pruebas aislada), eliminando los mocks locales que ocultan defectos reales.


---

## 13. AMPLIACIÓN DE AUDITORÍA FUNCIONAL – GEDIPI (5 OBSERVACIONES ESPECÍFICAS)

> [!IMPORTANT]
> **Estado de Ejecución y Gobernanza del Cambio:**  
> Esta ampliación de auditoría se ejecutó en **modo estrictamente de solo lectura** (`0` archivos de código fuente modificados, `0` archivos eliminados, `0` mutaciones en PostgreSQL y `0` cambios de configuración).  
> Ningún botón visual, toast ni plantilla HTML sintética se ha contabilizado como funcionalidad terminada ni como derivación administrativa real. **Todas las propuestas de corrección de la Sección 13.5 quedan pendientes de autorización expresa antes de iniciar cualquier desarrollo.**

---

### 13.1. Entregables 1 y 2: Matriz Consolidada de Hallazgos y Estado de Cada Funcionalidad

**Resumen cuantitativo de las 27 sub-funcionalidades auditadas en los 5 procesos:**
- **Implementada:** `1 / 27` (`3.7%`)
- **Parcialmente implementada:** `15 / 27` (`55.6%`)
- **Inexistente:** `11 / 27` (`40.7%`)

| Proceso | # | Sub-funcionalidad Evaluada | Estado Real | Hallazgo Técnico Principal (Frontend + Backend + PostgreSQL + PDF) |
| :--- | :---: | :--- | :---: | :--- |
| **1. Resolución Decanal (RD) de designación de asesor** | 1.1 | Decanato emite y firma la RD | **Parcialmente implementada** | Existen 2 pantallas desconectadas: [DecanatoDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DecanatoDashboard.tsx#L92-L350) (usa PIN simulado `'undc2026'`, ignora el valor ingresado en `_pin`, fija código `'RD-N°-0589-2026-UNDC/FIA'` y colisiona la PK `paso_id = 'paso-d1'` en `resoluciones_firmadas_decanato` sobrescribiendo otros expedientes) y [ResolucionDecanatoAsesorForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/ResolucionDecanatoAsesorForm.tsx#L49-L77) (no pide PIN y no guarda en `resoluciones_firmadas_decanato`). Ninguna sube ni genera un PDF real firmado; además permite emitir RD aunque el Informe Técnico sea `'NO_PROCEDENTE'`. |
| **1. RD Asesor** | 1.2 | Decanato deriva administrativamente la RD a la Unidad de Investigación | **Inexistente** | No existe acción, formulario de proveído/cargo ni estado de derivación post-firma en Decanato. `emitirResolucionAsesor` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L2892-L2919)) solo cambia `subactividad_etapa1 = 'RESOLUCION_EMITIDA'` e inserta automáticamente una notificación visual con ruta ficticia `/docs/resoluciones/...pdf` (y [DecanatoDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DecanatoDashboard.tsx#L334-L345) inserta una segunda notificación duplicada). |
| **1. RD Asesor** | 1.3 | La Unidad de Investigación recibe la RD y registra su recepción | **Inexistente** | A diferencia de Etapa 2 (`RecepcionResolucionUnidadPanel.tsx`), Etapa 1 carece de panel y modelo de recepción. No se registra fecha/hora de recepción, cargo STD, proveído ni usuario receptor en `expedientes_titulacion`. En [UnidadInvestigacionDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/UnidadInvestigacionDashboard.tsx#L537-L570) la tarjeta `UI-2` tiene `estado: 'COMPLETADO'` hardcodeado incluso sin RD emitida. |
| **1. RD Asesor** | 1.4 | La Unidad envía la resolución al tesista y al asesor designado | **Parcialmente implementada** | `notificarResolucionYPasarEtapa2` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L2921-L2964)) exige rol `'Unidad de Investigación'` y RD previa, avanza a Etapa 2 y crea dos notificaciones STD, **pero**: (a) no adjunta `documento_url` ni menciona el número de RD; (b) `tramites_std_notificaciones` carece de `destinatario_usuario_id` (notifica globalmente a **todos** los tesistas y **todos** los asesores); y (c) [BuzonCorreoModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/notifications/BuzonCorreoModal.tsx#L72-L314) es una maqueta 100% estática. |
| **1. RD Asesor** | 1.5 | Tesista y asesor visualizan y descargan el PDF original de la RD | **Inexistente** | No existe PDF original en disco ni en BD. En los portales del Tesista y del Asesor ([EstudianteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx), [DocenteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx), [ExpedienteSeguimientoView.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx#L244-L245)) solo se muestra texto plano sin botón. En [CentroDocumentosModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/CentroDocumentosModal.tsx#L60-L69) se abre una plantilla HTML sintética ([DocumentViewerModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/DocumentViewerModal.tsx#L385-L387)) con número fijo `0384-2026-UNDC/FIA` y fecha fija `28 de Septiembre de 2026`, cuyo botón `"Descargar PDF"` solo ejecuta `window.print()`. |
| **2. Disponibilidad y asignación de jurados** | 2.1 | Catálogo funcional de docentes conectado a PostgreSQL | **Parcialmente implementada** | [SesionComiteTernaForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SesionComiteTernaForm.tsx#L15) y [AdminBandejaPendientes.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/AdminBandejaPendientes.tsx#L18) leen la constante estática `CATALOGO_DOCENTES_UNDC` ([docentesCatalog.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/data/docentesCatalog.ts#L18-L132)), mientras [ComiteInvestigacionDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/ComiteInvestigacionDashboard.tsx#L57-L97) usa `<input type="text">` libres con IDs hardcodeados. Ningún selector consume `GET /api/docentes` (`catalogo_docentes_undc`), no existe `/api/sync/docentes` y los catálogos frontend vs. backend difieren en nombres (`doc-005`/`doc-006`) y DNIs. |
| **2. Jurados** | 2.2 | Visualizar jurados disponibles e identificar a los no disponibles | **Inexistente** | No existen campos `disponible`, `estado` (`ACTIVO`/`LICENCIA`/`VACACIONES`/`INHABILITADO`) ni cálculo dinámico de tope de jurados activos en `docentesCatalog.ts`, `db.ts` ni `catalogo_docentes_undc`. Los selectores listan a los 6 docentes habilitados por igual. |
| **2. Jurados** | 2.3 | Consultar especialidades y datos del docente al asignar | **Parcialmente implementada** | `SesionComiteTernaForm.tsx` solo muestra nombre, categoría, flag RENACYT y el entero fijo `jurados_activos`. Oculta `lineas_especialidad`, `renacyt_codigo`, `email`, `orcid` (ausente en `docentesCatalog.ts`) y carga real de expedientes. El buscador `"BUSCAR INVESTIGADOR"` del `Header.tsx` está oculto para Comité y Unidad de Investigación. |
| **2. Jurados** | 2.4 | Seleccionar jurados disponibles con validación de incompatibilidades | **Parcialmente implementada** | No valida disponibilidad. La no duplicidad entre cargos solo existe en `SesionComiteTernaForm.tsx:96-99` (ausente en `ComiteInvestigacionDashboard`, `db.ts` y `server.ts`). La prohibición del Asesor/Coasesor (Art. 42) funciona en `proponerTernaComite` (`db.ts:3254`), pero falta en `updateJurado` (`db.ts:2103`) y en `backend/src/server.ts:1088-1093`. |
| **2. Jurados** | 2.5 | Asignar al expediente y registrar correctamente la designación | **Parcialmente implementada** | `crearNuevoExpediente` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1999-L2015)) inyecta desde Etapa 1 tres jurados ficticios y una RD falsa (`RD-N°-022X-...`). Además, `ComiteInvestigacionDashboard` no guarda `acta_comite_data` (provocando `HTTP 403` cuando Decanato intenta firmar la RD), y `emitirResolucionJuradosDecanato` (`db.ts:3359`) omite copiar el Accesitario a `jurados_asignados`. |
| **2. Jurados** | 2.6 | Persistencia en PostgreSQL y reflejo exacto en portales | **Parcialmente implementada** | Sí persiste en `jurados_asignados` y `expedientes_titulacion.datos_adicionales`, **pero el reflejo en portales está roto**: IDs desacoplados (`doc-001..006` vs `user-jurado-*`; `doc-005` no tiene cuenta en `INITIAL_USERS`), y [DocenteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L119-L216) no filtra por `currentUser.id`, mostrando todos los expedientes a cualquier jurado con un `<select>` libre para autoelegir cargo (`Presidente`/`Secretario`/`Vocal`). |
| **3. Verificación de requisitos y asignación de asesor** | 3.1 | Registro de requisitos del tesista | **Parcialmente implementada** | Captura datos básicos en `SolicitudUsuarioGedipiModal.tsx` y propuesta en `RegistroPropuestaForm.tsx`, pero [EstudianteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx#L433-L434) hardcodea DNI `'74125896'` y código `'202010452'`, no bloquea similitud `> 20%` en su wizard y carece de campos para constancia de egreso/bachiller SUNEDU (`constancia_sunedu_bachiller_url` en `init.sql:74` está huérfana) y tasas de Etapa 1. |
| **3. Requisitos y Asesor** | 3.2 | Carga real del Formato F1 | **Inexistente** | No existe `"Formato F1"` en código ni BD (usa una plantilla HTML llamada indistintamente `"Formato A1"` / `"Formato N° 01"`). En [ExpedienteSeguimientoView.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx#L220-L239) la carga del Formato 01 es un `<input type="text">` que no sube ningún archivo ni guarda URL en el expediente. |
| **3. Requisitos y Asesor** | 3.3 | Carga de los demás documentos solicitados en Etapa 1 | **Inexistente** | `0` archivos reales subidos en Etapa 1 (sin soporte para FUT, DNI, constancia de egresado, carta de aceptación ni voucher). El único `<input type="file">` ([SolicitudAsesorSTDForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/SolicitudAsesorSTDForm.tsx#L354-L370), DJ de Asesor Externo) omite pasar `file: f` y provoca que [server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1602-L1605) escriba un PDF corrupto de ~130 bytes (`%PDF-1.4...%%EOF`). |
| **3. Requisitos y Asesor** | 3.4 | Lista de documentos presentados, pendientes y observados | **Inexistente** | No existe checklist estructurada por expediente. [DerivacionMesaPartesPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/DerivacionMesaPartesPanel.tsx#L29-L30) solo tiene 2 checkboxes locales en memoria React (`futVisado`, `a1Visado`) inicializados en `true` que se descartan al enviar. |
| **3. Requisitos y Asesor** | 3.5 | Registro auditable de verificación integrado con asignación de asesor | **Inexistente** | Solo existe cambio de estado general (`derivarExpedienteSTD` / `emitirInformeTecnico`), incluso con botones rápidos de 1 clic en `AdminBandejaPendientes.tsx`. El candado `E1_INFORME_TECNICO_ASESOR` (`db.ts:301`, `server.ts:1052`) no exige ningún documento verificado antes de asignar asesor, y `AprobacionUsuarioGedipiModal.tsx` no permite observar ni rechazar solicitudes. |
| **3. Requisitos y Asesor** | 3.6 | Asociación relacional de documentos al expediente correspondiente | **Parcialmente implementada** | No existe tabla `documentos_adjuntos` en PostgreSQL; los PDFs subidos en Etapas 2/4/5 desde `EstudianteGedipiPortal` se guardan en el arreglo JSONB `expedientes_titulacion.datos_adicionales.archivos_reales_subidos`. Hay desconexión total con `solicitudes_usuario_gedipi` (`usuario_creado_id` queda `NULL`) y `crearNuevoExpediente` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1922-L1936)) inventa un `tesista_id` distinto de `currentUser.id` y fuerza `asesor_id: 'user-asesor-1'`. |
| **4. FUT por Mesa de Partes para solicitar jurados** | 4.1 | Eslabón 1: El tesista presenta su anteproyecto | **Implementada** | Funciona con subida real de PDF (`<= 25 MB`, SHA-256) tanto en [EstudianteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx#L871-L948) como en [SubidaProyectoTesistaPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SubidaProyectoTesistaPanel.tsx#L85-L162) *(con brechas menores: el portal del estudiante omite la DJ de IA y re-subir el PDF no reinicia un V°B° anterior)*. |
| **4. FUT Jurados** | 4.2 | Eslabón 2: El anteproyecto queda disponible para revisión del asesor | **Parcialmente implementada** | Aparece en la bandeja docente, pero sin filtrar por `exp.asesor_id === currentUser.id` (cualquier asesor ve todos los proyectos) y sin abrir el PDF real desde la pantalla de evaluación. |
| **4. FUT Jurados** | 4.3 | Eslabón 3: El asesor revisa y emite su visto bueno | **Parcialmente implementada** | `emitirVboAsesorProyecto` (`db.ts:2973`) exige rol `'Asesor / Coasesor'` y `proyecto_url`, pero no valida que sea el asesor titular del expediente ni bloquea ante dictámenes éticos pendientes en `excedencias_similitud_anexo1`. |
| **4. FUT Jurados** | 4.4 | Eslabón 4: El tesista presenta FUT por Mesa de Partes solicitando jurados | **Parcialmente implementada** | **Omitido por completo** en `EstudianteGedipiPortal.tsx` y `ExpedienteSeguimientoView.tsx` (y `Sidebar.tsx` oculta `etapa-2` al tesista). En [SolicitudJuradoSTDForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SolicitudJuradoSTDForm.tsx#L41-L65) (solo accesible por `Ctrl+K`) no se sube PDF de FUT y `solicitarJuradoMesaPartesSTD` (`db.ts:3145`) descarta el texto `petitorio` sin guardar `FUTData` ni `fut_url`. |
| **4. FUT Jurados** | 4.5 | Eslabón 5: Mesa de Partes recibe y deriva el FUT | **Inexistente** | `AdminBandejaPendientes.tsx:55-111` no lista trámites de Etapa 2 para `Mesa de Partes (STD)` y el turno salta directo a `'Unidad de Investigación'` (`db.ts:741`). En [MesaPartesDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/MesaPartesDashboard.tsx#L95-L110) el botón `FUT_JURADO` solo crea una notificación suelta sobre `expedientes[0]` sin registrar cargo/proveído ni cambiar `subactividad_etapa2`. |
| **4. FUT Jurados** | 4.6 | Eslabón 6 + Candados: Procesar solicitud y asignar jurados sin adelantar etapas | **Parcialmente implementada** | **Candados rotos:** `E2_PROPONER_TERNA_COMITE` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L387-L410), [server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1088-L1093)) solo exige `vbo_asesor_proyecto.emitido`, permitiendo al Comité asignar jurados **sin FUT, sin Mesa de Partes, sin derivación UI y sin similitud validada**. Además, la RD falsa creada en Etapa 1 permite saltar toda la Etapa 2 en frontend, y omitir `x-gedipi-user-role` en `/api/sync/*` desactiva todos los candados en PostgreSQL (`server.ts:1176`). |
| **5. Visualización de PDFs por asesores y jurados** | 5.1 | Asesor visualiza el PDF original del anteproyecto | **Parcialmente implementada** | En la pantalla de evaluación ([DocenteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L750-L773)), `"DESCARGAR / VER PDF ADJUNTO"` ignora `exp.proyecto_url` y abre la plantilla sintética `FORMATO_A1`; en [VboAsesorPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/VboAsesorPanel.tsx#L147) dispara `alert(...)`. Solo saliendo a `"PROYECTOS DE ESTUDIANTES A CARGO"` -> `"VER"` ([ExpedienteSeguimientoView.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx#L256-L318)) puede **descargar** (sin vista previa integrada) el PDF real si fue subido al backend. |
| **5. Visores PDF** | 5.2 | Asesor visualiza informes parciales y avances del tesista (Etapas 4 y 5) | **Inexistente** | **Imposible en todas las pantallas del Asesor:** `DocenteGedipiPortal.tsx:755` abre `FORMATO_A1` sintético; `ExpedienteSeguimientoView.tsx:452, 471` imprime las URLs como texto plano sin enlace; [TarjetaInformeParcial.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa4/TarjetaInformeParcial.tsx#L266) lanza `alert(...)`; y [SubidaInformeFinalPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/SubidaInformeFinalPanel.tsx#L131-L161) carece de botón al PDF y genera un stub PDF corrupto en el servidor. |
| **5. Visores PDF** | 5.3 | Jurado visualiza el anteproyecto a evaluar (Etapa 3 y subsanaciones) | **Parcialmente implementada** | En evaluación (`DocenteGedipiPortal.tsx:192, 755`) abre `FORMATO_A1` sintético e ignora `proyecto_subsanado_url`; en `NotificacionPlazo15DiasPanel.tsx:120` lanza `alert(...)`; en [DictamenJuradoIndividualForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa3/DictamenJuradoIndividualForm.tsx) no existe botón al PDF. Solo por rodeo en Fase 2 de `ExpedienteSeguimientoView.tsx` puede descargar el `proyecto_url` inicial, jamás una subsanación (que además descarta el `File` en `SubsanacionObservacionesPanel.tsx:204`). |
| **5. Visores PDF** | 5.4 | Jurado visualiza informes y documentos de su evaluación + Vista previa/descarga real y permisos | **Inexistente** | El Jurado **no puede abrir ni descargar `informe_final_url` en ninguna vista** (`DocenteGedipiPortal.tsx:755` -> `FORMATO_A1`; `ExpedienteSeguimientoView.tsx:471` -> texto plano; [DictamenAptitudJuradoPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/DictamenAptitudJuradoPanel.tsx) -> sin enlace). No existe visor PDF real activo (`DocumentViewerModal.tsx` es 100% HTML sintético + `window.print()`, `PdfUploadPreview.tsx` es código muerto), las rutas `/docs/*` y `/uploads/*` dan 404, y `GET /api/files/:filename` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1693-L1712)) expone todos los archivos públicamente sin autenticación. |

---

### 13.2. Entregable 3: Evidencias Concretas por Proceso (Archivos, Componentes, Funciones, Endpoints y Tablas)

#### 13.2.1. Proceso 1 — Resolución Decanal de designación de asesor
- **Componentes Frontend auditados:**
  - [DecanatoDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DecanatoDashboard.tsx#L42-L350): `STEPS_DECANATO` (`paso-d1`), `handleAbrirModalFirma('paso-d1')` (`L92-L144`, código fijo `'RD-N°-0589-2026-UNDC/FIA'`), `generarHashDeterministaRD` (`L229-L243`, hash no criptográfico de 32 bits), `handleConfirmarFirmaDigital(_pin)` (`L246-L350`, ignora `_pin` y duplica notificación STD en `L334-L345`), estado global roto `const isFirmado = !!resolucionesFirmadas['paso-d1']` (`L577`).
  - [ModalFirmaResolucionDecanal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L48-L76): `pin` inicializado en `'undc2026'`, `handleConfirmar` solo valida `cleanPin.length >= 4` (`L65`). Sin `<input type="file">`, sin PKI y con hash falso concatenado con `'9f4a2c8e'` (`L225`).
  - [ResolucionDecanatoAsesorForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/ResolucionDecanatoAsesorForm.tsx#L27-L91): `handleEmitirRD` (`L49-L77`, código por defecto `'RD-N°-0384-2026-UNDC/FIA'`, omite `guardarResolucionFirmadaDecanato`) y `handleNotificarMulticanal` (`L79-L91`, reutilizado para la Unidad en [Etapa1Workflow.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/Etapa1Workflow.tsx#L378-L385)).
  - [UnidadInvestigacionDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/UnidadInvestigacionDashboard.tsx#L537-L570) y [AdminBandejaPendientes.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/AdminBandejaPendientes.tsx#L154-L171): tarjeta `UI-2` con `estado: 'COMPLETADO'` hardcodeado (`L549`) y botón de 1 clic sin registro de recepción.
  - [NotificationDropdown.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/notifications/NotificationDropdown.tsx#L49), [STDBandejaModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/notifications/STDBandejaModal.tsx#L66-L68) (`alert` falso en `L414`), [STDBandejaView.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/views/STDBandejaView.tsx#L87-L89) (además hardcodea números de RD en `L170-L183` al abrir el visor) y [BuzonCorreoModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/notifications/BuzonCorreoModal.tsx#L72-L322) (9 correos estáticos desconectados de `dbService`).
  - [DocumentViewerModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/DocumentViewerModal.tsx#L372-L445): `case 'RESOLUCION_ASESOR'` con encabezado hardcodeado `0384-2026-UNDC/FIA` (`L385`) y botón `"Descargar PDF"` que ejecuta `window.print()` (`L2332-L2334`).
- **Funciones en `src/services/db.ts`:**
  - `emitirResolucionAsesor(expedienteId, resolucion)` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L2892-L2919)): escribe `resolucion_asesor_data`, `resolucion_asesor_nro`, `subactividad_etapa1 = 'RESOLUCION_EMITIDA'` y URL inexistente `/docs/resoluciones/...pdf` (`L2915`).
  - `guardarResolucionFirmadaDecanato(registro)` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1750-L1756)): indexa por `registro.stepId` (`'paso-d1'`).
  - `notificarResolucionYPasarEtapa2(expedienteId)` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L2921-L2964)): pasa `etapa_actual = 2` y envía notificaciones por rol sin `documento_url` ni número de RD.
  - Candados `E1_EMITIR_RD_ASESOR` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L317-L330)) y `E1_NOTIFICAR_PASE_ETAPA2` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L331-L338)).
- **Endpoints y Tablas PostgreSQL:**
  - `PATCH /api/sync/resoluciones/:id` y `POST /api/sync/resoluciones` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L861-L885)) → tabla `resoluciones_firmadas_decanato` ([init.sql](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L179-L187)): **PK `paso_id VARCHAR(40)`** con `ON CONFLICT (paso_id) DO UPDATE`, provocando sobrescritura destructiva entre expedientes.
  - `PATCH /api/sync/expedientes/:id` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L642-L690)) → tabla `expedientes_titulacion` (`resolucion_asesor_nro`, `datos_adicionales`; `estado_etapa_1` queda siempre `NULL`, y `server.ts:682` borra `resolucion_asesor_nro` si no existe `resolucion_asesor_data`).
  - `PATCH /api/sync/notificaciones/:id` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L797-L821)) → tabla `tramites_std_notificaciones` ([init.sql](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L141-L154), sin columna de usuario destinatario).

#### 13.2.2. Proceso 2 — Disponibilidad y asignación de jurados
- **Catálogos y Componentes Frontend:**
  - [docentesCatalog.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/data/docentesCatalog.ts#L1-L132): interfaz `DocenteInvestigador` y constante estática `CATALOGO_DOCENTES_UNDC` (`doc-001`..`doc-006`), sin `disponible`, `estado` ni `orcid`, y con DNIs/nombres discrepantes respecto a [seedData.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/seedData.ts#L525-L598).
  - [SesionComiteTernaForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SesionComiteTernaForm.tsx#L34-L379): lee `CATALOGO_DOCENTES_UNDC` en memoria, no filtra disponibilidad ni muestra `lineas_especialidad` en los `<select>`.
  - [ComiteInvestigacionDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/ComiteInvestigacionDashboard.tsx#L57-L133): `<input type="text">` libres (`L340-L419`), inyecta IDs fijos (`'user-jurado-pres'`, `'user-jurado-sec'`, `'user-jurado-voc'`, `'doc-005'`) y llama `dbService.updateJurado` omitiendo `exp.acta_comite_data`.
  - [DocenteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L119-L216) y [DictamenJuradoIndividualForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa3/DictamenJuradoIndividualForm.tsx#L33): sin filtrado por `currentUser.id`; selector manual de cargo (`Presidente`/`Secretario`/`Vocal`) en `DocenteGedipiPortal.tsx:784-793`.
- **Funciones en `src/services/db.ts`:**
  - `crearNuevoExpediente` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1999-L2015)): inyecta prematuramente en Etapa 1 tres jurados ficticios y `resolucion_jurado: 'RD-N°-022X-2026-D-FII-UNDC'`, corrompiendo `rdJurado` (`db.ts:266`).
  - `proponerTernaComite` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3215-L3319)), `updateJurado` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L2103-L2113)), `emitirResolucionJuradosDecanato` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3328-L3407), omite copiar `accesitario_1_id`/`accesitario_1_nombre`), `recepcionarResolucionJuradoYPasarEtapa3` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L3412-L3505), omite calcular `fecha_limite_inhibicion_5_dias` y `fecha_limite_15_dias`).
- **Endpoints y Tablas PostgreSQL:**
  - `GET /api/docentes` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1786-L1793)) → `catalogo_docentes_undc` ([init.sql](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L208-L220)): no consumido por ningún módulo interno y sin `case 'docentes'` en `upsertSingleCollectionItem` (`server.ts:594-1004`).
  - `PATCH /api/sync/jurados/:id` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L692-L724)) → `jurados_asignados` ([init.sql](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L88-L104)): sin validación de transición/rol en `validarTransicionEnPostgres` (`server.ts:1170-1332`) y sin `FOREIGN KEY` hacia `usuarios(id)` ni `catalogo_docentes_undc(id)`.

#### 13.2.3. Proceso 3 — Verificación de requisitos y asignación de asesor
- **Componentes Frontend auditados:**
  - [SolicitudUsuarioGedipiModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/SolicitudUsuarioGedipiModal.tsx#L22-L235) y [AprobacionUsuarioGedipiModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/AprobacionUsuarioGedipiModal.tsx#L39-L49) (sin carga documental y sin opción de observar/rechazar).
  - [RegistroPropuestaForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/RegistroPropuestaForm.tsx#L22-L240), [EstudianteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx#L400-L631) (hardcodea DNI/código en `L433-L434`) y [ExpedienteSeguimientoView.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx#L74-L103) (simula carga de `"Formato N° 01"` con `<input type="text">` en `L222`).
  - [SolicitudAsesorSTDForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/SolicitudAsesorSTDForm.tsx#L354-L370): único `<input type="file">` de Etapa 1 (`DJ_ASESOR_EXTERNO`), que llama `subirArchivoRealServidor` **sin `file: f`**, disparando la creación del PDF corrupto de 5 líneas en `server.ts:1602-1605`.
  - [DerivacionMesaPartesPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/DerivacionMesaPartesPanel.tsx#L29-L67) (2 checks efímeros `futVisado`/`a1Visado` en `true`) e [InformeTecnicoAsesorForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/InformeTecnicoAsesorForm.tsx#L48-L168) (muestra tope `/ 5` en `L122` vs `/ 3` en `db.ts:5003`, y avanza a Decanato aun con `NO_PROCEDENTE`).
- **Funciones en `src/services/db.ts`:**
  - `crearSolicitudUsuario` (`db.ts:2730`), `aprobarSolicitudUsuario` (`db.ts:2759`), `crearNuevoExpediente` (`db.ts:1902-2034`, inventa `newTesistaId` distinto de `currentUser.id` y fija `asesor_id: 'user-asesor-1'`), `derivarExpedienteSTD` (`db.ts:2839`), `emitirInformeTecnico` (`db.ts:2865`).
- **Endpoints y Tablas PostgreSQL:**
  - `solicitudes_usuario_gedipi` ([init.sql](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L30-L40)): la FK `usuario_creado_id` nunca es escrita por [server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L628-L640).
  - `expedientes_titulacion` ([init.sql](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql#L45-L80)): columna `constancia_sunedu_bachiller_url` (`L74`) huérfana; **no existe tabla `documentos_adjuntos` ni tabla/estructura de verificación de requisitos**.

#### 13.2.4. Proceso 4 — FUT mediante Mesa de Partes para solicitar jurados
- **Componentes Frontend auditados:**
  - [SubidaProyectoTesistaPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SubidaProyectoTesistaPanel.tsx#L85-L162) y [EstudianteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx#L871-L987) (subida real del anteproyecto; `EstudianteGedipiPortal` omite el paso del FUT por completo).
  - [VboAsesorPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/VboAsesorPanel.tsx#L138-L270) y [DocenteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L811-L875).
  - [SolicitudJuradoSTDForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SolicitudJuradoSTDForm.tsx#L41-L245) (sin carga de archivo FUT; oculta en el menú lateral del Tesista en [Sidebar.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx#L290-L361)).
  - [MesaPartesDashboard.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/MesaPartesDashboard.tsx#L95-L110) (`FUT_JURADO` desconectado del expediente), [AdminBandejaPendientes.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/AdminBandejaPendientes.tsx#L55-L111) (omite Etapa 2 en Mesa de Partes y habilita `"Asignar 3 Jurados"` al Comité en `L389-L426` sin FUT) y [DerivacionComiteSTDPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/DerivacionComiteSTDPanel.tsx).
- **Funciones y Candados en `db.ts` y `backend/src/server.ts`:**
  - `subirProyectoTesista` (`db.ts:3069`), `emitirVboAsesorProyecto` (`db.ts:2973`), `solicitarJuradoMesaPartesSTD` (`db.ts:3145-3175`, descarta `petitorio`), `derivarComiteInvestigacionSTD` (`db.ts:3180-3209`, ejecutado por Unidad de Investigación).
  - Candados incompletos: `E2_DERIVAR_COMITE` (`db.ts:379-386`, ausente en `server.ts`), `E2_PROPONER_TERNA_COMITE` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L387-L410), [server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1088-L1093)) y bypass por rol por defecto `'Usuario Autenticado'` en [server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L134) / [server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1176-L1178).

#### 13.2.5. Proceso 5 — Visualización de documentos PDF por asesores y jurados
- **Visores, Portales y Componentes Frontend:**
  - [DocumentViewerModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/DocumentViewerModal.tsx#L1-L2367) (21 plantillas HTML sintéticas + `window.print()`, sin soporte de URL/PDF real), [CentroDocumentosModal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/CentroDocumentosModal.tsx#L1-L488) y [PdfUploadPreview.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/common/PdfUploadPreview.tsx#L1-L238) (componente huérfano no importado en todo `src/`).
  - [DocenteGedipiPortal.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx#L747-L773): el botón `"DESCARGAR / VER PDF ADJUNTO"` ignora `evalTarget.pdfReferencia` y abre `tipo: 'FORMATO_A1'` en las 6 evaluaciones de Asesor y Jurado.
  - [ExpedienteSeguimientoView.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx#L256-L485): descarga real solo en Fase 2 (`proyecto_url`), pero texto plano sin enlace en Fase 5 (`inf.archivo_url`, `L452`) y Fase 6 (`informe_final_url`, `L471`), e invisibilidad de `proyecto_subsanado_url` en Fase 4 (`L372-L428`).
  - Botones `window.alert(...)` falsos y subidas rotas en paneles de etapas: [VboAsesorPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/VboAsesorPanel.tsx#L147), [NotificacionPlazo15DiasPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa3/NotificacionPlazo15DiasPanel.tsx#L120), [SubsanacionObservacionesPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa3/SubsanacionObservacionesPanel.tsx#L204-L210), [TarjetaInformeParcial.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa4/TarjetaInformeParcial.tsx#L119-L271), [SubidaInformeFinalPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/SubidaInformeFinalPanel.tsx#L131-L161), [DictamenJuradoIndividualForm.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa3/DictamenJuradoIndividualForm.tsx) y [DictamenAptitudJuradoPanel.tsx](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/DictamenAptitudJuradoPanel.tsx).
- **Funciones, Configuración y Endpoints de Archivos:**
  - `subirArchivoRealServidor` ([db.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L1389-L1585)), [vite.config.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/vite.config.ts#L7-L10) (`port: 3000`, sin `proxy`).
  - `POST /api/files/upload` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1563-L1691), con stub PDF corrupto en `L1602-L1605`) y `GET /api/files/:filename` ([server.ts](file:///C:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1693-L1712), público sin autenticación JWT/RBAC; sin `express.static('/uploads')` ni `/docs`).

#### 13.2.6. Evidencia Empírica Verificada en PostgreSQL Vivo (`ingenia_undc`, consulta `BEGIN TRANSACTION READ ONLY`)
- `resoluciones_firmadas_decanato`: restricción activa `resoluciones_firmadas_decanato_pkey` = `PRIMARY KEY (paso_id)`; contiene únicamente **3 filas** (`paso-d1` -> `STD-2026-00389` / `RD-N°-0589-2026-UNDC/FIA`; `paso-d2` -> `STD-2026-00445` / `RD-N°-0612-2026-UNDC/FIA`; `paso-d3` -> `STD-2026-00389` / `RD-N°-0678-2026-UNDC/FIA`).
- `expedientes_titulacion`: **8 filas** (`exp-undc-2026-001`..`008`). Los 4 expedientes creados en Etapa 1 (`exp-undc-2026-005`..`008`) muestran `asesor_id: "user-asesor-1"`, `fut_url: null`, `formato_a1_url: null`, `archivos_reales: null` y, sin embargo, ya poseen **4 filas creadas** en `jurados_asignados` (`jur-exp-undc-2026-005`..`008` con `user-jurado-1/2/3`) pese a seguir en `etapa_actual: 1`. Asimismo, `exp-undc-2026-003` (`etapa_actual: 2`, `s1: PENDIENTE_RD_ASESOR`, `resolucion_asesor_nro: null`) figura ya en `s2: REVISION_VBO_ASESOR` y es el único expediente con `archivos_reales` en JSONB (2 PDFs reales de Etapa 2 en `/api/files/...`: `328597 B` y `31028 B`).
- `catalogo_docentes_undc`: 6 filas (`doc-001`..`doc-006`) sin columna de disponibilidad ni integridad referencial con `jurados_asignados` (`doc-005` corresponde en PostgreSQL a `Dra. Elizabeth Ramos Huamán`, DNI `40123698`, distinto de `docentesCatalog.ts`).
- `solicitudes_usuario_gedipi`: 6 filas (2 `APROBADO`, 4 `PENDIENTE`), todas con `usuario_creado_id: null`.
- `tramites_std_notificaciones`: 12 columnas confirmadas en `information_schema.columns` (`id`, `expediente_id`, `codigo_tramite_std`, `asunto`, `mensaje`, `remitente_rol`, `destinatario_rol`, `estado_entrega`, `tipo_evento`, `leido`, `fecha_hora`, `datos_adicionales`), confirmando ausencia de destinatario individual (`destinatario_usuario_id`).

---

### 13.3. Entregable 4: Diagramas de Flujo Administrativo Esperado (TO-BE Reglamentario)

#### 13.3.1. Flujo Esperado — Procesos 3 y 1 (Verificación de Requisitos, Formato F1 y RD de Designación de Asesor)

```mermaid
flowchart TD
    T1["1. Tesista: Registra requisitos y carga PDFs originales (Formato F1, FUT, DNI, Constancia Egreso/Bachiller, Voucher)"] --> MP1["2. Mesa de Partes (STD): Verifica admisibilidad documental (Checklist: Presentado / Pendiente / Observado)"]
    MP1 -->|"Observado"| T1
    MP1 -->|"Conforme: Registra cargo STD y deriva"| UI1["3. Unidad de Investigacion: Verifica pertinencia, cupo real de asesor (<=3) y requisitos completos"]
    UI1 -->|"No Procedente / Observado"| T1
    UI1 -->|"Procedente: Emite Informe Tecnico Favorable"| DEC1["4. Decanato: Emite, firma y adjunta/genera PDF original de la RD de Designacion de Asesor"]
    DEC1 --> DEC2["5. Decanato: Ejecuta derivacion administrativa formal de la RD hacia Unidad de Investigacion (con cargo STD)"]
    DEC2 --> UI2["6. Unidad de Investigacion: Registra recepcion formal de la RD (fecha, hora, receptor, proveido)"]
    UI2 --> UI3["7. Unidad de Investigacion: Despacha/envia RD original individualizada al Tesista titular y al Asesor designado (Habilita Etapa 2)"]
    UI3 --> PORT_T["8a. Portal Tesista: Visualiza en visor PDF embebido y descarga el PDF original de su RD"]
    UI3 --> PORT_A["8b. Portal Asesor: Visualiza en visor PDF embebido y descarga el PDF original de su RD"]
```

#### 13.3.2. Flujo Esperado — Procesos 4, 2 y 5 (Anteproyecto, V°B° Asesor, FUT en Mesa de Partes, Catálogo de Jurados y Visores PDF Reales)

```mermaid
sequenceDiagram
    autonumber
    actor TES as Tesista
    actor ASE as Asesor Titular
    participant MP as Mesa de Partes (STD)
    participant UI as Unidad de Investigacion
    participant COM as Comite de Investigacion
    participant DEC as Decanato
    actor JUR as Terna de Jurados (Titulares)

    TES->>ASE: Sube PDF real del Anteproyecto + DJ IA (Etapa 2.1)
    ASE->>ASE: Previsualiza en visor PDF y descarga el PDF original del Anteproyecto
    alt Anteproyecto con observaciones del Asesor
        ASE-->>TES: Registra observaciones (bloquea solicitud de jurados)
    else Anteproyecto conforme (y Turnitin / Etica conformes)
        ASE->>TES: Emite Visto Bueno (V°B°) firmado vinculado a hash SHA-256 del PDF
        TES->>MP: Presenta FUT + PDF sustentatorio solicitando designacion de jurados
        MP->>MP: Recibe FUT, valida requisitos previos (V°B° Asesor vigente) y registra cargo STD
        MP->>UI: Deriva administrativamente el FUT con proveido oficial
        UI->>COM: Valida similitud (<= umbral) y deriva expediente para asignacion de terna
        COM->>COM: Consulta Catalogo PostgreSQL de Docentes (Disponibles vs No Disponibles, Especialidad, ORCID, RENACYT, Carga real)
        COM->>DEC: Selecciona solo jurados disponibles (sin Asesor/Coasesor ni duplicados) y registra Acta de Terna
        DEC->>UI: Emite/firma RD de Jurados (PDF real) y deriva a Unidad de Investigacion
        UI->>JUR: Registra recepcion de RD y notifica individualmente a Presidente, Secretario, Vocal y Accesitario
        JUR->>JUR: Visualiza y descarga en su portal el PDF real del Anteproyecto, Subsanaciones, Informes Parciales e Informe Final
    end
```

---

### 13.4. Entregable 5: Diferencias entre el Procedimiento Solicitado (TO-BE) y el Comportamiento Actual del Sistema (AS-IS)

| Proceso | Procedimiento Administrativo Solicitado (TO-BE) | Comportamiento Real Actual del Sistema (AS-IS) | Brecha / Impacto Operativo y Normativo |
| :--- | :--- | :--- | :--- |
| **1. RD de designación de asesor** | Decanato emite/firma PDF real de RD → deriva administrativamente a Unidad de Investigación → Unidad registra recepción → Unidad envía RD al tesista y asesor específicos → ambos ven y descargan el PDF original. | Decanato guarda JSON sin PDF real (sobrescribiendo la única fila `paso-d1` en PostgreSQL si usa `DecanatoDashboard`, u omitiendo esa tabla si usa `Etapa1Workflow`). No hay derivación de Decanato ni registro de recepción en la Unidad (`UI-2` nace `'COMPLETADO'`). La Unidad lanza notificaciones globales por rol sin PDF ni número de RD, y ambos actores solo ven texto plano o una plantilla HTML con número fijo `0384-2026` (`window.print()`). | **Ruptura de trazabilidad legal y colisión de datos:** Imposible conservar más de 1 RD de asesor en `resoluciones_firmadas_decanato`, inexistencia de cargo de recepción en UI, fuga de notificaciones entre todos los tesistas/asesores y ausencia total del documento PDF original. |
| **2. Disponibilidad y asignación de jurados** | Catálogo vivo en PostgreSQL con estado disponible/no disponible, especialidades, ORCID/RENACYT y carga real; bloqueo de no disponibles/incompatibles; persistencia limpia en BD y reflejo fiel en el portal de cada docente asignado. | Tres pantallas distintas: una lee un array estático de 6 docentes sin campo de disponibilidad ni especialidades visibles, y otra usa `<input>` libres con IDs hardcodeados sin guardar `acta_comite_data` (`HTTP 403` posterior). `crearNuevoExpediente` inyecta jurados y RD falsos desde Etapa 1. Los IDs `doc-001..006` no coinciden con `usuarios.id`, y `DocenteGedipiPortal` muestra todos los expedientes de la universidad a cualquier jurado con selector libre de cargo. | **Suplantación de cargo y desalineación de identidad:** Un docente no disponible o incompatible puede ser asignado; el docente real designado no queda vinculado por `usuarios.id`, y cualquier jurado puede votar como Presidente, Secretario o Vocal en cualquier expediente ajeno. |
| **3. Verificación de requisitos y asignación de asesor** | Registro estructurado de requisitos, subida binaria de Formato F1 y anexos, checklist de presentados/pendientes/observados, verificación auditable vinculante antes de asignar asesor, y asociación relacional al expediente. | No existe Formato F1 (solo HTML sintético `"Formato A1"` / `<input type="text">` falso para `"Formato 01"`). `0` PDFs reales en Etapa 1 (el único `<input type="file">` para asesor externo omite `file` y crea un PDF corrupto de ~130 bytes). No hay checklist persistente ni tabla `documentos_adjuntos`. El Informe Técnico y la RD se emiten sin verificar ningún documento e incluso cuando el pronunciamiento es `'NO_PROCEDENTE'`. | **Asignación de asesor sin sustento documental:** El sistema permite oficializar asesores con 0 documentos cargados, sin constancia de egresado/bachiller ni tasas, con pronunciamiento desfavorable y rompiendo la relación `tesista_id` ↔ `usuarios.id`. |
| **4. FUT por Mesa de Partes para solicitar jurados** | Flujo secuencial estricto con candados: 1) Anteproyecto PDF → 2) Revisión Asesor → 3) V°B° Asesor → 4) Tesista presenta FUT en Mesa de Partes → 5) Mesa de Partes recibe y deriva → 6) Instancia asigna jurados. Prohibido adelantar etapas. | El Portal del Estudiante omite por completo el paso del FUT. En `Etapa2Workflow` no se sube PDF de FUT y se descarta el `petitorio`. Mesa de Partes no ve Etapa 2 en su bandeja operativa. `E2_PROPONER_TERNA_COMITE` en `db.ts` y `server.ts` solo valida `vbo_asesor_proyecto.emitido`, permitiendo al Comité asignar jurados saltándose el FUT, Mesa de Partes, derivación UI y validación de similitud. Además, la RD falsa de Etapa 1 permite saltar toda la Etapa 2 en frontend. | **Salto directo de etapas administrativas:** Se vulnera el conducto regular de Mesa de Partes (STD); el expediente puede pasar del V°B° del asesor directo a terna de jurados (o de Etapa 1 a Etapa 3) sin solicitud formal del administrado. |
| **5. Visualización de PDFs por asesores y jurados** | Asesor y Jurado previsualizan en visor real y descargan el PDF original del anteproyecto, subsanaciones, informes parciales e informe final, con URLs válidas, control de permisos y sin plantillas sintéticas sustitutivas. | En `DocenteGedipiPortal.tsx:755`, el botón `"DESCARGAR / VER PDF ADJUNTO"` abre siempre la plantilla HTML sintética `FORMATO_A1` en las 6 evaluaciones. En `ExpedienteSeguimientoView` las rutas de informes parciales e informe final son texto plano sin enlace (solo el anteproyecto inicial se descarga en Fase 2). Los paneles clásicos lanzan `window.alert(...)` o descartan el `File` guardando `/docs/...` (404), mientras `/api/files/:filename` es público sin sesión. | **Evaluación académica a ciegas y brecha de confidencialidad:** Asesores y jurados aprueban u observan informes parciales, subsanaciones y tesis finales sin poder abrir el PDF real cargado por el estudiante, mientras terceros no autenticados sí pueden descargar cualquier archivo desde la API. |

---

### 13.5. Entregable 6: Propuesta de Corrección Priorizada (Pendiente de Autorización)

#### Prioridad P0 — Crítica (Integridad de Datos, Candados de Etapa, Visores PDF Reales y Seguridad de Acceso)
1. **Habilitar visualización y descarga real de PDFs originales para Asesores, Jurados y Tesistas (Proceso 5 & Proceso 1.5):**
   - Incorporar un visor real de PDF (`<iframe>` / `<object type="application/pdf">` con barra de descarga directa `?download=1`) cuando exista una URL real (`/api/files/:filename` o `data:`), reservando las plantillas HTML solo como borradores previos a la carga/emisión del PDF firmado.
   - Corregir `DocenteGedipiPortal.tsx:747-773` para que `"VER / DESCARGAR PDF ADJUNTO"` abra y descargue `evalTarget.pdfReferencia` real (priorizando `proyecto_subsanado_url` sobre `proyecto_url` en Etapa 3 tras subsanación) en lugar de `FORMATO_A1`.
   - Habilitar botones de vista previa y descarga real en `ExpedienteSeguimientoView.tsx` (Fase 1 RD Asesor, Fase 4 Subsanación, Fase 5 Informes Parciales 1–3 y Fase 6 Informe Final), `VboAsesorPanel.tsx`, `DictamenJuradoIndividualForm.tsx`, `TarjetaInformeParcial.tsx`, `SubidaInformeFinalPanel.tsx` y `DictamenAptitudJuradoPanel.tsx`, eliminando todos los `window.alert(...)` simulados.
   - Corregir todos los formularios que descartan el objeto `File` (`SolicitudAsesorSTDForm.tsx:361`, `SubsanacionObservacionesPanel.tsx:207`, `TarjetaInformeParcial.tsx:120`, `SubidaInformeFinalPanel.tsx:132`, `GobernanzaSimilitudEticaPanel.tsx:232`) para que envíen `file: File` real vía `multipart/form-data`, y eliminar el bloque `else` de `backend/src/server.ts:1602-1605` que fabrica PDFs corruptos de ~130 bytes (devolviendo `HTTP 400` si falta el archivo).
2. **Restaurar candados secuenciales estrictos y eliminar datos fantasma en `crearNuevoExpediente` (Procesos 2.5, 3.6 y 4):**
   - En `crearNuevoExpediente` (`src/services/db.ts:1902-2034`): usar `currentUser.id` real para `tesista_id`, respetar el `asesor_id` seleccionado (o dejarlo `null` hasta Etapa 1.4) y **eliminar por completo la inserción prematura en `jurados_asignados` y la generación falsa de `resolucion_jurado`**.
   - Reconstruir el flujo obligatorio del **FUT en Etapa 2**: incorporar en `EstudianteGedipiPortal` y `ExpedienteSeguimientoView` el formulario de presentación de FUT con subida de PDF real (`fut_jurado_url`, `solicitud_jurado_fut_data`), habilitar la bandeja de recepción y derivación con cargo/proveído en `MesaPartesDashboard` / `AdminBandejaPendientes` (`SUBIDA_PROYECTO` → `REVISION_VBO_ASESOR` → `FUT_INGRESADO_STD` → `FUT_DERIVADO_UI` → `SESION_COMITE_TERNA`), e imponer en `db.ts` y `backend/src/server.ts` que `E2_DERIVAR_COMITE` y `E2_PROPONER_TERNA_COMITE` rechacen cualquier intento sin V°B° del asesor titular, sin FUT recepcionado/derivado por Mesa de Partes y sin validación de similitud.
   - En `backend/src/server.ts:130-152, 1176-1178`: exigir JWT verificado en todas las mutaciones y en `GET /api/files/:filename`, eliminando el bypass por defecto `actorRol === 'Usuario Autenticado'`.
3. **Corregir colisión de PK en `resoluciones_firmadas_decanato` y completar flujo administrativo de la RD de Asesor (Proceso 1):**
   - Migrar la PK de `resoluciones_firmadas_decanato` de `paso_id` a un identificador único `id` con restricción `UNIQUE (expediente_id, paso_id)` y columna `archivo_pdf_url`, unificando `DecanatoDashboard` y `ResolucionDecanatoAsesorForm` y exigiendo `informe_tecnico_data.pronunciamiento === 'PROCEDENTE'`.
   - Separar explícitamente los estados post-emisión en Etapa 1: (a) Emisión/carga o generación de PDF firmado de RD en Decanato (`RD_ASESOR_FIRMADA`), (b) Derivación administrativa de Decanato a Unidad de Investigación con proveído/cargo (`RD_ASESOR_DERIVADA_UI`), (c) Panel de recepción y registro en Unidad de Investigación (`RD_ASESOR_RECEPCIONADA_UI`: fecha, hora, usuario receptor, N° cargo), y (d) Envío individualizado por `destinatario_usuario_id` al Tesista titular y al Asesor designado adjuntando `archivo_pdf_url` (`NOTIFICADO_ETAPA2`).

#### Prioridad P1 — Alta (Catálogo Vivo de Jurados, Aislamiento de Portales y Checklist Documental con Formato F1)
4. **Unificar Catálogo de Docentes en PostgreSQL, Disponibilidad y Aislamiento por Identidad (Proceso 2):**
   - Unificar `catalogo_docentes_undc` y `usuarios` mediante clave canónica (`usuario_id` / `dni`), añadiendo columnas `disponible BOOLEAN`, `motivo_indisponibilidad VARCHAR(120)`, `tope_jurados INT DEFAULT 5` y cálculo en vivo de `asesorias_activas` y `jurados_activos` mediante `COUNT(*)` sobre `expedientes_titulacion` y `jurados_asignados`.
   - Consumir `GET /api/docentes` en todos los selectores de jurados (eliminando los `<input type="text">` libres de `ComiteInvestigacionDashboard`), mostrando insignias claras `DISPONIBLE` / `NO DISPONIBLE`, especialidades, ORCID, código RENACYT y carga real, y validando en frontend, `db.ts` y `server.ts` (incluyendo la colección `jurados`) que no se elijan docentes no disponibles, ni al Asesor/Coasesor, ni docentes repetidos, copiando también el Accesitario a `jurados_asignados`.
   - Filtrar estrictamente `DocenteGedipiPortal` por `currentUser.id` (`exp.asesor_id` / `exp.coasesor_id` y `jurados_asignados.{presidente_id, secretario_id, vocal_id}`), determinando automáticamente el cargo exacto del jurado autenticado y eliminando el `<select>` manual de cargo.
5. **Integrar Verificación Documental, Formato F1 y Tabla Relacional `documentos_expediente` (Proceso 3):**
   - Crear la tabla relacional `documentos_expediente` (`id`, `expediente_id FK`, `solicitud_id FK`, `tipo_documento` incluyendo `'FORMATO_F1'`, `'FUT'`, `'DNI'`, `'CONSTANCIA_EGRESADO_BACHILLER'`, `'CARTA_ACEPTACION_ASESOR'`, `'VOUCHER_TASA'`, `archivo_url`, `hash_sha256`, `estado_verificacion`: `'PENDIENTE' | 'PRESENTADO' | 'VERIFICADO' | 'OBSERVADO'`, `verificado_por`, `fecha_verificacion`, `observacion`).
   - Incorporar la carga real del **Formato F1** y requisitos obligatorios en Etapa 1, una vista de checklist de documentos presentados/pendientes/observados para el Tesista, Mesa de Partes y Unidad de Investigación, la opción de Observar/Rechazar en `AprobacionUsuarioGedipiModal`, y el bloqueo en `E1_DERIVAR_STD` y `E1_INFORME_TECNICO_ASESOR` mientras algún requisito obligatorio no esté en estado `'VERIFICADO'`.

#### Prioridad P2 — Media (Notificaciones Individuales, Configuración CORS/Proxy y Limpieza)
6. **Filtrado individual de notificaciones y alineación de infraestructura:**
   - Añadir `destinatario_usuario_id` a `tramites_std_notificaciones` para aislar bandejas por persona, conectar `BuzonCorreoModal.tsx` a los registros reales de `dbService`, configurar `server.proxy` para `/api` en `vite.config.ts` (además de incluir `http://localhost:5173` en CORS de `server.ts`), y retirar el componente huérfano `PdfUploadPreview.tsx` y las rutas ficticias `/docs/*` de los datos semilla.

---

### 13.6. Entregable 7: Pruebas Necesarias para Validar Cada Proceso

| Proceso | Pruebas Unitarias y de Dominio (`db.ts` / Validadores) | Pruebas de Integración API y PostgreSQL (`server.ts` + `ingenia_undc`) | Pruebas End-to-End (E2E Multi-Rol en Navegador) |
| :--- | :--- | :--- | :--- |
| **1. RD de designación de asesor** | - Rechazar `E1_EMITIR_RD_ASESOR` si `pronunciamiento !== 'PROCEDENTE'`.<br>- Impedir `E1_RECEPCIONAR_RD_UI` si Decanato no derivó primero (`RD_ASESOR_DERIVADA_UI`).<br>- Impedir `E1_NOTIFICAR_PASE_ETAPA2` si la Unidad no registró recepción (`RD_ASESOR_RECEPCIONADA_UI`). | - Emitir RD de asesor para **2 expedientes distintos** y verificar en `resoluciones_firmadas_decanato` que coexisten **2 filas independientes** sin sobrescritura.<br>- Verificar persistencia de fecha/receptor/cargo de recepción UI y `destinatario_usuario_id` exactos en `tramites_std_notificaciones` (sin duplicados). | - Ciclo completo: Decano firma/sube PDF real de RD → deriva a UI → UI registra recepción → UI envía a Tesista A y Asesor X → iniciar sesión como Tesista A y Asesor X (ven y descargan el PDF original con bytes íntegros) → iniciar sesión como Tesista B (no ve la notificación ni puede descargar la RD ajena). |
| **2. Disponibilidad y asignación de jurados** | - Cálculo dinámico de `jurados_activos` y bloqueo cuando `disponible === false` o supera el tope.<br>- Bloqueo Art. 42 (Asesor y Coasesor) y bloqueo de docente repetido en `Presidente`/`Secretario`/`Vocal`/`Accesitario` y de `Auxiliar` como Presidente. | - `GET /api/docentes` devuelve estado de disponibilidad, especialidades, ORCID y conteos reales desde PostgreSQL.<br>- `PATCH /api/sync/jurados/:id` rechaza con `HTTP 403`/`400` ternas con docente no disponible, repetido o igual al `asesor_id`, y persiste `accesitario_1_id` + plazos de 5 y 15 días hábiles.<br>- `crearNuevoExpediente` crea `0` filas en `jurados_asignados`. | - Comité abre catálogo → verifica filtro de disponibles vs. no disponibles (en licencia/tope lleno) y especialidades → intenta elegir no disponible o asesor (UI deshabilita/rechaza) → asigna terna válida → cada uno de los 3 docentes inicia sesión y ve **solo** sus expedientes asignados con su cargo bloqueado (sin `<select>` libre). |
| **3. Verificación de requisitos y asignación de asesor** | - Estado de checklist calculado correctamente (`PENDIENTE`, `PRESENTADO`, `VERIFICADO`, `OBSERVADO`).<br>- Bloqueo de `E1_DERIVAR_STD` y `E1_INFORME_TECNICO_ASESOR` si falta Formato F1 o cualquier requisito obligatorio verificado. | - Subida `multipart/form-data` del Formato F1 y anexos crea registros en `documentos_expediente` con `expediente_id` y `hash_sha256` real (`HTTP 400` si falta `file`).<br>- Aprobar solicitud en `solicitudes_usuario_gedipi` pobla `usuario_creado_id` y el nuevo expediente conserva `tesista_id === usuarios.id`. | - Tesista sube Formato F1 + requisitos (dejando 1 pendiente) → ve lista de presentados/pendientes → completa carga → Mesa de Partes observa 1 documento → Tesista subsana → Mesa de Partes verifica 100% y deriva → Unidad emite Informe Técnico con cupo real `<= 3`. |
| **4. FUT por Mesa de Partes para solicitar jurados** | - Máquina de estados estricta en Etapa 2: rechazar FUT sin `vbo_asesor_proyecto.emitido`; rechazar derivación sin FUT; rechazar terna del Comité sin derivación de Mesa de Partes/UI.<br>- Invalidar `vbo_asesor_proyecto` si el tesista reemplaza el PDF del anteproyecto. | - `PATCH /api/sync/expedientes/:id` intentando escribir `acta_comite_data` sin FUT ni derivación de Mesa de Partes retorna `HTTP 403` (incluso sin header `x-gedipi-user-role`; petición sin JWT retorna `HTTP 401`).<br>- Persistencia íntegra de `fut_jurado_url`, `petitorio`, cargo de recepción y proveído de derivación. | - Tesista sube anteproyecto → intenta presentar FUT antes del V°B° (bloqueado) → Asesor titular da V°B° → Tesista presenta FUT desde `EstudianteGedipiPortal` → aparece en bandeja de Mesa de Partes → Mesa de Partes recibe y deriva → Comité asigna jurados. |
| **5. Visualización de PDFs por asesores y jurados** | - Resolución de URL efectiva por etapa (incluyendo `proyecto_subsanado_url` sobre `proyecto_url`) y rechazo de rutas simuladas `/docs/*`. | - Subir un PDF real de `N` bytes en Etapas 1, 2, 3 (subsanación), 4 (parciales 1–3) y 5 (informe final) y comprobar que `GET /api/files/:filename` autenticado devuelve exactamente los mismos `N` bytes y `SHA-256`, respondiendo `HTTP 401`/`403` a usuarios anónimos o ajenos al expediente. | - En navegador real: Tesista carga PDFs distintos con texto verificable para Anteproyecto, Subsanación, Informes Parciales 1–3 e Informe Final → Asesor y Jurado abren la vista previa embebida y descargan cada archivo desde `DocenteGedipiPortal`, `ExpedienteSeguimientoView` y paneles de etapas, comprobando que se muestra el PDF real subido (cero `FORMATO_A1` sustitutivo y cero `window.alert`). |
