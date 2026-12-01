# Auditoría Técnica y Funcional del Sistema — **INGENIA UNDC**

> **Alcance:** Documento de análisis integral de la arquitectura, pila tecnológica, metodología, seguridad, base de datos y funcionamiento de inicio a fin de **INGENIA UNDC** (*Plataforma de Gestión de Investigación y Titulación — Pregrado UNDC*), elaborado mediante inspección directa del código fuente del repositorio sin realizar modificaciones al sistema.

---

## 1. Ficha General: ¿Qué tipo de software es?

**INGENIA UNDC** es una **Aplicación Web Full-Stack de Gestión de Procesos Académicos (BPM / Workflow Institucional) y Gestión Documental (DMS)** orientada al nivel **Pregrado** de la Universidad Nacional de Cañete (UNDC), alineada a los reglamentos **RCU N° 068-2026** y **RCO N° 503-2025**.

Desde el punto de vista de ingeniería de software, combina tres perfiles:
1. **Sistema de Flujo de Trabajo (Workflow / BPM):** Orquesta trámites secuenciales multi-rol divididos en **7 etapas bloqueantes** para titulación/investigación de Pregrado y un flujo administrativo paralelo (**FINFO**) para ejecución presupuestal y logística.
2. **Sistema de Trámite Documentario y Archivo Digital (STD / DMS):** Genera numeración correlativa (`STD-YYYY-NNNNN`), cargos, resoluciones decanales, constancias y actas en **PDF binario**, además de administrar adjuntos PDF reales en disco.
3. **Aplicación Web Híbrida (SPA + API REST):** El cliente funciona como una **SPA (*Single Page Application*)** en React que sincroniza con un servidor **API REST** en Node.js/Express conectado a **PostgreSQL**, manteniendo caché reactiva en el navegador (`localStorage` / `sessionStorage`).

---

## 2. Lenguajes de Programación y Tecnologías Base

| Lenguaje / Estándar | Uso en el Sistema | Configuración Observada |
| :--- | :--- | :--- |
| **TypeScript (`^5.7.3`)** | Lenguaje principal en Frontend (`src/`) y Backend (`backend/src/`). | `strict: true` en ambos proyectos (`tsconfig.json` / `backend/tsconfig.json`). |
| **JavaScript (ES2020+)** | Scripts de automatización, configuración de empaquetado y suite de pruebas. | `vite.config.ts`, `tests/run-tests.js`. |
| **SQL (PostgreSQL)** | Consultas transaccionales (`BEGIN`/`COMMIT`/`ROLLBACK`), integridad referencial y secuencias correlativas. | Consultas parametrizadas mediante `pg` (`Pool`). |
| **HTML5 y CSS3** | Maquetado de interfaces, vista de impresión y exportación de documentos/manuales. | Estilos con **Tailwind CSS `^3.4.17`** (`darkMode: 'class'`). |

---

## 3. Herramientas, Frameworks y Librerías

### 3.1 Frontend (`package.json`)
- **Framework UI:** `React 18.3.1` y `React DOM 18.3.1` (con `React.lazy`, `Suspense` y `startTransition` para carga diferida por vistas).
- **Empaquetador y Servidor Dev:** `Vite 6.0.7` con `@vitejs/plugin-react 4.3.4` (puerto `5173`, proxy `/api` hacia `http://localhost:4000`, división de paquetes `manualChunks`).
- **Estilos e Iconografía:**
  - `Tailwind CSS 3.4.17` + `PostCSS 8.4.49` + `Autoprefixer 10.4.20`.
  - `clsx 2.1.1` y `tailwind-merge 2.6.0` para composición segura de clases.
  - `Lucide React 0.469.0` para iconografía vectorial.
- **Autenticación Externa:** Integración con **Google Identity Services** (`window.google.accounts.id`) en [GoogleSignInButton.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/GoogleSignInButton.tsx).

