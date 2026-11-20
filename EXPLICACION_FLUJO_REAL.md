# Explicación Exhaustiva del Flujo Real y Arquitectura — INGENIA UNDC / GEDIPI

**Universidad Nacional de Cañete (UNDC) — Facultad de Ingeniería / Vicerrectorado de Investigación**  
*Documento técnico-ejecutivo basado íntegramente en la auditoría del código fuente actual (`src/`, `backend/`, PostgreSQL `ingenia_undc`).*

---

## 1. Mapa Mental y Diagramas Visuales del Flujo Real

### 1.1 Arquitectura de Entrada, Roles y Persistencia Dual (`Frontend ↔ Express ↔ PostgreSQL`)

```mermaid
flowchart TD
    A["Portal Público GEDIPI (LoginView.tsx)<br/>• Radar de Pertinencia • Buscador<br/>• Verificar QR/Hash • Defensas 72h • 6 Manuales"] --> B{"Botón INICIAR SESIÓN"}
    B -->|"Credenciales (POST /api/auth/login)<br/>o Selector Rápido (12 Roles)"| C{"¿debe_cambiar_clave?"}
    C -->|"Sí (Primer Acceso)"| D["Cambio Obligatorio de Clave<br/>(cambiarPasswordPrimerAcceso)"]
    C -->|"No"| E["Sesión Activa en App.tsx"]
    D --> E

    E --> R1["Estudiante (Tesista)<br/>Sidebar blanco: 5 opciones<br/>(EstudianteGedipiPortal)"]
    E --> R2["Docente Asesor / Jurado<br/>Sidebar blanco: 7 opciones<br/>(DocenteGedipiPortal)"]
    E --> R3["Roles Administrativos y FINFO<br/>(STD, UI, Comité, Decanato, Biblioteca,<br/>OPP, DGA, Abastecimiento, Tesorería)<br/>Bandeja: AdminBandejaPendientes"]

    R1 --> DB["Motor Central Frontend (src/services/db.ts)<br/>• validarPermisoYPrecondicion()<br/>• validarPermisoFinfo()<br/>• obtenerEstadoTurnoExpediente()"]
    R2 --> DB
    R3 --> DB

    DB -->|"Escribe estado local +<br/>dispara dbService.notify()"| LS["localStorage + Cola Offline<br/>(gedipi_sync_outbox)"]
    DB -->|"PATCH /api/sync/:collection/:id<br/>o POST /api/sync/:collection"| API["Backend Express (backend/src/server.ts)<br/>• verifyMutationAuthMiddleware (JWT HMAC)<br/>• validarTransicionEnPostgres() -> HTTP 403 si hay bypass"]
    API --> PG[("PostgreSQL 17.11<br/>BD: ingenia_undc (16 tablas)")]
```

---

### 1.2 Flujo End-to-End de Titulación (Etapas 1 a 7) con "Candados de Dependencia" y Flujo Paralelo FINFO

