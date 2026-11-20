# Auditoría Funcional y Mapa de Flujo Real — INGENIA UNDC / GEDIPI

> **Alcance de la auditoría (Modo Solo Lectura):** Documento elaborado directamente a partir del código fuente real del Frontend ([App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx), [LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx), [Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx), [Header.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Header.tsx), [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts), [similitud.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/utils/similitud.ts)), el Backend Express ([server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts)) y el esquema de **16 tablas** en PostgreSQL (`ingenia_undc`). Ningún archivo de código fuente fue modificado.

---

## 1. Diagrama Visual del Flujo Completo y Candados del Sistema

### 1.1 Flujo End-to-End (Portal Público, 12 Roles, Etapas 1–7, Proceso 2 FINFO y Candados PostgreSQL)

```mermaid
flowchart TD
    START(["Portal Publico GEDIPI — LoginView"]) --> PUB_INFO["Consultas sin Login: Radar Pertinencia, Proyectos, Manuales 001-006, Cartelera 72h"]
    START --> PUB_QR["Verificador Publico QR / Hash (GET /api/verificar-documento/:codigo)"]
    START --> PUB_SOL["Solicitud Primer Acceso + Cambio Obligatorio Clave (POST /api/auth/change-password)"]
    START --> LOGIN["Iniciar Sesion y Elegir Rol (12 Roles en ROLES_CATALOG — JWT HS256 12h)"]

    LOGIN -->|8 Roles Academicos| P1["PROCESO 1: TITULACION UNDC (Etapas 1 a 7)"]
    LOGIN -->|4 Roles Logisticos| P2["PROCESO 2: FERIAS FINFO Y LOGISTICA (Pasos 1 a 10)"]

    %% ETAPA 1
    P1 --> E1_A["Etapa 1.1 Tesista: Registra Propuesta + BOT Anti-Duplicidad + Cupo Asesor <= 3 (Art. 7)"]
    E1_A -->|"Candado BOT: similitud >= 50% o coincidencia exacta 98.5% BLOQUEA"| E1_A
    E1_A -->|"Similitud permitida: Envia Formato A1"| E1_B["Etapa 1.2 Mesa de Partes STD: Recibe y Deriva a Unidad"]
    E1_B -->|"Candado Rol: Solo STD o UI"| E1_C["Etapa 1.3 Unidad de Investigacion: Emite Informe Tecnico de Asesor"]
    E1_C -->|"Candado Prev: Requiere Informe Tecnico"| E1_D["Etapa 1.4 Decanato: Firma Digital PIN + SHA-256 -> RD Designacion Asesor"]
    E1_D --> E1_E["Etapa 1.5 Unidad de Investigacion: Notifica RD y Desbloquea Etapa 2"]

    %% ETAPA 2
    E1_E -->|"Candado PG: Requiere RD Asesor"| E2_A["Etapa 2.1 Tesista: Sube Borrador PDF de Proyecto de Tesis"]
    E2_A --> E2_B["Etapa 2.2 Asesor / Coasesor: Revisa y Otorga V°B° al Proyecto"]
    E2_B -->|"Candado Prev: Requiere V°B° Asesor"| E2_C["Etapa 2.3 Unidad de Investigacion: Valida Similitud RCO 503-2025 (15% / 20% / 30%)"]
    E2_C -->|"Candado Similitud: supera umbral BLOQUEA"| E2_A
    E2_C --> E2_D["Etapa 2.4 Tesista / STD: Solicita Jurado -> UI Deriva a Comite"]
    E2_D -->|"Candado Art. 42: Asesor/Coasesor NO puede ser Jurado"| E2_E["Etapa 2.5 Comite de Investigacion: Propone Terna de Jurados (Acta)"]
    E2_E --> E2_F["Etapa 2.6 Decanato: Firma PIN + SHA-256 -> RD de Jurados Evaluadores"]
    E2_F --> E2_G["Etapa 2.7 UI: Notifica Jurado y Habilita Etapa 3 (Tesista bloqueado aqui)"]

    %% ETAPA 3
    E2_G --> E3_A["Etapa 3.1 Jurado Evaluador (Pres./Sec./Vocal): Emiten Dictamenes"]
    E3_A -->|"Si hay Observado"| E3_OBS["Tesista: Absuelve Matriz de Observaciones y Subsanacion"] --> E3_A
    E3_A -->|"Candado Votos: 3 votos emitidos, >= 2/3 APROBADO, 0 observados, sim <= 20%"| E3_B["Etapa 3.2 Decanato: Firma PIN + SHA-256 -> RD Aprobacion de Proyecto"]
    E3_B --> E3_C["Etapa 3.3 Unidad de Investigacion: Asienta Resolucion y Pasa a Etapa 4"]

    %% ETAPA 4
    E3_C --> E4_1["Etapa 4: Informe Parcial 1 (90d) Tesista sube -> Asesor/Comite Aprueba"]
    E4_1 -->|"Candado Secuencial: Info 1 APROBADO"| E4_2["Informe Parcial 2 (180d) Tesista sube -> Asesor/Comite Aprueba"]
    E4_2 -->|"Candado Secuencial: Info 2 APROBADO"| E4_3["Informe Parcial 3 (270d) Tesista sube -> Asesor/Comite Aprueba"]
    E4_3 -->|"Candado PG: 3 Informes APROBADOS"| E4_4["Unidad de Investigacion: Desbloquea Etapa 5"]

    %% ETAPA 5
    E4_4 --> E5_A["Etapa 5.1 Tesista: Sube Informe Final + Declaracion Jurada IA (Ley 31814)"]
    E5_A --> E5_B["Etapa 5.2 Asesor: Otorga V°B° Final | UI: Emite Constancia Similitud Anexo 2"]
    E5_B --> E5_C["Etapa 5.3 Jurado Evaluador: Dictamen de Aptitud (APTO / NO_APTO)"]
    E5_C -->|"Si NO_APTO"| E5_SUB["Tesista: Subsanacion Informe Final"] --> E5_C
    E5_C -->|"Si APTO + Candado TUPA: POST /api/tupa/validate (HTTP 409 si duplicado)"| E5_D["Etapa 5.4 Tesista / STD / Tesoreria: Registra Voucher TUPA Unico"]
    E5_D --> E5_E["Etapa 5.5 Decanato: Firma PIN + SHA-256 -> RD de Sustentacion Publica"]
    E5_E --> E5_F["Etapa 5.6 UI: Emite Cedulas de Citacion y Pasa a Etapa 6"]

    %% ETAPA 6
    E5_F --> E6_A["Etapa 6.1 Jurado Evaluador: Califica Defensa Publica y Emite Acta"]
    E6_A -->|"Candado Prev: Requiere Acta emitida"| E6_B["Etapa 6.2 Jurado Evaluador: Firma Hoja de Conformidad Post-Sustentacion"]
    E6_B --> E6_C["Etapa 6.3 Unidad de Investigacion: Formaliza Pase a Etapa 7"]

    %% ETAPA 7
    E6_C --> E7_A["Etapa 7.1 Tesista / UI: Solicita y Deriva Tesis para Repositorio"]
    E7_A --> E7_B["Etapa 7.2 Biblioteca Central: Cataloga en ALICIA / RENATI y Emite Constancia"]
    E7_A --> E7_C["Etapa 7.3 Semáforo Anexo 9 (6 Dependencias Aisladas Firman Su Sello)"]
    E7_B -->|"Candado Final: Constancia Repositorio + 6/6 Sellos Anexo 9"| E7_D["Etapa 7.4 Unidad de Investigacion: Emite Constancia Entrega Final (CEIF) -> CONCLUIDO"]
    E7_C --> E7_D

    %% PROCESO 2 FINFO
    P2 --> F1["Pasos 1-2 Unidad de Investigacion: Plan de Trabajo FINFO y Derivacion STD"]
    F1 --> F2["Paso 3 OPP: Evalua CEPLAN / POI y Aprueba Certificacion CCP"]
    F2 -->|"Candado FINFO: Requiere CCP OPP APROBADO"| F3["Pasos 4-5 Decanato: Firma RD FINFO y Notifica a UI / DGA"]
    F3 --> F4["Pasos 6-7 Unidad de Investigacion: Formula TDR y Remite a Abastecimiento"]
    F4 --> F5["Paso 8 Abastecimiento / DGA: Estudio de Mercado y Orden Compra/Servicio"]
    F5 --> F6["Paso 9 Unidad de Investigacion: Inspecciona Entrega y Emite Conformidad Tecnica"]
    F6 -->|"Candado SIAF: Requiere Conformidad Tecnica UI"| F7["Paso 10 Contabilidad / Tesoreria: Compromiso, Devengado, Girado y Pagado SIAF"]
```

