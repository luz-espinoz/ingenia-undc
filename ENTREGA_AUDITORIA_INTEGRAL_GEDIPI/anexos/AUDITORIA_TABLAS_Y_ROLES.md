# Auditoría Integral de Tablas PostgreSQL y Matriz de Roles (RBAC / RACI) — INGENIA UNDC / GEDIPI

> **Modo de Auditoría:** Solo Lectura (`Read-Only`) sobre el código fuente ([src/](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src), [backend/src/](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src), [init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/init.sql), [backend/sql/init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql)) y consulta transaccional de solo lectura (`BEGIN TRANSACTION READ ONLY`) sobre la base de datos PostgreSQL activa. Ningún archivo funcional ni registro fue modificado.

### Resumen de Verificación en Vivo (PostgreSQL)
- **Motor y Versión:** `PostgreSQL 17.11 on x86_64-windows`
- **Base de Datos / Usuario:** `ingenia_undc` / `postgres`
- **Total de Tablas Verificadas (`information_schema.tables`):** **16 / 16 tablas (`100%` paridad)**
- **Total de Llaves Foráneas Activas (`FOREIGN KEY`):** **4 restricciones referenciales** (`3 ON DELETE CASCADE`, `1 ON DELETE SET NULL`)
- **Total de Roles Operativos (`ROLES_CATALOG`):** **12 roles institucionales** (`8` Proceso 1 Titulación + `4` Proceso 2 FINFO) + `1` alias compuesto (`OPP / DGA / Logística`) + `1` actor interno (`SISTEMA`)

---

## 1. Inventario Completo de Tablas de Base de Datos (`ingenia_undc`)

### 1.1 Mapa Relacional, API (`/api/sync/:collection`), `STORAGE_KEYS` y Relaciones