### 3.2 Backend (`backend/package.json`)
- **Entorno de Ejecución:** `Node.js` (`@types/node ^22.10.7`) y compilación con `TypeScript 5.7.3` (`tsx 4.19.2` para ejecución en desarrollo).
- **Servidor HTTP y API REST:** `Express 4.21.2` + `cors 2.8.5` + `dotenv 16.4.7` (puerto `4000`).
- **Base de Datos:** Driver `pg 8.13.1` (*node-postgres* con `Pool` de hasta 20 conexiones) sobre **PostgreSQL** (base de datos `ingenia_undc`).
- **Criptografía, PDFs y Subida de Archivos (módulos nativos de Node.js sin librerías externas pesadas):**
  - `crypto`: Hashing de contraseñas con **Scrypt**, tokens **JWT (HMAC-SHA256)** y sellos de auditoría **SHA-256**.
  - `fs` / `path`: Almacenamiento y servido de archivos PDF en `backend/uploads/`.
  - **Generador PDF nativo** ([pdfGenerator.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/utils/pdfGenerator.ts)): Construye documentos PDF institucionales binarios directamente en Buffer.
  - **Procesador Multipart nativo** ([uploadHelper.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/utils/uploadHelper.ts)): Valida e ingesta archivos PDF reales subidos por los roles.

### 3.3 Pruebas y Verificación
- **Suite End-to-End y Reglas de Negocio:** [run-tests.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tests/run-tests.js) ejecutada vía `npm run test`.
- **Verificador de Base de Datos:** [verify-db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/verify-db.ts) ejecutado vía `npm run backend:verify`.
- **Validación Estática y Build:** `tsc && vite build` en frontend y `tsc` en backend.

---

## 4. Metodología y Patrones de Diseño Aplicados

De acuerdo con la estructura observada en el repositorio, el sistema sigue una combinación práctica de:

1. **Desarrollo Iterativo e Incremental guiado por Normativa (*Compliance-Driven*):**
   - Cada etapa, umbral y documento está modelado en función de reglas institucionales explícitas (**RCU N° 068-2026** y **RCO N° 503-2025**): por ejemplo, umbrales de similitud (`<= 20%` para Pregrado), cantidad de jurados (`3 titulares + 2 accesitarios`), exclusiones bibliográficas en análisis de similitud, y candados previos a la sustentación o cierre (Anexo 9).
2. **Arquitectura Cliente-Servidor Desacoplada por Capas y Dominios:**
   - **Frontend modularizado por rol y etapa:** `auth/`, `dashboards/`, `etapa1/` a `etapa7/`, `finfo/`, `gedipi/`, `layout/`, `notifications/`, `common/`, `views/`, `services/`, `data/`, `utils/`.
   - **Backend modularizado en rutas, servicios y utilidades:** `config/db.ts`, `routes/` (`proyectosRoutes.ts`, `mesaPartesYJuradoRoutes.ts`, `solicitudesUsuarioRoutes.ts`), `services/` (`proyectosService.ts`, `duplicidadService.ts`) y `utils/` (`pdfGenerator.ts`, `uploadHelper.ts`).
3. **Patrón Máquina de Estados + Candados de Transición:**
   - Un expediente no avanza libremente: valida precondiciones de etapa, documentos obligatorios cargados y autorización estricta del rol en turno tanto en cliente (`validarPermisoYPrecondicion`) como en endpoints del servidor.
4. **Control de Acceso Basado en Roles (RBAC):**
   - Guardias de navegación en [App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L101-L123) (`canAccessView`) y verificación de token JWT + rol en backend (`verifyMutationAuthMiddleware`).
5. **Patrón Observer / Pub-Sub en Cliente:**
   - El servicio central [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) administra el estado sincronizado con PostgreSQL (`syncFromPostgres`) y notifica automáticamente a los componentes suscritos (`subscribe` / `notify`).

---

## 5. Actores y Roles del Sistema