---

### 1.2 Arquitectura de Seguridad y Candados entre React, Express y PostgreSQL (`ingenia_undc`)

```mermaid
sequenceDiagram
    actor U as Usuario (1 de 12 Roles)
    participant FE as Frontend React + db.ts
    participant API as Backend Express (server.ts)
    participant PG as PostgreSQL (ingenia_undc - 16 Tablas)

    U->>FE: Intenta ejecutar accion (ej. avanzar etapa, firmar RD o sello Anexo 9)
    FE->>FE: validarPermisoYPrecondicion(accion, rolActual, exp, extra)
    alt Rol no autorizado o falta precondicion previa
        FE-->>U: Bloqueo inmediato en UI ("Permiso denegado" / "Candado de flujo normativo UNDC")
    else Validado en Frontend
        FE->>FE: Guarda en localStorage + enqueueSyncOutbox (si offline)
        FE->>API: PATCH /api/sync/:collection/:id (Header JWT / X-GEDIPI-Rol)
        API->>API: verifyMutationAuthMiddleware + validarTransicionEnPostgres(client, col, rec, rol)
        alt Actor intenta saltar candado o suplantar rol
            API->>PG: ROLLBACK
            API-->>FE: HTTP 403 Forbidden (error + rolEsperado)
        else Voucher TUPA repetido en /api/tupa/validate
            API-->>FE: HTTP 409 Conflict (expedienteConflicto)
        else Transicion valida en servidor
            API->>PG: UPSERT en tabla correspondiente + INSERT bitacora_auditoria_oti (SHA-256)
            API->>PG: COMMIT
            API-->>FE: HTTP 200 OK (mode: DELTA_O1, hash)
        end
    end
```