| # | Tabla en PostgreSQL (`public`) | En BD / Filas / Cols | Colección API (`/api/sync/:col`) y Endpoints | Clave `localStorage` (`STORAGE_KEYS`) | Columnas Principales, Campos `JSONB` y Llaves Foráneas (FK) | Propósito Funcional en el Sistema |
|---|---|---|---|---|---|---|
| **1** | `usuarios` | Sí (`19` filas, `14` cols) | `users` (`PATCH/POST /api/sync/users`, `POST /api/auth/change-password`) | `gedipi_undc_users_v1` | **PK:** `id`. **UQ:** `codigo_dni`, `email`. **Cols:** `nombres_apellidos`, `password_hash` (`scrypt$`), `debe_cambiar_clave`, `rol`, `escuela_profesional`, `orcid`, `categoria_docente`, `es_asesor_externo`, `asesorias_activas`, `created_at`. **JSONB:** `datos_adicionales`. **FK:** Referenciada por `solicitudes_usuario_gedipi.usuario_creado_id`. | Almacena cuentas institucionales, roles, contraseñas cifradas con `scrypt` y control de cambio obligatorio de clave en primer acceso. |
| **2** | `solicitudes_usuario_gedipi` | Sí (`6` filas, `9` cols) | `solicitudes` (`PATCH/POST /api/sync/solicitudes`) | `gedipi_undc_solicitudes_usuario_v1` | **PK:** `id`. **Cols:** `dni_codigo`, `nombres_apellidos`, `email_institucional`, `escuela_profesional`, `estado`, `fecha_solicitud`. **JSONB:** `datos_adicionales`. **FK:** `usuario_creado_id -> usuarios(id)` (`ON DELETE SET NULL`). | Gestiona solicitudes públicas de apertura de usuario GEDIPI para egresados y tesistas nuevos antes de su aprobación por la Unidad de Investigación. |
| **3** | `expedientes_titulacion` | Sí (`7` filas, `40` cols) | `expedientes` (`PATCH/POST /api/sync/expedientes`, `GET/POST /api/expedientes`) | `gedipi_undc_expedientes_v1` | **PK:** `id`. **UQ:** `codigo_expediente`. **Cols:** `nivel_academico`, `modalidad`, `tesista_id`, `coautor_id`, `asesor_id`, `coasesor_id`, `titulo_tesis`, `linea_investigacion`, `porcentaje_similitud`, `uso_ia_declarado`, `etapa_actual (1..7)`, `estado_general`, `estado_etapa_1..7`, `resolucion_asesor_nro`, `resolucion_jurado_nro`, `resolucion_aprobacion_proyecto`, `resolucion_sustentacion_nro`, `radar_codigo`, `escuela_profesional`, `fecha_aprobacion_proyecto`, `fecha_vencimiento_2_anios`, `prorroga_1_anio_solicitada`, `tipo_embargo_repositorio`. **JSONB:** `datos_adicionales` (almacena `proyecto_url`, `proyecto_hash_sha256`, `archivos_reales_subidos`, V°B°, DJ IA, dictámenes, Anexo 9 y constancias). **FK:** Tabla padre de `jurados_asignados`, `informes_parciales` y `sustentaciones_y_cierre`. | Entidad troncal del **Proceso 1 (Grados y Títulos, Etapas 1 a 7)**; centraliza trazabilidad normativa `RCU N° 068-2026` y `RCO N° 503-2025`. |
| **4** | `jurados_asignados` | Sí (`6` filas, `18` cols) | `jurados` (`PATCH/POST /api/sync/jurados`) | `gedipi_undc_jurados_v1` | **PK:** `id`. **UQ + FK:** `expediente_id -> expedientes_titulacion(id)` (`ON DELETE CASCADE`). **Cols:** `presidente_id`, `secretario_id`, `vocal_id`, `vocal_2_id`, `vocal_3_id`, `accesitario_1_id`, `accesitario_2_id`, `fecha_designacion`, `fecha_limite_inhibicion_5_dias`, `fecha_limite_15_dias`, `dictamen_presidente`, `dictamen_secretario`, `dictamen_vocal`, `ronda_evaluacion`, `aprobacion_tacita_art25g`. **JSONB:** `datos_adicionales`. | Registra ternas (`3+1` Pregrado / `5+2` Posgrado), votos de Etapa 3 (regla `>= 2/3`), inhibiciones (5d -> Accesitario 1) y SLA de 15 días hábiles (Art. 25). |
| **5** | `informes_parciales` | Sí (`21` filas, `7` cols) | `informes` (`PATCH/POST /api/sync/informes`) | `gedipi_undc_informes_v1` | **PK:** `id`. **FK:** `expediente_id -> expedientes_titulacion(id)` (`ON DELETE CASCADE`). **Cols:** `numero_entrega` (`CHECK IN (1,2,3)`), `fecha_programada`, `estado_asesor`, `aprobado_unidad_inv`. **JSONB:** `datos_adicionales`. | Controla el avance secuencial de Etapa 4 (**90, 180 y 270 días**) y el candado de aprobación del Asesor para desbloquear la Etapa 5. |
| **6** | `sustentaciones_y_cierre` | Sí (`2` filas, `14` cols) | `sustentaciones` (`PATCH/POST /api/sync/sustentaciones`, `POST /api/tupa/validate`) | `gedipi_undc_sustentaciones_v1` | **PK:** `id`. **UQ + FK:** `expediente_id -> expedientes_titulacion(id)` (`ON DELETE CASCADE`). **Cols:** `fecha_hora_sustentacion`, `nota_final_promedio`, `resultado_sustentacion`, `fecha_limite_subsanacion_15_dias`, `conformidad_jurado_post_sustentacion`, `constancia_entrega_ejemplares_ui`, `constancia_biblioteca_emision`, `url_repositorio_alicia`, `codigo_renati`, `numero_operacion_tupa`. **JSONB:** `constancia_no_adeudo_anexo9`, `datos_adicionales`. | Gestiona Etapas 5, 6 y 7: Aptitud del Jurado, unicidad antifraude del voucher TUPA (`HTTP 409`), Acta, Hoja de Conformidad, depósito ALICIA/RENATI y Anexo 9. |
| **7** | `tramites_std_notificaciones` | Sí (`64` filas, `12` cols) | `notificaciones` (`PATCH/POST /api/sync/notificaciones`, `GET /api/std`) | `gedipi_undc_notificaciones_v1` | **PK:** `id`. **Cols:** `expediente_id` (ref. lógica), `codigo_tramite_std`, `asunto`, `mensaje`, `remitente_rol`, `destinatario_rol`, `estado_entrega`, `tipo_evento`, `leido`, `fecha_hora`. **JSONB:** `datos_adicionales`. | Bandeja de Trámite Documentario (STD) y sistema de notificaciones por correo/bandeja entre los 12 roles. |
| **8** | `ferias_finfo_logistica` | Sí (`1` fila, `15` cols) | `ferias` (`PATCH/POST /api/sync/ferias`, `GET /api/finfo`) | `gedipi_undc_ferias_v1` | **PK:** `id`. **UQ:** `codigo_feria`. **Cols:** `responsable_id`, `nombre_evento`, `presupuesto_estimado`, `viabilidad_ceplan`, `certificacion_presupuestal_opp`, `contador_reajustes_bucle4`, `resolucion_decanato_finfo`, `orden_servicio_nro`, `estado_siaf`, `actividad_actual`, `estado_flujo`, `created_at`. **JSONB:** `datos_adicionales`. | Entidad integral del **Proceso 2 (Ferias FINFO, Pasos 1 a 10)**: Plan, CEPLAN/OPP (`CCP`), RD Decanal, TDR, OCS, Conformidad Técnica UI y SIAF-SP. |
| **9** | `resoluciones_firmadas_decanato` | Sí (`3` filas, `7` cols) | `resoluciones` (`PATCH/POST /api/sync/resoluciones`, `GET /api/verificar-documento/:codigo`) | `undc_decanato_resoluciones_firmadas_v1` | **PK:** `paso_id`. **Cols:** `numero_resolucion`, `codigo_expediente`, `firmante`, `hash_digital`, `fecha_hora_emision`. **JSONB:** `datos_adicionales` (incluye `qrAutenticacion`, `tesistaNombre`, etc.). | Repositorio criptográfico de las 5 Resoluciones Decanales firmadas digitalmente con PIN, sello `SHA-256` y `QR-UNDC`. |
| **10** | `bitacora_auditoria_oti` | Sí (`171` filas, `9` cols) | *(Inserción automática en servidor)* `GET /api/auditoria-oti`, `GET /api/verificar-documento/:codigo` | *(Solo PostgreSQL)* | **PK:** `id (UUID)`. **Cols:** `usuario_id`, `rol_activo`, `accion`, `entidad_afectada`, `registro_id`, `hash_integridad` (`SHA-256`), `fecha_evento`. **JSONB:** `detalles`. | Bitácora forense OTI: registra toda sincronización `DELTA_O1`, lote y subida física en `POST /api/files/upload` con hash criptográfico. |
| **11** | `catalogo_docentes_undc` | Sí (`6` filas, `11` cols) | *(Lectura vía API)* `GET /api/docentes`, `GET /api/public/portal` | *(Catálogo estático + hidratación)* | **PK:** `id`. **UQ:** `dni`, `email`. **Cols:** `nombre`, `categoria`, `especialidad`, `codigo_renacyt`, `orcid`, `es_renacyt`, `carga_asesorias`. **JSONB:** `datos_adicionales`. | Padrón institucional de docentes ordinarios/contratados, condición RENACYT y control de carga de asesorías (`<= 3`, Art. 7). |
| **12** | `repositorio_tesis_historicas` | Sí (`4` filas, `7` cols) | *(Lectura vía API)* `GET /api/repositorio-tesis`, `GET /api/public/portal` | *(Catálogo base + hidratación)* | **PK:** `id`. **Cols:** `titulo`, `autor`, `anio`, `escuela`, `url_alicia`. **JSONB:** `palabras_clave`. | Base histórica de tesis UNDC utilizada por el motor BOT Anti-Duplicidad (`calcularSimilitudPropuesta` en [similitud.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/utils/similitud.ts)). |
| **13** | `radar_pertinencia` | Sí (`3` filas, `11` cols) | `radar` (`PATCH/POST /api/sync/radar`, `GET /api/public/portal`) | `gedipi_undc_radar_pertinencia_v1` | **PK:** `id`. **UQ:** `codigo_publicacion`. **Cols:** `titulo_problema`, `linea_investigacion`, `escuela_profesional`, `descripcion`, `publicado_por`, `fecha_publicacion`, `estado`, `created_at`. **JSONB:** `datos_adicionales`. | Portal público: banco de problemas regionales prioritarios (`RAD-2026-...`) publicados por la Unidad de Investigación. |
| **14** | `proyectos_investigacion_docente` | Sí (`2` filas, `12` cols) | `proyectosDocentes` (`PATCH/POST /api/sync/proyectosDocentes`, `GET /api/public/portal`) | `gedipi_undc_proyectos_docentes_v1` | **PK:** `id`. **UQ:** `codigo_proyecto`. **Cols:** `docente_lider_id`, `docente_lider_nombre`, `modalidad_docente`, `tipo_financiamiento`, `monto_soles`, `escuela_profesional`, `linea_investigacion`, `estado`, `created_at`. **JSONB:** `datos_adicionales`. | Registro de proyectos de investigación propios de los docentes (Manual 002) e informes de avance trimestrales. |
| **15** | `tramites_especiales_undc` | Sí (`2` filas, `10` cols) | `tramitesEspeciales` (`PATCH/POST /api/sync/tramitesEspeciales`) | `gedipi_undc_tramites_especiales_v1` | **PK:** `id`. **UQ:** `codigo_std`. **Cols:** `tipo_tramite`, `solicitante_nombre`, `solicitante_dni`, `escuela_profesional`, `plazo_dias_habiles`, `estado`, `created_at`. **JSONB:** `datos_adicionales`. | Trámites especiales (Caps. IX y X `RCU N° 068-2026`): Convalidación de universidades con licencia denegada y duplicado de diploma. |
| **16** | `excedencias_similitud_anexo1` | Sí (`2` filas, `9` cols) | `gobernanzaSimilitud` (`PATCH/POST /api/sync/gobernanzaSimilitud`) | `gedipi_undc_gobernanza_similitud_v1` | **PK:** `id`. **Cols:** `tipo_registro`, `expediente_id`, `solicitante_nombre`, `porcentaje_similitud`, `umbral_maximo`, `estado`, `created_at`. **JSONB:** `datos_adicionales`. | Gobernanza ética (`RCO N° 503-2025`): reportes de excedencia de similitud, IA no declarada y solicitudes de Anexo 1 OTI. |