```mermaid
flowchart TD
    %% PROCESO 1: TITULACION
    subgraph P1["PROCESO 1: GESTIÓN DE TITULACIÓN (RCU N° 068-2026 & RCO N° 503-2025)"]
        E1_1["Tesista: Inicia Proyecto<br/>(Pregrado/Posgrado, BOT Duplicidad,<br/>Asesor <=3 Art.7, Formato N° 01)"]
        E1_2["Tesista: Envía Solicitud + Formato 01<br/>Candado: BOT sin alerta de duplicidad"]
        E1_3["Mesa de Partes (STD): Deriva Expediente<br/>[E1_DERIVAR_STD]<br/>Candado: Formato 01/FUT ingresado"]
        E1_4["Unidad de Investigación: Emite Informe Técnico<br/>[E1_INFORME_TECNICO_ASESOR]<br/>Candado: Derivado por STD"]
        E1_5["Decanato: Firma Digital RD Asesor (PIN + Hash)<br/>[E1_EMITIR_RD_ASESOR]<br/>Candado: Informe Técnico UI favorable"]
        E1_6["Unidad de Investigación: Notifica y Pasa a Etapa 2<br/>[E1_NOTIFICAR_PASE_ETAPA2]<br/>Candado: RD Asesor emitida"]

        E1_1 --> E1_2 --> E1_3 --> E1_4 --> E1_5 --> E1_6

        E2_1["Tesista: Sube Anteproyecto PDF<br/>[E2_SUBIR_PROYECTO]<br/>Candado: RD Asesor / Etapa 2"]
        E2_2["Docente Asesor: Da V°B° al Proyecto<br/>[E2_VBO_ASESOR]<br/>Candado: Anteproyecto PDF cargado"]
        E2_3["Unidad de Investigación: Valida Similitud <= 20%<br/>[E2_VALIDAR_SIMILITUD_UI]<br/>Candado: V°B° Asesor + umbral RCO 503"]
        E2_4["Comité de Investigación: Propone Terna Jurados<br/>[E2_PROPONER_TERNA_COMITE]<br/>Candado: V°B° Asesor + Art.42 (Asesor excluido)"]
        E2_5["Decanato: Firma Digital RD Jurados<br/>[E2_EMITIR_RD_JURADOS]<br/>Candado: Acta de Terna del Comité"]
        E2_6["Unidad de Investigación: Notifica Jurados -> Etapa 3<br/>[E2_NOTIFICAR_PASE_ETAPA3]<br/>Candado: RD Jurados emitida"]

        E1_6 --> E2_1 --> E2_2 --> E2_3 --> E2_4 --> E2_5 --> E2_6

        E3_1["Jurado Evaluador (3 Pregrado / 5 Posgrado):<br/>Emite Dictamen Individual [E3_EMITIR_DICTAMEN_JURADO]<br/>(Art.25: Inhibición 5d / SLA 15d)"]
        E3_2{"¿Observado?"}
        E3_3["Tesista: Absuelve Observaciones<br/>[E3_SUBSANAR_PROYECTO]"]
        E3_4["Decanato: Firma RD Aprobación de Proyecto<br/>[E3_EMITIR_RD_APROBACION_PROYECTO]<br/>Candado: 3 votos, >=2/3 APROBADO, 0 observados, sim<=20%"]
        E3_5["Unidad de Investigación: Pasa a Etapa 4<br/>[E3_PASAR_ETAPA4]<br/>Candado: RD Aprobación de Proyecto"]

        E2_6 --> E3_1 --> E3_2
        E3_2 -->|"Sí"| E3_3 --> E3_1
        E3_2 -->|"No (Conformidad)"| E3_4 --> E3_5

        E4_1["Tesista: Informe Parcial 1 (90d) -> Asesor Aprueba"]
        E4_2["Tesista: Informe Parcial 2 (180d)<br/>Candado: Inf.1 APROBADO -> Asesor Aprueba"]
        E4_3["Tesista: Informe Parcial 3 (270d)<br/>Candado: Inf.2 APROBADO -> Asesor Aprueba"]
        E4_4["Unidad de Investigación: Desbloquea Etapa 5<br/>[E4_DESBLOQUEAR_ETAPA5]<br/>Candado: 3 de 3 Informes Parciales APROBADOS"]

        E3_5 --> E4_1 --> E4_2 --> E4_3 --> E4_4

        E5_1["Asesor: V°B° Informe Final + Tesista: Sube Informe Final + IA<br/>[E5_VBO_ASESOR_INFORME_FINAL -> E5_SUBIR_INFORME_FINAL]"]
        E5_2["Unidad de Investigación: Constancia Similitud Anexo 2<br/>[E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2]<br/>Candado: <=15% Art. / <=20% Tesis / <=30% TSP"]
        E5_3["Jurado Evaluador: Dictamen de Aptitud APTO<br/>[E5_DICTAMINAR_APTITUD_JURADO]"]
        E5_4["Tesista / STD / Tesorería: Voucher TUPA Único<br/>[E5_VALIDAR_TASAS_TUPA]<br/>Candado: Aptitud APTO + antifraude voucher único"]
        E5_5["Decanato: Firma RD Sustentación + UI Cita -> Etapa 6<br/>[E5_EMITIR_RD_SUSTENTACION -> E5_NOTIFICAR_PASE_ETAPA6]"]

        E4_4 --> E5_1 --> E5_2 --> E5_3 --> E5_4 --> E5_5

        E6_1["Jurado Evaluador: Califica Sustentación (Acta)<br/>[E6_CALIFICAR_SUSTENTACION]<br/>Candado: RD Sustentación + Etapa 6"]
        E6_2["Jurado Evaluador: Firma Hoja de Conformidad<br/>[E6_FIRMAR_HOJA_CONFORMIDAD]"]
        E6_3["Unidad de Investigación: Pasa a Etapa 7<br/>[E6_PASAR_ETAPA7]"]

        E5_5 --> E6_1 --> E6_2 --> E6_3

        E7_1["Tesista: Autorización Repositorio + UI Deriva<br/>[E7_SOLICITAR_INCLUSION_REPOSITORIO -> E7_DERIVAR_BIBLIOTECA]"]
        E7_2["Biblioteca Central: Publica ALICIA/RENATI (DOI/Handle)<br/>[E7_PUBLICAR_REPOSITORIO_BIBLIOTECA]"]
        E7_3["6 Dependencias UNDC: Sellos Anexo 9<br/>[E7_FIRMAR_ANEXO9_DEPENDENCIA]<br/>(Cada rol solo firma su propia oficina)"]
        E7_4["Unidad de Investigación: Emite Constancia Final CEIF -> CONCLUIDO<br/>[E7_EMITIR_CONSTANCIA_FINAL]<br/>Candado: Constancia Repositorio + 6/6 Sellos Anexo 9"]

        E6_3 --> E7_1 --> E7_2 --> E7_4
        E6_3 --> E7_3 --> E7_4
    end

    %% PROCESO 2: FERIAS FINFO
    subgraph P2["PROCESO 2: FERIAS FINFO & LOGÍSTICA (CEPLAN/POI & SIAF-SP)"]
        F1["UI: Elabora Plan FINFO y Deriva a Decanato/OPP (Pasos 1-2)"]
        F2["OPP: Evalúa Techo Presupuestal CEPLAN/POI y Emite CCP (Paso 3)"]
        F3["Decanato: Firma RD Plan FINFO y Notifica DGA (Pasos 4-5)<br/>Candado: Presupuesto OPP APROBADO"]
        F4["UI: Elabora TDR y Remite a DGA/Abastecimiento (Pasos 6-7)<br/>Candado: RD FINFO emitida"]
        F5["Abastecimiento/DGA: Emite Orden de Servicio OCS (Paso 8)<br/>Candado: TDR validado"]
        F6["UI: Emite Conformidad Técnica (Paso 9)<br/>Candado: OCS emitida"]
        F7["Contabilidad/Tesorería: SIAF Compromiso -> Devengado -> Girado CUT -> Pagado CCI (Paso 10)"]

        F1 --> F2 --> F3 --> F4 --> F5 --> F6 --> F7
    end
```