---

## 2. ¿Qué Hace Cada Uno de los 12 Roles al Iniciar Sesión?

En [LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx) (`ROLES_CATALOG`), los 12 roles oficiales se agrupan en **8 roles del Proceso 1 (Titulación)** y **4 roles del Proceso 2 (Ferias FINFO y Logística)**. Al iniciar sesión, tanto el menú lateral ([Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx)) como el control `canAccessView` ([App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx)) restringen qué vistas puede abrir cada rol:

| # | Rol en `ROLES_CATALOG` | Vista / Portal al Ingresar | Qué hace exclusivamente en el sistema |
|---|---|---|---|
| **1** | **Tesista** | `EstudianteGedipiPortal` + menú blanco de 5 opciones (`Inicio`, `Proyecto de Investigación`, `Avance`, `Sustentación`, `Cerrar Sesión`) | Registra propuesta en Etapa 1 (con BOT anti-duplicidad), sube borrador PDF de Proyecto (Etapa 2), absuelve observaciones del Jurado, sube los 3 Informes Parciales 90/180/270d (Etapa 4), sube Informe Final + Declaración Jurada IA y registra Voucher TUPA (Etapa 5), solicita inclusión en Repositorio (Etapa 7). **Bloqueado** para entrar directamente a la vista administrativa `etapa-3` o aprobar sus propios trámites. |
| **2** | **Asesor / Coasesor** | `DocenteGedipiPortal` + menú blanco de 7 opciones (`Inicio`, `Bandeja de Asesorías`, `Evaluar Avances`, `Investigación Docente`, `Repositorio`, etc.) | Otorga el **V°B° al Proyecto de Tesis** en Etapa 2 (`E2_VBO_ASESOR`), evalúa y aprueba los **3 Informes Parciales** en Etapa 4 (`E4_EVALUAR_INFORME_PARCIAL`), y otorga el **V°B° al Informe Final** en Etapa 5 (`E5_VBO_ASESOR_INFORME_FINAL`). No puede ser jurado de su propio asesorado (Art. 42). |
| **3** | **Jurado Evaluador** | `DocenteGedipiPortal` + menú blanco de 7 opciones | Evalúa el Proyecto en Etapa 3 emitiendo voto (`APROBADO` / `OBSERVADO`) como Presidente, Secretario o Vocal (`E3_EMITIR_DICTAMEN_JURADO`), dicta **Aptitud (`APTO` / `NO_APTO`)** sobre el Informe Final en Etapa 5 (`E5_DICTAMINAR_APTITUD_JURADO`), califica la defensa oral en el **Acta de Sustentación** y firma la **Hoja de Conformidad** en Etapa 6 (`E6_CALIFICAR_SUSTENTACION`, `E6_FIRMAR_HOJA_CONFORMIDAD`). |
| **4** | **Mesa de Partes (STD)** | `MesaPartesDashboard` + `AdminBandejaPendientes` + `STDBandejaView` | Recibe el Formato A1 enviado por el Tesista, genera/gestiona registro STD y deriva formalmente el expediente a la Unidad de Investigación (`E1_DERIVAR_STD`); también gestiona FUT de solicitud de jurados (`E2_SOLICITAR_JURADO_STD`), tasas TUPA (`E5_VALIDAR_TASAS_TUPA`) y firma su sello Anexo 9 (`oti_reniec`). |
| **5** | **Unidad de Investigación** | `UnidadInvestigacionDashboard` + barra lateral navy completa | Es el eje articulador: emite **Informe Técnico de Asesor** y habilita excepción al tope de 3 asesorías (`E1_INFORME_TECNICO_ASESOR`), notifica todas las RD y ejecuta los **pases entre etapas** (`E1 -> E2 -> E3 -> E4 -> E5 -> E6 -> E7`), valida similitud en Etapa 2 (`E2_VALIDAR_SIMILITUD_UI`) y emite la **Constancia de Similitud Anexo 2** en Etapa 5 (`E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2`), deriva a Comité y Biblioteca, firma sello Anexo 9 (`oti_reniec`), emite **CEIF** final (`E7_EMITIR_CONSTANCIA_FINAL`), además de liderar los **Pasos 1, 2, 6, 7 y 9 de FINFO**. |
| **6** | **Comité de Investigación** | `ComiteInvestigacionDashboard` | Revisa proyectos derivados con V°B° del Asesor y similitud validada, y mediante Acta propone la **Terna de Jurados Evaluadores** (Presidente, Secretario, Vocal, Accesitario) verificando incompatibilidad Art. 42 (`E2_PROPONER_TERNA_COMITE`). También puede evaluar Informes Parciales en Etapa 4 (`E4_EVALUAR_INFORME_PARCIAL`). |
| **7** | **Decanato** | `DecanatoDashboard` + `ModalFirmaResolucionDecanal` | Emite y firma con **PIN + Hash SHA-256 + QR** las 4 Resoluciones Decanales oficiales de Titulación (**RD Asesor** en E1, **RD Jurados** en E2, **RD Aprobación Proyecto** en E3 tras `>=2/3` votos aprobados, y **RD Sustentación** en E5), la **RD de FINFO** (Pasos 4–5), y firma el sello Anexo 9 de **Escuela Profesional / Laboratorios** (`escuela_laboratorio`). |
| **8** | **Biblioteca Central** | `BibliotecaDashboard` | Recibe en Etapa 7 los expedientes sustentados y aprobados, cataloga la tesis en **ALICIA CONCYTEC / RENATI SUNEDU**, asigna Handle y emite la **Constancia de Repositorio** (`E7_PUBLICAR_REPOSITORIO_BIBLIOTECA`), además de firmar su sello Anexo 9 (`biblioteca_central`). |
| **9** | **OPP** *(FINFO)* | `LogisticaDashboard` (`ProcesoFinfoView` + `Bandeja Pendientes` filtrada) | Evalúa disponibilidad presupuestal en **CEPLAN / POI** y aprueba o deniega la Certificación de Crédito Presupuestario (**CCP**, Paso 3 de FINFO), requisito obligatorio antes de la RD Decanal FINFO. También puede firmar `contabilidad_subvenciones` en Anexo 9. No accede a vistas exclusivas de Titulación fuera de su ámbito. |
| **10** | **DGA** *(FINFO)* | `LogisticaDashboard` | Recibe notificación de RD FINFO (Paso 5), participa en la gestión administrativa/logística de compras y ordenamiento (Paso 8) y firma su sello Anexo 9 (`abastecimiento_patrimonio`). |
| **11** | **Oficina de Abastecimiento** *(FINFO)* | `LogisticaDashboard` | Recibe los TDR elaborados por la Unidad de Investigación (Paso 7), realiza estudio de mercado y emite la **Orden de Compra / Orden de Servicio** (Paso 8 de FINFO), además de firmar el sello Anexo 9 **Control Patrimonial** (`abastecimiento_patrimonio`). |
| **12** | **Contabilidad / Tesorería** *(FINFO)* | `LogisticaDashboard` | Ejecuta el **Paso 10 de FINFO** procesando las fases del **SIAF-SP** (`Compromiso -> Devengado -> Girado -> Pagado`, bloqueado en Devengado/Pagado hasta existir Conformidad Técnica de UI), valida tasas **TUPA** en Etapa 5 (`E5_VALIDAR_TASAS_TUPA`) y firma los sellos Anexo 9 de **Tesorería TUPA** (`tesoreria_tupa`) y **Liquidación Subvenciones / FINFO** (`contabilidad_subvenciones`). |

