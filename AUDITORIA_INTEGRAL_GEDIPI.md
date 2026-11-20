# Auditoría Integral Técnica, Normativa y de Flujo — INGENIA UNDC / GEDIPI

> **Modo de Auditoría:** Solo Lectura (`Read-Only`) sobre el código fuente real del sistema **INGENIA UNDC / GEDIPI** (Frontend React 18 + TypeScript, Backend Express + Node.js y Base de Datos PostgreSQL `ingenia_undc`). Ningún archivo de código fuente fue alterado.

---

## 1. Diagrama Visual End-to-End del Flujo y Candados (`graph TD`)

```mermaid
graph TD
    %% PUNTO DE PARTIDA: PORTAL PUBLICO Y LOGIN
    START(["Portal Publico GEDIPI — LoginView.tsx"]) --> PUB1["Accesos Publicos sin Login: Proyectos, Como Hacer un Proyecto, Radar de Pertinencia, Manuales 001-006"]
    START --> PUB2["Cartelera Publica de Sustentaciones (72h) + Verificador Publico QR/Hash (GET /api/verificar-documento/:codigo)"]
    START --> PUB3["Solicitud de Usuario Nuevo + Cambio Obligatorio de Clave en 1er Acceso (POST /api/auth/change-password)"]
    START --> AUTH["Modal Iniciar Sesion: Autenticacion Scrypt + Token JWT HS256 (12h) + Selector de 12 Roles (ROLES_CATALOG)"]

    AUTH -->|"8 Roles Academicos (Proceso 1)"| P1["PROCESO 1: GRADOS Y TITULOS UNDC (Etapas 1 a 7)"]
    AUTH -->|"4 Roles Logisticos (Proceso 2)"| P2["PROCESO 2: FERIAS FINFO Y LOGISTICA (Pasos 1 a 10)"]

    %% ETAPA 1
    P1 --> E1_1["Etapa 1.1 [Tesista]: Registra Propuesta + Formato A1 + Evalua BOT Anti-Duplicidad y Cupo Asesor <= 3 (Art. 7)"]
    E1_1 -->|"Candado BOT: similitud >= 50% o coincidencia exacta 98.5% BLOQUEA envio"| E1_1
    E1_1 -->|"Candado Cupo: > 3 asesorias activas sin Excepcion UI BLOQUEA"| E1_1
    E1_1 -->|"Similitud y Cupo OK: Envia a STD (E1_ENVIAR_SOLICITUD_STD)"| E1_2["Etapa 1.2 [Mesa de Partes STD]: Recibe Formato A1, Asigna Codigo STD y Deriva (E1_DERIVAR_STD)"]
    E1_2 -->|"Candado Precondicion: Requiere derivacion STD"| E1_3["Etapa 1.3 [Unidad de Investigacion]: Evalua Propuesta y Emite Informe Tecnico de Asesor (E1_INFORME_TECNICO_ASESOR)"]
    E1_3 -->|"Candado Backend/PG: Requiere Informe Tecnico UI"| E1_4["Etapa 1.4 [Decanato]: Firma Digital con PIN + SHA-256 + QR -> RD Designacion de Asesor (E1_EMITIR_RD_ASESOR)"]
    E1_4 -->|"Candado PG: Requiere RD Asesor en resoluciones_firmadas_decanato"| E1_5["Etapa 1.5 [Unidad de Investigacion]: Notifica RD y Desbloquea Etapa 2 (E1_NOTIFICAR_PASE_ETAPA2)"]

    %% ETAPA 2
    E1_5 --> E2_1["Etapa 2.1 [Tesista]: Sube Borrador PDF del Proyecto de Tesis (E2_SUBIR_PROYECTO)"]
    E2_1 -->|"Candado: Requiere proyecto_url cargado"| E2_2["Etapa 2.2 [Asesor / Coasesor]: Revisa Metodologia y Otorga V°B° al Proyecto (E2_VBO_ASESOR)"]
    E2_2 -->|"Candado: Requiere V°B° del Asesor"| E2_3["Etapa 2.3 [Unidad de Investigacion]: Valida Similitud RCO N° 503-2025 (<=15% Articulo, <=20% Tesis, <=30% TSP)"]
    E2_3 -->|"Candado RCO 503-2025: Si excede umbral BLOQUEA"| E2_1
    E2_3 --> E2_4["Etapa 2.4 [Tesista / STD -> UI]: Solicita Jurado en STD y UI Deriva al Comite (E2_DERIVAR_COMITE)"]
    E2_4 -->|"Candado Art. 42 RCU 068-2026: Asesor/Coasesor NO puede integrar Jurado"| E2_5["Etapa 2.5 [Comite de Investigacion]: Sesiona y Propone Terna de Jurados (E2_PROPONER_TERNA_COMITE)"]
    E2_5 -->|"Candado: Requiere Acta de Comite"| E2_6["Etapa 2.6 [Decanato]: Firma con PIN + SHA-256 -> RD Oficializacion de Jurados (E2_EMITIR_RD_JURADOS)"]
    E2_6 --> E2_7["Etapa 2.7 [Unidad de Investigacion]: Notifica Jurados y Habilita Etapa 3 (Vista Etapa 3 bloqueada para Tesista)"]

    %% ETAPA 3
    E2_7 --> E3_1["Etapa 3.1 [Jurado Evaluador - Pres./Sec./Vocal]: Evaluan Proyecto y Emiten Dictamenes (E3_EMITIR_DICTAMEN_JURADO)"]
    E3_1 -->|"Si algun voto es OBSERVADO"| E3_SUB["[Tesista]: Presenta Proyecto Subsanado y Matriz de Absolucion (E3_SUBSANAR_PROYECTO)"] --> E3_1
    E3_1 -->|"Si mayoria desaprueba"| E3_RECH["RECHAZADO DEFINITIVO: Cierra y Reinicia a Etapa 1"]
    E3_1 -->|"Candado Regla 2/3: 3 votos emitidos, >= 2/3 APROBADO, 0 observados y similitud <= 20%"| E3_2["Etapa 3.2 [Decanato]: Firma con PIN + SHA-256 -> RD Aprobacion de Proyecto (E3_EMITIR_RD_APROBACION_PROYECTO)"]
    E3_2 --> E3_3["Etapa 3.3 [Unidad de Investigacion]: Asienta RD y Habilita Etapa 4 (E3_PASAR_ETAPA4)"]

    %% ETAPA 4
    E3_3 --> E4_1["Etapa 4.1 [Tesista -> Asesor/Comite]: Sube Informe Parcial 1 (90 dias) y recibe conformidad APROBADO"]
    E4_1 -->|"Candado Cronologico: Bloquea Info 2 hasta aprobar Info 1"| E4_2["Etapa 4.2 [Tesista -> Asesor/Comite]: Sube Informe Parcial 2 (180 dias) y recibe conformidad APROBADO"]
    E4_2 -->|"Candado Cronologico: Bloquea Info 3 hasta aprobar Info 2"| E4_3["Etapa 4.3 [Tesista -> Asesor/Comite]: Sube Informe Parcial 3 (270 dias) y recibe conformidad APROBADO"]
    E4_3 -->|"Candado PG: Exige 3/3 Informes Parciales APROBADOS"| E4_4["Etapa 4.4 [Unidad de Investigacion]: Desbloquea Etapa 5 (E4_DESBLOQUEAR_ETAPA5)"]

    %% ETAPA 5
    E4_4 --> E5_1["Etapa 5.1 [Tesista]: Sube Informe Final PDF + Declaracion Jurada de Uso Etico de IA (Ley N° 31814)"]
    E5_1 --> E5_2["Etapa 5.2 [Asesor]: Otorga V°B° Final | [UI]: Emite Constancia de Similitud Anexo 2 (E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2)"]
    E5_2 -->|"Candado: Requiere Informe Final y Anexo 2 <= umbral"| E5_3["Etapa 5.3 [Jurado Evaluador]: Revisa Informe Final y Emite Dictamen de Aptitud (APTO / NO_APTO)"]
    E5_3 -->|"Si NO_APTO"| E5_SUB["[Tesista]: Subsana Observaciones del Informe Final (E5_SUBSANAR_INFORME_FINAL)"] --> E5_3
    E5_3 -->|"Candado Antifraude TUPA: Requiere APTO + POST /api/tupa/validate (HTTP 409 si duplicado)"| E5_4["Etapa 5.4 [Tesista / STD / Tesoreria]: Registra y Valida Voucher TUPA Unico (E5_VALIDAR_TASAS_TUPA)"]
    E5_4 -->|"Candado: Requiere Dictamen APTO + TUPA validado"| E5_5["Etapa 5.5 [Decanato]: Firma con PIN + SHA-256 -> RD Programacion de Sustentacion (E5_EMITIR_RD_SUSTENTACION)"]
    E5_5 --> E5_6["Etapa 5.6 [Unidad de Investigacion]: Notifica Cedulas (Publica en Cartelera 72h) y Pasa a Etapa 6"]

    %% ETAPA 6
    E5_6 --> E6_1["Etapa 6.1 [Jurado Evaluador]: Evalua Defensa Publica, Califica y Suscribe Acta de Sustentacion (E6_CALIFICAR_SUSTENTACION)"]
    E6_1 -->|"Candado: Requiere Acta de Sustentacion emitida"| E6_2["Etapa 6.2 [Jurado Evaluador]: Firma Hoja de Conformidad de Empastado/Metadatos (E6_FIRMAR_HOJA_CONFORMIDAD)"]
    E6_2 -->|"Candado: Requiere Hoja de Conformidad firmada"| E6_3["Etapa 6.3 [Unidad de Investigacion]: Formaliza Pase a Etapa 7 (E6_PASAR_ETAPA7)"]

    %% ETAPA 7
    E6_3 --> E7_1["Etapa 7.1 [Tesista -> UI]: Solicita Inclusion en Repositorio y UI Deriva a Biblioteca Central"]
    E7_1 --> E7_2["Etapa 7.2 [Biblioteca Central]: Valida Metadatos, Publica en ALICIA / RENATI y Emite Constancia de Repositorio"]
    E7_1 --> E7_3["Etapa 7.3 [6 Dependencias UNDC]: Firman de Forma Aislada sus 6 Sellos del Anexo 9 (Constancia de No Adeudo)"]
    E7_2 -->|"Candado Final: Requiere Constancia ALICIA/RENATI + 6/6 Sellos Anexo 9"| E7_4["Etapa 7.4 [Unidad de Investigacion]: Emite Constancia de Entrega Final (CEIF) -> EXPEDIENTE CONCLUIDO"]
    E7_3 --> E7_4

    %% PROCESO 2 FINFO (PARALELO)
    P2 --> F1["Pasos 1-2 [Unidad de Investigacion]: Elabora Plan de Trabajo FINFO y Deriva a Decanato/OPP via STD"]
    F1 --> F2["Paso 3 [OPP]: Evalua Metas CEPLAN / POI y Aprueba Certificacion Presupuestal (CCP)"]
    F2 -->|"Candado FINFO PG: Requiere CCP OPP = APROBADO"| F3["Pasos 4-5 [Decanato]: Firma RD de Aprobacion FINFO (PIN + SHA-256) y Notifica a UI y DGA"]
    F3 --> F4["Pasos 6-7 [Unidad de Investigacion]: Formula TDR vinculados al POI y Remite a Abastecimiento / DGA"]
    F4 --> F5["Paso 8 [Oficina de Abastecimiento / DGA]: Estudio de Mercado y Emision de Orden de Compra / Servicio"]
    F5 --> F6["Paso 9 [Unidad de Investigacion]: Inspecciona Recepcion y Emite Informe de Conformidad Tecnica"]
    F6 -->|"Candado SIAF PG: Bloquea Devengado/Girado/Pagado sin Conformidad Tecnica UI"| F7["Paso 10 [Contabilidad / Tesoreria]: Ejecuta Compromiso -> Devengado -> Girado (CUT) -> Pagado (CCI) en SIAF-SP"]
```