---

## 2. Explicación Paso a Paso en Lenguaje Sencillo (Manual Ejecutivo de 5 Minutos)

### 2.1 ¿Qué hace un Estudiante (Tesista) cuando entra por primera vez y cómo avanza su trámite?
1. **Ingreso y Primer Acceso:** En la portada pública GEDIPI ([LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx)), si aún no tiene cuenta, puede consultar el **Radar de Pertinencia** (banco de problemas prioritarios publicados por la Unidad de Investigación), revisar los **6 Manuales Oficiales** o usar **"Solicitar Cuenta"** ([SolicitudUsuarioGedipiModal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa1/SolicitudUsuarioGedipiModal.tsx)). Cuando la Unidad aprueba su solicitud y entra por primera vez con clave temporal, el sistema detecta `debe_cambiar_clave = true` y le obliga a fijar su contraseña personal antes de abrir su panel.
2. **Navegación simplificada (5 opciones del Manual 001):** Una vez dentro ([Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx) y [EstudianteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx)), el estudiante ya no ve cuadros técnicos confusos, sino únicamente:
   - **`MIS PROYECTOS`**: tabla con filtro `SOLO LOS ACTIVOS / TODOS LOS PROYECTOS` y botón `SEGUIMIENTO / VER`, que despliega las 6 barras azules oficiales (`DETALLES DEL PROYECTO`, `DATOS DEL TRÁMITE`, `AUTORES`, `ASESOR`, `CO ASESOR`, `FASES DEL PROYECTO`) y el detalle de las 9 fases.
   - **`INICIAR UN NUEVO PROYECTO`**: asistente paso a paso (`PREGRADO / POSTGRADO` → submodalidad → `DATOS PRINCIPALES` con revisión automática anti-duplicidad del **BOT GEDIPI** → `ADVERTENCIA / INFORMACIÓN` → `AUTORES`, `ASESOR` respetando el tope del Art. 7 de máximo 3 asesorías activas y `CO ASESOR` → `REGISTRO COMPLETADO` con botón **`GENERAR FORMATO N° 01 (PDF)`**).
   - **`PRESENTAR PROYECTO`**, **`PRESENTAR INFORME PARCIAL`** y **`PRESENTAR INFORME FINAL`**: bandejas con contadores dinámicos (`1` cuando el paso está habilitado por el candado normativo, `0` cuando falta una aprobación previa de otra oficina).
