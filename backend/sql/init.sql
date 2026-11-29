-- =========================================================================
-- SISTEMA INGENIA UNDC / GEDIPI - ESQUEMA RELACIONAL POSTGRESQL (BD: ingenia_undc)
-- Unidad de Investigación - Facultad de Ingeniería (UNDC)
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABLA: usuarios (12 Roles Institucionales y Actores del Sistema)
CREATE TABLE IF NOT EXISTS usuarios (
    id VARCHAR(64) PRIMARY KEY,
    nombres_apellidos VARCHAR(255) NOT NULL,
    codigo_dni VARCHAR(30) UNIQUE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    debe_cambiar_clave BOOLEAN DEFAULT TRUE,
    rol VARCHAR(80) NOT NULL,
    escuela_profesional VARCHAR(150),
    orcid VARCHAR(50),
    categoria_docente VARCHAR(50),
    es_asesor_externo BOOLEAN DEFAULT FALSE,
    asesorias_activas INT DEFAULT 0,
    datos_adicionales JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol);
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);

-- 2. TABLA: solicitudes_usuario_gedipi (Apertura de Cuentas para Egresados)
CREATE TABLE IF NOT EXISTS solicitudes_usuario_gedipi (
    id VARCHAR(64) PRIMARY KEY,
    dni_codigo VARCHAR(30),
    nombres_apellidos VARCHAR(255) NOT NULL,
    email_institucional VARCHAR(255),
    escuela_profesional VARCHAR(150),
    estado VARCHAR(40) DEFAULT 'PENDIENTE',
    usuario_creado_id VARCHAR(64) REFERENCES usuarios(id) ON DELETE SET NULL,
    datos_adicionales JSONB DEFAULT '{}'::jsonb,
    fecha_solicitud TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_solicitudes_estado ON solicitudes_usuario_gedipi(estado);

-- 3. TABLA: expedientes_titulacion (Proceso 1: 7 Etapas de Titulación Universitaria)
CREATE TABLE IF NOT EXISTS expedientes_titulacion (
    id VARCHAR(64) PRIMARY KEY,
    codigo_expediente VARCHAR(40) UNIQUE NOT NULL,
    nivel_academico VARCHAR(20) DEFAULT 'PREGRADO',
    modalidad VARCHAR(50) DEFAULT 'TITULO_PROFESIONAL',
    tesista_id VARCHAR(64),
    coautor_id VARCHAR(64),
    asesor_id VARCHAR(64),
    coasesor_id VARCHAR(64),
    titulo_tesis TEXT NOT NULL,
    linea_investigacion VARCHAR(150),
    porcentaje_similitud NUMERIC(5,2) DEFAULT 0,
    estado_similitud_inicial VARCHAR(40),
    uso_ia_declarado BOOLEAN DEFAULT FALSE,
    detalle_uso_ia TEXT,
    etapa_actual INT DEFAULT 1 CHECK (etapa_actual BETWEEN 1 AND 7),
    estado_general VARCHAR(40) DEFAULT 'EN_TRAMITE',
    estado_etapa_1 VARCHAR(40),
    estado_etapa_2 VARCHAR(40),
    estado_etapa_3 VARCHAR(40),
    estado_etapa_4 VARCHAR(40),
    estado_etapa_5 VARCHAR(40),
    estado_etapa_6 VARCHAR(40),
    estado_etapa_7 VARCHAR(40),
    resolucion_asesor_nro VARCHAR(80),
    resolucion_jurado_nro VARCHAR(80),
    resolucion_aprobacion_proyecto VARCHAR(80),
    porcentaje_turnitin_final NUMERIC(5,2),
    constancia_similitud_anexo2_nro VARCHAR(60),
    constancia_sunedu_bachiller_url TEXT,
    resolucion_sustentacion_nro VARCHAR(80),
    ciclo_intento_tema INT DEFAULT 1,
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expedientes_codigo ON expedientes_titulacion(codigo_expediente);
CREATE INDEX IF NOT EXISTS idx_expedientes_tesista ON expedientes_titulacion(tesista_id);
CREATE INDEX IF NOT EXISTS idx_expedientes_asesor ON expedientes_titulacion(asesor_id);
CREATE INDEX IF NOT EXISTS idx_expedientes_etapa ON expedientes_titulacion(etapa_actual);

-- 4. TABLA: jurados_asignados (Comisión Evaluadora de Proyecto y Sustentación)
CREATE TABLE IF NOT EXISTS jurados_asignados (
    id VARCHAR(64) PRIMARY KEY,
    expediente_id VARCHAR(64) UNIQUE REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    presidente_id VARCHAR(64),
    secretario_id VARCHAR(64),
    vocal_id VARCHAR(64),
    accesitario_1_id VARCHAR(64),
    accesitario_2_id VARCHAR(64),
    fecha_designacion TIMESTAMPTZ,
    fecha_limite_inhibicion_5_dias TIMESTAMPTZ,
    fecha_limite_15_dias TIMESTAMPTZ,
    dictamen_presidente VARCHAR(40),
    dictamen_secretario VARCHAR(40),
    dictamen_vocal VARCHAR(40),
    ronda_evaluacion INT DEFAULT 1,
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_jurados_expediente ON jurados_asignados(expediente_id);

-- 5. TABLA: informes_parciales (Hitos Trimestrales: 90, 180 y 270 Días)
CREATE TABLE IF NOT EXISTS informes_parciales (
    id VARCHAR(64) PRIMARY KEY,
    expediente_id VARCHAR(64) REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    numero_entrega INT CHECK (numero_entrega IN (1, 2, 3)),
    fecha_programada TIMESTAMPTZ,
    estado_asesor VARCHAR(40) DEFAULT 'PENDIENTE',
    aprobado_unidad_inv BOOLEAN DEFAULT FALSE,
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_informes_expediente ON informes_parciales(expediente_id);

-- 6. TABLA: sustentaciones_y_cierre (Etapas 5, 6 y 7: Defensa Pública y Repositorio ALICIA/RENATI)
CREATE TABLE IF NOT EXISTS sustentaciones_y_cierre (
    id VARCHAR(64) PRIMARY KEY,
    expediente_id VARCHAR(64) UNIQUE REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    fecha_hora_sustentacion TIMESTAMPTZ,
    nota_final_promedio NUMERIC(4,2),
    resultado_sustentacion VARCHAR(40),
    fecha_limite_subsanacion_15_dias TIMESTAMPTZ,
    conformidad_jurado_post_sustentacion BOOLEAN DEFAULT FALSE,
    constancia_entrega_ejemplares_ui BOOLEAN DEFAULT FALSE,
    constancia_biblioteca_emision BOOLEAN DEFAULT FALSE,
    url_repositorio_alicia TEXT,
    codigo_renati VARCHAR(80),
    constancia_no_adeudo_anexo9 JSONB DEFAULT '{}'::jsonb,
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_sustentaciones_expediente ON sustentaciones_y_cierre(expediente_id);

-- 7. TABLA: tramites_std_notificaciones (Bandeja Oficial de Trámite Documentario STD)
CREATE TABLE IF NOT EXISTS tramites_std_notificaciones (
    id VARCHAR(64) PRIMARY KEY,
    expediente_id VARCHAR(64),
    codigo_tramite_std VARCHAR(50),
    asunto TEXT,
    mensaje TEXT,
    remitente_rol VARCHAR(80),
    destinatario_rol VARCHAR(80),
    destinatario_usuario_id VARCHAR(64),
    estado_entrega VARCHAR(40),
    tipo_evento VARCHAR(50),
    leido BOOLEAN DEFAULT FALSE,
    fecha_hora TIMESTAMPTZ DEFAULT NOW(),
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_std_destinatario ON tramites_std_notificaciones(destinatario_rol);
CREATE INDEX IF NOT EXISTS idx_std_expediente ON tramites_std_notificaciones(expediente_id);

-- 8. TABLA: ferias_finfo_logistica (Proceso 2: Ferias FINFO, POI/CEPLAN y Ejecución SIAF-SP)
CREATE TABLE IF NOT EXISTS ferias_finfo_logistica (
    id VARCHAR(64) PRIMARY KEY,
    codigo_feria VARCHAR(40) UNIQUE NOT NULL,
    responsable_id VARCHAR(64),
    nombre_evento VARCHAR(200) NOT NULL,
    presupuesto_estimado NUMERIC(12,2) DEFAULT 0,
    viabilidad_ceplan BOOLEAN DEFAULT FALSE,
    certificacion_presupuestal_opp BOOLEAN DEFAULT FALSE,
    contador_reajustes_bucle4 INT DEFAULT 0,
    resolucion_decanato_finfo VARCHAR(60),
    orden_servicio_nro VARCHAR(60),
    estado_siaf VARCHAR(30),
    actividad_actual INT DEFAULT 1,
    estado_flujo VARCHAR(50),
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TABLA: resoluciones_firmadas_decanato (Resoluciones Decanales Oficiales por Expediente con PDF Real y Firma Digital)
CREATE TABLE IF NOT EXISTS resoluciones_firmadas_decanato (
    id VARCHAR(120) PRIMARY KEY,
    paso_id VARCHAR(40) NOT NULL,
    expediente_id VARCHAR(64),
    numero_resolucion VARCHAR(80) NOT NULL,
    codigo_expediente VARCHAR(50),
    firmante VARCHAR(150),
    hash_digital VARCHAR(120),
    archivo_pdf_url TEXT,
    hash_pdf_sha256 VARCHAR(128),
    recepcionado_ui BOOLEAN DEFAULT FALSE,
    fecha_recepcion_ui TIMESTAMPTZ,
    usuario_receptor_ui VARCHAR(150),
    proveido_recepcion_ui TEXT,
    codigo_cargo_std VARCHAR(60),
    fecha_hora_emision TIMESTAMPTZ DEFAULT NOW(),
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_resoluciones_nro ON resoluciones_firmadas_decanato(numero_resolucion);
CREATE INDEX IF NOT EXISTS idx_resoluciones_paso ON resoluciones_firmadas_decanato(paso_id);

-- 10. TABLA: bitacora_auditoria_oti (Trazabilidad Criptográfica SHA-256)
CREATE TABLE IF NOT EXISTS bitacora_auditoria_oti (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id VARCHAR(64),
    rol_activo VARCHAR(80),
    accion VARCHAR(100) NOT NULL,
    entidad_afectada VARCHAR(60) NOT NULL,
    registro_id VARCHAR(64),
    hash_integridad VARCHAR(128),
    detalles JSONB DEFAULT '{}'::jsonb,
    fecha_evento TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bitacora_entidad ON bitacora_auditoria_oti(entidad_afectada);
CREATE INDEX IF NOT EXISTS idx_bitacora_fecha ON bitacora_auditoria_oti(fecha_evento DESC);

-- 11. TABLA: catalogo_docentes_undc (Padrón Oficial de Docentes Ordinarios y RENACYT)
CREATE TABLE IF NOT EXISTS catalogo_docentes_undc (
    id VARCHAR(64) PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    dni VARCHAR(20) UNIQUE,
    email VARCHAR(255) UNIQUE,
    categoria VARCHAR(50),
    especialidad VARCHAR(200),
    codigo_renacyt VARCHAR(50),
    orcid VARCHAR(50),
    es_renacyt BOOLEAN DEFAULT FALSE,
    carga_asesorias INT DEFAULT 0,
    datos_adicionales JSONB DEFAULT '{}'::jsonb
);

-- 12. TABLA: repositorio_tesis_historicas (Base Comparativa del Motor BOT GEDIPI Anti-Duplicidad)
CREATE TABLE IF NOT EXISTS repositorio_tesis_historicas (
    id VARCHAR(64) PRIMARY KEY,
    titulo TEXT NOT NULL,
    autor VARCHAR(255) NOT NULL,
    anio INT NOT NULL,
    escuela VARCHAR(150),
    palabras_clave JSONB DEFAULT '[]'::jsonb,
    url_alicia TEXT
);

-- Columnas evolutivas no destructivas (RCU N° 068-2026 & RCO N° 503-2025)
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS radar_codigo VARCHAR(40);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS escuela_profesional VARCHAR(180);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS fecha_aprobacion_proyecto DATE;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS fecha_vencimiento_2_anios DATE;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS prorroga_1_anio_solicitada BOOLEAN DEFAULT FALSE;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS tipo_embargo_repositorio VARCHAR(40) DEFAULT 'ACCESO_ABIERTO';

ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS vocal_2_id VARCHAR(64);
ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS vocal_3_id VARCHAR(64);
ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS aprobacion_tacita_art25g BOOLEAN DEFAULT FALSE;
ALTER TABLE sustentaciones_y_cierre ADD COLUMN IF NOT EXISTS numero_operacion_tupa VARCHAR(60);

-- 13. TABLA: radar_pertinencia (Portal Público: Problemas Prioritarios de Investigación UNDC)
CREATE TABLE IF NOT EXISTS radar_pertinencia (
    id VARCHAR(64) PRIMARY KEY,
    codigo_publicacion VARCHAR(40) UNIQUE NOT NULL,
    titulo_problema TEXT NOT NULL,
    linea_investigacion VARCHAR(200) NOT NULL,
    escuela_profesional VARCHAR(180),
    descripcion TEXT,
    publicado_por VARCHAR(150),
    fecha_publicacion DATE DEFAULT CURRENT_DATE,
    estado VARCHAR(30) DEFAULT 'VIGENTE',
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_radar_codigo ON radar_pertinencia(codigo_publicacion);

-- 14. TABLA: proyectos_investigacion_docente (Manual de Docentes e Informes Trimestrales)
CREATE TABLE IF NOT EXISTS proyectos_investigacion_docente (
    id VARCHAR(64) PRIMARY KEY,
    codigo_proyecto VARCHAR(40) UNIQUE NOT NULL,
    docente_lider_id VARCHAR(64),
    docente_lider_nombre VARCHAR(255) NOT NULL,
    modalidad_docente VARCHAR(80) NOT NULL,
    tipo_financiamiento VARCHAR(60) NOT NULL,
    monto_soles NUMERIC(12,2) DEFAULT 0,
    escuela_profesional VARCHAR(180),
    linea_investigacion VARCHAR(200),
    estado VARCHAR(40) DEFAULT 'ACTIVO',
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proyectos_docentes_estado ON proyectos_investigacion_docente(estado);

-- 15. TABLA: tramites_especiales_undc (Caps. IX y X RCU N° 068-2026: Convalidación Lic. Denegada y Duplicado Diploma)
CREATE TABLE IF NOT EXISTS tramites_especiales_undc (
    id VARCHAR(64) PRIMARY KEY,
    codigo_std VARCHAR(50) UNIQUE NOT NULL,
    tipo_tramite VARCHAR(60) NOT NULL,
    solicitante_nombre VARCHAR(255) NOT NULL,
    solicitante_dni VARCHAR(30),
    escuela_profesional VARCHAR(180),
    plazo_dias_habiles INT DEFAULT 10,
    estado VARCHAR(40) DEFAULT 'INGRESADO_STD',
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. TABLA: excedencias_similitud_anexo1 (Gobernanza RCO N° 503-2025: Comité de Ética y Anexo 1 OTI)
CREATE TABLE IF NOT EXISTS excedencias_similitud_anexo1 (
    id VARCHAR(64) PRIMARY KEY,
    tipo_registro VARCHAR(40) NOT NULL,
    expediente_id VARCHAR(64),
    solicitante_nombre VARCHAR(255) NOT NULL,
    porcentaje_similitud NUMERIC(5,2),
    umbral_maximo NUMERIC(5,2),
    estado VARCHAR(40) DEFAULT 'PENDIENTE',
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MIGRACIONES IDEMPOTENTES P0 (Resoluciones por Expediente + Destinatario STD)
-- ============================================================================
ALTER TABLE tramites_std_notificaciones ADD COLUMN IF NOT EXISTS destinatario_usuario_id VARCHAR(64);
CREATE INDEX IF NOT EXISTS idx_std_destinatario_usuario ON tramites_std_notificaciones(destinatario_usuario_id);

ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS id VARCHAR(120);
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS expediente_id VARCHAR(64);
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS archivo_pdf_url TEXT;
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS hash_pdf_sha256 VARCHAR(128);
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS recepcionado_ui BOOLEAN DEFAULT FALSE;
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS fecha_recepcion_ui TIMESTAMPTZ;
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS usuario_receptor_ui VARCHAR(150);
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS proveido_recepcion_ui TEXT;
ALTER TABLE resoluciones_firmadas_decanato ADD COLUMN IF NOT EXISTS codigo_cargo_std VARCHAR(60);

UPDATE resoluciones_firmadas_decanato r
SET expediente_id = COALESCE(
    NULLIF(r.datos_adicionales->>'expedienteId', ''),
    (SELECT e.id FROM expedientes_titulacion e WHERE e.codigo_expediente = r.codigo_expediente LIMIT 1)
)
WHERE r.expediente_id IS NULL;

UPDATE resoluciones_firmadas_decanato
SET id = COALESCE(NULLIF(TRIM(expediente_id), ''), NULLIF(TRIM(codigo_expediente), ''), 'GEN') || '__' || paso_id
WHERE id IS NULL;

DO $$
DECLARE
  pk_cols TEXT[];
BEGIN
  SELECT array_agg(a.attname ORDER BY a.attnum)
  INTO pk_cols
  FROM pg_constraint c
  JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
  WHERE c.conrelid = 'resoluciones_firmadas_decanato'::regclass
    AND c.contype = 'p';

  IF pk_cols IS NULL OR pk_cols <> ARRAY['id']::text[] THEN
    ALTER TABLE resoluciones_firmadas_decanato DROP CONSTRAINT IF EXISTS resoluciones_firmadas_decanato_pkey;
    ALTER TABLE resoluciones_firmadas_decanato ALTER COLUMN id SET NOT NULL;
    ALTER TABLE resoluciones_firmadas_decanato ADD CONSTRAINT resoluciones_firmadas_decanato_pkey PRIMARY KEY (id);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_resoluciones_exp_paso
  ON resoluciones_firmadas_decanato(expediente_id, paso_id)
  WHERE expediente_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_resoluciones_paso ON resoluciones_firmadas_decanato(paso_id);

-- ============================================================================
-- 17. TABLA: documentos_expediente + MIGRACIONES IDEMPOTENTES P1
--     (Catálogo Vivo de Docentes, Disponibilidad y Verificación Documental E1)
-- ============================================================================
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS usuario_id VARCHAR(64) REFERENCES usuarios(id) ON DELETE SET NULL;
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS disponible BOOLEAN DEFAULT TRUE;
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS motivo_indisponibilidad VARCHAR(180);
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS tope_asesorias INT DEFAULT 3;
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS tope_jurados INT DEFAULT 5;
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS escuela VARCHAR(180);
ALTER TABLE catalogo_docentes_undc ADD COLUMN IF NOT EXISTS lineas_especialidad JSONB DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS idx_docentes_usuario_id ON catalogo_docentes_undc(usuario_id);
CREATE INDEX IF NOT EXISTS idx_docentes_disponible ON catalogo_docentes_undc(disponible);

ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS accesitario_1_id VARCHAR(64);
ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS accesitario_2_id VARCHAR(64);

CREATE TABLE IF NOT EXISTS documentos_expediente (
    id VARCHAR(80) PRIMARY KEY,
    expediente_id VARCHAR(64) REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    solicitud_id VARCHAR(64) REFERENCES solicitudes_usuario_gedipi(id) ON DELETE SET NULL,
    tipo_documento VARCHAR(60) NOT NULL,
    nombre_archivo VARCHAR(255),
    archivo_url TEXT,
    hash_sha256 VARCHAR(128),
    tamano_bytes BIGINT,
    obligatorio BOOLEAN DEFAULT TRUE,
    estado_verificacion VARCHAR(30) DEFAULT 'PENDIENTE',
    verificado_por VARCHAR(150),
    fecha_verificacion TIMESTAMPTZ,
    observacion TEXT,
    datos_adicionales JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- BLOQUE 1: CATÁLOGOS JERÁRQUICOS GEDIPI, EXTENSIÓN RETROCOMPATIBLE Y 7 FASES
-- =========================================================================

CREATE TABLE IF NOT EXISTS catalogo_escuelas (
    id VARCHAR(64) PRIMARY KEY,
    prefijo VARCHAR(10) UNIQUE NOT NULL,
    facultad VARCHAR(150) NOT NULL,
    nombre VARCHAR(180) UNIQUE NOT NULL,
    nivel VARCHAR(40) NOT NULL DEFAULT 'PREGRADO',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalogo_areas_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalogo_lineas_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    area_id VARCHAR(64) NOT NULL REFERENCES catalogo_areas_investigacion(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    escuela_prefijo VARCHAR(16),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (area_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_cat_lineas_area_id ON catalogo_lineas_investigacion(area_id);

CREATE TABLE IF NOT EXISTS catalogo_sublineas_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    linea_id VARCHAR(64) NOT NULL REFERENCES catalogo_lineas_investigacion(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (linea_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_cat_sublineas_linea_id ON catalogo_sublineas_investigacion(linea_id);

CREATE TABLE IF NOT EXISTS catalogo_tipos_diseno (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE,
    nombre VARCHAR(150) UNIQUE NOT NULL,
    descripcion_ayuda TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalogo_tipos_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE,
    nombre VARCHAR(150) UNIQUE NOT NULL,
    descripcion_ayuda TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalogo_tipos_financiamiento (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE,
    nombre VARCHAR(120) UNIQUE NOT NULL,
    requiere_monto BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS secuencias_codigo_expediente (
    escuela_prefijo VARCHAR(10) NOT NULL,
    anio INT NOT NULL,
    ultimo_correlativo INT NOT NULL DEFAULT 0,
    PRIMARY KEY (escuela_prefijo, anio)
);

-- Extensión retrocompatible de tablas base existentes
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS apellido_paterno VARCHAR(120);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS apellido_materno VARCHAR(120);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS nombres VARCHAR(150);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS celular VARCHAR(30);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS escuela_profesional_id VARCHAR(64);

ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS resumen TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS objetivo_general TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS objetivos_especificos TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS duracion_meses INT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS codigo_publicacion VARCHAR(80);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS escuela_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS area_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS linea_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS sublinea_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS tipo_proyecto VARCHAR(60) DEFAULT 'Tesis';
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS tipo_diseno_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS tipo_investigacion_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS tipo_financiamiento_id VARCHAR(64);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS monto_financiamiento NUMERIC(12,2);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS similitud_porcentaje NUMERIC(5,2);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS duplicidad_validada_en TIMESTAMPTZ;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS duplicidad_resumen_json JSONB;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS formato_f1_url TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS fut_designacion_url TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS codigo_tramite_std_externo VARCHAR(80);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS fecha_ingreso_std_externo TIMESTAMPTZ;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS estado_std_etapa1 VARCHAR(40) DEFAULT 'PENDIENTE_MESA_PARTES';
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT TRUE;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS fecha_inicio TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS codigo_proyecto_institucional VARCHAR(40);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS proyecto_id VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS idx_exp_codigo_tramite_std_externo_uniq
    ON expedientes_titulacion (LOWER(codigo_tramite_std_externo))
    WHERE codigo_tramite_std_externo IS NOT NULL AND codigo_tramite_std_externo <> '';

ALTER TABLE sustentaciones_y_cierre ADD COLUMN IF NOT EXISTS archivo_final_url TEXT;
ALTER TABLE sustentaciones_y_cierre ADD COLUMN IF NOT EXISTS tramite_expuesto BOOLEAN DEFAULT FALSE;
ALTER TABLE sustentaciones_y_cierre ADD COLUMN IF NOT EXISTS fecha_exposicion TIMESTAMPTZ;

-- Nueva tabla historial_fases_expediente (7 fases unificadas con SLA y candado físico)
CREATE TABLE IF NOT EXISTS historial_fases_expediente (
    id VARCHAR(64) PRIMARY KEY,
    expediente_id VARCHAR(64) NOT NULL REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    codigo_fase VARCHAR(60) NOT NULL,
    orden INT NOT NULL,
    nombre_fase VARCHAR(180) NOT NULL,
    descripcion_institucional TEXT NOT NULL,
    advertencia_critica TEXT,
    plazo_dias_habiles INT,
    fecha_inicio TIMESTAMPTZ DEFAULT NOW(),
    fecha_limite TIMESTAMPTZ,
    fecha_cierre TIMESTAMPTZ,
    estado_fase VARCHAR(30) NOT NULL DEFAULT 'EN_PROCESO' CHECK (estado_fase IN ('PENDIENTE', 'EN_PROCESO', 'OBSERVADO', 'APROBADO')),
    archivo_bloqueado BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_bloqueo TIMESTAMPTZ,
    detalles_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (expediente_id, codigo_fase)
);

CREATE INDEX IF NOT EXISTS idx_historial_fases_exp ON historial_fases_expediente(expediente_id, orden);
CREATE INDEX IF NOT EXISTS idx_historial_fases_lock ON historial_fases_expediente(expediente_id, codigo_fase, archivo_bloqueado);

-- =============================================================================
-- MIGRACIÓN INCREMENTAL V5: MESA DE PARTES VIRTUAL INTERNA, TURNO ÚNICO Y
-- CADENA OFICIAL DE ELECCIÓN DE JURADO CON COMITÉ DE INVESTIGACIÓN (IDEMPOTENTE)
-- =============================================================================

-- 1. Secuencia transaccional oficial de Mesa de Partes Interna (STD-2026-00001)
CREATE TABLE IF NOT EXISTS secuencias_std_interno (
    anio INT PRIMARY KEY,
    ultimo_correlativo INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabla relacional de Trámites de Mesa de Partes Virtual Interna (1 expediente -> N trámites STD)
CREATE TABLE IF NOT EXISTS tramites_mesa_partes (
    id VARCHAR(64) PRIMARY KEY,
    codigo_std VARCHAR(40) UNIQUE NOT NULL,
    expediente_id VARCHAR(64) NOT NULL REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    remitente_usuario_id VARCHAR(64) NOT NULL REFERENCES usuarios(id),
    tipo_persona VARCHAR(30) DEFAULT 'PERSONA_NATURAL',
    dni_remitente VARCHAR(20) NOT NULL,
    tipo_tramite VARCHAR(60) NOT NULL,
    asunto TEXT NOT NULL,
    estado_std VARCHAR(40) DEFAULT 'INGRESADO',
    motivo_observacion TEXT,
    cargo_pdf_url TEXT,
    cargo_hash_sha256 VARCHAR(128),
    archivos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    fecha_ingreso TIMESTAMPTZ DEFAULT NOW(),
    fecha_derivacion TIMESTAMPTZ,
    atendido_por_usuario_id VARCHAR(64),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tramites_mp_expediente ON tramites_mesa_partes(expediente_id);
CREATE INDEX IF NOT EXISTS idx_tramites_mp_estado ON tramites_mesa_partes(estado_std);
CREATE INDEX IF NOT EXISTS idx_tramites_mp_tipo ON tramites_mesa_partes(tipo_tramite);

-- 3. Extensión retrocompatible en expedientes_titulacion y jurados_asignados
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS turno_rol VARCHAR(80) DEFAULT 'Tesista';
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS turno_descripcion TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS fut_designacion_url TEXT;
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS estado_eleccion_jurado VARCHAR(40) DEFAULT 'NO_INICIADO';

ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS elegido_por_comite_usuario_id VARCHAR(64);
ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS fecha_eleccion_comite TIMESTAMPTZ;
ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS acta_criterio_comite TEXT;
ALTER TABLE jurados_asignados ADD COLUMN IF NOT EXISTS enviado_a_decanato_en TIMESTAMPTZ;


CREATE INDEX IF NOT EXISTS idx_doc_exp_expediente ON documentos_expediente(expediente_id);
CREATE INDEX IF NOT EXISTS idx_doc_exp_solicitud ON documentos_expediente(solicitud_id);
CREATE INDEX IF NOT EXISTS idx_doc_exp_estado ON documentos_expediente(estado_verificacion);

-- =============================================================================
-- MIGRACIÓN INCREMENTAL V6: ACCESO CON GOOGLE + SOLICITUD DE USUARIO VÍA MESA DE PARTES -> UI
-- =============================================================================
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS username VARCHAR(60) UNIQUE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS google_sub VARCHAR(120) UNIQUE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS debe_cambiar_password BOOLEAN DEFAULT FALSE;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT TRUE;

ALTER TABLE solicitudes_usuario_gedipi ALTER COLUMN escuela_profesional TYPE VARCHAR(180);
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS codigo_std VARCHAR(40) UNIQUE;
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS celular VARCHAR(30);
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS google_sub VARCHAR(120);
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS google_verificado BOOLEAN DEFAULT FALSE;
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS sustento_pdf_url TEXT;
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS cargo_pdf_url TEXT;
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS estado_flujo VARCHAR(40) DEFAULT 'EN_MESA_PARTES';
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS motivo_observacion TEXT;
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS derivado_por_usuario_id VARCHAR(64);
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS fecha_derivacion TIMESTAMPTZ;
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS aprobado_por_usuario_id VARCHAR(64);
ALTER TABLE solicitudes_usuario_gedipi ADD COLUMN IF NOT EXISTS fecha_aprobacion TIMESTAMPTZ;

UPDATE solicitudes_usuario_gedipi
SET estado_flujo = CASE
  WHEN estado = 'APROBADO' THEN 'APROBADO'
  WHEN estado = 'RECHAZADO' THEN 'RECHAZADO'
  WHEN estado = 'OBSERVADO' THEN 'OBSERVADO_STD'
  ELSE COALESCE(NULLIF(estado_flujo, ''), 'EN_MESA_PARTES')
END
WHERE estado_flujo IS NULL
   OR (estado IN ('APROBADO', 'RECHAZADO', 'OBSERVADO') AND estado_flujo = 'EN_MESA_PARTES');

CREATE INDEX IF NOT EXISTS idx_usuarios_username_lower ON usuarios (LOWER(username));
CREATE INDEX IF NOT EXISTS idx_usuarios_google_sub ON usuarios (google_sub);
CREATE INDEX IF NOT EXISTS idx_sol_usuario_estado_flujo ON solicitudes_usuario_gedipi (estado_flujo);
CREATE INDEX IF NOT EXISTS idx_sol_usuario_email_lower ON solicitudes_usuario_gedipi (LOWER(email_institucional));