---

## 2. Inventario Tecnológico y Estado de Conexión con PostgreSQL (`ingenia_undc`)

### 2.1 Stack del Frontend ([package.json](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/package.json) y [vite.config.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/vite.config.ts))
| Componente | Paquete / Herramienta | Versión Exacta | Propósito en el Sistema |
|---|---|---|---|
| **Framework UI** | `react` / `react-dom` | `^18.3.1` | Renderizado SPA reactivo, portales por rol y carga diferida (`React.lazy` + `Suspense`). |
| **Lenguaje** | `typescript` | `^5.7.3` | Tipado estático de entidades normativas ([src/types/index.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/types/index.ts)). |
| **Bundler y Dev Server** | `vite` / `@vitejs/plugin-react` | `^6.0.7` / `^4.3.4` | Servidor en puerto `3000` y empaquetado con `manualChunks` (`vendor-react`, `vendor-icons`, `document-viewer`, `core-data`). |
| **Estilos** | `tailwindcss` / `postcss` / `autoprefixer` | `^3.4.17` / `^8.4.49` / `^10.4.20` | Diseño institucional UNDC adaptable (`1280px`/`1366px`) con soporte de modo claro y oscuro. |
| **Iconografía y Utilidades** | `lucide-react` / `clsx` / `tailwind-merge` | `^0.469.0` / `^2.1.1` / `^2.6.0` | Iconos vectoriales e integración limpia de clases condicionales. |
| **Suite de Pruebas E2E/Reglas** | `node tests/run-tests.js` | Nativo Node.js | **125 pruebas automatizadas** divididas en 14 suites normativas y de seguridad. |