3. **¿Cómo avanza su trámite?** Cada vez que el estudiante carga un archivo (Formato 01 en Etapa 1, Anteproyecto en Etapa 2, Informes Parciales de 90/180/270 días en Etapa 4, Informe Final en Etapa 5 o Autorización de Repositorio en Etapa 7), no puede saltarse al siguiente paso hasta que el área responsable (STD, Asesor, Unidad de Investigación, Comité, Jurados, Decanato o Biblioteca) ejecute su aprobación. Mientras espera, el sistema le muestra el banner **`EN ESPERA DE APROBACIÓN`** indicando exactamente qué oficina tiene el turno actual (`obtenerEstadoTurnoExpediente`).

---

### 2.2 ¿En qué momento intervienen Mesa de Partes, Unidad de Investigación, Asesor, Comité y Jurados?
Cada actor tiene candados estrictos en `validarPermisoYPrecondicion` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts)) y un espejo de validación en el backend ([backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts)) que devuelve HTTP `403` si se intenta saltar un paso:
- **Mesa de Partes (STD):** Es la puerta documentaria. En Etapa 1 recibe y deriva el Formato 01/FUT hacia la Unidad de Investigación (`E1_DERIVAR_STD`); en Etapa 5 valida el voucher único de tasas TUPA (`E5_VALIDAR_TASAS_TUPA`, bloqueando vouchers repetidos en otros expedientes).
- **Unidad de Investigación (Dirección UI):** Actúa como motor orquestador entre etapas:
  1. Emite el **Informe Técnico de Designación de Asesor** (`E1_INFORME_TECNICO_ASESOR`) evaluando línea y carga docente.
  2. Tras la firma del Decano, notifica y habilita Etapa 2 (`E1_NOTIFICAR_PASE_ETAPA2`).
  3. Valida la similitud del anteproyecto en Etapa 2 (`E2_VALIDAR_SIMILITUD_UI`) y deriva al Comité (`E2_DERIVAR_COMITE`).
  4. Recibe la RD de Jurados y formaliza el pase a Etapa 3 (`E2_NOTIFICAR_PASE_ETAPA3`).
  5. Tras la RD de Aprobación de Proyecto, habilita Etapa 4 (`E3_PASAR_ETAPA4`); cuando los 3 informes parciales están aprobados, desbloquea Etapa 5 (`E4_DESBLOQUEAR_ETAPA5`).
  6. En Etapa 5 emite la **Constancia de Similitud Anexo 2** (`E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2`), cita a sustentación para pasar a Etapa 6 (`E5_NOTIFICAR_PASE_ETAPA6`), tras la Hoja de Conformidad pasa a Etapa 7 (`E6_PASAR_ETAPA7`), deriva a Biblioteca (`E7_DERIVAR_BIBLIOTECA`) y finalmente emite la **Constancia de Entrega de Informe Final (`CEIF`)** (`E7_EMITIR_CONSTANCIA_FINAL`).