> **Nota sobre Trámites Especiales y Proyectos Docentes:** En [Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx), los roles académicos/administrativos también acceden a módulos transversales como **Proyectos Docentes** (`proyectos_investigacion_docente`), **Trámites Especiales** (`tramites_especiales_undc`), **Reportes SUNEDU/VRI** y **Matriz de Auditoría** (`bitacora_auditoria_oti`), mientras que los 4 roles estrictamente logísticos (`ROLES_SOLO_LOGISTICA`) operan únicamente su bandeja FINFO, Trámite STD y sellos Anexo 9 asignados.

---

## 3. Paso a Paso del Expediente (Etapas 1 a 7) y Proceso 2 FINFO en Paralelo

### 3.1 Proceso 1: Titulación (Etapas 1 a 7)

1. **Etapa 1 — Inicio, Tema y Designación de Asesor:**
   - **Tesista** crea expediente y registra Formato A1; el sistema valida el título con el BOT anti-duplicidad y el cupo del asesor (`<= 3`). Al enviarlo, pasa a STD.
   - **Mesa de Partes (STD)** deriva el expediente a la Unidad de Investigación (`E1_DERIVAR_STD`).
   - **Unidad de Investigación** emite el Informe Técnico de Designación de Asesor (`E1_INFORME_TECNICO_ASESOR`).
   - **Decanato** firma digitalmente la **RD de Designación de Asesor** (`E1_EMITIR_RD_ASESOR`).
   - **Unidad de Investigación** notifica la RD y habilita el pase oficial a **Etapa 2** (`E1_NOTIFICAR_PASE_ETAPA2`).