El sistema define `RolUsuario` en [types/index.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/types/index.ts#L1-L14), con paneles dedicados en `src/components/dashboards/`:

- **Roles del Proceso de Investigación y Titulación (Pregrado):**
  1. **Tesista** (`TesistaDashboard` / `EstudianteGedipiPortal`)
  2. **Mesa de Partes (STD)** (`MesaPartesDashboard`)
  3. **Unidad de Investigación** (`UnidadInvestigacionDashboard`)
  4. **Asesor / Coasesor** (`AsesorDashboard` / `DocentePortalView`)
  5. **Comité de Investigación** (`ComiteInvestigacionDashboard`)
  6. **Decanato** (`DecanatoDashboard`)
  7. **Jurado Evaluador** — Presidente, Secretario y Vocal (`JuradoDashboard` / `DocentePortalView`)
  8. **Biblioteca Central** (`BibliotecaDashboard`)
- **Roles Administrativos para Ferias FINFO:**
  9. **OPP** (Oficina de Planificación y Presupuesto)
  10. **DGA** (Dirección General de Administración)
  11. **Oficina de Abastecimiento**
  12. **Contabilidad / Tesorería (SIAF)**
  13. **OPP / DGA / Logística** (`LogisticaDashboard`)

---

## 6. Funcionamiento de Inicio a Fin (Flujo End-to-End)

```mermaid
flowchart TD
    A["1. Acceso / Login (Usuario o Google)"] --> B{"¿Tiene cuenta?"}
    B -- "No" --> C["Solicitud FUT Pública -> STD -> Unidad Inv. -> Alta Usuario"]
    B -- "Sí" --> D["Etapa 1: Tesista registra idea + 4 Requisitos (F01, FUT, Anexo 2, Bachiller SUNEDU)"]
    D --> E["Mesa de Partes (STD) asigna N° STD y deriva / observa"]
    E --> F["Unidad de Investigación emite Informe Técnico -> Decanato emite RD Asesor"]
    F --> G["Etapa 2: Tesista sube Anteproyecto -> Control Similitud -> V°B° Asesor"]
    G --> H["Comité propone Terna (3 Titulares + 2 Accesitarios) -> Decanato emite RD Jurado"]
    H --> I["Etapa 3: 3 Jurados evalúan -> Dictamen / Subsanación -> Decanato RD Aprobación"]
    I --> J["Etapa 4: Informes Parciales (90 / 180 / 270 días) + V°B° Asesor"]
    J --> K["Etapa 5: Borrador Final + IA + Anexo 2 (<=20%) -> Aptitud + TUPA -> RD Sustentación (72h)"]
    K --> L["Etapa 6: Defensa Pública -> Calificación individual 3 Jurados -> Acta y Hoja Conformidad"]
    L --> M["Etapa 7: ORCID + Autorización Repositorio -> Biblioteca ALICIA/RENATI -> 6 Sellos Anexo 9 -> CEIF"]
```

### 6.1 Acceso, Autenticación y Alta de Usuarios
- **Portada e Ingreso ([LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx)):** Permite ingresar en modo **Portal INGENIA (UI)** o **Mesa de Partes (STD)** mediante usuario/correo/DNI o **Google OAuth**, además de recuperación de cuenta y descarga de los 6 manuales oficiales.
- **Solicitud de Acceso (FUT):** Si un usuario nuevo no tiene cuenta, completa `SolicitudUsuarioGedipiModal`, generando un registro en `solicitudes_usuario_gedipi` con código STD y cargo PDF. **Mesa de Partes (STD)** lo deriva a **Unidad de Investigación**, quien aprueba la cuenta y genera credenciales temporales (exigiendo cambio de contraseña en el primer ingreso).

### 6.2 Flujo Principal de Titulación (7 Etapas)
1. **Etapa 1 — Verificar Requisitos y Designación de Asesor:**
   - El **Tesista** registra los datos de su proyecto (modalidad de Pregrado, escuela profesional, línea/sublínea, título y asesor) y adjunta/genera los requisitos oficiales (`Formato 01`, `FUT`, `Constancia de Similitud Anexo 2 F-M02.02-VRI-029` prellenada, y `Constancia de Bachiller SUNEDU` para Tesis de Título Profesional).
   - **Mesa de Partes (STD)** revisa los PDFs adjuntos, puede **observar** para subsanación manteniendo el código STD o **derivar** a la Unidad de Investigación.
   - **Unidad de Investigación** emite el **Informe Técnico** favorable.
   - **Decanato** firma y emite la **Resolución Decanal (RD) de Designación de Asesor**.
2. **Etapa 2 — Proyecto de Tesis y Designación de Jurado:**
   - El **Tesista** sube el anteproyecto en PDF; el motor de originalidad/duplicidad evalúa coincidencias (`duplicidadService.ts` / `similitud.ts` bajo filtros RCO 503-2025).
   - El **Asesor** otorga su **V°B°**, el anteproyecto queda bloqueado y pasa al **Comité de Investigación**, que evalúa pertinencia y propone la terna (**3 jurados titulares + 2 accesitarios**).
   - **Decanato** emite la **RD de Designación de Jurados**.
3. **Etapa 3 — Evaluación y Dictamen de Proyecto:**
   - Los 3 integrantes del **Jurado Evaluador** (Presidente, Secretario, Vocal) revisan el anteproyecto; si hay observaciones, se abre subsanación del Tesista.
   - Con dictamen favorable, **Decanato** emite la **RD de Aprobación de Proyecto**.
4. **Etapa 4 — Ejecución e Informes Parciales:**
   - El **Tesista** carga sus avances periódicos a los **90, 180 y 270 días**, y el **Asesor** los califica y valida (`IndicadorPlazosTrimestrales`).
5. **Etapa 5 — Informe Final, Similitud, Aptitud y Sustentación:**
   - El **Tesista** presenta el borrador final de tesis junto con la Declaración de Uso de IA.
   - Se valida el **Anexo 2 / F-M02.02-VRI-029** (similitud `<= 20%` para Pregrado).
   - El **Jurado** declara la tesis **APTA para sustentar** y, tras el pago/validación TUPA, **Decanato** emite la **RD de Programación de Sustentación** (visible en cartelera pública de 72h).
6. **Etapa 6 — Defensa Pública, Calificación Individual y Acta:**
   - Durante la sustentación, **cada uno de los 3 jurados (Presidente, Secretario y Vocal)** registra su nota y criterio de forma individual (con bloqueo para evitar alteración previa a la notificación).
   - El sistema calcula el promedio y resultado (incluyendo flujo de subsanación post-sustentación según **Art. 31°** cuando corresponda) y genera el **Acta de Sustentación** y la **Hoja de Conformidad**.
7. **Etapa 7 — Repositorio Institucional, Anexo 9 y Cierre (CEIF):**
   - El **Tesista** registra su **ORCID**, descarga y sube firmada la **Autorización de Publicación en Repositorio** y solicita inclusión al repositorio.
   - **Biblioteca Central** verifica metadatos ALICIA/RENATI, asigna identificador/URI y emite la **Constancia de Repositorio**.
   - Se completan los **6 sellos del Anexo 9 (Hoja de No Adeudo)** y se emite la **Constancia de Entrega Final (CEIF)**, pasando el expediente a estado **CONCLUIDO**.

### 6.3 Módulos Complementarios
- **Ferias FINFO (`finfo/`):** Flujo financiero-logístico (Plan de Trabajo → OPP/CEPLAN → Decanato → DGA → Abastecimiento/Orden de Servicio → Conformidad UI → Tesorería SIAF).
- **Investigación Docente (`InvestigacionDocenteView`):** Registro y seguimiento trimestral de proyectos docentes.
- **Trámites Especiales (`TramitesEspecialesView`):** Prórrogas, cambios de asesor/jurado, desistimientos y excepciones.
- **Notificaciones Centralizadas (`NotificationDropdown`):** Campana única filtrada por rol con historial de recibidos/enviados y acceso directo al expediente y PDFs.
- **Auditoría OTI (`AuditoriaProcesosView`):** Visualización de trazabilidad con hashes de integridad SHA-256.

---

## 7. Base de Datos y Seguridad

### 7.1 Esquema PostgreSQL (`ingenia_undc`)
La inicialización automática en [config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts) y `EXPECTED_TABLES` en [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L192-L234) gestiona **34 tablas**, agrupadas en:
- **Identidad y Solicitudes:** `usuarios`, `solicitudes_usuario_gedipi`, `catalogo_docentes_undc`.
- **Expedientes y Flujo E1–E7:** `expedientes_titulacion`, `proyectos`, `proyecto_autores`, `proyecto_asesores`, `proyecto_fases`, `fase_documentos`, `documentos_expediente`, `historial_fases_expediente`, `jurados_asignados`, `informes_parciales`, `sustentaciones_y_cierre`.
- **STD, Resoluciones y Auditoría:** `tramites_mesa_partes`, `tramites_std_notificaciones`, `resoluciones_firmadas_decanato`, `bitacora_auditoria_oti`, `secuencias_codigo_expediente`, `secuencias_std_interno`, `proyecto_correlativos`.
- **Catálogos y Gobernanza:** `escuelas_profesionales`, `areas_investigacion`, `lineas_investigacion`, `sublineas_investigacion`, `tipos_proyecto`, `tipos_diseno`, `tipos_investigacion`, `tipos_financiamiento` (y sus equivalentes `catalogo_*`), `radar_pertinencia`, `repositorio_tesis_historicas`, `excedencias_similitud_anexo1`.
- **Módulos Adicionales:** `ferias_finfo_logistica`, `proyectos_investigacion_docente`, `tramites_especiales_undc`.

### 7.2 Controles de Seguridad Implementados y Observaciones de Auditoría

#### Controles Activos
- **Contraseñas:** Almacenamiento con `scrypt` + salt aleatorio y comparación en tiempo constante (`crypto.timingSafeEqual`).
- **Autenticación API:** Tokens **JWT HS256** con expiración de 12 horas (`signAuthToken` / `verifyAuthToken`), validados por `verifyMutationAuthMiddleware` en rutas de escritura.
- **Sanitización de Salida:** `sanitizeUserRecord` elimina `password`, `password_hash` y `password_temporal` de las respuestas API.
- **Trazabilidad:** Bitácora OTI (`bitacora_auditoria_oti`) con hash SHA-256 por evento relevante.

#### Hallazgos y Recomendaciones para Paso a Producción
1. **Secretos y Credenciales por Defecto en Desarrollo:**
   - [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L47) define un `JWT_SECRET` de respaldo y [verifyPasswordScrypt](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L77-L93) acepta claves semilla retrocompatibles (`123456`, `undc2026`, `undc.2026`). En despliegue real se debe configurar un `.env` robusto (`NODE_ENV=production`, `JWT_SECRET` único) y desactivar el fallback de claves semilla.
2. **Doble Fuente de Estado (`db.ts` + PostgreSQL):**
   - `src/services/db.ts` tiene más de 8,700 líneas gestionando caché `localStorage` y fallback local junto con llamadas a PostgreSQL. Es ideal para demostración/resiliencia local, pero en producción conviene que toda mutación crítica dependa estrictamente de la respuesta confirmada del backend.
3. **Resguardo de Rutas `/api/dev/*` y `LoginModal`:**
   - El endpoint `POST /api/dev/limpiar-procesos` ya bloquea su ejecución cuando `NODE_ENV === 'production'`. Conviene asegurar también que la variable `NODE_ENV=production` esté activa al desplegar en servidor institucional.
4. **Suite de Pruebas (`tests/run-tests.js`):**
   - Actualmente las pruebas automatizadas validan reglas de negocio simuladas en script independiente; como mejora futura se recomienda añadir pruebas de integración HTTP directas contra los endpoints Express y la UI.