- **Docente Asesor / Coasesor** ([DocenteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx)): Interviene en tres momentos obligatorios mediante la pregunta oficial del manual (`¿REALIZÓ CORRECTAMENTE EL ALUMNO SU ANTEPROYECTO / INFORME?` → `Sí -> DAR EL VISTO BUENO AL PROYECTO` o `No -> Registrar observación`):
  1. En **Etapa 2** otorga el **V°B° al Anteproyecto** (`E2_VBO_ASESOR`).
  2. En **Etapa 4** evalúa secuencialmente los **3 Informes Parciales (90, 180 y 270 días)** (`E4_EVALUAR_INFORME_PARCIAL`); el Tesista no puede entregar el Informe 2 sin aprobación del 1, ni el 3 sin aprobación del 2.
  3. En **Etapa 5** otorga el **V°B° al Informe Final** (`E5_VBO_ASESOR_INFORME_FINAL`).
- **Comité de Investigación:** Interviene en **Etapa 2** tras el V°B° del Asesor para proponer la **Terna de Jurados Evaluadores** (`E2_PROPONER_TERNA_COMITE`: 3 titulares + 1 accesitario en Pregrado; 5 titulares + 2 accesitarios en Posgrado), bloqueando automáticamente al Asesor o Coasesor del expediente (`Art. 42 RCU N° 068-2026`). También evalúa los informes trimestrales de proyectos docentes propios.
- **Jurados Evaluadores:** Intervienen en **Etapa 3** emitiendo dictámenes individuales (`APROBADO`, `OBSERVADO`, `DESAPROBADO`) dentro del plazo SLA de 15 días hábiles (con opción de inhibición en los primeros 5 días hábiles que promueve automáticamente al Accesitario 1, y detección automática de aprobación tácita/demérito al día 15 según `Art. 25 RCU N° 068-2026`); en **Etapa 5** emiten el **Dictamen de Aptitud** (`APTO` / `NO_APTO`) fijando propuesta de fecha; y en **Etapa 6** califican la sustentación pública (acta vigesimal) y suscriben la **Hoja de Conformidad** (`E6_FIRMAR_HOJA_CONFORMIDAD`).

---

### 2.3 ¿Cómo hace el Decano para firmar digitalmente con PIN y SHA-256?
1. En [DecanatoDashboard.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DecanatoDashboard.tsx) y su bandeja [AdminBandejaPendientes.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/AdminBandejaPendientes.tsx), Decanato tiene **5 Resoluciones Decanales (RD)**:
   - `paso-d1`: RD de Designación de Asesor (*requiere Informe Técnico de UI*).
   - `paso-d2`: RD de Oficialización de Jurados (*requiere Acta de Terna del Comité*).
   - `paso-d3`: RD de Aprobación de Proyecto (*requiere voto de los 3 jurados, mínimo 2/3 `APROBADO`, 0 observaciones pendientes y similitud <= 20%*).
   - `paso-d4`: RD de Autorización y Fecha de Sustentación (*requiere Dictamen `APTO` + voucher TUPA validado*).
   - `paso-d5`: RD de Aprobación del Plan Anual FINFO (*requiere Certificación Presupuestal CEPLAN/POI `APROBADO` por OPP*).