2. **Etapa 2 — Proyecto de Tesis, Similitud y Terna de Jurados:**
   - **Tesista** sube el borrador PDF del Proyecto (`E2_SUBIR_PROYECTO`).
   - **Asesor / Coasesor** otorga V°B° al Proyecto (`E2_VBO_ASESOR`).
   - **Unidad de Investigación** verifica el reporte de similitud según modalidad (`E2_VALIDAR_SIMILITUD_UI`).
   - **Tesista / STD** ingresa solicitud de Jurado y la UI deriva al Comité (`E2_SOLICITAR_JURADO_STD`, `E2_DERIVAR_COMITE`).
   - **Comité de Investigación** redacta Acta proponiendo terna de Jurados (`E2_PROPONER_TERNA_COMITE`).
   - **Decanato** firma la **RD de Jurados Evaluadores** (`E2_EMITIR_RD_JURADOS`).
   - **Unidad de Investigación** notifica al Jurado y habilita **Etapa 3** (`E2_NOTIFICAR_PASE_ETAPA3`).
3. **Etapa 3 — Evaluación y Aprobación del Proyecto:**
   - **Jurado Evaluador** (Presidente, Secretario y Vocal) emite dictámenes individuales (`E3_EMITIR_DICTAMEN_JURADO`). Si hay observaciones, se abre subsanación al **Tesista** (`E3_SUBSANAR_PROYECTO`).
   - Cuando los 3 miembros votaron, `>= 2/3` están `APROBADO`, `0` están `OBSERVADO` y la similitud no excede `20%`, **Decanato** firma la **RD de Aprobación de Proyecto** (`E3_EMITIR_RD_APROBACION_PROYECTO`).
   - **Unidad de Investigación** asienta la aprobación y habilita **Etapa 4** (`E3_PASAR_ETAPA4`).
4. **Etapa 4 — Ejecución e Informes Parciales (90 / 180 / 270 días):**
   - El sistema exige orden secuencial estricto: **Tesista** sube **Informe Parcial 1 (90d)** -> **Asesor / Comité** lo aprueba -> recién se desbloquea el **Informe 2 (180d)** -> tras aprobarse el 2, se desbloquea el **Informe 3 (270d)**.
   - Solo cuando los **3 informes** figuran `APROBADO`, la **Unidad de Investigación** habilita **Etapa 5** (`E4_DESBLOQUEAR_ETAPA5`).