### 1.2 Análisis de Discrepancias entre Código Fuente y PostgreSQL Real

| Elemento Auditado | Estado | Detalle Exacto Verificado |
|---|---|---|
| **Tablas `EXPECTED_TABLES` vs. `init.sql` vs. BD `ingenia_undc`** | **Sin discrepancias (16/16)** | Todas las 16 tablas declaradas en [backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L154-L171), [backend/sql/init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/sql/init.sql) y [init.sql](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/init.sql) existen físicamente en PostgreSQL `ingenia_undc` con todas sus columnas evolutivas (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`). |
| **Claves `STORAGE_KEYS` solo locales (sin tabla propia)** | **Diseño intencional (2 claves)** | `CURRENT_USER` (`gedipi_undc_current_user_v1`) y `SYNC_OUTBOX` (`gedipi_sync_outbox`) residen únicamente en el navegador para sesión local y cola de reintentos offline. |
| **Tablas PostgreSQL sin colección `/api/sync/:col`** | **Diseño intencional (3 tablas)** | `bitacora_auditoria_oti` (solo escritura server-side), `catalogo_docentes_undc` y `repositorio_tesis_historicas` (catálogos sembrados de solo lectura vía API). |
| **Mensajes de consola heredados en `db.ts` / `verify-db.ts`** | **Discrepancia cosmética menor** | [backend/src/config/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/config/db.ts#L194) registra en log `"10 tablas"` y `verify-db.ts` imprime `"12 tablas"`, aunque realmente ejecutan el script completo de **16 tablas**. |

---

## 2. Matriz Completa de Roles, Permisos y Guardias (RBAC / RACI)

Fuentes auditadas: `ROLES_CATALOG` ([LoginView.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/components/auth/LoginView.tsx#L59-L218)), `canAccessView` ([App.tsx](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/App.tsx#L81-L123)), `validarPermisoYPrecondicion` / `validarPermisoFinfo` / `ANEXO9_DEPENDENCIA_ROLES` ([src/services/db.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/src/services/db.ts#L203-L959)) y `validarTransicionEnPostgres` / `BACKEND_ANEXO9_ROLES` / `finfoRoleMap` ([backend/src/server.ts](file:///c:/Users/LUZ%20ANGELICA/Sistema%20para%20Unidad%20de%20Investigaci%C3%B3n/backend/src/server.ts#L1009-L1332)).

### 2.1 Roles Institucionales y Permisos Detallados

| # | Rol Exacto | Portal / Interfaz | Procesos y Etapas | Vistas `canAccessView` | Acciones Permitidas (`AccionFlujoGEDIPI` / `AccionFinfoGEDIPI`) | Sellos Anexo 9 | Bloqueos y Candados Normativos |
|---|---|---|---|---|---|---|---|
| **1** | `Tesista` | Portal Estudiante (`EstudianteGedipiPortal.tsx`, menú blanco 5 ítems) | **Proceso 1:** Etapas 1, 2, 3 *(solo subsanación)*, 4, 5, 7 | `dashboard`, `mi-panel`, `etapa-1`, `etapa-2`, `etapa-4..7`, `std-bandeja`, `formatos` | `E1_REGISTRAR_PROPUESTA`, `E1_ENVIAR_SOLICITUD_STD`, `E2_SUBIR_PROYECTO`, `E2_SOLICITAR_JURADO_STD`, `E3_SUBSANAR_PROYECTO`, `E4_SUBIR_INFORME_PARCIAL`, `E5_SUBIR_INFORME_FINAL`, `E5_SUBSANAR_INFORME_FINAL`, `E5_VALIDAR_TASAS_TUPA`, `E7_SOLICITAR_INCLUSION_REPOSITORIO`. | Ninguno | **Prohibido en `etapa-3`**, todo `finfo-*`, `reportes`, `auditoria`, `investigacion-docente`, `tramites-especiales`. Bloqueado por BOT (`>= 50%` / `98.5%`), cupo asesor `> 3`, falta de RD Asesor en E2, secuencia estricta `90 -> 180 -> 270d`, voucher TUPA duplicado (`HTTP 409`) y todos los sellos del Anexo 9. |
| **2** | `Asesor / Coasesor` | Portal Docente (`DocenteGedipiPortal.tsx`, menú blanco 7 ítems) | **Proceso 1:** Etapas 2, 4, 5 + Proyectos Docentes | `dashboard`, `mi-panel`, `etapa-*`, `investigacion-docente`, `std-bandeja`, `formatos` | `E2_VBO_ASESOR`, `E4_EVALUAR_INFORME_PARCIAL`, `E5_VBO_ASESOR_INFORME_FINAL` + gestión de proyectos docentes propios. | Ninguno | **Art. 42 RCU 068-2026:** prohibido integrar el Jurado Evaluador de sus asesorados. Bloqueado de FINFO, `reportes`, `auditoria`, `tramites-especiales`, firma de RD y Anexo 9. No puede otorgar V°B° sin PDF cargado. |
| **3** | `Jurado Evaluador` | Portal Docente (`DocenteGedipiPortal.tsx`, menú blanco 7 ítems) | **Proceso 1:** Etapas 3, 5, 6 | `dashboard`, `mi-panel`, `etapa-*`, `std-bandeja`, `formatos` | `E3_EMITIR_DICTAMEN_JURADO`, `E5_DICTAMINAR_APTITUD_JURADO`, `E6_CALIFICAR_SUSTENTACION`, `E6_FIRMAR_HOJA_CONFORMIDAD`. | Ninguno | Requiere RD Jurados (E3), Informe Final + Constancia Anexo 2 `<= umbral` (E5), RD Sustentación (E6) y Acta antes de Hoja de Conformidad. Sujeto a plazo de **15 días hábiles** (Art. 25) y promoción de Accesitario por inhibición en 5d. |
| **4** | `Unidad de Investigación` | Consola Administrativa (`UnidadInvestigacionDashboard.tsx`, menú navy completo) | **Transversal:** Proceso 1 (Etapas 1–7), Proceso 2 FINFO (Pasos 1, 2, 5, 6, 7, 9), Docentes, Especiales, Auditoría | **Todas:** `etapa-1..7`, `finfo-ceplan`, `finfo-siaf`, `std-bandeja`, `investigacion-docente`, `tramites-especiales`, `reportes`, `auditoria`, `formatos` | **P1:** `E1_DERIVAR_STD`, `E1_INFORME_TECNICO_ASESOR`, `E1_NOTIFICAR_PASE_ETAPA2`, `E2_VALIDAR_SIMILITUD_UI`, `E2_DERIVAR_COMITE`, `E2_NOTIFICAR_PASE_ETAPA3`, `E3_PASAR_ETAPA4`, `E4_DESBLOQUEAR_ETAPA5`, `E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2`, `E5_VALIDAR_TASAS_TUPA`, `E5_NOTIFICAR_PASE_ETAPA6`, `E6_PASAR_ETAPA7`, `E7_DERIVAR_BIBLIOTECA`, `E7_EMITIR_CONSTANCIA_FINAL`.<br>**P2:** `FINFO_ELABORAR_PLAN`, `FINFO_DERIVAR_DECANATO`, `FINFO_NOTIFICAR_DGA`, `FINFO_ELABORAR_TDR`, `FINFO_REMITIR_DGA`, `FINFO_CONFORMIDAD_UI`. | `oti_reniec` | No puede firmar Resoluciones Decanales, votar como Jurado, emitir CCP (OPP), emitir OCS (Abastecimiento) ni ejecutar fases SIAF. Bloqueada en pases de etapa si falta RD, 3/3 informes aprobados, Hoja de Conformidad, Constancia ALICIA o los 6/6 sellos del Anexo 9. |
| **5** | `Decanato` | Consola Administrativa (`DecanatoDashboard.tsx` + Bóveda PIN/SHA-256) | **Transversal Resolutivo:** Proceso 1 (E1, E2, E3, E5, E7), Proceso 2 FINFO (Pasos 4–5), Especiales, Auditoría | `etapa-1..7`, `finfo-ceplan`, `finfo-siaf`, `std-bandeja`, `tramites-especiales`, `reportes`, `auditoria`, `formatos` | **P1:** `E1_EMITIR_RD_ASESOR`, `E2_EMITIR_RD_JURADOS`, `E3_EMITIR_RD_APROBACION_PROYECTO`, `E5_EMITIR_RD_SUSTENTACION`.<br>**P2:** `FINFO_EMITIR_RD`, `FINFO_NOTIFICAR_DGA`. | `escuela_laboratorio` | **Candados previos estrictos:** requiere Informe Técnico UI (E1), Acta Comité (E2), `3` votos emitidos con `>= 2/3 APROBADO`, `0 OBSERVADO` y similitud `<= 20%` (E3), Aptitud `APTO` + TUPA validado (E5) y `CCP OPP = APROBADO` (FINFO). Bloqueado de `investigacion-docente`. |
| **6** | `Comité de Investigación` | Consola Administrativa (`ComiteInvestigacionDashboard.tsx`) | **Proceso 1:** Etapas 2 y 4 + Proyectos Docentes + Ética (`RCO 503`) | `etapa-1..7`, `investigacion-docente`, `std-bandeja`, `formatos` | `E2_PROPONER_TERNA_COMITE`, `E4_EVALUAR_INFORME_PARCIAL` + dictámenes de gobernanza ética. | Ninguno | Bloqueado por **Art. 42** si incluye al Asesor/Coasesor en la terna; requiere V°B° Asesor y similitud validada. Bloqueado de FINFO, `reportes`, `auditoria`, `tramites-especiales`, RD y Anexo 9. |
| **7** | `Mesa de Partes (STD)` | Consola Administrativa (`MesaPartesDashboard.tsx` + `STDBandejaView.tsx`) | **Proceso 1:** Etapas 1, 2, 5, 7 + Trámites Especiales + FINFO Paso 5 | `etapa-1..7`, `std-bandeja`, `tramites-especiales`, `formatos` | `E1_ENVIAR_SOLICITUD_STD`, `E1_DERIVAR_STD`, `E2_SOLICITAR_JURADO_STD`, `E2_DERIVAR_COMITE`, `E5_VALIDAR_TASAS_TUPA`, `FINFO_NOTIFICAR_DGA`. | `oti_reniec` | Bloqueada de vistas `finfo-*`, `reportes`, `auditoria`, `investigacion-docente`, evaluaciones académicas, V°B° y firma de RD. |
| **8** | `Biblioteca Central` | Consola Administrativa (`BibliotecaDashboard.tsx`) | **Proceso 1:** Etapa 7 (ALICIA / RENATI) | `etapa-1..7`, `std-bandeja`, `formatos` | `E7_PUBLICAR_REPOSITORIO_BIBLIOTECA`. | `biblioteca_central` | Requiere expediente en Etapa 7 con solicitud/derivación previa (y Hoja de Conformidad firmada). Bloqueada de Etapas 1–6, FINFO, `reportes`, `auditoria` y sellos Anexo 9 ajenos. |
| **9** | `OPP` | Consola Logística (`LogisticaDashboard.tsx`, `ROLES_SOLO_LOGISTICA`) | **Proceso 2 FINFO:** Paso 3 (CEPLAN / POI / CCP) + Anexo 9 | `dashboard`, `mi-panel`, `finfo-ceplan`, `finfo-siaf`, `std-bandeja`, `formatos` | `FINFO_EVALUAR_OPP`. | `contabilidad_subvenciones` | **Bloqueado de todas las vistas `etapa-*` de Titulación**, de `reportes`, `auditoria`, RD, OCS y pagos SIAF. Requiere Plan FINFO derivado por la UI antes de certificar CCP. |
| **10** | `DGA` | Consola Logística (`LogisticaDashboard.tsx`, `ROLES_SOLO_LOGISTICA`) | **Proceso 2 FINFO:** Pasos 5, 8, 10 + Anexo 9 | `dashboard`, `mi-panel`, `finfo-ceplan`, `finfo-siaf`, `std-bandeja`, `formatos` | `FINFO_ORDEN_SERVICIO`, `FINFO_SIAF_PAGO`. | `abastecimiento_patrimonio` | **Bloqueado de todas las vistas `etapa-*`**, de `reportes`, `auditoria`, certificación OPP, RD Decanal y Conformidad Técnica UI. |
| **11** | `Oficina de Abastecimiento` | Consola Logística (`LogisticaDashboard.tsx`, `ROLES_SOLO_LOGISTICA`) | **Proceso 2 FINFO:** Paso 8 (Mercado y OCS) + Anexo 9 | `dashboard`, `mi-panel`, `finfo-ceplan`, `finfo-siaf`, `std-bandeja`, `formatos` | `FINFO_ORDEN_SERVICIO`. | `abastecimiento_patrimonio` | **Bloqueado de todas las vistas `etapa-*`** y de emitir OCS sin TDR en estado `VALIDADO_DGA`. Bloqueado en otros sellos Anexo 9. |
| **12** | `Contabilidad / Tesorería` | Consola Logística (`LogisticaDashboard.tsx`, `ROLES_SOLO_LOGISTICA`) | **Proceso 2 FINFO:** Paso 10 (SIAF-SP) + **P1 Etapa 5 (TUPA)** + Anexo 9 | `dashboard`, `mi-panel`, `finfo-ceplan`, `finfo-siaf`, `std-bandeja`, `formatos` | `FINFO_SIAF_PAGO`, `E5_VALIDAR_TASAS_TUPA`. | `tesoreria_tupa`, `contabilidad_subvenciones` | **Bloqueado de `etapa-*`** y bloqueado en PostgreSQL (`server.ts:1325`) para `DEVENGADO`/`GIRADO`/`PAGADO` si `!conformidad_unidad.emitida`. |
| **Alias** | `OPP / DGA / Logística` | Alias compuesto (`RolUsuario`, `matchesRol`) | Proceso 2 FINFO + Anexo 9 logístico | Igual a `ROLES_SOLO_LOGISTICA` | `FINFO_EVALUAR_OPP`, `FINFO_ORDEN_SERVICIO`, `FINFO_SIAF_PAGO`. | `abastecimiento_patrimonio`, `tesoreria_tupa`, `contabilidad_subvenciones` | Alias de retrocompatibilidad en `types/index.ts`; bloqueado de todas las vistas `etapa-*` de Titulación. |
| **Interno** | `SISTEMA` | Rol técnico de servicio (no en UI Login) | Seed / migraciones internas | N/A | Bypass técnico en `validarPermisoYPrecondicion` y `validarTransicionEnPostgres`. | N/A | No seleccionable en `ROLES_CATALOG`. |

---

## 3. Diagrama de Relación Roles ↔ Tablas (`ingenia_undc`)

```mermaid
graph LR
    %% ACTORES / ROLES
    R_TES["1. Tesista"]
    R_ASE["2. Asesor / Coasesor"]
    R_JUR["3. Jurado Evaluador"]
    R_STD["4. Mesa de Partes (STD)"]
    R_COM["5. Comite de Investigacion"]
    R_UI["6. Unidad de Investigacion"]
    R_DEC["7. Decanato"]
    R_BIB["8. Biblioteca Central"]
    R_OPP["9. OPP (CEPLAN/CCP)"]
    R_DGA["10-11. DGA & Abastecimiento"]
    R_TESO["12. Contabilidad / Tesoreria"]

    %% GRUPOS DE TABLAS POSTGRESQL
    T_USR[("usuarios (19)\nsolicitudes_usuario_gedipi (6)\ncatalogo_docentes_undc (6)")]
    T_EXP[("expedientes_titulacion (7)\nrepositorio_tesis_historicas (4)\nradar_pertinencia (3)")]
    T_JUR[("jurados_asignados (6)\nexcedencias_similitud_anexo1 (2)")]
    T_INF[("informes_parciales (21)\nproyectos_investigacion_docente (2)")]
    T_SUS[("sustentaciones_y_cierre (2)")]
    T_RES[("resoluciones_firmadas_decanato (3)")]
    T_STD[("tramites_std_notificaciones (64)\ntramites_especiales_undc (2)")]
    T_FIN[("ferias_finfo_logistica (1)")]
    T_OTI[("bitacora_auditoria_oti (171)\n[Sello SHA-256 Automatico]")]

    %% FLUJOS DE LECTURA / ESCRITURA
    R_TES -->|"R/W E1, E2, E5, E7 + PDFs"| T_EXP
    R_TES -->|"W Informes 90/180/270d"| T_INF
    R_TES -->|"W TUPA / Solicitud Repo"| T_SUS

    R_ASE -->|"W V°B° E2/E5"| T_EXP
    R_ASE -->|"W Conformidad E4 + Proy. Doc."| T_INF

    R_JUR -->|"W Dictamenes 2/3 E3"| T_JUR
    R_JUR -->|"W Aptitud E5, Acta y Hoja E6"| T_SUS

    R_STD -->|"R/W Derivaciones STD y Esp."| T_STD
    R_STD -->|"W Sello Anexo 9 (oti_reniec)"| T_EXP

    R_COM -->|"W Terna Art. 42 y Etica"| T_JUR
    R_COM -->|"W Eval. Informes / Docentes"| T_INF

    R_UI -->|"W Solicitudes y Cuentas"| T_USR
    R_UI -->|"R/W E1..E7, Radar, CEIF, Anexo 9"| T_EXP
    R_UI -->|"W Pasos 1,2,6,7,9 (Plan, TDR, Conf.)"| T_FIN
    R_UI -->|"R/W STD y Tramites Esp."| T_STD

    R_DEC -->|"W 5 RD Firmadas (PIN + SHA-256)"| T_RES
    R_DEC -->|"W RD E1/E2/E3/E5 + Anexo 9 Lab"| T_EXP
    R_DEC -->|"W RD FINFO Pasos 4-5"| T_FIN

    R_BIB -->|"W ALICIA/RENATI + Anexo 9 Bib."| T_SUS
    R_BIB -->|"W Constancia Repositorio"| T_EXP

    R_OPP -->|"W Paso 3 CCP + Anexo 9 Subv."| T_FIN
    R_DGA -->|"W Paso 8 OCS + Anexo 9 Patrim."| T_FIN
    R_TESO -->|"W Paso 10 SIAF-SP"| T_FIN
    R_TESO -->|"W TUPA E5 + 2 Sellos Anexo 9"| T_SUS

    %% TRAZABILIDAD AUTOMATICA
    T_EXP -.->|"PATCH /api/sync + /api/files/upload"| T_OTI
    T_FIN -.->|"PATCH /api/sync/ferias"| T_OTI
    T_RES -.->|"GET /api/verificar-documento/:codigo"| T_OTI
```