2. Al hacer clic en **`Firmar Resolución Decanal`**, `handleAbrirModalFirma` vuelve a verificar la precondición normativa y abre [ModalFirmaResolucionDecanal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/ModalFirmaResolucionDecanal.tsx) con la hoja membretada oficial.
3. El Decano ingresa su **PIN de certificado digital** (mínimo 4 caracteres; valor precargado de prueba institucional: `undc2026`).
4. Al confirmar (`handleConfirmarFirmaDigital`):
   - Se genera la huella digital determinista `generarHashDeterministaRD` con formato `SHA256:...` y el código QR `QR-UNDC-<RESOLUCIÓN>-2026`.
   - **Primero** ejecuta la mutación de negocio en `dbService` (`emitirResolucionAsesor`, `emitirResolucionJuradosDecanato`, `emitirResolucionAprobacionProyecto`, `emitirResolucionSustentacionDecanato` o `emitirResolucionAprobacionFinfo`).
   - **Luego** persiste el registro oficial en `resoluciones_firmadas_decanato` (en `localStorage` y PostgreSQL `ingenia_undc`), incrementando en tiempo real el contador de documentos oficiales y habilitando la verificación pública en `GET /api/verificar-documento/:codigo`.

---

### 2.4 ¿Cómo se valida la similitud y el uso de Inteligencia Artificial (`RCO N° 503-2025` y `Ley N° 31814`)?
1. **Umbrales diferenciados por modalidad (`getUmbralSimilitudPorModalidad`):**
   - **Artículo en Revista Indexada (Scopus/WoS):** máximo **15%**.
   - **Tesis de Pregrado, Posgrado, Bachiller y Semillero:** máximo **20%**.
   - **Trabajo de Suficiencia Profesional (TSP):** máximo **30%** (validado por Biblioteca Central).
2. **Exclusiones normativas automáticas ([src/utils/similitud.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/utils/similitud.ts)):** La función `aplicarExclusionesNormativasRCO503` excluye antes del cálculo las citas textuales entrecomilladas (`"..."`, `«...»`, `“...”`), la sección completa de Referencias Bibliográficas y las coincidencias menores o iguales a `10` palabras consecutivas.
3. **Doble compuerta de verificación (Etapas 2 y 5):**
   - En **Etapa 1** el BOT GEDIPI frena títulos duplicados contra el repositorio histórico (`TESIS_REPOSITORIO_UNDC`).
   - En **Etapa 2** la Unidad de Investigación valida la similitud (`E2_VALIDAR_SIMILITUD_UI`) antes de la terna de jurados.
   - En **Etapa 5**, para habilitar el Dictamen de Aptitud, la Unidad de Investigación emite la **Constancia de Similitud Anexo 2** (`E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2`).
4. **Uso ético de IA y Gobernanza de Excedencias:** En las vistas de subida ([SubidaProyectoTesistaPanel.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa2/SubidaProyectoTesistaPanel.tsx) y [SubidaInformeFinalPanel.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa5/SubidaInformeFinalPanel.tsx)) se registra la **Declaración Jurada de Uso de IA** (`registrarDeclaracionUsoIA`: herramienta/modelo, prompts principales y sección aplicada). Si un documento excede el umbral o detecta IA no declarada, se registra en `excedencias_similitud_anexo1` para descargo y dictamen del Comité de Ética (`emitirDictamenComiteEtica`), junto con las autorizaciones digitales **Anexo 1 OTI** de acceso al software antiplagio.

---

### 2.5 ¿Cómo se cierran los trámites con las 6 firmas del Anexo 9 y el Repositorio ALICIA / RENATI?
1. **Inclusión y Depósito en Repositorio (Etapa 7):**
   - Una vez que el Jurado firma la **Hoja de Conformidad** en Etapa 6 y la Unidad formaliza el pase a Etapa 7, el Tesista remite la solicitud/autorización de inclusión en Repositorio Institucional (`ACCESO_ABIERTO` o `EMBARGO_TEMPORAL` de 6/12/24 meses con ORCID y resumen bilingüe).
   - La Unidad deriva a **Biblioteca Central** (`E7_DERIVAR_BIBLIOTECA`), quien valida metadatos Dublin Core, asigna identificador **Handle** (`https://repositorio.undc.edu.pe/handle/undc/...`) y **DOI**, y expide la **Constancia de Repositorio ALICIA/RENATI** (`E7_PUBLICAR_REPOSITORIO_BIBLIOTECA`).