5. **Etapa 5 — Informe Final, Similitud Anexo 2, Aptitud, TUPA y Programación:**
   - **Tesista** carga Informe Final + Declaración Jurada IA (`E5_SUBIR_INFORME_FINAL`); **Asesor** da V°B° final (`E5_VBO_ASESOR_INFORME_FINAL`).
   - **Unidad de Investigación** emite la **Constancia de Similitud Anexo 2** (`E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2`).
   - **Jurado Evaluador** dicta `APTO` o `NO_APTO` (`E5_DICTAMINAR_APTITUD_JURADO`). Si es `NO_APTO`, el **Tesista** subsana (`E5_SUBSANAR_INFORME_FINAL`).
   - Con dictamen `APTO`, se registra el voucher de tasas **TUPA** validado contra duplicados (`POST /api/tupa/validate` + `E5_VALIDAR_TASAS_TUPA`).
   - **Decanato** programa lugar/fecha/hora y firma la **RD de Sustentación Pública** (`E5_EMITIR_RD_SUSTENTACION`); la **UI** notifica cédulas (y aparece en la Cartelera Pública de Sustentaciones 72h) pasando a **Etapa 6**.
6. **Etapa 6 — Sustentación Pública:**
   - **Jurado Evaluador** registra calificación y emite **Acta de Sustentación** (`E6_CALIFICAR_SUSTENTACION`).
   - Tras existir Acta, el **Jurado** firma la **Hoja de Conformidad** post-sustentación (`E6_FIRMAR_HOJA_CONFORMIDAD`).
   - **Unidad de Investigación** pasa el expediente a **Etapa 7** (`E6_PASAR_ETAPA7`).
7. **Etapa 7 — Repositorio Institucional, Anexo 9 y Cierre:**
   - **Tesista / UI** solicitan y derivan la tesis a **Biblioteca Central** (`E7_SOLICITAR_INCLUSION_REPOSITORIO`, `E7_DERIVAR_BIBLIOTECA`).
   - **Biblioteca Central** cataloga en ALICIA/RENATI y emite **Constancia de Repositorio** (`E7_PUBLICAR_REPOSITORIO_BIBLIOTECA`).
   - Las **6 dependencias UNDC** firman de forma aislada sus sellos del **Anexo 9 (No Adeudo)**.
   - Con Constancia de Repositorio + 6/6 sellos Anexo 9, la **Unidad de Investigación** emite la **Constancia de Entrega Final (CEIF)** cerrando el expediente (`E7_EMITIR_CONSTANCIA_FINAL`).

### 3.2 Proceso 2: Ferias FINFO y Logística (Paralelo, Pasos 1 a 10)

Funciona en colección/tabla propia (`ferias_finfo_logistica`) con máquina de turnos independiente (`obtenerEstadoTurnoFinfo` en [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts) y `validarTransicionEnPostgres` en [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts)):
- **Pasos 1–2 (`Unidad de Investigación`):** Elabora Plan de Trabajo FINFO y lo deriva vía STD a Decanato y OPP.
- **Paso 3 (`OPP`):** Evalúa disponibilidad CEPLAN / POI y aprueba Certificación Presupuestal (**CCP**).
- **Pasos 4–5 (`Decanato`):** **Candado:** no puede avanzar al Paso 4 si `presupuesto_ceplan_opp.estado !== 'APROBADO'`. Firma RD FINFO y notifica a UI y DGA.
- **Pasos 6–7 (`Unidad de Investigación`):** Formula Términos de Referencia (**TDR**) vinculados al POI y los remite a Abastecimiento / DGA.
- **Paso 8 (`Oficina de Abastecimiento / DGA`):** Realiza estudio de mercado y emite Orden de Compra / Servicio.
- **Paso 9 (`Unidad de Investigación`):** Inspecciona bienes/servicios entregados y emite Informe de Conformidad Técnica.
- **Paso 10 (`Contabilidad / Tesorería`):** Procesa fases SIAF (`Compromiso`, `Devengado`, `Girado`, `Pagado`). **Candado SIAF:** el backend bloquea pasar a `DEVENGADO`, `GIRADO` o `PAGADO` si `conformidad_unidad.emitida` no es verdadera.