### 2.2 Stack del Backend ([backend/package.json](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/package.json))
| Componente | Paquete / Herramienta | Versión Exacta | Propósito en el Sistema |
|---|---|---|---|
| **Servidor API REST** | `express` | `^4.21.2` | API REST en puerto `4000` con límite JSON de `25mb` y middlewares de seguridad/auditoría. |
| **Driver PostgreSQL** | `pg` | `^8.13.1` | Pool de conexiones (`max: 20`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 4000`). |
| **Seguridad y Criptografía** | `crypto` (Nativo Node) + `cors` | `^2.8.5` | Hash de claves `scrypt`, firma JWT `HS256` (`12h`), sellos `SHA-256` y control CORS (`localhost:3000`). |
| **Variables de Entorno** | `dotenv` | `^16.4.7` | Carga de credenciales desde `.env` ([.env.example](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/.env.example)). |
| **Ejecución TypeScript** | `tsx` / `typescript` | `^4.19.2` / `^5.7.3` | Ejecución en caliente (`tsx watch src/server.ts`) y diagnóstico (`tsx src/verify-db.ts`). |

### 2.3 Variables de Entorno Configuradas ([.env.example](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/.env.example) y [backend/src/config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts))
- `PORT=4000` (Puerto del API REST Express).
- `DB_HOST=localhost`, `DB_PORT=5432`, `DB_USER=postgres`, `DB_PASSWORD=****`, `DB_NAME=ingenia_undc`.
- `DATABASE_URL=postgresql://postgres:****@localhost:5432/ingenia_undc`.
- `VITE_API_URL=http://localhost:4000/api` y `FRONTEND_URL=http://localhost:3000`.
- `JWT_SECRET` y bandera opcional `STRICT_AUTH=true` para exigir JWT obligatorio en todas las mutaciones.

### 2.4 Esquema de 16 Tablas en PostgreSQL (`ingenia_undc`) y Estado de Conexión
En [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L154-L171), la constante `EXPECTED_TABLES` administra y sincroniza **16 tablas relacionales**:
1. `usuarios`
2. `solicitudes_usuario_gedipi`
3. `expedientes_titulacion`
4. `jurados_asignados`
5. `informes_parciales`
6. `sustentaciones_y_cierre`
7. `tramites_std_notificaciones`
8. `ferias_finfo_logistica`
9. `resoluciones_firmadas_decanato`
10. `bitacora_auditoria_oti`
11. `catalogo_docentes_undc`
12. `repositorio_tesis_historicas`
13. `radar_pertinencia`
14. `proyectos_investigacion_docente`
15. `tramites_especiales_undc`
16. `excedencias_similitud_anexo1`

- **Estado de Conexión Actual y Arquitectura Resiliente:**
  - Al ejecutar el verificador `npm --prefix backend run verify-db`, la prueba `[d] CONEXIÓN CON LA INTERFAZ FRONTEND (10 módulos y roles)` reporta **`OK`**, mientras que las pruebas `[a]`, `[b]` y `[c]` contra `localhost:5432` reportan que el servicio local de PostgreSQL (y el proceso `backend` en el puerto `4000`) se encuentra apagado en este instante (`AggregateError` — requiere tener iniciado el servicio PostgreSQL local y `npm run backend:dev`).
  - Cuando PostgreSQL está activo, `ensureDatabaseInitialized()` ([backend/src/config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L125-L210)) verifica/crea automáticamente la base `ingenia_undc`, aplica `init.sql` y ejecuta `seedInitialData(pool)`.
  - Cuando PostgreSQL no está disponible temporalmente, [src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) activa el **Modo Resiliente (Offline-First con Cola `gedipi_sync_outbox`)**: persiste en `localStorage`, encola cada mutación pendiente y la re-sincroniza automáticamente mediante `PATCH /api/sync/:collection/:id` (`DELTA_O1`) apenas el servidor vuelve a estar en línea.

---

## 3. Guía Paso a Paso por Rol: ¿Qué Hace Cada Usuario al Iniciar Sesión?

El sistema implementa **3 experiencias visuales distintas** según el tipo de usuario ([App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx), [Header.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Header.tsx), [Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx)):

### A. Roles del Proceso 1 — Grados y Títulos (8 Roles)

1. **Tesista (`EstudianteGedipiPortal.tsx` + `TesistaDashboard.tsx`):**
   - **Al iniciar sesión:** Ve el menú lateral blanco idéntico al Manual GEDIPI con 5 opciones (`Inicio`, `Proyecto de Investigación`, `Avance`, `Sustentación`, `Cerrar Sesión`) y la barra superior azul con `DIVISIONES`, `BUSCAR INVESTIGADOR`, `BUSCAR PROYECTO` y `AVANCE`.
   - **Su recorrido:**
     - **Etapa 1:** Selecciona problema del **Radar de Pertinencia** (opcional), redacta título (evaluado en vivo por el **BOT Anti-Duplicidad**), elige Asesor con cupo `<= 3` y envía el **Formato A1** a Mesa de Partes.
     - **Etapa 2:** Una vez emitida su RD de Asesor, sube el PDF del Proyecto de Tesis y solicita designación de Jurado tras recibir el V°B° del Asesor y la validación de similitud.
     - **Etapa 3:** Tiene **bloqueado** el acceso al panel de calificación de jurados (`etapa-3`); solo interviene si el Jurado marca observaciones para subir su proyecto subsanado (`E3_SUBSANAR_PROYECTO`).
     - **Etapa 4:** Sube secuencialmente el **Informe Parcial 1 (90d)**, espera aprobación del Asesor, sube el **Informe 2 (180d)** y luego el **Informe 3 (270d)**.
     - **Etapa 5:** Sube el **Informe Final de Tesis**, firma la **Declaración Jurada de Uso Ético de IA (`Ley N° 31814`)**, subsana si el jurado declara `NO_APTO`, y registra su **Voucher TUPA** único para programación de sustentación.
     - **Etapa 6 y 7:** Consulta su nota en el Acta de Sustentación, solicita inclusión en el Repositorio Institucional (`E7_SOLICITAR_INCLUSION_REPOSITORIO`) y monitorea en vivo el semáforo de las **6 firmas del Anexo 9** hasta descargar su **Constancia de Entrega Final (`CEIF`)**.

2. **Asesor / Coasesor (`DocenteGedipiPortal.tsx` + `AsesorDashboard.tsx`):**
   - **Al iniciar sesión:** Ve el portal docente con menú blanco de 7 opciones (`Inicio`, `Bandeja de Asesorías`, `Evaluar Avances`, `Investigación Docente`, etc.).
   - **Acciones exclusivas:**
     - Otorga **V°B° al Proyecto de Tesis** en Etapa 2 (`E2_VBO_ASESOR`).
     - Evalúa y aprueba en orden los **3 Informes Parciales (90/180/270 días)** en Etapa 4 (`E4_EVALUAR_INFORME_PARCIAL`).
     - Otorga **V°B° al Informe Final** en Etapa 5 (`E5_VBO_ASESOR_INFORME_FINAL`).

3. **Jurado Evaluador (`DocenteGedipiPortal.tsx` + `JuradoDashboard.tsx`):**
   - **Al iniciar sesión:** Accede a sus expedientes asignados como **Presidente, Secretario, Vocal o Accesitario** (con promoción automática de accesitario por inhibición e indicador de plazo de 15 días hábiles según Art. 25).
   - **Acciones exclusivas:**
     - **Etapa 3:** Emite voto individual (`APROBADO` u `OBSERVADO`) sobre el Proyecto (`E3_EMITIR_DICTAMEN_JURADO`).
     - **Etapa 5:** Emite **Dictamen de Aptitud (`APTO` / `NO_APTO`)** sobre el Informe Final (`E5_DICTAMINAR_APTITUD_JURADO`).
     - **Etapa 6:** Califica la defensa oral en el **Acta de Sustentación** (`E6_CALIFICAR_SUSTENTACION`) y luego firma la **Hoja de Conformidad** (`E6_FIRMAR_HOJA_CONFORMIDAD`).

4. **Mesa de Partes (STD) (`MesaPartesDashboard.tsx` + `STDBandejaView.tsx`):**
   - **Al iniciar sesión:** Visualiza la bandeja de trámites STD y notificaciones pendientes.
   - **Acciones exclusivas:** Recibe el Formato A1 y deriva el expediente a la Unidad de Investigación (`E1_DERIVAR_STD`), registra solicitudes de jurado (`E2_SOLICITAR_JURADO_STD`), valida comprobantes TUPA (`E5_VALIDAR_TASAS_TUPA`) y firma el sello Anexo 9 `oti_reniec`.

5. **Unidad de Investigación (`UnidadInvestigacionDashboard.tsx`):**
   - **Al iniciar sesión:** Dispone del menú administrativo navy completo con contador de pendientes (`AdminBandejaPendientes`), Titulación, FINFO, Proyectos Docentes, Trámites Especiales, Reportes SUNEDU/VRI y Matriz de Auditoría.
   - **Acciones exclusivas:**
     - Emite el **Informe Técnico de Designación de Asesor** y autoriza excepciones justificadas al tope de 3 asesorías (`E1_INFORME_TECNICO_ASESOR`).
     - Valida el porcentaje de similitud en Etapa 2 (`E2_VALIDAR_SIMILITUD_UI`) y expide la **Constancia de Similitud Anexo 2** en Etapa 5 (`E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2`).
     - Notifica las Resoluciones Decanales y ejecuta todos los **pases oficiales de etapa** (`E1 -> E2 -> E3 -> E4 -> E5 -> E6 -> E7`).
     - Firma el sello Anexo 9 `oti_reniec`, verifica que estén los 6/6 sellos + Constancia de Repositorio y emite la **Constancia de Entrega Final (`CEIF`)** (`E7_EMITIR_CONSTANCIA_FINAL`).
     - En **FINFO**, ejecuta los Pasos 1, 2 (Plan de Trabajo), 6, 7 (TDR) y 9 (Conformidad Técnica).

6. **Comité de Investigación (`ComiteInvestigacionDashboard.tsx`):**
   - **Al iniciar sesión:** Ve los proyectos derivados por la Unidad de Investigación que ya cuentan con V°B° del Asesor y similitud conforme.
   - **Acciones exclusivas:** Propone mediante Acta la **Terna de Jurados Evaluadores** (3 titulares + 1 accesitario en Pregrado; 5 titulares + 2 accesitarios en Posgrado), bloqueando automáticamente al Asesor/Coasesor por **Art. 42 RCU N° 068-2026** (`E2_PROPONER_TERNA_COMITE`).

7. **Decanato (`DecanatoDashboard.tsx` + `ModalFirmaResolucionDecanal.tsx`):**
   - **Al iniciar sesión:** Accede al despacho de Resoluciones Decanales pendientes de firma.
   - **Acciones exclusivas:** Mediante el modal de firma digital con **PIN de seguridad** (mín. 4 caracteres, `undc2026`), emite sello determinista `SHA256:...` y código `QR-UNDC-...` para:
     1. **RD de Designación de Asesor** (`E1_EMITIR_RD_ASESOR`).
     2. **RD de Oficialización de Jurados** (`E2_EMITIR_RD_JURADOS`).
     3. **RD de Aprobación de Proyecto** (`E3_EMITIR_RD_APROBACION_PROYECTO`, solo si hay `>= 2/3` votos `APROBADO` y `0` observados).
     4. **RD de Programación de Sustentación** (`E5_EMITIR_RD_SUSTENTACION`, solo con Dictamen `APTO` y TUPA validado).
     5. **RD de Aprobación de Feria FINFO** (Pasos 4–5 de FINFO, previa CCP de OPP).
     6. Firma del sello Anexo 9 **Escuela Profesional / Laboratorios** (`escuela_laboratorio`).

8. **Biblioteca Central (`BibliotecaDashboard.tsx`):**
   - **Al iniciar sesión:** Visualiza expedientes en Etapa 7 derivados con Acta de Sustentación y Hoja de Conformidad firmada.
   - **Acciones exclusivas:** Valida metadatos Dublin Core/SUNEDU, publica en **ALICIA (CONCYTEC) / RENATI (SUNEDU)**, emite la **Constancia de Repositorio** (`E7_PUBLICAR_REPOSITORIO_BIBLIOTECA`) y firma su sello Anexo 9 (`biblioteca_central`).

### B. Roles del Proceso 2 — Ferias FINFO y Logística (4 Roles en `LogisticaDashboard.tsx`)

9. **OPP (Oficina de Planeamiento y Presupuesto):** Evalúa el Plan de Trabajo FINFO en el **Paso 3**, verifica alineamiento **CEPLAN / POI** y emite la **Certificación de Crédito Presupuestario (CCP)** (`APROBADO`), requisito sin el cual Decanato no puede emitir la RD FINFO. También puede firmar el sello Anexo 9 `contabilidad_subvenciones`.
10. **DGA (Dirección General de Administración):** Recibe la notificación de RD FINFO (**Paso 5**), supervisa el flujo administrativo de órdenes (**Paso 8**) y está habilitada para firmar el sello Anexo 9 `abastecimiento_patrimonio`.
11. **Oficina de Abastecimiento:** Recibe los TDR (**Paso 7**), realiza el estudio de mercado, emite la **Orden de Compra / Orden de Servicio** (**Paso 8**) y firma el sello Anexo 9 **Control Patrimonial** (`abastecimiento_patrimonio`).
12. **Contabilidad / Tesorería:** Ejecuta el **Paso 10 (SIAF-SP)** pasando por `Compromiso -> Devengado -> Girado (CUT Banco de la Nación) -> Pagado (CCI)` (bloqueado por candado de servidor si la Unidad de Investigación no emitió antes la Conformidad Técnica del Paso 9). Además valida tasas **TUPA** en Etapa 5 y firma los sellos Anexo 9 `tesoreria_tupa` y `contabilidad_subvenciones`.

---

## 4. Auditoría de Concordancia Normativa (Manuales GEDIPI, RCU N° 068-2026 y RCO N° 503-2025)

Se verificó la correspondencia entre los reglamentos vigentes de la UNDC y las funciones reales del código (respaldada por la ejecución en vivo de `npm test`: **125 de 125 pruebas superadas al 100%**):

| Norma / Manual Oficial UNDC | Regla Institucional Exigida | Implementación Real Verificada en Código | Estado |
|---|---|---|---|
| **Manuales GEDIPI 001 al 006** | Portada pública con 3 bloques de colores, barra azul de búsqueda, tabla de 6 manuales y portales específicos de Estudiante y Docente. | Implementado en [LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx), [EstudianteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx), [DocenteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx) y [ExpedienteSeguimientoView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx). | **100% Conforme** |
| **Art. 7 RCU N° 068-2026** | Máximo **3 asesorías activas** simultáneas por docente ordinario (salvo excepción autorizada por la UI) y soporte de Asesor Externo con DJ. | `validarCupoAsesorUNDC` (`MAX_ASESORIAS = 3`) y `registrarAsesorExternoEtapa1` en [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L4744-L4785). | **100% Conforme** |
| **Modalidad TSP (RCU N° 068-2026)** | Trabajo de Suficiencia Profesional: individual (sin coautor), `>= 3` años de experiencia laboral, informe `>= 50` páginas y similitud `<= 30%`. | Validado en creación/evaluación de expediente y `getUmbralSimilitudPorModalidad` en [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L220-L225). | **100% Conforme** |
| **Posgrado (RCU N° 068-2026)** | Maestrías y Doctorado con Jurado conformado por **5 miembros titulares y 2 accesitarios**. | Validado en estructuras de comité/jurado Posgrado y verificado en Suites 12 y 13 de [tests/run-tests.js](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/tests/run-tests.js). | **100% Conforme** |
| **Art. 25 RCU N° 068-2026** | Plazo de **15 días hábiles** para dictamen de jurado (aprobación tácita y alerta de demérito en escalafón al vencer) y promoción automática del Accesitario si un titular se inhibe. | Implementado en motor de jurados en [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) y verificado en Suites 11 y 12. | **100% Conforme** |
| **Art. 26 RCU N° 068-2026** | Vigencia del proyecto aprobado: **2 años** base, extensible a **3 años** mediante prórroga excepcional; informes parciales cada **90, 180 y 270 días**. | Candado secuencial en `E4_SUBIR_INFORME_PARCIAL`, `E4_DESBLOQUEAR_ETAPA5` y módulo de Trámites Especiales (`TramitesEspecialesView.tsx`). | **100% Conforme** |
| **Art. 42 RCU N° 068-2026** | El Asesor o Coasesor no puede formar parte del Jurado Evaluador del mismo expediente. | Bloqueo automático por nombre normalizado en `E2_PROPONER_TERNA_COMITE` ([db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L396-L408)). | **100% Conforme** |
| **RCO N° 503-2025 (Similitud)** | Umbrales por modalidad (`<= 15%` Artículo Científico, `<= 20%` Tesis, `<= 30%` TSP), exclusión de bibliografía, citas entrecomilladas y bloques `<= 10` palabras, y **Similitud + Originalidad = 100%**. | Implementado en [src/utils/similitud.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/utils/similitud.ts#L15-L218) (`aplicarExclusionesNormativasRCO503`, `calcularSimilitudPropuesta`) y Anexo 2. | **100% Conforme** |
| **Ley N° 31814 y RCO N° 503-2025** | Declaración Jurada obligatoria de Uso Ético de Inteligencia Artificial al presentar el Informe Final. | Implementado en [SubidaInformeFinalPanel.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/SubidaInformeFinalPanel.tsx) y panel de gobernanza ética. | **100% Conforme** |
| **Anexo 9 y Cierre ALICIA/RENATI** | Constancia de No Adeudo con **6 firmas institucionales independientes** + depósito en ALICIA/RENATI previo a la Constancia de Entrega Final (`CEIF`). | `ANEXO9_DEPENDENCIA_ROLES` y candado `E7_EMITIR_CONSTANCIA_FINAL` en [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L203-L210) y [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1265-L1272). | **100% Conforme** |

---

## 5. Evaluación de Seguridad, Rendimiento, UX/UI y Recomendaciones Priorizadas

### 5.1 Fortalezas de Seguridad y Rendimiento Actuales
- **Doble Candado RBAC y de Flujo (Cliente + Servidor):** Cualquier intento de manipular el `localStorage` o invocar directamente `PATCH /api/sync/:collection/:id` sin cumplir el rol o la precondición previa es rechazado en PostgreSQL por `validarTransicionEnPostgres` con `ROLLBACK` y código **HTTP `403 Forbidden`**.
- **Criptografía Nativa sin Dependencias Vulnerables:** Hashing de contraseñas con `crypto.scryptSync` + comparación en tiempo constante (`crypto.timingSafeEqual`), tokens JWT `HS256` con expiración de `12h`, y sanitización de campos sensibles (`sanitizeUserRecord` elimina `password`, `password_hash` y `password_temporal` de las respuestas API).
- **Trazabilidad Forense OTI e Integridad Documental:** Cada mutación inserta un registro con sello `SHA-256` en `bitacora_auditoria_oti`, y el endpoint público `GET /api/verificar-documento/:codigo` permite auditar Resoluciones Decanales, Actas y Constancias sin exponer datos privados.
- **Sincronización Delta `O(1)` y Code Splitting:** En lugar de reenviar colecciones completas en cada clic, `syncDeltaItemToPostgres` sincroniza únicamente el registro modificado (`PATCH /api/sync/:collection/:id`), y Vite divide el bundle en chunks separados (`vendor-react`, `vendor-icons`, `document-viewer`, `core-data`).

### 5.2 Recomendaciones Priorizadas de Mejora para Pase a Producción (SUNEDU / OTI)

| Prioridad | Área | Hallazgo / Oportunidad de Mejora | Acción Recomendada |
|---|---|---|---|
| **P1 (Alta)** | **Seguridad en Producción (`STRICT_AUTH`)** | En desarrollo, `verifyMutationAuthMiddleware` ([server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L130-L152)) permite fallback a cabeceras `x-gedipi-user-role` cuando `STRICT_AUTH` no es `'true'`, y `verifyPasswordScrypt` acepta claves semilla (`undc.2026`, `123456`) para facilitar pruebas. | En el despliegue de producción definir `NODE_ENV=production`, `STRICT_AUTH=true` y un `JWT_SECRET` aleatorio de 256 bits en `.env`, deshabilitando el fallback de claves de demostración cuando `NODE_ENV === 'production'`. |
| **P2 (Media)** | **Infraestructura PostgreSQL Activa** | El diagnóstico `verify-db` muestra que el servicio local de PostgreSQL (`localhost:5432`) no estaba iniciado al momento de la consulta, operando en modo resiliente (`localStorage` + `outbox`). | Iniciar el servicio de PostgreSQL en el servidor o contenedor (`docker-compose up -d` o servicio Windows PostgreSQL) y ejecutar `npm run dev:full` para mantener la persistencia relacional activa en tiempo real. |
| **P3 (Media)** | **Almacenamiento de Archivos PDF (`uploads`)** | Varios componentes guardan documentos PDF pequeños o medianos como Data URLs/metadatos dentro del JSONB del expediente para funcionar sin conexión. | Para producción institucional con miles de tesis de gran tamaño, enrutar todas las cargas de PDF al endpoint de archivos del backend (`UPLOADS_DIR` o almacenamiento S3/MinIO institucional) almacenando en PostgreSQL únicamente la URL firmada y el hash `SHA-256` del archivo. |
| **P4 (Baja)** | **Rate Limiting en Endpoints Públicos** | Los endpoints públicos `GET /api/verificar-documento/:codigo` y `POST /api/auth/login` no tienen límite de peticiones por IP. | Agregar un middleware ligero de *rate-limiting* por IP en Express (p. ej. máx. 60 consultas/minuto en verificación QR y 10 intentos/minuto en login) para prevenir fuerza bruta o raspado automatizado. |