2. **Semáforo Digital de 6 Firmas Institucionales — Anexo 9 (Constancia de No Adeudo):**
   - Definido en `ANEXO9_DEPENDENCIA_ROLES` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts)) y [ConstanciaEntregaFinalPanel.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/etapa7/ConstanciaEntregaFinalPanel.tsx). Cada dependencia **únicamente** puede firmar su propio sello digital:
     1. `oti_reniec`: **OTI — Identidad RENIEC y Cuenta Institucional** *(Unidad de Investigación / Mesa de Partes STD)*.
     2. `escuela_laboratorio`: **Escuela Profesional — Laboratorios de Cómputo y Redes** *(Decanato)*.
     3. `biblioteca_central`: **Biblioteca Central — Material Bibliográfico** *(Biblioteca Central)*.
     4. `abastecimiento_patrimonio`: **Abastecimiento — Control Patrimonial y Bienes** *(Oficina de Abastecimiento / DGA)*.
     5. `tesoreria_tupa`: **Tesorería — Derechos de Titulación y Tasas TUPA** *(Contabilidad / Tesorería)*.
     6. `contabilidad_subvenciones`: **Contabilidad — Liquidación de Subvenciones / FINFO** *(Contabilidad / Tesorería / OPP)*.
3. **Cierre Definitivo (`CEIF`):** Cuando existen la **Constancia de Repositorio** emitida por Biblioteca **y las 6/6 firmas del Anexo 9**, se desbloquea `E7_EMITIR_CONSTANCIA_FINAL` para la Unidad de Investigación, que emite la **Constancia de Entrega de Informe Final (`CEIF`)**, cambia el expediente a estado **`CONCLUIDO`** y lo deriva a Decanato/Secretaría General para la expedición del Diploma.

---

## 3. Auditoría de Concordancia con Manuales GEDIPI y Reglamentos UNDC