---

## 4. Motores de Validación Normativa y Candados Técnicos

### 4.1 BOT Anti-Duplicidad y Exclusiones Normativas (`src/utils/similitud.ts`)
- La función `calcularSimilitudPropuesta` aplica primero `aplicarExclusionesNormativasRCO503`, la cual excluye automáticamente:
  1. Secciones de `Referencias Bibliográficas` / `Bibliografía`.
  2. Texto citado entre comillas (`"..."`, `“...”`, `«...»`).
  3. Fragmentos aislados de `<= 10` palabras consecutivas (cuando hay más de un fragmento).
- Luego normaliza el texto, elimina stopwords en español (`STOPWORDS_ES`) y compara contra `repositorio_tesis_historicas`:
  - **Coincidencia exacta:** devuelve `98.5%` de similitud y `estado = 'ALERTA_SIMILITUD'` (`esDuplicado = true`).
  - **Coincidencia léxica y keywords:** combina Jaccard (`70%`) + coincidencia de palabras clave (`30%`), más regla heurística específica (`68%` para términos combinados como `"plagas"` + `"uvas"`).
  - Si `maxSimilarity >= 50` -> `ALERTA_SIMILITUD` (`esDuplicado = true`). Si `> 20` -> `EN_REVISION`. Si `<= 20` -> `APROBADO_SIN_DUPLICIDAD`.
- **Candado real:** Mientras `validacion_bot_duplicidad.estado` sea `'ALERTA_SIMILITUD'` o `'OBSERVADO_DUPLICIDAD'`, la acción `E1_ENVIAR_SOLICITUD_STD` queda bloqueada.

### 4.2 Tope de Asesorías Simultáneas (`<= 3`) e Incompatibilidad de Jurado
- **Art. 7 RCU N° 068-2026-UNDC (`validarCupoAsesorUNDC` en [db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L4744-L4778)):** Define `MAX_ASESORIAS = 3` consultando `asesorias_activas` en `CATALOGO_DOCENTES_UNDC`. Si el docente tiene `> 3` asesorías activas, el sistema bloquea la asignación salvo que la **Unidad de Investigación** active expresamente la **Excepción Justificada** (`excepcionAutorizada = true`).
- **Art. 42 RCU N° 068-2026 (`E2_PROPONER_TERNA_COMITE`):** Normaliza nombres (quitando títulos como `Dr.`, `Mg.`, `Ing.`) e impide que el `asesor_nombre` o `coasesor_nombre` integren la terna como Presidente, Secretario, Vocal o Accesitario.

### 4.3 Umbrales de Similitud (`RCO N° 503-2025`) y Declaración Jurada IA (`Ley N° 31814`)
- `getUmbralSimilitudPorModalidad(modalidad)` fija el máximo permitido según modalidad:
  - **Artículo Científico:** `15%`
  - **Tesis (Pregrado/Posgrado u otras por defecto):** `20%`
  - **Trabajo de Suficiencia Profesional (`TSP` / `Suficiencia`):** `30%`
- Si el porcentaje supera el umbral vigente, se bloquean `E2_VALIDAR_SIMILITUD_UI`, `E2_SOLICITAR_JURADO_STD`, `E2_PROPONER_TERNA_COMITE`, `E3_EMITIR_RD_APROBACION_PROYECTO` (tope estricto `20%`), `E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2` y `E5_DICTAMINAR_APTITUD_JURADO`.
- En Etapa 5 (`SubidaInformeFinalPanel.tsx`), el Tesista debe registrar su **Declaración Jurada de Uso Ético de Inteligencia Artificial (`Ley N° 31814`)** junto con el Informe Final antes de pasar a Constancia de Similitud Anexo 2.

### 4.4 Antifraude Voucher TUPA y Bitácora Forense OTI
- **Voucher único TUPA (`POST /api/tupa/validate` en [server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1813-L1840)):** Busca `numeroOperacion` en `sustentaciones_y_cierre` excluyendo el `expedienteId` actual; si ya fue utilizado en otro expediente, responde **HTTP `409 Conflict`** indicando el `expedienteConflicto`.
- **Doble candado y Bitácora OTI (`PATCH /api/sync/:collection/:id` y `POST /api/sync/:collection`):** Cada mutación pasa por `validarTransicionEnPostgres` en PostgreSQL; si el rol o las precondiciones fallan, ejecuta `ROLLBACK` y retorna **HTTP `403 Forbidden`** con el `rolEsperado`. Si procede, realiza `COMMIT` e inserta traza con sello SHA-256 en `bitacora_auditoria_oti`.

