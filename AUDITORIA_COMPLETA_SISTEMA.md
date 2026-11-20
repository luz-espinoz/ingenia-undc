# AUDITORÍA TÉCNICA INTEGRAL END-TO-END (E2E), ARQUITECTURA, SRE Y SEGURIDAD OWASP
## Plataforma Web de Gestión de Investigación, Titulación Universitaria y Ferias FINFO ("INGENIA UNDC / GEDIPI")
**Entidad:** Universidad Nacional de Cañete (UNDC) — Facultad de Ingeniería (Unidad de Investigación)  
**Repositorio Auditado:** `c:\Users\LUZ ANGELICA\Sistema para Unidad de Investigación`  
**Rol Auditor:** Arquitecto de Software Principal, Ingeniero de Confiabilidad de Sitios (SRE) y Auditor Líder de Seguridad (OWASP)  
**Modalidad de Auditoría:** Inspección Estática de Código Fuente de Extremo a Extremo (Modo Estricto de Solo Lectura)  

---

## 1. Resumen Ejecutivo y Propósito del Sistema

### 1.1. Propósito General y Lógica de Negocio Real
El sistema auditado (**INGENIA UNDC**, identificado internamente en el paquete como `gedipi-undc` v`1.0.0` en [`package.json`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/package.json#L1-L5)) es una **Aplicación de Página Única (SPA - Single Page Application)** desarrollada en **React 18** y **TypeScript 5** que digitaliza, simula y controla de extremo a extremo los dos macroprocesos misionales de la **Unidad de Investigación de la Facultad de Ingeniería de la Universidad Nacional de Cañete (UNDC)**:

1. **Proceso 1 — Gestión de Titulación Universitaria (7 Etapas Regulatorias y 3 Bucles de Retroalimentación):**
   - **Etapa 1 (Reserva de Tema y Designación de Asesor):** Solicitud y aprobación de credenciales institucionales para egresados/bachilleres ([`SolicitudUsuarioGedipiModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa1/SolicitudUsuarioGedipiModal.tsx#L1-L246), [`AprobacionUsuarioGedipiModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa1/AprobacionUsuarioGedipiModal.tsx#L1-L265)), registro del **Formato A1**, análisis algorítmico de similitud léxica contra repositorio institucional con umbral de bloqueo `> 30%` (**Bucle 1**, [`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1068-L1139)), derivación por Mesa de Partes (STD), Informe Técnico del Asesor y emisión de la **Resolución Decanal de Designación de Asesor**.
   - **Etapa 2 (V°B° de Proyecto y Designación de Jurado Evaluador):** Otorgamiento del V°B° del Asesor, carga del Proyecto de Tesis (PDF), solicitud y derivación al Comité de Investigación, validación del **Artículo 42 del Reglamento** (incompatibilidad del Asesor para integrar la terna de jurados en [`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1429-L1436)) y emisión de la **Resolución Decanal de Designación de Jurado Evaluador** (Presidente, Secretario y Vocal).
   - **Etapa 3 (Evaluación por Jurados, Plazo de 15 Días Hábiles y Aprobación del Proyecto):** Notificación del plazo reglamentario de 15 días hábiles, emisión de dictámenes individuales por los 3 miembros del jurado, ciclo iterativo de levantamiento de observaciones o rechazo por improcedencia (**Bucle 2**, con reinicio a Etapa 1 en [`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1948-L2005)), emisión de la **Resolución Decanal de Aprobación de Proyecto e Inscripción** y pase automático a ejecución.
   - **Etapa 4 (Ejecución del Proyecto — 3 Informes Trimestrales 90 / 180 / 270 Días):** Control secuencial estricto de los hitos a los 90, 180 y 270 días ([`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L2011-L2101)), evaluación por el Asesor, ratificación por la Unidad de Investigación y desbloqueo de la Etapa 5 al alcanzar `3/3` informes aprobados.
   - **Etapa 5 (Informe Final de Tesis, Control Antiplagio Turnitin y Programación de Sustentación):** Carga del borrador de Informe Final y reporte Turnitin (`<= 20%`), verificación de originalidad por la Unidad de Investigación con facultad de retención y devolución por exceso de similitud o incumplimiento de estructura (**Bucle 3** en [`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L2195-L2282)), dictámenes de aptitud del jurado (3/3), validación de tasas en el STD y **Resolución Decanal de Programación de Fecha, Hora y Jurado de Sustentación**.
   - **Etapa 6 (Acto Público de Sustentación y Conformidad de Empastados):** Calificación vigesimal (escala 0–20: Desaprobado `< 13`, Regular `13–14`, Bueno `15–16`, Muy Bueno `17–18`, Sobresaliente `19–20` con mención *Cum Laude* en [`ActoSustentacionCalificacionPanel.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa6/ActoSustentacionCalificacionPanel.tsx#L39-L45)), generación del Acta de Sustentación, firma de la Hoja de Conformidad de levantamiento de observaciones finales y pase a repositorio.
   - **Etapa 7 (Publicación en Repositorio Institucional UNDC / ALICIA-CONCYTEC / RENATI-SUNEDU):** Solicitud de inclusión con hoja de metadatos y autorización de publicación, catalogación Dublin Core / ORCID por Biblioteca Central, asignación de identificador persistente **Handle/DOI** y emisión de la **Constancia de Entrega Final de Empastados y Repositorio**.

2. **Proceso 2 — Gestión de Ferias de Investigación (FINFO) y Ejecución Logística-Presupuestal (10 Actividades y Bucle 4):**
   - **Subproceso 2.1 — Planificación y Aprobación Institucional (Actividades 1 a 5):** Formulación del Plan de Trabajo FINFO por la Unidad de Investigación, evaluación presupuestal en **CEPLAN / POI** por la Oficina de Planeamiento y Presupuesto (OPP) con bucle de reajuste por falta de disponibilidad presupuestal (**Bucle 4** en [`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L2612-L2654)), y emisión de la **Resolución Decanal de Aprobación del Evento y Presupuesto FINFO**.
   - **Subproceso 2.2 — Ejecución Logística, Abastecimiento y Pago SIAF-SP (Actividades 6 a 10):** Elaboración de Términos de Referencia (TDR) y Pedido SIGA, autorización de gasto por la Dirección General de Administración (DGA), estudio de mercado (3 cotizaciones), Certificación de Crédito Presupuestario (**CCP SIAF**), emisión de **Orden de Servicio (O/S)** por Abastecimiento, otorgamiento de **Acta de Conformidad** por la Unidad de Investigación, y fases de **Compromiso, Devengado, Girado y Pagado en el SIAF-SP** con CCI bancario por Contabilidad/Tesorería ([`db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L2688-L2952)).

3. **Módulos Transversales:**
   - **Bandeja del Sistema de Trámite Documentario (STD)** con hojas de ruta, proveídos y sellos QR ([`STDBandejaView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/STDBandejaView.tsx#L1-L810)).
   - **Motor de Emisión y Impresión de 21 Formatos Oficiales** con membrete UNDC y firma digital simulada ([`DocumentViewerModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/DocumentViewerModal.tsx#L1-L2234) y [`ModalFirmaResolucionDecanal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L1-L299)).
   - **Matriz de Auditoría de 24 Hitos Regulatorios y Simulador E2E** ([`AuditoriaProcesosView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/AuditoriaProcesosView.tsx#L1-L800)).

> [!IMPORTANT]
> **Naturaleza Arquitectónica Real del Sistema:** El repositorio auditado es un **prototipo funcional interactivo 100% Client-Side (SPA sin servidor backend ni base de datos remota)**. Toda la persistencia de datos, reglas de negocio, control de sesiones, generación de folios STD y firmas digitales se ejecutan íntegramente en el navegador del cliente mediante la clase singleton `DBService` ([`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L94-L3003)) respaldada por `window.localStorage` y `window.sessionStorage`.

---

### 1.2. Tabla Maestra del Stack Tecnológico Auditado

Evidencia extraída directamente de [`package.json`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/package.json#L1-L32), [`tsconfig.json`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/tsconfig.json#L1-L25), [`vite.config.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/vite.config.ts#L1-L12) y [`tailwind.config.js`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/tailwind.config.js#L1-L31):

| Componente | Tecnología | Versión | Propósito en el Sistema |
| :--- | :--- | :--- | :--- |
| **Lenguaje Principal** | TypeScript | `^5.7.3` | Tipado estático del dominio (`src/types/index.ts`), contratos de interfaces de las 7 etapas, FINFO y servicio de persistencia (`strict: true`, `target: ES2020`). |
| **Librería UI Core** | React + React DOM | `^18.3.1` | Renderizado declarativo de vistas, 9 dashboards por rol, modales globales y manejo de estado reactivo local (`useState`, `useEffect`, `useMemo`). |
| **Empaquetador y Servidor Dev** | Vite + `@vitejs/plugin-react` | `^6.0.7` / `^4.3.4` | Bundler ESM ultrarrápido y servidor de desarrollo configurado en el puerto `3000` (`server: { port: 3000, open: true }`). |
| **Framework CSS** | Tailwind CSS | `^3.4.17` | Estilizado utility-first con paleta institucional personalizada `undc` (`primary: #0b3d91`, `accent: #d4af37`, `sidebar: #072b66`) y fuente `Inter`. |
| **Procesador CSS** | PostCSS + Autoprefixer | `^8.4.49` / `^10.4.20` | Transformación de directivas `@tailwind` y compatibilidad cross-browser en [`src/index.css`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/index.css#L1-L63). |
| **Utilidades de Clases Dinámicas** | `clsx` + `tailwind-merge` | `^2.1.1` / `^2.6.0` | Composición condicional de clases CSS (declaradas en `package.json`, aunque con uso mínimo frente a template literals en componentes). |
| **Sistema de Iconografía** | `lucide-react` | `^0.469.0` | Iconografía vectorial para estados de expedientes, flujos STD, alertas regulatorias y tableros de control. |
| **Motor de Persistencia (DB)** | Web Storage API (`localStorage`) | Nativo (HTML5) | Almacenamiento documental local clave-valor de 10 colecciones JSON gestionadas por el singleton `dbService` (`src/services/db.ts`). |
| **Gestión de Sesión Activa** | Web Storage API (`sessionStorage`) | Nativo (HTML5) | Almacenamiento efímero de la bandera booleana de sesión `gedipi_is_logged_in` (`src/App.tsx:30-32`). |
| **Suite de Pruebas** | Node.js Test Script (`tests/run-tests.js`) | Nativo (ESM) | Script autónomo de validación lógica de 11 bloques ejecutado vía `npm test` (`node tests/run-tests.js`). |

---

## 2. Mapa de Arquitectura y Diagramas Visuales (Mermaid)

### 2.1. Diagrama de Arquitectura General y Capas de Componentes (`flowchart TD`)

El sistema implementa una arquitectura **Layered Monolithic SPA con Bus de Eventos Reactivo Pub/Sub sobre `localStorage`**:

```mermaid
flowchart TD
    subgraph Entry["1. Capa de Entrada y Orquestación Raíz"]
        HTML["index.html (#root)"] --> MAIN["src/main.tsx (ReactDOM.createRoot)"]
        MAIN --> APP["src/App.tsx (Orquestador Global de Estado, Vistas y Rol)"]
    end

    subgraph AuthLayer["2. Capa de Autenticación y Acceso"]
        LOGIN_VIEW["src/components/auth/LoginView.tsx (Split-Screen 12 Roles + Egresados)"]
        LOGIN_MODAL["src/components/auth/LoginModal.tsx (Cambio Rápido de Credenciales)"]
        SOL_MODAL["src/components/etapa1/SolicitudUsuarioGedipiModal.tsx (Alta Egresado)"]
    end

    subgraph LayoutLayer["3. Capa de Navegación y Layout Institucional"]
        HEADER["src/components/layout/Header.tsx (Selector 12 Roles, Notificaciones, Buzón, Docs)"]
        SIDEBAR["src/components/layout/Sidebar.tsx (Menú Contextual + Candados Secuenciales)"]
        STEPPER["src/components/layout/Stepper.tsx (Progreso Visual 7 Etapas)"]
    end

    subgraph ViewsLayer["4. Capa de Vistas Principales y Dashboards por Rol"]
        DASH_ROUTER{"renderDashboardByRole() (src/App.tsx:129-260)"}
        D_TES["TesistaDashboard.tsx (10 Pasos)"]
        D_UI["UnidadInvestigacionDashboard.tsx (10 Act. Titulación + 5 FINFO)"]
        D_ASE["AsesorDashboard.tsx (4 Pasos)"]
        D_COM["ComiteInvestigacionDashboard.tsx (2 Pasos)"]
        D_JUR["JuradoDashboard.tsx (4 Pasos: Pres/Sec/Voc)"]
        D_DEC["DecanatoDashboard.tsx (5 Resoluciones + Firma PIN)"]
        D_MP["MesaPartesDashboard.tsx (Admisión y Derivación STD)"]
        D_BIB["BibliotecaDashboard.tsx (3 Pasos: ALICIA/RENATI)"]
        D_LOG["LogisticaDashboard.tsx (OPP, DGA, Abastecimiento, Tesorería)"]

        V_TIT["ProcesoTitulacionView.tsx (Etapa1Workflow .. Etapa7Workflow)"]
        V_FINFO["ProcesoFinfoView.tsx (Subprocesos 2.1 CEPLAN y 2.2 SIAF-SP)"]
        V_STD["STDBandejaView.tsx (Bandeja STD, Proveídos y Hoja de Ruta)"]
        V_AUD["AuditoriaProcesosView.tsx (24 Hitos Regulatorios + Simulador E2E)"]
    end

    subgraph TransversalModals["5. Capa de Motores Documentales y Modales Globales"]
        DOC_CENTER["CentroDocumentosModal.tsx (Catálogo de 18+ Formatos)"]
        DOC_VIEWER["DocumentViewerModal.tsx (Renderizado e Impresión de 21 Formatos Oficiales)"]
        FIRMA_DEC["ModalFirmaResolucionDecanal.tsx (Emisión y Firma Digital RD)"]
        EXP_MGR["GestionExpedientesModal.tsx (Multi-Expediente CRUD)"]
        MAIL_MODAL["BuzonCorreoModal.tsx (Alertas Institucionales)"]
    end

    subgraph DataLayer["6. Capa de Servicios, Reglas de Negocio y Persistencia"]
        DB_SERVICE["src/services/db.ts (Singleton DBService — 85 Métodos + Pub/Sub listeners)"]
        SEED_DATA["src/data/initialData.ts + docentesCatalog.ts (Semillas Iniciales)"]
        WEB_STORAGE[("window.localStorage (10 Claves JSON) + window.sessionStorage")]
    end

    APP -->|Si !isLoggedIn| LOGIN_VIEW
    LOGIN_VIEW --> SOL_MODAL
    APP --> HEADER
    APP --> SIDEBAR
    APP --> STEPPER
    APP --> DASH_ROUTER
    DASH_ROUTER --> D_TES & D_UI & D_ASE & D_COM & D_JUR & D_DEC & D_MP & D_BIB & D_LOG
    APP --> V_TIT & V_FINFO & V_STD & V_AUD
    APP --> LOGIN_MODAL & DOC_CENTER & DOC_VIEWER & EXP_MGR & MAIL_MODAL
    D_DEC --> FIRMA_DEC

    LOGIN_VIEW & HEADER & SIDEBAR & ViewsLayer & TransversalModals -->|Invoca mutaciones y getters| DB_SERVICE
    DB_SERVICE -->|Carga inicial si vacío| SEED_DATA
    DB_SERVICE <-->|JSON.parse / JSON.stringify| WEB_STORAGE
    DB_SERVICE -.->|this.notify() dispara re-render| APP & HEADER
```

---

### 2.2. Diagramas de Secuencia de Flujos Críticos (`sequenceDiagram`)

#### A. Flujo 1: Autenticación, Selección de Rol y Conmutación Reactiva de Sesión
Respaldado por [`src/components/auth/LoginView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L235-L294), [`src/App.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L83-L107) y [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L176-L246).

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario (Navegador)
    participant LV as LoginView.tsx
    participant DB as DBService (src/services/db.ts)
    participant LS as localStorage / sessionStorage
    participant APP as App.tsx

    U->>LV: Selecciona Rol en Grid (12 roles) e ingresa email/código
    LV->>LV: handleSelectRole(rol) autocompleta email del 1er usuario de ese rol
    U->>LV: Clic en "Iniciar Sesión en el Portal" (handleSubmit L235)
    LV->>LV: Delay visual setTimeout(350ms)
    LV->>DB: loginByCredentials(emailInput) (L261)
    DB->>LS: localStorage.getItem('gedipi_undc_users_v1')
    alt Usuario coincide por email o codigo_dni
        DB->>LS: localStorage.setItem('gedipi_undc_current_user_v1', JSON.stringify(found))
        DB-->>APP: this.notify() -> handleUpdate()
        DB-->>LV: Retorna Usuario autenticado
    else No coincide credencial (Fallback permisivo L268-274)
        LV->>DB: switchRole(selectedRole)
        DB->>LS: localStorage.setItem('gedipi_undc_current_user_v1', JSON.stringify(roleUser))
        DB-->>APP: this.notify() -> handleUpdate()
    end
    LV->>APP: onLoginSuccess() (L275)
    APP->>LS: sessionStorage.setItem('gedipi_is_logged_in', 'true') (L85)
    APP->>APP: setIsLoggedIn(true), setActiveView('mi-panel'), setActiveStepId(primerPasoRol)
    APP-->>U: Renderiza Dashboard específico del rol activo
```

#### B. Flujo 2: Proceso 1 (Titulación) — Reserva de Tema, Bot Antiplagio (Bucle 1) y Firma Digital de Resolución Decanal
Respaldado por [`TesistaDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/TesistaDashboard.tsx#L126-L250), [`DecanatoDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/DecanatoDashboard.tsx#L190-L245), [`ModalFirmaResolucionDecanal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L50-L75) y [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1068-L1305).

```mermaid
sequenceDiagram
    autonumber
    actor T as Tesista
    participant TD as TesistaDashboard / Etapa1Workflow
    participant DB as DBService (src/services/db.ts)
    actor MP as Mesa de Partes / Asesor
    actor DEC as Decano (Dr. Fernando Morales)
    participant MFR as ModalFirmaResolucionDecanal.tsx
    participant LS as localStorage

    T->>TD: Ingresa Título de Tesis, Línea de Investigación y Resumen
    TD->>DB: ejecutarVerificacionDuplicidad(expId, titulo, linea, resumen) (L1068)
    DB->>DB: Tokeniza palabras (>3 chars) y compara contra TESIS_REPOSITORIO_UNDC + expedientes
    alt Similitud > 30% (Bucle 1 Activado: RECHAZADO_SIMILITUD)
        DB->>LS: Guarda estado_general='OBSERVADO', porcentaje_similitud (>30%)
        DB->>LS: Genera notificación STD 'RECHAZO_BUCLE' hacia Tesista
        DB-->>TD: Bloquea envío y exige reformular título
    else Similitud <= 30% (VIABLE)
        DB->>LS: Guarda estado_similitud_inicial='VIABLE', estado_etapa_1='VALIDADO_BOT'
        T->>DB: enviarSolicitudAsesorSTD(expId, asesorId, ...) (L1189)
        MP->>DB: derivarExpedienteMesaPartes(expId, ...) (L1215)
        MP->>DB: emitirInformeTecnicoAsesor(expId, 'FAVORABLE', ...) (L1243)
        DEC->>MFR: Abre Modal "Firmar y Emitir RD Asesor" (paso-d1)
        DEC->>MFR: Ingresa PIN de firma digital y pulsa "Confirmar Firma Digital"
        MFR->>DB: emitirResolucionDesignacionAsesor(expId, nroRD) (L1278)
        DB->>LS: Actualiza etapa_actual=2, estado_etapa_1='RESOLUCION_EMITIDA'
        MFR->>DB: guardarResolucionFirmadaDecanato(registroFirma) (L996)
        DB->>LS: Persiste en 'undc_decanato_resoluciones_firmadas_v1' y notifica STD
        DB-->>DEC: Actualiza tarjeta a "FIRMADO Y EMITIDO" y habilita "Ver / Descargar PDF"
    end
```

#### C. Flujo 3: Proceso 2 (FINFO) — Evaluación Presupuestal CEPLAN (Bucle 4) y Ejecución Financiera SIAF-SP
Respaldado por [`ProcesoFinfoView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/ProcesoFinfoView.tsx#L1-L356), [`LogisticaDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/LogisticaDashboard.tsx#L1-L497) y [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L2577-L2952).

```mermaid
sequenceDiagram
    autonumber
    actor UI as Unidad de Investigación
    actor OPP as OPP (Planeamiento y Presupuesto)
    actor DEC as Decanato
    actor ABA as Oficina de Abastecimiento
    actor TES as Contabilidad / Tesorería
    participant DB as DBService (src/services/db.ts)
    participant LS as localStorage ('gedipi_undc_ferias_v1')

    UI->>DB: guardarPlanTrabajoFinfo(feriaId, nombre, fecha, presupuesto, ...) (Act. 1-2)
    DB->>LS: estado_flujo='EN_REVISION_OPP', actividad_actual=3
    OPP->>DB: evaluarDisponibilidadOpp(feriaId, decision, partida, meta, ...) (Act. 3-4)
    alt Sin Disponibilidad Presupuestal (Bucle 4 Activado)
        DB->>LS: estado_flujo='OBSERVADO_BUCLE4', contador_reajustes_bucle4++
        DB-->>UI: Notifica devolución para reajustar techo presupuestal
        UI->>DB: reajustarPresupuestoFinfoBucle4(feriaId, nuevoMonto, ...) (L2656)
    else Viabilidad CEPLAN y Certificación POI Aprobada
        DB->>LS: viabilidad_ceplan=true, certificacion_presupuestal_opp=true, actividad_actual=5
        DEC->>DB: emitirResolucionFinfoDecanato(feriaId, nroRD) (Act. 5)
        UI->>DB: registrarTdrRequerimiento(feriaId, tdrCodigo, sigaNro, items) (Act. 6)
        ABA->>DB: autorizarGastoDgaFinfo(feriaId, proveidoDga) (Act. 7)
        ABA->>DB: emitirOrdenServicioAbastecimiento(feriaId, osNro, ruc, proveedor, ccpSiaf, cotizaciones) (Act. 8)
        UI->>DB: otorgarConformidadServicioUI(feriaId, actaNro, obs) (Act. 9)
        TES->>DB: ejecutarFaseSiafTesoreria(feriaId, 'COMPROMISO' -> 'DEVENGADO' -> 'GIRADO' -> 'PAGADO') (Act. 10)
        DB->>LS: estado_siaf='PAGADO', estado_flujo='FINALIZADO_PAGADO'
    end
```

---

### 2.3. Diagrama de Entidad-Relación del Modelo Documental en `localStorage` (`erDiagram`)

Extraído de las interfaces de [`src/types/index.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L1-L661) y las 10 colecciones de `STORAGE_KEYS` en [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L45-L56):

```mermaid
erDiagram
    USUARIO {
        string id PK
        string nombres_apellidos
        string codigo_dni
        string email
        string rol "RolUsuario (12 roles)"
        string escuela_profesional
        string password_temporal
    }

    SOLICITUD_USUARIO_GEDIPI {
        string id PK
        string dni_codigo
        string nombres_apellidos
        string email_institucional
        string estado "PENDIENTE_APROBACION | APROBADO | RECHAZADO"
        string usuario_creado_id FK
    }

    EXPEDIENTE_TITULACION {
        string id PK
        string codigo_expediente UK "EXP-2026-FI-XXXX"
        string tesista_id FK
        string asesor_id FK
        string titulo_tesis
        string linea_investigacion
        number porcentaje_similitud
        number etapa_actual "1..7"
        string estado_general "EN_PROCESO | OBSERVADO | APROBADO | FINALIZADO | RECHAZADO_DEFINITIVO"
        string resolucion_asesor_nro
        string resolucion_jurado_nro
        string resolucion_aprobacion_proyecto
        number porcentaje_turnitin_final
        string resolucion_sustentacion_nro
    }

    JURADOS_ASIGNADOS {
        string id PK
        string expediente_id FK
        string presidente_id FK
        string secretario_id FK
        string vocal_id FK
        string fecha_designacion
        string fecha_limite_15_dias
        string dictamen_presidente "PENDIENTE | OBSERVADO | APROBADO | DESAPROBADO"
        string dictamen_secretario
        string dictamen_vocal
        number ronda_evaluacion
    }

    INFORME_PARCIAL {
        string id PK
        string expediente_id FK
        number numero_entrega "1 (90d) | 2 (180d) | 3 (270d)"
        string fecha_programada
        string estado_asesor "PENDIENTE | EN_REVISION | OBSERVADO | APROBADO"
        boolean aprobado_unidad_inv
    }

    SUSTENTACIONES_Y_CIERRE {
        string id PK
        string expediente_id FK
        string fecha_hora_sustentacion
        number nota_final_promedio "Escala 0..20"
        string resultado_sustentacion "PENDIENTE | APROBADO | DESAPROBADO"
        boolean conformidad_jurado_post_sustentacion
        boolean constancia_biblioteca_emision
        string url_repositorio_alicia
        string codigo_renati
    }

    TRAMITE_STD_NOTIFICACION {
        string id PK
        string expediente_id FK "Ref a EXP-* o FINFO-*"
        string codigo_tramite_std "STD-2026-XXXX"
        string asunto
        string remitente_rol
        string destinatario_rol
        string estado_entrega "ENVIADO | RECIBIDO_CONFORME | OBSERVADO_STD | DERIVADO"
        string tipo_evento
    }

    FERIA_FINFO_LOGISTICA {
        string id PK
        string codigo_feria UK "FINFO-2026-I"
        string responsable_id FK
        string nombre_evento
        number presupuesto_estimado
        boolean viabilidad_ceplan
        boolean certificacion_presupuestal_opp
        string resolucion_decanato_finfo
        string orden_servicio_nro
        string estado_siaf "PENDIENTE | COMPROMETIDO | DEVENGADO | GIRADO | PAGADO"
        number actividad_actual "1..10"
        string estado_flujo
    }

    RESOLUCION_FIRMADA_DECANATO {
        string pasoId PK "paso-d1..d5"
        string numeroResolucion
        string codigoExpediente FK
        string firmante
        string fechaHoraEmision
        string hashDigital
    }

    USUARIO ||--o{ SOLICITUD_USUARIO_GEDIPI : "generado_por"
    USUARIO ||--o{ EXPEDIENTE_TITULACION : "tesista_id / asesor_id"
    EXPEDIENTE_TITULACION ||--o| JURADOS_ASIGNADOS : "tiene_terna (1:1)"
    USUARIO ||--o{ JURADOS_ASIGNADOS : "presidente / secretario / vocal"
    EXPEDIENTE_TITULACION ||--o{ INFORME_PARCIAL : "registra_avances (1:3)"
    EXPEDIENTE_TITULACION ||--o| SUSTENTACIONES_Y_CIERRE : "cierra_con (1:1)"
    EXPEDIENTE_TITULACION ||--o{ TRAMITE_STD_NOTIFICACION : "trazabilidad_std"
    FERIA_FINFO_LOGISTICA ||--o{ TRAMITE_STD_NOTIFICACION : "trazabilidad_finfo"
    USUARIO ||--o{ FERIA_FINFO_LOGISTICA : "responsable_id"
    EXPEDIENTE_TITULACION ||--o{ RESOLUCION_FIRMADA_DECANATO : "resoluciones_emitidas"
```

---

## 3. Funcionamiento Interno Módulo por Módulo

### 3.1. Raíz de la Aplicación y Configuración Base
- **Archivos clave:** [`src/main.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/main.tsx#L1-L11) y [`src/App.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L1-L465).
- **Responsabilidad principal:** Inicializar el árbol de React en `#root`, gestionar el estado maestro de autenticación (`isLoggedIn`), el usuario activo (`currentUser`), el expediente en foco (`selectedExpedienteId`), la vista activa (`activeView: 'mi-panel' | 'titulacion' | 'finfo' | 'std' | 'auditoria'`), el paso lateral (`activeStepId`) y los 5 modales globales.
- **Flujo interno paso a paso:**
  1. Al montar `App` ([`src/App.tsx:29-55`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L29-L55)), lee `sessionStorage.getItem('gedipi_is_logged_in') === 'true'` y recupera el expediente activo desde `localStorage.getItem('gedipi_active_exp_id')` (o toma el primer expediente de `dbService.getExpedientes()`).
  2. Registra el listener `dbService.subscribe(handleUpdate)` ([`src/App.tsx:48-55`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L48-L55)) para sincronizar `currentUser`, `expedientes`, `ferias` y `notificaciones` ante cualquier mutación en `dbService`.
  3. Si `isLoggedIn` es `false`, cortocircuita el renderizado ([`src/App.tsx:263-265`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L263-L265)) y muestra exclusivamente `<LoginView onLoginSuccess={handleLoginSuccess} />`.
  4. Si `isLoggedIn` es `true`, renderiza `<Header />`, `<Sidebar />`, una barra superior de contexto con selector rápido de expedientes ([`src/App.tsx:287-368`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L287-L368)) y el área `<main>` que despacha `renderDashboardByRole()` ([`src/App.tsx:129-260`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L129-L260)) cuando `activeView === 'mi-panel'`, o las vistas globales (`ProcesoTitulacionView`, `ProcesoFinfoView`, `STDBandejaView`, `AuditoriaProcesosView`).

---

### 3.2. Capa de Tipos de Dominio (`src/types/`) y Semillas de Datos (`src/data/`)
- **Archivos clave:** [`src/types/index.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L1-L661), [`src/data/initialData.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/initialData.ts#L1-L685) y [`src/data/docentesCatalog.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/docentesCatalog.ts#L1-L157).
- **Responsabilidad principal:** Definir el contrato de datos tipado de las 9 entidades del dominio y proveer el dataset relacional inicial para demostración inmediata.
- **Interfaces y estructuras expuestas en `src/types/index.ts`:**
  - `RolUsuario` ([`L7-L19`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L7-L19)): Unión literal de los 12 roles oficiales: `'Tesista'`, `'Asesor'`, `'Unidad de Investigación'`, `'Comité de Investigación'`, `'Jurado Evaluador'`, `'Decanato'`, `'Mesa de Partes'`, `'Biblioteca Central'`, `'Oficina de Planeamiento y Presupuesto'`, `'Dirección General de Administración'`, `'Oficina de Abastecimiento'` y `'Contabilidad / Tesorería'`.
  - `Usuario` ([`L32-L40`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L32-L40)), `SolicitudUsuarioGEDIPI` ([`L48-L62`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L48-L62)), `ExpedienteTitulacion` ([`L181-L320`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L181-L320), con más de 75 propiedades que modelan las 7 etapas y los 3 bucles), `JuradosAsignados` ([`L338-L370`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L338-L370)), `InformeParcial` ([`L380-L405`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L380-L405)), `SustentacionesYCierre` ([`L424-L470`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L424-L470)), `TramiteSTDNotificacion` ([`L496-L526`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L496-L526)) y `FeriaFinfoLogistica` ([`L565-L645`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/types/index.ts#L565-L645)).
- **Semillas en `src/data/`:**
  - `INITIAL_USERS` (`16` usuarios cubriendo los 12 roles), `INITIAL_EXPEDIENTES` (`4` expedientes en etapas 3, 4, 5 y 1), `INITIAL_JURADOS` (`2`), `INITIAL_INFORMES` (`3`), `INITIAL_SUSTENTACIONES` (`2`), `INITIAL_NOTIFICACIONES` (`27`), `INITIAL_FERIAS` (`1`: `FINFO-2026-I`), `INITIAL_SOLICITUDES_USUARIO` (`2`), `TESIS_REPOSITORIO_UNDC` (`6` tesis históricas para el bot antiplagio) y `CATALOGO_DOCENTES_UNDC` (`8` docentes con grados, ORCID y carga académica).

---

### 3.3. Motor de Persistencia y Reglas de Negocio (`src/services/db.ts`)
- **Archivo clave:** [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1-L3003) (exporta la instancia singleton `dbService` en [`L3003`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L3003)).
- **Responsabilidad principal:** Actuar como pseudo-backend en el navegador, gestionando las 10 colecciones en `localStorage`, ejecutando las máquinas de estados de las 7 etapas de Titulación y las 10 actividades de FINFO, emitiendo notificaciones automáticas STD y notificando a los suscriptores de la UI.
- **Métodos públicos expuestos (85 métodos organizados por dominio):**
  - **Inicialización y Pub/Sub (`L103-L169`):** `initDatabase()` (`L103`), `subscribe(listener)` (`L157`), `notify()` (`L163`), `resetToInitialData()` (`L148`).
  - **Usuarios, Roles y Solicitudes de Cuenta (`L171-L263`, `L983-L1063`):** `getUsers()`, `getCurrentUser()`, `setCurrentUser()`, `switchRole()`, `loginByCredentials()`, `getSolicitudesUsuario()`, `crearSolicitudUsuario()`, `aprobarSolicitudUsuario()` (genera contraseña temporal `UndcXXXX!` y crea el registro en `USERS`), `rechazarSolicitudUsuario()`.
  - **CRUD Multi-Expediente (`L213-L410`):** `getExpedientes()`, `getExpedienteById()`, `updateExpediente()`, `crearNuevoExpediente()` (inicializa expediente + 3 informes parciales a +90/+180/+270 días + registro de sustentación + trámite STD), `eliminarExpediente()`.
  - **Etapa 1 y Bucle 1 (`L1068-L1305`):** `ejecutarVerificacionDuplicidad()` (tokenización de palabras > 3 letras contra `TESIS_REPOSITORIO_UNDC` y expedientes activos; bloquea si `maxScore > 30`), `guardarBorradorPropuesta()`, `enviarSolicitudAsesorSTD()`, `derivarExpedienteMesaPartes()`, `emitirInformeTecnicoAsesor()`, `emitirResolucionDesignacionAsesor()`.
  - **Etapa 2 y Validación Art. 42 (`L1310-L1573`):** `otorgarVboAsesorEtapa2()`, `subirProyectoTesisEtapa2()`, `enviarSolicitudJuradoSTD()`, `derivarAComiteInvestigacionSTD()`, `proponerTernaJuradosComite()` (verifica que los 3 jurados sean distintos y que ninguno coincida con `exp.asesor_id`), `emitirResolucionJuradosDecanato()`, `recepcionarResolucionUnidadInvEtapa2()`.
  - **Etapa 3 y Bucle 2 (`L1578-L2005`):** `activarNotificacionPlazo15DiasEtapa3()`, `emitirDictamenIndividualJurado()`, `subsanarObservacionesEtapa3()`, `emitirResolucionAprobacionProyectoEtapa3()`, `ejecutarPaseAutomaticoEtapa4()`, `SimularVencimientoPlazoEtapa3()`, `declararProyectoImprocedenteEtapa3()`, `reiniciarExpedienteNuevoTema()` (resetea el expediente de vuelta a la Etapa 1 incrementando `ciclo_intento_tema`).
  - **Etapa 4 (`L2011-L2129`):** `registrarAvanceInformeParcial()` (impide subir la entrega `N` si la entrega `N-1` no está aprobada por Asesor y Unidad de Investigación), `evaluarInformeParcialAsesor()`, `ratificarInformeParcialUnidadInv()`, `SimularRetrasoInformeParcial()`.
  - **Etapa 5 y Bucle 3 (`L2135-L2395`):** `subirInformeFinalTesista()`, `otorgarVboInformeFinalAsesor()`, `verificarOriginalidadTurnitinUI()` (aprueba si `<= 20%` o activa retención **Bucle 3** devolviendo el expediente al Tesista), `subsanarInformeFinalTesista()`, `emitirDictamenAptitudInformeFinalJurado()`, `validarTasasExpedienteFinalSTD()`, `emitirResolucionSustentacionDecanato()`.
  - **Etapa 6 y Etapa 7 (`L2401-L2571`):** `registrarCalificacionSustentacion()`, `otorgarConformidadEmpastadosJurado()`, `derivarExpedienteEtapa7Repositorio()`, `solicitarInclusionRepositorioTesista()`, `publicarTesisBibliotecaCentral()`, `emitirConstanciaEntregaFinalEmpastados()`.
  - **Proceso 2 FINFO y Bucle 4 (`L2577-L2952`):** `guardarPlanTrabajoFinfo()`, `evaluarDisponibilidadOpp()`, `reajustarPresupuestoFinfoBucle4()`, `emitirResolucionFinfoDecanato()`, `registrarTdrRequerimiento()`, `autorizarGastoDgaFinfo()`, `emitirOrdenServicioAbastecimiento()`, `otorgarConformidadServicioUI()`, `ejecutarFaseSiafTesoreria()`, `avanzarFinfoDemo()`.
  - **Resoluciones Firmadas Decanato y Simuladores E2E (`L988-L1003`, `L2954-L3000`):** `getResolucionesFirmadasDecanato()`, `guardarResolucionFirmadaDecanato()`, `autocompletarFlujoE2E()`, `reiniciarDatosPrueba()`, `getContadorTotalDocumentos()`.

---

### 3.4. Módulo de Autenticación (`src/components/auth/`)
- **Archivos clave:** [`LoginView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L1-L654) y [`LoginModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginModal.tsx#L1-L216).
- **Responsabilidad principal:** Presentar el portal institucional Split-Screen "INGENIA UNDC" con preselección interactiva de los 12 roles, acceso rápido a solicitud de cuenta para egresados (`SolicitudUsuarioGedipiModal`) y modal interno de cambio de usuario.

---

### 3.5. Módulo de Layout y Navegación (`src/components/layout/`)
- **Archivos clave:** [`Header.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Header.tsx#L1-L264), [`Sidebar.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Sidebar.tsx#L1-L341) y [`Stepper.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Stepper.tsx#L1-L156).
- **Responsabilidad principal:**
  - `Header.tsx`: Selector desplegable de los 12 roles (`ROLES_DISPONIBLES` en [`L29-L42`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Header.tsx#L29-L42)), botón de Centro de Documentos con contador reactivo `Docs ({docsCount})`, campana `<NotificationDropdown />`, acceso al Buzón de Correo, Gestor de Expedientes y cierre de sesión.
  - `Sidebar.tsx`: Define el diccionario `FLUJOS_POR_ROL` ([`L45-L120`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Sidebar.tsx#L45-L120)) y calcula candados secuenciales en `getStepStatus(item, index)` ([`L157-L228`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Sidebar.tsx#L157-L228)). Para `Tesista` evalúa dinámicamente el avance real del expediente entre `paso-t1` y `paso-t10`; para `Decanato` evalúa las resoluciones emitidas y el registro en `dbService.getResolucionesFirmadasDecanato()`, desbloqueando el paso siguiente (`paso-d4` al firmar `paso-d3`).

---

### 3.6. Módulo de Dashboards por Rol (`src/components/dashboards/`)
Compuesto por 9 tableros especializados y 1 modal de firma digital:
1. [`TesistaDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/TesistaDashboard.tsx#L1-L1272): Guía paso a paso (`paso-t1` a `paso-t10`) desde el Formato A1 y test antiplagio hasta la descarga de la Constancia de Repositorio ALICIA/RENATI, incluyendo alertas y formularios de subsanación para los **Bucles 1, 2 y 3**.
2. [`UnidadInvestigacionDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/UnidadInvestigacionDashboard.tsx#L1-L866): Centro de mando con 10 actividades de Titulación (`actividad-ui-1`..`10`) y 5 de FINFO (`actividad-f1`..`f5`), control de credenciales GEDIPI, validación Turnitin (Bucle 3) y reformulación presupuestal FINFO (Bucle 4).
3. [`AsesorDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/AsesorDashboard.tsx#L1-L418): 4 estaciones (`paso-a1`..`a4`) para emisión de Informe Técnico A1, V°B° de Proyecto, calificación de los 3 informes trimestrales y V°B° de Informe Final.
4. [`ComiteInvestigacionDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ComiteInvestigacionDashboard.tsx#L1-L325): Evaluación temática (`paso-c1`) y conformación de terna de jurados con validación de incompatibilidad del asesor (`paso-c2`).
5. [`JuradoDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/JuradoDashboard.tsx#L1-L482): Conmutador de cargo (`Presidente | Secretario | Vocal`) y 4 estaciones (`paso-j1`..`j4`) para dictamen de proyecto, aptitud de informe final, calificación vigesimal de sustentación y firma de conformidad.
6. [`DecanatoDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/DecanatoDashboard.tsx#L1-L569) + [`ModalFirmaResolucionDecanal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L1-L299): Despacho de las 5 Resoluciones Decanales (`paso-d1`..`d5`) con previsualización oficial, firma digital con PIN, persistencia de estado `FIRMADO Y EMITIDO` y descarga PDF.
7. [`MesaPartesDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/MesaPartesDashboard.tsx#L1-L255): Admisión de expedientes, asignación de folios STD y derivación a oficinas (`actividad-mp1`).
8. [`BibliotecaDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/BibliotecaDashboard.tsx#L1-L329): Validación de metadatos Dublin Core/ORCID (`paso-b1`), asignación de Handle/DOI (`paso-b2`) y emisión de Constancia Final (`paso-b3`).
9. [`LogisticaDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/LogisticaDashboard.tsx#L1-L497): Panel unificado para los 4 roles administrativos del Proceso 2 FINFO (`OPP`, `DGA`, `Oficina de Abastecimiento` y `Contabilidad / Tesorería`).

---

### 3.7. Vistas Globales (`src/components/views/`), Etapas (`etapa1`..`etapa7`), FINFO (`finfo/`), Comunes (`common/`) y Notificaciones (`notifications/`)
- **Vistas Globales (`src/components/views/`):**
  - [`ProcesoTitulacionView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/ProcesoTitulacionView.tsx#L1-L295): Renderiza el `<Stepper />` y el componente `<EtapaXWorkflow />` correspondiente a la etapa seleccionada (`1` a `7`).
  - [`ProcesoFinfoView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/ProcesoFinfoView.tsx#L1-L356): Orquesta los 8 paneles de [`src/components/finfo/`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/finfo/PlanTrabajoForm.tsx#L1-L185) divididos en Subproceso 2.1 (`ceplan`), Subproceso 2.2 (`siaf`) y `trazabilidad`.
  - [`STDBandejaView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/STDBandejaView.tsx#L1-L810): Bandeja de Trámite Documentario con filtrado por rol mediante equivalencia semántica (`matchesRol` en [`L87-L100`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/STDBandejaView.tsx#L87-L100)), creación de proveídos y visor de Hojas de Ruta QR.
  - [`AuditoriaProcesosView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/views/AuditoriaProcesosView.tsx#L1-L800): Matriz de verificación en vivo de los 24 hitos regulatorios, simulador de autocompletado E2E y exportación de reportes.
- **Módulos de Etapas (`src/components/etapa1/` a `etapa7/`):** 41 componentes especializados que implementan cada formulario y bandeja de las 7 etapas del Proceso 1.
- **Componentes Transversales (`src/components/common/` y `notifications/`):**
  - [`DocumentViewerModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/DocumentViewerModal.tsx#L1-L2234): Motor de generación documental e impresión (`window.print()`) para los 21 tipos de formatos oficiales (`TipoDocumentoOficial`).
  - [`CentroDocumentosModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/CentroDocumentosModal.tsx#L1-L490): Repositorio centralizado de formatos oficiales e historial de resoluciones firmadas por el Decanato.

---

## 4. Flujo de Autenticación, Seguridad y Variables de Entorno

### 4.1. Viaje de Identidad y Control de Sesión (End-to-End)
1. **Estado inicial de sesión:** Al cargar la SPA, [`src/App.tsx:30-32`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L30-L32) verifica `sessionStorage.getItem('gedipi_is_logged_in') === 'true'`. Simultáneamente, el constructor de `DBService` ([`src/services/db.ts:98-100`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L98-L100)) ejecuta `initDatabase()`, poblando `localStorage.getItem('gedipi_undc_current_user_v1')` con `INITIAL_USERS[0]` (`Est. Carlos Alberto Mendoza Ríos`, rol `Tesista`) incluso antes de que el usuario inicie sesión.
2. **Autenticación en el Portal (`LoginView.tsx`):**
   - El formulario precarga el correo del primer usuario del rol seleccionado y rellena por defecto el campo de contraseña con `'undc.2026'` ([`src/components/auth/LoginView.tsx:216`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L216)).
   - Al enviar el formulario ([`handleSubmit` en `L235-L277`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L235-L277)), invoca `dbService.loginByCredentials(emailInput)` ([`src/services/db.ts:232-246`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L232-L246)), el cual busca coincidencias únicamente por `email` o `codigo_dni` e **ignora por completo la contraseña ingresada**.
   - Si `loginByCredentials` retorna `null` o el rol del usuario encontrado no coincide con `selectedRole`, el bloque `else` ([`LoginView.tsx:268-274`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L268-L274)) ejecuta `dbService.switchRole(selectedRole)` y autentica la sesión igualmente.
3. **Control de Acceso Basado en Roles (RBAC):**
   - El control de acceso es **exclusivamente visual (UI-level)**. [`src/App.tsx:129-260`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L129-L260) conmuta el dashboard según `currentUser.rol`, pero **no existen guardias de autorización en la capa de servicios (`db.ts`)**: cualquier componente o script en consola puede invocar cualquier método mutador sin validación de rol ni token JWT.

---

### 4.2. Tabla de Claves de Almacenamiento, Secretos Hardcodeados y Variables de Entorno

> [!WARNING]
> **Ausencia de Archivos `.env`:** En el repositorio no existe ningún archivo `.env` ni `.env.example`, ni referencias a `import.meta.env` en `src/`. Toda la configuración sensible o de estado está hardcodeada en el código fuente o expuesta en `Web Storage`.

| Clave / Parámetro | Ubicación Exacta | Tipo / Almacén | Propósito Actual | Estado de Seguridad y Variable `.env` Requerida en Producción |
| :--- | :--- | :--- | :--- | :--- |
| `gedipi_is_logged_in` | [`src/App.tsx:31, 85, 110`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L30-L32) | `sessionStorage` (`'true'`) | Bandera booleana que habilita el acceso a toda la aplicación autenticada. | **Inseguro (Manipulable en DevTools).** Reemplazar por cookie `HttpOnly; Secure; SameSite=Strict` emitida por API (`VITE_API_BASE_URL`). |
| `gedipi_active_exp_id` | [`src/App.tsx:45, 76`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L44-L46) | `localStorage` | ID del expediente actualmente seleccionado en la barra global. | Mover a parámetro de ruta URL (`/expedientes/:id`) validado por RBAC en backend. |
| `gedipi_undc_users_v1` | [`src/services/db.ts:46`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L45-L56) | `localStorage` | Catálogo completo de usuarios con DNIs, emails y `password_temporal` en texto plano. | **Crítico (Fuga de PII y credenciales).** Migrar a tabla `users` en PostgreSQL con hashes `Argon2id`/`bcrypt`. |
| `gedipi_undc_current_user_v1` | [`src/services/db.ts:47`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L45-L56) | `localStorage` | Objeto `Usuario` activo que determina el rol actual en toda la SPA. | **Crítico (Escalación de privilegios directa).** Derivar identidad desde claims firmados en JWT verificados en servidor (`JWT_SECRET`). |
| `undc_decanato_resoluciones_firmadas_v1` | [`src/services/db.ts:55`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L55) | `localStorage` | Registro de resoluciones firmadas por Decanato (incluye `pinUtilizado` en texto plano). | **Crítico.** Migrar a servicio PKI / Firma Perú (`FIRMA_PERU_CLIENT_ID`, `FIRMA_PERU_SECRET`). |
| `password` (`'undc.2026'`) | [`src/components/auth/LoginView.tsx:216`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L216), [`LoginModal.tsx:31`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginModal.tsx#L31) | Constante hardcodeada | Contraseña por defecto pre-rellenada en los formularios de login. | Eliminar credencial hardcodeada; autenticar contra OAuth2 / Google Workspace Institucional (`VITE_GOOGLE_CLIENT_ID`). |
| `pin` (`'undc2026'`) | [`src/components/dashboards/ModalFirmaResolucionDecanal.tsx:48`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L48) | Constante hardcodeada | PIN de certificado digital pre-cargado para firmar Resoluciones Decanales. | Eliminar PIN del cliente; requerir desafío criptográfico o MFA en backend. |

---

## 5. Matriz de Hallazgos de Auditoría (Bugs, Seguridad y Deuda Técnica)

Todos los hallazgos han sido verificados directamente en el código fuente sin suposiciones y clasificados por severidad (`[CRÍTICO]`, `[ALTO]`, `[MEDIO]`, `[BAJO]`).

---

### 🔴 HALLAZGOS DE SEVERIDAD `[CRÍTICO]`

#### 1. `[CRÍTICO]` SEC-01: Autenticación Simulada en Cliente con Bypass Total de Contraseña y Fallback de Acceso Libre
- **Categoría:** Seguridad (OWASP Top 10 A07:2021 — *Identification and Authentication Failures*).
- **Ubicación Exacta:**
  - [`src/components/auth/LoginView.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L216-L294) (`L216`, `L235-L277`, `L279-L294`)
  - [`src/components/auth/LoginModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginModal.tsx#L31-L51) (`L31`, `L37-L51`)
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L232-L246) (`L232-L246`)
- **Evidencia en Código:**
  En [`src/components/auth/LoginView.tsx:261-276`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L261-L276), el estado `password` nunca es enviado ni validado; además, si el correo/DNI no existe, el bloque `else` autentica igualmente al usuario en el rol elegido:
  ```typescript
  const userByCreds = dbService.loginByCredentials(emailInput);
  if (userByCreds) {
    if (userByCreds.rol !== selectedRole) {
      dbService.switchRole(selectedRole);
    }
  } else {
    dbService.switchRole(selectedRole);
  }
  onLoginSuccess();
  ```
- **Impacto Real:** Cualquier persona con acceso a la URL puede ingresar como Decano, Presidente del Jurado, Jefe de la Unidad de Investigación o Tesorería sin conocer ninguna credencial válida, o simplemente ejecutando `sessionStorage.setItem('gedipi_is_logged_in', 'true')` en la consola del navegador.
- **Solución Recomendada (Fix):** Implementar autenticación real en un servidor backend (Node.js/NestJS o Spring Boot) mediante `/api/v1/auth/login` con verificación de contraseñas hasheadas (`Argon2id` o `bcrypt`) o SSO institucional (`OAuth2/OIDC` con `@undc.edu.pe`), emitiendo tokens JWT en cookies `HttpOnly` y eliminando el fallback `dbService.switchRole(selectedRole)`.

---

#### 2. `[CRÍTICO]` SEC-02: Escalación de Privilegios Horizontal y Vertical Trivial vía Selector de Rol y Ausencia de Guardias RBAC
- **Categoría:** Seguridad (OWASP Top 10 A01:2021 — *Broken Access Control*).
- **Ubicación Exacta:**
  - [`src/components/layout/Header.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Header.tsx#L114-L165) (`L114-L165`)
  - [`src/App.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L57-L61) (`L57-L61`, `L97-L107`, `L318-L366`)
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L176-L210) (`L176-L210`)
- **Evidencia en Código:**
  1. [`Header.tsx:114-165`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Header.tsx#L114-L165) expone en producción un selector desplegable con los 12 roles que invoca `onRoleChange(rol)` -> `dbService.switchRole(rol)`.
  2. En [`src/App.tsx:57-61`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L57-L61), `handleViewChange` cambia a cualquier vista (`'finfo'`, `'auditoria'`, `'std'`) sin verificar si el rol actual tiene permiso (a pesar de que `Sidebar.tsx:123-135` oculta botones mediante `canAccessView`).
  3. En [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1278-L2952), ninguno de los 85 métodos verifica `this.getCurrentUser().rol` antes de mutar expedientes o pagos SIAF.
- **Impacto Real:** Un Tesista puede cambiar su rol a `Jurado Evaluador` o `Decanato` desde la barra superior (o editando `gedipi_undc_current_user_v1` en `localStorage`), aprobar su propio proyecto de tesis, calificarse con nota `20` en sustentación y emitir sus propias Resoluciones Decanales.
- **Solución Recomendada (Fix):**
  1. Condicionar el selector de cambio rápido de roles en `Header.tsx` exclusivamente a `import.meta.env.DEV === true`.
  2. Agregar un guardia de autorización en `App.tsx` (reutilizando `canAccessView(currentUser.rol, view)`) y un validador `assertRole(allowedRoles: RolUsuario[])` al inicio de cada método mutador en `dbService` (y en el middleware del backend futuro).

---

#### 3. `[CRÍTICO]` SEC-03: Firma Digital de Resoluciones Decanales con PIN Hardcodeado (`undc2026`), Sin Validación Criptográfica y Hash Falsificado con `Math.random()`
- **Categoría:** Seguridad (OWASP Top 10 A02:2021 — *Cryptographic Failures* & A08:2021 — *Software and Data Integrity Failures*).
- **Ubicación Exacta:**
  - [`src/components/dashboards/ModalFirmaResolucionDecanal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L48-L71) (`L48`, `L60-L71`, `L258-L260`)
  - [`src/components/dashboards/DecanatoDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/DecanatoDashboard.tsx#L203-L238) (`L203`, `L225-L238`)
- **Evidencia en Código:**
  En [`ModalFirmaResolucionDecanal.tsx:48-71`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L48-L71), el PIN se inicializa en `'undc2026'`, pero `handleConfirmar` ni siquiera comprueba que el PIN coincida con `'undc2026'` (solo verifica `!pin.trim()`), y en [`DecanatoDashboard.tsx:225-232`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/DecanatoDashboard.tsx#L225-L232) se genera un falso hash SHA-256 con `Math.random()` y se guarda el `pinUtilizado` en texto plano en `localStorage`:
  ```typescript
  // ModalFirmaResolucionDecanal.tsx:48, 60-64
  const [pin, setPin] = useState('undc2026');
  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setErrorPin('Ingrese su clave o PIN de certificado digital para firmar.');
      return;
    }
  // DecanatoDashboard.tsx:225-232
  const hashDigital = `SHA256:${Math.random().toString(16).substring(2, 10).toUpperCase()}${Date.now().toString(16).toUpperCase()}`;
  const registro: ResolucionFirmadaRegistro = { ..., pinUtilizado: pin, hashDigital };
  ```
- **Impacto Real:** Falta de no-repudio e integridad documental; cualquier cadena no vacía firma resoluciones decanales, el PIN queda expuesto en texto claro en `undc_decanato_resoluciones_firmadas_v1` y los códigos de verificación QR/SHA-256 no son deterministas ni verificables.
- **Solución Recomendada (Fix):** Eliminar `pinUtilizado` del almacenamiento local; en el corto plazo calcular un digest real con Web Crypto API (`crypto.subtle.digest('SHA-256', payload)`) y no pre-rellenar el PIN; en producción integrar la plataforma **Firma Perú (PCM / RENIEC)** con certificados digitales ICPERU.

---

### 🟠 HALLAZGOS DE SEVERIDAD `[ALTO]`

#### 4. `[ALTO]` SEC-04: Exposición Masiva de PII, Contraseñas Temporales y Datos Financieros en Texto Plano en `localStorage`
- **Categoría:** Seguridad y Privacidad de Datos (OWASP A02:2021 / Ley N° 29733 — Ley de Protección de Datos Personales del Perú).
- **Ubicación Exacta:**
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L112-L145) (`L112-L145`, `L1022-L1025`)
  - [`src/data/initialData.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/initialData.ts#L71-L96) (`L71-L96`, `L157-L322`, `L380-L396`)
- **Evidencia en Código:**
  Al abrir la aplicación, `initDatabase()` vuelca en el `localStorage` de cualquier visitante la totalidad de usuarios, DNIs, códigos universitarios, correos, calificaciones de tesis, RUC de proveedores y contraseñas temporales en texto plano generadas con `Math.random()` ([`src/services/db.ts:1022`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1022)):
  ```typescript
  const tempPassword = `Undc${Math.floor(1000 + Math.random() * 9000)}!`;
  ```
- **Impacto Real:** Cualquier script de terceros o usuario que comparta computadora puede extraer el padrón completo de usuarios, DNIs y contraseñas temporales desde `localStorage`.
- **Solución Recomendada (Fix):** Nunca almacenar contraseñas (ni siquiera temporales) en `localStorage` ni usar `Math.random()` para generación de secretos (usar `crypto.getRandomValues()`). En producción, retornar desde el API únicamente los datos del perfil autenticado y los expedientes autorizados para su rol.

---

#### 5. `[ALTO]` SRE-01: Deserialización `JSON.parse` sin `try/catch` en 8 de 10 Colecciones y Ausencia Total de React Error Boundaries (Riesgo de Pantalla Blanca Permanente)
- **Categoría:** Confiabilidad / Disponibilidad (SRE & Resiliencia Frontend).
- **Ubicación Exacta:**
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L173-L986) (`L173`, `L215`, `L415`, `L437`, `L510`, `L532`, `L663`, `L985`)
  - [`src/main.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/main.tsx#L6-L10) (`L6-L10`)
- **Evidencia en Código:**
  Mientras que `getCurrentUser()` (`L222-L227`) y `getResolucionesFirmadasDecanato()` (`L990-L993`) usan `try/catch`, los 8 getters principales ejecutan `JSON.parse(raw)` directamente sin protección:
  ```typescript
  // src/services/db.ts:213-216
  public getExpedientes(): ExpedienteTitulacion[] {
    const raw = localStorage.getItem(STORAGE_KEYS.EXPEDIENTES);
    return raw ? JSON.parse(raw) : INITIAL_EXPEDIENTES;
  }
  ```
  Sumado a que [`src/main.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/main.tsx#L6-L10) no incluye ningún `ErrorBoundary`, un solo byte corrupto en `localStorage` lanza un `Uncaught SyntaxError` durante el renderizado inicial y bloquea permanentemente la aplicación en blanco hasta que el usuario limpie manualmente el navegador.
- **Impacto Real:** Denegación de servicio local (White Screen of Death) ante cualquier corrupción de `localStorage`.
- **Solución Recomendada (Fix):** Centralizar todas las lecturas de `localStorage` en un helper privado `safeParse<T>(key: string, fallback: T): T` con bloque `try/catch` que restaure automáticamente la semilla en caso de error de parseo, y envolver `<App />` en un componente `ErrorBoundary` con botón de "Restaurar Estado del Sistema".

---

#### 6. `[ALTO]` SRE-02: 88 Escrituras `localStorage.setItem` sin Manejo de `QuotaExceededError` ni Atomicidad Transaccional Multi-Colección
- **Categoría:** Integridad de Datos / SRE.
- **Ubicación Exacta:**
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L276-L349) (`crearNuevoExpediente` `L276-L349`, `emitirResolucionJuradosDecanato` `L1522-L1525`, y 88 llamadas a `localStorage.setItem` en total).
- **Evidencia en Código:**
  En [`src/services/db.ts:1522-1525`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1522-L1525), una sola operación de negocio escribe secuencialmente en múltiples colecciones sin `try/catch` ni mecanismo de rollback:
  ```typescript
  localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(exps));
  localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
  this.agregarNotificacion({ ... }); // Escribe en STORAGE_KEYS.NOTIFICACIONES y dispara this.notify() prematuramente
  ```
- **Impacto Real:** Si `localStorage` alcanza su cuota máxima (~5 MB) a mitad de una operación multi-colección, las primeras colecciones se actualizan y las siguientes lanzan `DOMException: QuotaExceededError`, dejando relaciones huérfanas (ej. expediente en Etapa 3 sin registro en `JURADOS`).
- **Solución Recomendada (Fix):** Implementar un método transaccional `commitBatch(writes: Record<string, unknown>)` que respalde los valores previos en memoria y ejecute rollback completo si cualquier `localStorage.setItem` falla, disparando `this.notify()` una única vez al finalizar el lote.

---

#### 7. `[ALTO]` BUG-01: Bypass en Validación de Incompatibilidad del Asesor (Art. 42) por Divergencia de IDs entre Catálogos y Estado Inconsistente ante Dictamen Desaprobatorio (Etapa 3)
- **Categoría:** Bug de Lógica de Negocio Reglamentaria.
- **Ubicación Exacta:**
  1. Divergencia de IDs en Art. 42: [`src/services/db.ts:1434`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1429-L1436) vs [`src/data/initialData.ts:80, 330`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/initialData.ts#L80) vs [`src/data/docentesCatalog.ts:20`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/docentesCatalog.ts#L20).
  2. Dictamen desaprobatorio en Etapa 3: [`src/services/db.ts:1702-1717`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1702-L1717).
- **Evidencia en Código:**
  1. En `INITIAL_USERS` y `INITIAL_EXPEDIENTES`, el asesor **Dr. Víctor Hugo Sánchez Prada** tiene `id: 'user-asesor-1'`, mientras que en `CATALOGO_DOCENTES_UNDC` ([`docentesCatalog.ts:20`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/docentesCatalog.ts#L20)) el mismo docente tiene `id: 'doc-001'`. La validación en [`db.ts:1434`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1434):
     ```typescript
     if (idsSeleccionados.includes(exp.asesor_id)) {
       return { exito: false, mensaje: 'Incompatibilidad (Art. 42): El Asesor del proyecto no puede integrar el Jurado Evaluador.' };
     }
     ```
     falla al comparar `'doc-001' === 'user-asesor-1'`, permitiendo designar al propio asesor como jurado si los IDs provienen de catálogos distintos.
  2. En [`db.ts:1702-1717`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1702-L1717), cuando los 3 jurados emiten su dictamen y alguno vota `'DESAPROBADO'`, `algunoObservado` evalúa únicamente `=== 'OBSERVADO'`. El flujo cae en el `else`, dejando `estado_etapa_3 = 'DICTAMEN_INDIVIDUAL'` en lugar de transicionar a `'PROYECTO_IMPROCEDENTE'` o `'OBSERVADO_JURADO'`.
- **Impacto Real:** Incumplimiento potencial del Artículo 42 del Reglamento de Grados y Títulos al asignar jurados y bloqueo del flujo en Etapa 3 cuando un jurado emite voto `'DESAPROBADO'`.
- **Solución Recomendada (Fix):** Unificar los identificadores de docentes entre `INITIAL_USERS` y `CATALOGO_DOCENTES_UNDC` (o validar también por DNI/nombre normalizado), e incluir el manejo explícito de `dictamen === 'DESAPROBADO'` en `emitirDictamenIndividualJurado` (`src/services/db.ts:1702`).

---

#### 8. `[ALTO]` QA-01: Suite de Pruebas (`tests/run-tests.js`) 100% Aislada y Tautológica con 0% de Cobertura sobre el Código Fuente Real (`src/`)
- **Categoría:** Calidad de Software / Testing / CI-CD.
- **Ubicación Exacta:**
  - [`tests/run-tests.js`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/tests/run-tests.js#L1-L794) (`L1-L794`)
  - [`package.json`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/package.json#L10) (`L10`)
- **Evidencia en Código:**
  En [`tests/run-tests.js:1-25`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/tests/run-tests.js#L1-L25), el archivo importa únicamente `node:assert/strict` y **no importa ningún archivo de `src/`**. Redefine funciones locales independientes (`calcularSimilitudTest`, objetos mock) y las evalúa contra sí mismas.
- **Impacto Real:** Falsa sensación de seguridad en el pipeline: cualquier desarrollador puede romper `src/services/db.ts` o `src/App.tsx` y `npm test` seguirá reportando `100% PASSED`.
- **Solución Recomendada (Fix):** Incorporar **Vitest** + `jsdom` (nativo para proyectos Vite/TypeScript) e importar directamente `dbService` desde `src/services/db.ts` para probar las máquinas de estados reales de las 7 etapas y FINFO.

---

### 🟡 HALLAZGOS DE SEVERIDAD `[MEDIO]`

#### 9. `[MEDIO]` PERF-01: Cuello de Botella por Serialización `JSON.parse`/`JSON.stringify` Síncrona sin Caché en RAM y Efecto Secundario de Escritura en Getter (`getInformesByExpediente`)
- **Categoría:** Rendimiento / Arquitectura de Estado.
- **Ubicación Exacta:**
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L440-L493) (`getInformesByExpediente` `L440-L493`, `getSustentacionByExpediente` `L530-L557`, `evaluarInformeParcialAsesor` `L2055-L2101`).
- **Evidencia en Código:**
  1. Cada llamada a `getExpedientes()`, `getNotificaciones()` o `getInformes()` lee y parsea desde `localStorage` sin mantener copia en memoria RAM. Una sola mutación como `evaluarInformeParcialAsesor` dispara hasta 4 `this.notify()` en cascada y ~20 llamadas a `JSON.parse`.
  2. El getter `getInformesByExpediente(expedienteId)` ([`src/services/db.ts:443-491`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L443-L491)) ejecuta `localStorage.setItem` y `this.notify()` dentro de una operación de lectura si el expediente no tiene informes creados, violando el principio *Command-Query Separation (CQS)*.
- **Impacto Real:** Bloqueos del hilo principal (Main Thread Jank) a medida que crece el historial de notificaciones STD y riesgo de re-renders recursivos al llamar a un getter durante el ciclo de renderizado de React.
- **Solución Recomendada (Fix):** Mantener el estado deserializado en propiedades privadas en memoria dentro de `DBService` (hidratadas una sola vez en `initDatabase()`) y eliminar cualquier `localStorage.setItem` / `this.notify()` dentro de métodos `get*`.

---

#### 10. `[MEDIO]` PERF-02: Bundle Monolítico de 1.27 MB sin Code-Splitting (`React.lazy`) y Archivos "God Object" (`db.ts` 3,003 líneas y `DocumentViewerModal.tsx` 2,234 líneas)
- **Categoría:** Rendimiento Web / Mantenibilidad Arquitectónica.
- **Ubicación Exacta:**
  - [`src/App.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L2-L23) (`L2-L23`)
  - [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1-L3003) (`3,003` líneas)
  - [`src/components/common/DocumentViewerModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/DocumentViewerModal.tsx#L1-L2234) (`2,234` líneas)
- **Evidencia en Código:**
  `src/App.tsx` importa de forma estática los 9 dashboards, las 4 vistas principales y los 5 modales globales en el punto de entrada, generando un único chunk JavaScript de **1,270.54 kB** (superando ampliamente el umbral recomendado de 500 kB de Vite).
- **Impacto Real:** Mayor tiempo de carga inicial (*Time to Interactive*) en conexiones móviles y alta complejidad cognitiva al mantener archivos de más de 2,000–3,000 líneas.
- **Solución Recomendada (Fix):**
  1. Aplicar `React.lazy()` + `<Suspense>` en `src/App.tsx` para cargar bajo demanda los 9 dashboards, `DocumentViewerModal` y `AuditoriaProcesosView`.
  2. Modularizar `src/services/db.ts` en repositorios por dominio (`auth.service.ts`, `titulacion.service.ts`, `finfo.service.ts`, `std.service.ts`) y dividir `DocumentViewerModal.tsx` en plantillas independientes por documento.

---

#### 11. `[MEDIO]` SEC-05: Validación Permisiva de Archivos PDF (`&&` en lugar de `||`) y Fuga de Memoria (`Memory Leak`) por `URL.createObjectURL` no Revocados
- **Categoría:** Seguridad de Entrada / Gestión de Memoria en Navegador.
- **Ubicación Exacta:**
  - [`src/components/common/PdfUploadPreview.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/PdfUploadPreview.tsx#L40-L63) (`L40-L63`)
- **Evidencia en Código:**
  En [`src/components/common/PdfUploadPreview.tsx:40-48`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/PdfUploadPreview.tsx#L40-L48):
  ```typescript
  if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
    alert('Por favor seleccione un archivo en formato PDF (.pdf)');
    return;
  }
  const objectUrl = URL.createObjectURL(file);
  setPreviewUrl(objectUrl);
  ```
- **Impacto Real:**
  1. Al usar `&&` en vez de `||`, cualquier archivo ejecutable o HTML renombrado con extensión `.pdf` (aunque su MIME `file.type` no sea `application/pdf`) pasa la validación y se carga en el `<iframe src={previewUrl}>`.
  2. `URL.createObjectURL(file)` nunca es liberado mediante `URL.revokeObjectURL(previewUrl)` al desmontar el componente o reemplazar el archivo, reteniendo los blobs binarios en la memoria RAM de la pestaña.
- **Solución Recomendada (Fix):** Cambiar la condición a `if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf'))`, verificar la firma mágica (`%PDF-`) en los primeros 5 bytes del archivo y agregar un `useEffect` de limpieza que invoque `URL.revokeObjectURL(previewUrl)`.

---

#### 12. `[MEDIO]` MAINT-01: 49 Llamadas a `setTimeout` sin Limpieza al Desmontar, Efecto Secundario en `useMemo` (`BotDuplicidadEngine.tsx`) y Triplicación del Algoritmo Antiplagio
- **Categoría:** Calidad de Código / Concurrencia en React / Principio DRY.
- **Ubicación Exacta:**
  - Efecto secundario dentro de `useMemo`: [`src/components/etapa1/BotDuplicidadEngine.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa1/BotDuplicidadEngine.tsx#L26-L32) (`L26-L32`)
  - Triplicación del algoritmo de similitud: [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1068-L1139) vs [`src/components/dashboards/TesistaDashboard.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/TesistaDashboard.tsx#L126-L178) vs [`src/components/etapa1/BotDuplicidadEngine.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa1/BotDuplicidadEngine.tsx#L38-L108)
  - Candados estáticos en Sidebar para 10 de 12 roles: [`src/components/layout/Sidebar.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Sidebar.tsx#L224-L227) (`L224-L227`)
- **Evidencia en Código:**
  1. En [`BotDuplicidadEngine.tsx:26-32`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa1/BotDuplicidadEngine.tsx#L26-L32), se invoca `setAnalizando(true)` y `setTimeout` **dentro de un `useMemo`**, lo cual es un antipatrón en React (`StrictMode` puede disparar renders en bucle).
  2. Existen 49 llamadas a `setTimeout` en 35 componentes con solo 1 `clearTimeout` en todo el proyecto.
  3. El motor de similitud léxica está escrito 3 veces con ligeras variaciones, y en [`Sidebar.tsx:224-227`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/layout/Sidebar.tsx#L224-L227) los roles distintos a `Tesista` y `Decanato` usan la regla estática `index === 0 ? 'COMPLETADO' : index <= 2 ? 'ACTUAL' : 'BLOQUEADO'`, marcando como bloqueados los pasos 4+ de `Unidad de Investigación` o `Jurado Evaluador` aunque el botón sí permita hacer clic.
- **Impacto Real:** Divergencia potencial entre el porcentaje de similitud calculado en la vista previa y el persistido en `dbService`, efectos secundarios impredecibles en `React.StrictMode` y estado visual inexacto en el menú lateral para roles de más de 3 pasos.
- **Solución Recomendada (Fix):** Reemplazar el `useMemo` de `BotDuplicidadEngine.tsx:26` por `useEffect` con `return () => clearTimeout(timer)`, extraer una función pura única `calcularSimilitudPropuesta()` en `src/utils/similitud.ts` y conectar el estado real de actividades en `Sidebar.tsx:224` para todos los roles.

---

### 🟢 HALLAZGOS DE SEVERIDAD `[BAJO]`

#### 13. `[BAJO]` MAINT-02: Uso de `any` en 35+ Puntos Críticos (`DocumentViewerModalProps.data: any`), Duplicación de `TipoDocumentoOficial` y Falta de Cabeceras CSP
- **Categoría:** Tipado TypeScript / Endurecimiento (Hardening).
- **Ubicación Exacta:**
  - [`src/components/common/DocumentViewerModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/DocumentViewerModal.tsx#L22-L50) (`L22-L50`)
  - [`src/components/common/CentroDocumentosModal.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/CentroDocumentosModal.tsx#L19-L41) (`L19-L41`)
  - [`index.html`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/index.html#L1-L18) (`L1-L18`) y [`tsconfig.json`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/tsconfig.json#L18-L19) (`L18-L19`)
- **Evidencia en Código:**
  `DocumentViewerModalProps` define `data: any` (`L50`) para los 21 formatos oficiales, y el tipo `TipoDocumentoOficial` se redefine por separado en `CentroDocumentosModal.tsx` y `DocumentViewerModal.tsx`. Además, `tsconfig.json` desactiva `noUnusedLocals` y `noUnusedParameters` (`false`), e `index.html` carece de meta-etiqueta `Content-Security-Policy`.
- **Impacto Real:** Pérdida de autocompletado y verificación en tiempo de compilación al construir los payloads de documentos oficiales, y menor defensa en profundidad frente a inyección de recursos externos.
- **Solución Recomendada (Fix):** Centralizar `TipoDocumentoOficial` en `src/types/index.ts` usando una unión discriminada tipada para `data`, activar `noUnusedLocals: true` en `tsconfig.json` y añadir cabeceras `Content-Security-Policy` en `index.html` / `vite.config.ts`.

---

## 6. Guía de Ejecución y Plan de Acción Recomendado

### 6.1. Guía de Ejecución Local Paso a Paso

Para levantar, compilar y verificar el proyecto en un entorno de desarrollo local (Windows / Linux / macOS con **Node.js >= 18 LTS**):

1. **Clonar el repositorio e ingresar al directorio del proyecto:**
   ```bash
   git clone https://github.com/luz-espinoz/ingenia-undc.git
   cd "Sistema para Unidad de Investigación"
   ```

2. **Instalar las dependencias del proyecto:**
   ```bash
   npm install
   ```

3. **Iniciar el servidor de desarrollo interactivo (Vite en puerto `3000`):**
   ```bash
   npm run dev
   ```
   - La aplicación se abrirá automáticamente en `http://localhost:3000`.
   - En la pantalla de login (**INGENIA UNDC**), seleccione cualquiera de los **12 roles institucionales** para pre-cargar las credenciales de demostración o utilice el botón **"Solicitar creación de cuenta GEDIPI"** para probar el flujo de alta de egresados.

4. **Ejecutar la verificación de tipos TypeScript y compilación de producción:**
   ```bash
   npm run build
   ```
   - Ejecuta `tsc && vite build` y genera los artefactos optimizados en la carpeta `dist/`.

5. **Previsualizar el build de producción o ejecutar el script de pruebas lógicas:**
   ```bash
   npm run preview
   npm test
   ```

---

### 6.2. Hoja de Ruta Priorizada de Remediación (Roadmap en 3 Fases)

```mermaid
flowchart LR
    F1["FASE 1: Acciones Inmediatas (Hotfixes)<br/>Seguridad Crítica, Bugs Reglamentarios y Resiliencia Local"] --> F2["FASE 2: Corto Plazo (1 - 3 Semanas)<br/>Refactorización de Estado, Testing Real con Vitest y Code-Splitting"]
    F2 --> F3["FASE 3: Mediano Plazo (1 - 3 Meses)<br/>Arquitectura Backend Real, PostgreSQL, Firma Perú y CI/CD"]
```

#### 🚨 FASE 1: Acciones Inmediatas (Hotfixes — 24 a 72 Horas)
*Objetivo: Corregir los hallazgos `[CRÍTICO]` y `[ALTO]` sin alterar la experiencia funcional actual del prototipo.*
1. **Unificar IDs del Catálogo Docente y Blindar el Art. 42 (`BUG-01`):** Alinear los IDs de `CATALOGO_DOCENTES_UNDC` ([`src/data/docentesCatalog.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/docentesCatalog.ts#L20)) con `INITIAL_USERS` ([`src/data/initialData.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/data/initialData.ts#L80)) y manejar explícitamente el voto `'DESAPROBADO'` en `emitirDictamenIndividualJurado` ([`src/services/db.ts:1702`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L1702-L1717)).
2. **Proteger Deserialización `JSON.parse` y Añadir `ErrorBoundary` (`SRE-01`):** Crear el helper `safeParse` en [`src/services/db.ts`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L173-L986) para las 10 colecciones de `localStorage` e incorporar un componente `ErrorBoundary` en [`src/main.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/main.tsx#L6-L10).
3. **Corregir Validación de Autenticación y Firma Digital en el Prototipo (`SEC-01`, `SEC-03`):**
   - Eliminar el bloque `else { dbService.switchRole(selectedRole); }` en [`src/components/auth/LoginView.tsx:268-274`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/auth/LoginView.tsx#L268-L274) para exigir que la credencial exista y coincida.
   - En [`ModalFirmaResolucionDecanal.tsx:48-71`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/dashboards/ModalFirmaResolucionDecanal.tsx#L48-L71), dejar el campo PIN vacío por defecto, validar el PIN antes de firmar, no guardar `pinUtilizado` en `localStorage` y generar el hash con `crypto.subtle.digest('SHA-256', ...)`.
4. **Corregir Validación de Archivos PDF y Fuga de Memoria (`SEC-05`):** Cambiar `&&` por `||` en [`src/components/common/PdfUploadPreview.tsx:40`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/common/PdfUploadPreview.tsx#L40-L48) y revocar `ObjectURL` con `URL.revokeObjectURL`.

#### 🛠️ FASE 2: Corto Plazo (Estabilización y Calidad — 1 a 3 Semanas)
*Objetivo: Eliminar deuda técnica estructural, optimizar el rendimiento del bundle y asegurar cobertura de pruebas real.*
1. **Migrar `tests/run-tests.js` a Vitest sobre `src/services/db.ts` (`QA-01`):** Configurar `vitest` en `package.json` y escribir pruebas unitarias y de integración directement contra `dbService` para las 7 etapas, los 4 bucles y el flujo SIAF-SP.
2. **Implementar Caché en Memoria y Transaccionalidad en `DBService` (`SRE-02`, `PERF-01`):** Hidratar las 10 colecciones en memoria RAM al iniciar, encapsular las escrituras multi-colección en `commitBatch()` con manejo de `QuotaExceededError` y eliminar el efecto secundario de escritura dentro de `getInformesByExpediente` ([`src/services/db.ts:443-491`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/services/db.ts#L443-L491)).
3. **Code-Splitting con `React.lazy` y Descomposición de "God Objects" (`PERF-02`, `MAINT-01`):**
   - Aplicar carga diferida (`React.lazy`) a los 9 dashboards y a `DocumentViewerModal.tsx` en [`src/App.tsx`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/App.tsx#L2-L23) para reducir el bundle inicial de `1.27 MB` a `< 300 kB`.
   - Extraer el motor de similitud a `src/utils/similitud.ts` y corregir el `useMemo` con efectos secundarios en [`BotDuplicidadEngine.tsx:26`](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigación/src/components/etapa1/BotDuplicidadEngine.tsx#L26-L32).

#### 🏗️ FASE 3: Mediano Plazo (Evolución a Producción Institucional UNDC — 1 a 3 Meses)
*Objetivo: Transformar el prototipo SPA Client-Side en una plataforma distribuida de grado de producción para la Universidad Nacional de Cañete.*
1. **Desacoplamiento Backend API RESTful y Base de Datos Relacional (`SEC-01`, `SEC-02`, `SEC-04`):**
   - Implementar un backend en **NestJS (Node.js/TypeScript)** o **Spring Boot** conectado a **PostgreSQL** (esquema relacional equivalente al `erDiagram` de la Sección 2.3) y almacenamiento de objetos (**MinIO / AWS S3**) para los PDFs de proyectos, informes y resoluciones.
   - Reemplazar las llamadas síncronas de `dbService` por clientes HTTP asíncronos (`TanStack Query` / `Axios`) consumiendo variables de entorno (`VITE_API_BASE_URL`).
2. **Identidad Institucional y Firma Digital con Valor Legal (`SEC-03`):**
   - Integrar inicio de sesión único (**Google Workspace OAuth2 `@undc.edu.pe`**) con control RBAC estricto por middleware en cada endpoint.
   - Integrar el motor de **Firma Perú (PCM / RENIEC)** para que las Resoluciones Decanales y Actas de Sustentación se firmen con certificados digitales acreditados por INDECOPI.
3. **Integración Interoperable con Ecosistema Nacional:**
   - Conectar la Etapa 7 con el protocolo **OAI-PMH de DSpace** del Repositorio Institucional UNDC para cosecha automática hacia **ALICIA (CONCYTEC)** y **RENATI (SUNEDU)**.