| Ámbito / Regla Normativa | Fuente / Norma UNDC | Estado Actual en Código | Evidencia / Detalle Técnico |
| :--- | :--- | :---: | :--- |
| **Portal Público GEDIPI (Bloques, Radar, Buscador, 6 Manuales)** | Manuales 001–006 GEDIPI | **100% Implementado** | [LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx) y [PublicPortalPanel.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/PublicPortalPanel.tsx); tabla `radar_pertinencia`. |
| **Interfaz Estudiante (5 opciones, Wizard, 9 fases, Observaciones 1/2/3)** | Manual 001 Estudiante | **100% Implementado** | [Sidebar.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/layout/Sidebar.tsx), [EstudianteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx) y [ExpedienteSeguimientoView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/gedipi/ExpedienteSeguimientoView.tsx). |
| **Interfaz Docente / Asesor / Jurado (7 opciones, Evaluación Sí/No)** | Manuales 002, 003 y 004 | **100% Implementado** | [DocenteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/DocenteGedipiPortal.tsx) + [InvestigacionDocenteView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/views/InvestigacionDocenteView.tsx). |
| **Bandejas Directas por Rol + Motor RBAC y Candados de Estado** | Manuales 003–006 y RCU 068-2026 | **100% Implementado** | `validarPermisoYPrecondicion` en `src/services/db.ts` + `validarTransicionEnPostgres` (HTTP 403) en `backend/src/server.ts` + [AdminBandejaPendientes.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/AdminBandejaPendientes.tsx). |
| **Límite de 3 Asesorías por Docente (con excepción UI)** | Art. 7 RCU N° 068-2026 | **100% Implementado** | Validado en `CATALOGO_DOCENTES_UNDC`, selector de asesor en wizard y `SolicitudAsesorSTDForm.tsx`. |
| **Incompatibilidad Asesor/Coasesor en Jurado** | Art. 42 RCU N° 068-2026 | **100% Implementado** | Bloqueo automático en `E2_PROPONER_TERNA_COMITE` y [AdminBandejaPendientes.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/AdminBandejaPendientes.tsx). |
| **Posgrado (5 Titulares + 2 Accesitarios), TSP (<=30%, >=3 años, >=50 págs)** | RCU N° 068-2026 | **100% Implementado** | Reglas en [undcCatalogos.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/data/undcCatalogos.ts), `getUmbralSimilitudPorModalidad` y `tests/run-tests.js` (Suite 12 y 13). |
| **Inhibición en 5d + SLA 15d (Aprobación tácita / Demérito) + Vigencia 2a+1a** | Arts. 25 y 26 RCU N° 068-2026 | **100% Implementado** | `declararInhibicionJuradoTitular`, `verificarYAlertarVencimientoSLAJurado15Dias` y prórrogas en `src/services/db.ts`. |
| **Informes Parciales Secuenciales 90/180/270d** | Reglamento de Grados y Títulos | **100% Implementado** | Candado `E4_SUBIR_INFORME_PARCIAL` y `E4_DESBLOQUEAR_ETAPA5`. |
| **Umbrales 15%/20%/30%, Exclusiones, Declaración IA y Anexo 1 / Ética** | RCO N° 503-2025 & Ley 31814 | **100% Lógica / UI en Etapas** | Motor completo en `src/utils/similitud.ts` y `src/services/db.ts`; formulario IA visible en `Etapa2`/`Etapa5` (`SubidaInformeFinalPanel.tsx`). |
| **Antifraude Voucher TUPA único en `ingenia_undc`** | Control TUPA / Sunedu | **100% Implementado** | `validarUnicidadVoucherTupa` + `POST /api/tupa/validate` (HTTP 409) en backend. |
| **Anexo 9 (6 sellos aislados por oficina) y Embargo Temporal** | Anexo 9 RCU N° 068-2026 | **100% Implementado** | `ANEXO9_DEPENDENCIA_ROLES` y `ConstanciaEntregaFinalPanel.tsx` / `SolicitudInclusionRepositorioPanel.tsx`. |
| **Proceso 2: Ferias FINFO (CEPLAN/POI → RD → TDR → OCS → SIAF 4 fases)** | Directiva FINFO UNDC | **100% Implementado** | `validarPermisoFinfo` + [ProcesoFinfoView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/views/ProcesoFinfoView.tsx) + [LogisticaDashboard.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/LogisticaDashboard.tsx). |
| **Trámites Especiales (Univ. Denegadas 10d / Duplicado 5d) + QR Público** | Caps. IX-X RCU 068-2026 | **100% Implementado** | [TramitesEspecialesView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/views/TramitesEspecialesView.tsx) y endpoint público `GET /api/verificar-documento/:codigo`. |
| **Firma Digital con Certificado X.509 / Firma Perú** | Seguridad Criptográfica | **Por Afinar (Simulación)** | Hoy usa PIN + hash determinista en cliente (`generarHashDeterministaRD` en `DecanatoDashboard.tsx`); falta integrar token/servicio PKI real. |
| **API Externa Turnitin / Compilatio, RENIEC, SUNEDU y SIAF-SP MEF** | Interoperabilidad Externa | **Por Afinar (Simulación)** | Validaciones simuladas localmente y persistidas en las 16 tablas de PostgreSQL `ingenia_undc`; falta conectar APIs externas reales con credenciales institucionales. |
| **Paridad de Campos Avanzados en Modal Rápido del Portal Estudiante** | UX Detallada | **Por Afinar (Opcional)** | En [EstudianteGedipiPortal.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/dashboards/EstudianteGedipiPortal.tsx), la carga rápida usa `ACCESO_ABIERTO` por defecto; opciones de `EMBARGO_TEMPORAL` y formulario detallado de Declaración IA residen en las vistas completas de `Etapa2`/`Etapa5`/`Etapa7`. |
| **Endurecimiento de Producción (`STRICT_AUTH=true`)** | Seguridad Backend | **Por Afinar en Despliegue** | En `backend/src/server.ts`, activar `STRICT_AUTH=true`, establecer `JWT_SECRET` en `.env`, desactivar el selector rápido de 12 roles y el fallback de claves semilla en producción. |

---

*Generado y verificado contra el código fuente vigente (`npm run build` y `npm test` — 125/125 pruebas superadas).*