---

## 5. Firma Digital Decanal (PIN + SHA-256 + QR) y Verificación Pública

El módulo de **Decanato** ([DecanatoDashboard.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DecanatoDashboard.tsx) y [ModalFirmaResolucionDecanal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/ModalFirmaResolucionDecanal.tsx)) controla la emisión formal de resoluciones:
1. El Decano selecciona un expediente con precondición cumplida (p. ej. Informe Técnico en E1, Acta Comité en E2, `>=2/3` votos en E3, Dictamen `APTO` + TUPA en E5, o CCP aprobado en FINFO).
2. Se abre el modal con la vista previa oficial de la Resolución Decanal y solicita un **PIN de confirmación** (mínimo 4 caracteres; clave demo `undc2026`).
3. Al confirmar, `generarHashDeterministaRD` genera un identificador criptográfico con formato `SHA256:...` y un código `QR-UNDC-...`.
4. El documento firmado se registra en el expediente y en la tabla PostgreSQL **`resoluciones_firmadas_decanato`**.
5. Cualquier ciudadano, autoridad o empleador puede ir al portal público (`LoginView.tsx` -> **"Verificar Documento (QR/Hash)"**) que consulta `GET /api/verificar-documento/:codigo` en el backend ([server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1701-L1810)) buscando en `resoluciones_firmadas_decanato`, `expedientes_titulacion` y `bitacora_auditoria_oti`, devolviendo tipo, titular, fecha de emisión, firmante y sello SHA-256 sin exponer datos privados.

---

## 6. Cierre Definitivo: 6 Firmas Aisladas del Anexo 9, ALICIA/RENATI y CEIF

El cierre de la Etapa 7 bajo el **Reglamento de Grados y Títulos (`RCU N° 068-2026-UNDC`)** exige dos hitos verificables en PostgreSQL antes de concluir el trámite:

1. **Publicación en Repositorio (`Biblioteca Central`):**
   - Biblioteca valida metadatos, cataloga la obra en **ALICIA (CONCYTEC) / RENATI (SUNEDU)** y emite la **Constancia de Repositorio** (`constancia_repositorio_data` / `constancia_repositorio_url`).
2. **Semáforo Digital de 6 Firmas Aisladas — Anexo 9 (Constancia de No Adeudo):**
   - Definido en `ANEXO9_DEPENDENCIA_ROLES` ([db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L203-L210)) y validado tanto en Frontend como en PostgreSQL (`E7_FIRMAR_ANEXO9_DEPENDENCIA`). **Ningún rol puede firmar el sello de otra oficina:**
     1. `oti_reniec` — **OTI Validación Identidad RENIEC y Cuenta Institucional** -> Solo `Unidad de Investigación` o `Mesa de Partes (STD)`.
     2. `escuela_laboratorio` — **Escuela Profesional / Laboratorios** -> Solo `Decanato`.
     3. `biblioteca_central` — **Biblioteca Central (Material Bibliográfico)** -> Solo `Biblioteca Central`.
     4. `abastecimiento_patrimonio` — **Control Patrimonial** -> Solo `Oficina de Abastecimiento`, `DGA` o `OPP / DGA / Logística`.
     5. `tesoreria_tupa` — **Derechos y Tasas TUPA** -> Solo `Contabilidad / Tesorería` o `OPP / DGA / Logística`.
     6. `contabilidad_subvenciones` — **Liquidación Subvenciones / FINFO** -> Solo `Contabilidad / Tesorería`, `OPP` o `OPP / DGA / Logística`.
3. **Emisión de Constancia de Entrega Final (`CEIF`):**
   - Únicamente cuando existe la **Constancia de Repositorio ALICIA/RENATI** **y** los **6 de 6 sellos** del Anexo 9 están validados, la **Unidad de Investigación** desbloquea `E7_EMITIR_CONSTANCIA_FINAL`, emite la constancia **`CEIF`** (ej. `CEIF-2026-01289` con `QR-UNDC-CEIF-2026-...` en [ConstanciaEntregaFinalPanel.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa7/ConstanciaEntregaFinalPanel.tsx)) y marca el expediente como **`CONCLUIDO`**.
