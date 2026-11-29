-- =========================================================================
-- MIGRACIÓN INCREMENTAL 001: TAXONOMÍA ACADÉMICA, PROYECTOS Y FASES GEDIPI
-- Base de datos: ingenia_undc (PostgreSQL)
-- Regla: No destructiva; preserva 100% de tablas y registros existentes
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. CATÁLOGOS ACADÉMICOS JERÁRQUICOS Y DE CLASIFICACIÓN
-- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS escuelas_profesionales (
    id VARCHAR(64) PRIMARY KEY,
    prefijo VARCHAR(16) UNIQUE NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    facultad VARCHAR(180) NOT NULL,
    nivel VARCHAR(40) NOT NULL DEFAULT 'PREGRADO',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS areas_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(220) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lineas_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    area_id VARCHAR(64) NOT NULL REFERENCES areas_investigacion(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    escuela_prefijo VARCHAR(16),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (area_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_lineas_area_id ON lineas_investigacion(area_id);

CREATE TABLE IF NOT EXISTS sublineas_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    linea_id VARCHAR(64) NOT NULL REFERENCES lineas_investigacion(id) ON DELETE CASCADE,
    codigo VARCHAR(20) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (linea_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_sublineas_linea_id ON sublineas_investigacion(linea_id);

CREATE TABLE IF NOT EXISTS tipos_proyecto (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    nivel_academico VARCHAR(40) NOT NULL DEFAULT 'PREGRADO',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tipos_diseno (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion_ayuda TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tipos_investigacion (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion_ayuda TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tipos_financiamiento (
    id VARCHAR(64) PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    requiere_monto BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 2. ENRIQUECIMIENTO NO DESTRUCTIVO DE TABLAS EXISTENTES (usuarios / expedientes)
-- -------------------------------------------------------------------------

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS apellido_paterno VARCHAR(120);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS apellido_materno VARCHAR(120);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS nombres VARCHAR(150);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS celular VARCHAR(30);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS escuela_profesional_id VARCHAR(64) REFERENCES escuelas_profesionales(id) ON DELETE SET NULL;

ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS codigo_proyecto_institucional VARCHAR(40);
ALTER TABLE expedientes_titulacion ADD COLUMN IF NOT EXISTS proyecto_id VARCHAR(64);

-- -------------------------------------------------------------------------
-- 3. CONTROL TRANSACCIONAL DE CORRELATIVOS DE CÓDIGO (<PREFIJO>-<AÑO>-<0001>)
-- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS proyecto_correlativos (
    prefijo VARCHAR(16) NOT NULL,
    anio INT NOT NULL,
    ultimo_numero INT NOT NULL DEFAULT 0,
    PRIMARY KEY (prefijo, anio)
);

-- -------------------------------------------------------------------------
-- 4. TABLA PRINCIPAL `proyectos` Y DATOS DE TRÁMITE
-- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS proyectos (
    id VARCHAR(64) PRIMARY KEY,
    expediente_id VARCHAR(64) UNIQUE REFERENCES expedientes_titulacion(id) ON DELETE CASCADE,
    codigo VARCHAR(40) UNIQUE NOT NULL,
    titulo TEXT NOT NULL,
    resumen TEXT NOT NULL DEFAULT '',
    objetivo_general TEXT NOT NULL DEFAULT '',
    objetivos_especificos TEXT NOT NULL DEFAULT '',
    duracion_meses INTEGER NOT NULL DEFAULT 12 CHECK (duracion_meses > 0),
    codigo_publicacion VARCHAR(60),
    escuela_profesional_id VARCHAR(64) NOT NULL REFERENCES escuelas_profesionales(id),
    tipo_proyecto_id VARCHAR(64) NOT NULL REFERENCES tipos_proyecto(id),
    tipo_diseno_id VARCHAR(64) NOT NULL REFERENCES tipos_diseno(id),
    tipo_investigacion_id VARCHAR(64) NOT NULL REFERENCES tipos_investigacion(id),
    area_id VARCHAR(64) NOT NULL REFERENCES areas_investigacion(id),
    linea_id VARCHAR(64) NOT NULL REFERENCES lineas_investigacion(id),
    sublinea_id VARCHAR(64) NOT NULL REFERENCES sublineas_investigacion(id),
    tipo_financiamiento_id VARCHAR(64) REFERENCES tipos_financiamiento(id),
    monto_financiamiento NUMERIC(12,2),
    estado_actual VARCHAR(60) NOT NULL DEFAULT 'VERIFICAR_REQUISITOS',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
    archivo_final_url TEXT,
    calificacion_final NUMERIC(5,2),
    calificacion_cualitativa VARCHAR(60),
    tramite_expuesto BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_exposicion TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proyectos_codigo ON proyectos(codigo);
CREATE INDEX IF NOT EXISTS idx_proyectos_estado ON proyectos(estado_actual);
CREATE INDEX IF NOT EXISTS idx_proyectos_activo ON proyectos(activo);
CREATE INDEX IF NOT EXISTS idx_proyectos_escuela ON proyectos(escuela_profesional_id);

-- -------------------------------------------------------------------------
-- 5. PARTICIPANTES: `proyecto_autores` Y `proyecto_asesores`
-- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS proyecto_autores (
    id VARCHAR(80) PRIMARY KEY,
    proyecto_id VARCHAR(64) NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
    usuario_id VARCHAR(64) REFERENCES usuarios(id) ON DELETE SET NULL,
    orden INT NOT NULL DEFAULT 1,
    rol_autor VARCHAR(40) NOT NULL DEFAULT 'AUTOR_PRINCIPAL',
    apellido_paterno VARCHAR(120) NOT NULL DEFAULT '',
    apellido_materno VARCHAR(120) NOT NULL DEFAULT '',
    nombres VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    celular VARCHAR(30),
    codigo_universitario VARCHAR(40),
    dni VARCHAR(30),
    escuela_nombre VARCHAR(180),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proyecto_autores_proy ON proyecto_autores(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_proyecto_autores_user ON proyecto_autores(usuario_id);

CREATE TABLE IF NOT EXISTS proyecto_asesores (
    id VARCHAR(80) PRIMARY KEY,
    proyecto_id VARCHAR(64) NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
    usuario_id VARCHAR(64) REFERENCES usuarios(id) ON DELETE SET NULL,
    docente_id VARCHAR(64) REFERENCES catalogo_docentes_undc(id) ON DELETE SET NULL,
    rol_asesor VARCHAR(40) NOT NULL DEFAULT 'ASESOR',
    estado_designacion VARCHAR(40) NOT NULL DEFAULT 'PROPUESTO',
    resolucion_nro VARCHAR(80),
    apellido_paterno VARCHAR(120) NOT NULL DEFAULT '',
    apellido_materno VARCHAR(120) NOT NULL DEFAULT '',
    nombres VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    celular VARCHAR(30),
    especialidad VARCHAR(255),
    orcid VARCHAR(60),
    categoria_docente VARCHAR(60),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proyecto_asesores_proy ON proyecto_asesores(proyecto_id);
CREATE INDEX IF NOT EXISTS idx_proyecto_asesores_user ON proyecto_asesores(usuario_id);

-- -------------------------------------------------------------------------
-- 6. HISTORIAL Y TRAZABILIDAD DE FASES: `proyecto_fases` Y `fase_documentos`
-- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS proyecto_fases (
    id VARCHAR(120) PRIMARY KEY,
    proyecto_id VARCHAR(64) NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
    codigo_fase VARCHAR(60) NOT NULL,
    orden INT NOT NULL,
    nombre_fase VARCHAR(180) NOT NULL,
    descripcion_institucional TEXT NOT NULL,
    advertencia_critica TEXT,
    plazo_dias_habiles INT NOT NULL DEFAULT 15,
    fecha_registro TIMESTAMPTZ,
    fecha_cierre TIMESTAMPTZ,
    estado_fase VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado_fase IN ('PENDIENTE', 'EN_PROCESO', 'OBSERVADO', 'APROBADO')),
    archivo_bloqueado BOOLEAN NOT NULL DEFAULT FALSE,
    observaciones TEXT,
    detalles_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (proyecto_id, codigo_fase)
);

CREATE INDEX IF NOT EXISTS idx_proyecto_fases_proy ON proyecto_fases(proyecto_id, orden);

CREATE TABLE IF NOT EXISTS fase_documentos (
    id VARCHAR(100) PRIMARY KEY,
    fase_id VARCHAR(120) NOT NULL REFERENCES proyecto_fases(id) ON DELETE CASCADE,
    proyecto_id VARCHAR(64) NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
    documento_expediente_id VARCHAR(80) REFERENCES documentos_expediente(id) ON DELETE SET NULL,
    tipo_documento VARCHAR(60) NOT NULL,
    nombre_archivo VARCHAR(255) NOT NULL,
    archivo_url TEXT NOT NULL,
    hash_sha256 VARCHAR(128),
    tamano_bytes BIGINT,
    subido_por_id VARCHAR(64),
    subido_por_nombre VARCHAR(200),
    estado_documento VARCHAR(30) NOT NULL DEFAULT 'PRESENTADO' CHECK (estado_documento IN ('PENDIENTE', 'PRESENTADO', 'VERIFICADO', 'OBSERVADO')),
    observacion TEXT,
    bloqueado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fase_documentos_fase ON fase_documentos(fase_id);
CREATE INDEX IF NOT EXISTS idx_fase_documentos_proy ON fase_documentos(proyecto_id);

-- -------------------------------------------------------------------------
-- 7. SEEDERS IDEMPOTENTES DE CATÁLOGOS ACADÉMICOS UNDC
-- -------------------------------------------------------------------------

INSERT INTO escuelas_profesionales (id, prefijo, nombre, facultad, nivel) VALUES
  ('ep-sistemas', 'IS', 'Ingeniería de Sistemas', 'Facultad de Ingeniería', 'PREGRADO'),
  ('ep-admin', 'AD', 'Administración', 'Facultad de Ciencias Empresariales', 'PREGRADO'),
  ('ep-cont', 'CO', 'Contabilidad', 'Facultad de Ciencias Empresariales', 'PREGRADO'),
  ('ep-turismo', 'AT', 'Administración de Turismo y Hotelería', 'Facultad de Ciencias Empresariales', 'PREGRADO'),
  ('ep-agronomia', 'AG', 'Agronomía', 'Facultad de Ciencias Agrarias', 'PREGRADO'),
  ('ep-derecho', 'DE', 'Derecho', 'Facultad de Derecho y Ciencia Política', 'PREGRADO'),
  ('pg-mgp', 'MGP', 'Maestría en Gestión Pública', 'Escuela de Posgrado UNDC', 'POSGRADO'),
  ('pg-mdsi', 'MDSI', 'Maestría en Docencia Superior e Investigación', 'Escuela de Posgrado UNDC', 'POSGRADO'),
  ('pg-da', 'DA', 'Doctorado en Administración', 'Escuela de Posgrado UNDC', 'POSGRADO'),
  ('se-01', 'SE', 'Segunda Especialidad Profesional', 'Unidad de Segunda Especialidad UNDC', 'SEGUNDA_ESPECIALIDAD')
ON CONFLICT (id) DO UPDATE SET
  prefijo = EXCLUDED.prefijo,
  nombre = EXCLUDED.nombre,
  facultad = EXCLUDED.facultad,
  nivel = EXCLUDED.nivel;

INSERT INTO areas_investigacion (id, codigo, nombre) VALUES
  ('ar-1', 'AR1', 'Ciencias Empresariales, Gestión y Turismo Sostenible'),
  ('ar-2', 'AR2', 'Ingeniería, Sistemas Inteligentes y Tecnología Aplicada'),
  ('ar-3', 'AR3', 'Ciencias Agrarias, Agroindustria y Sostenibilidad Ambiental'),
  ('ar-4', 'AR4', 'Derecho, Educación Superior y Gobernanza Pública')
ON CONFLICT (id) DO UPDATE SET
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre;

INSERT INTO lineas_investigacion (id, area_id, codigo, nombre, escuela_prefijo) VALUES
  ('lin-1', 'ar-2', 'L1', 'Inteligencia Artificial, Ciencia de Datos y Visión Computacional', 'IS'),
  ('lin-2', 'ar-2', 'L2', 'Ingeniería de Software, Ciberseguridad y Transformación Digital', 'IS'),
  ('lin-3', 'ar-2', 'L3', 'Optimización de Sistemas, IoT y Ciudades Inteligentes', 'IS'),
  ('lin-4', 'ar-1', 'L4', 'Gestión Tecnológica, Cadena de Suministros y Pymes', 'AD'),
  ('lin-5', 'ar-1', 'L5', 'Contabilidad Digital, Tributación y Finanzas Sostenibles', 'CO'),
  ('lin-6', 'ar-1', 'L6', 'Turismo Inteligente, Hospitalidad y Patrimonio Cultural', 'AT'),
  ('lin-7', 'ar-3', 'L7', 'Agricultura de Precisión, Riego Tecnificado y Sanidad Vegetal', 'AG'),
  ('lin-8', 'ar-3', 'L8', 'Agroindustria Sostenible y Economía Circular', 'AG'),
  ('lin-9', 'ar-4', 'L9', 'Derecho Digital, Regulación Pública y Derechos Fundamentales', 'DE'),
  ('lin-10', 'ar-4', 'L10', 'Docencia Universitaria, Calidad Educativa e Investigación Formativa', 'MDSI')
ON CONFLICT (id) DO UPDATE SET
  area_id = EXCLUDED.area_id,
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre,
  escuela_prefijo = EXCLUDED.escuela_prefijo;

INSERT INTO sublineas_investigacion (id, linea_id, codigo, nombre) VALUES
  ('sub-11', 'lin-1', 'SL11', 'Redes Neuronales Convolucionales y Visión Computacional Agrícola'),
  ('sub-12', 'lin-1', 'SL12', 'Analítica Predictiva, Machine Learning y Minería de Datos'),
  ('sub-13', 'lin-1', 'SL13', 'Procesamiento de Lenguaje Natural y Asistentes Inteligentes'),
  ('sub-21', 'lin-2', 'SL21', 'Arquitecturas Cloud, Microservicios y DevOps Institucional'),
  ('sub-22', 'lin-2', 'SL22', 'Ciberseguridad, Criptografía Aplicada y Auditoría de Sistemas'),
  ('sub-23', 'lin-2', 'SL23', 'Plataformas Web Transaccionales y Trazabilidad Digital'),
  ('sub-31', 'lin-3', 'SL31', 'Internet de las Cosas (IoT), Edge AI y Redes de Sensores'),
  ('sub-32', 'lin-3', 'SL32', 'Algoritmos Bio-inspirados, Metaheurísticas y Logística Urbana'),
  ('sub-33', 'lin-3', 'SL33', 'Sistemas de Información Geográfica (SIG) y Geomática'),
  ('sub-41', 'lin-4', 'SL41', 'Madurez Digital y Logística en Pymes Agroindustriales'),
  ('sub-42', 'lin-4', 'SL42', 'Innovación Organizacional y Gestión Estratégica del Talento'),
  ('sub-51', 'lin-5', 'SL51', 'Cumplimiento Tributario Electrónico y Auditoría Preventiva'),
  ('sub-52', 'lin-5', 'SL52', 'Costos de Producción, Rentabilidad y Finanzas Corporativas'),
  ('sub-61', 'lin-6', 'SL61', 'Rutas Eco-Turísticas Inteligentes y Puesta en Valor Patrimonial'),
  ('sub-62', 'lin-6', 'SL62', 'Gestión Sostenible de Servicios Hoteleros y Gastronómicos'),
  ('sub-71', 'lin-7', 'SL71', 'Estrés Hídrico, Riego Tecnificado y Manejo Fitosanitario'),
  ('sub-72', 'lin-7', 'SL72', 'Mejoramiento Genético y Fertilidad de Suelos en la Costa Sur'),
  ('sub-81', 'lin-8', 'SL81', 'Valorización de Subproductos Agrícolas y Bioeconomía'),
  ('sub-91', 'lin-9', 'SL91', 'Gobierno Digital, Contratación Pública y Protección de Datos'),
  ('sub-101', 'lin-10', 'SL101', 'Innovación Pedagógica Universitaria y Evaluación por Competencias')
ON CONFLICT (id) DO UPDATE SET
  linea_id = EXCLUDED.linea_id,
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre;

INSERT INTO tipos_proyecto (id, codigo, nombre, nivel_academico) VALUES
  ('tp-tesis', 'TESIS', 'Tesis', 'PREGRADO'),
  ('tp-bachiller', 'TRAB_INV', 'Trabajo de Investigación (Bachiller)', 'PREGRADO'),
  ('tp-tsp', 'TSP', 'Trabajo de Suficiencia Profesional (TSP)', 'PREGRADO'),
  ('tp-semillero', 'SEMILLERO', 'Semillero de Investigación', 'PREGRADO'),
  ('tp-posgrado', 'TESIS_PG', 'Tesis de Posgrado', 'POSGRADO'),
  ('tp-articulo', 'ARTICULO', 'Artículo en Revista Indexada (Scopus/WoS)', 'PREGRADO')
ON CONFLICT (id) DO UPDATE SET
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre,
  nivel_academico = EXCLUDED.nivel_academico;

INSERT INTO tipos_diseno (id, codigo, nombre, descripcion_ayuda) VALUES
  ('td-tecnologica', 'TEC_INN_TOT', 'Tecnológica Innovadora Total', 'Diseño orientado al desarrollo integral, implementación y validación en entorno real de un producto, software, algoritmo o prototipo tecnológico innovador.'),
  ('td-analitico', 'ANALITICO', 'Analítico', 'Examina la relación entre variables observadas o medidas mediante análisis estadístico inferencial y contraste de hipótesis sin intervención experimental directa.'),
  ('td-experimental', 'EXPERIMENTAL', 'Experimental / Cuasi-experimental', 'Manipula deliberadamente una o más variables independientes en condiciones controladas para medir su efecto causal sobre una variable dependiente.'),
  ('td-no-experimental', 'NO_EXPERIMENTAL', 'No Experimental / Descriptivo', 'Observa y caracteriza fenómenos o sistemas tal como ocurren en su contexto natural en un momento determinado, sin manipular variables.'),
  ('td-correlacional', 'CORRELACIONAL', 'Correlacional / Explicativo', 'Determina el grado de asociación estadística y explica los factores determinantes entre dos o más variables de estudio.')
ON CONFLICT (id) DO UPDATE SET
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre,
  descripcion_ayuda = EXCLUDED.descripcion_ayuda;

INSERT INTO tipos_investigacion (id, codigo, nombre, descripcion_ayuda) VALUES
  ('ti-aplicada', 'APLICADA', 'Investigación Aplicada', 'Genera conocimiento dirigido a resolver problemas prácticos y específicos en sectores productivos, sociales o institucionales.'),
  ('ti-tecnologica', 'TECNOLOGICA', 'Investigación Tecnológica', 'Transforma el conocimiento científico en soluciones tecnológicas tangibles, sistemas de software, arquitecturas o procesos validados.'),
  ('ti-basica', 'BASICA', 'Investigación Básica / Pura', 'Busca ampliar teorías, modelos matemáticos o fundamentos conceptuales de la disciplina sin aplicación comercial inmediata.'),
  ('ti-formativa', 'FORMATIVA', 'Investigación Formativa', 'Desarrolla competencias investigativas y metodológicas en estudiantes de pregrado o semilleros conducentes al grado académico.')
ON CONFLICT (id) DO UPDATE SET
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre,
  descripcion_ayuda = EXCLUDED.descripcion_ayuda;

INSERT INTO tipos_financiamiento (id, codigo, nombre, requiere_monto) VALUES
  ('tf-auto', 'AUTOFINANCIADO', 'Autofinanciado', FALSE),
  ('tf-undc', 'FONDO_UNDC', 'Financiamiento Interno UNDC', TRUE),
  ('tf-canon', 'CANON', 'Canon / Subvención Universitaria', TRUE),
  ('tf-externo', 'EXTERNO', 'CONCYTEC / ProCiencia / Externo', TRUE)
ON CONFLICT (id) DO UPDATE SET
  codigo = EXCLUDED.codigo,
  nombre = EXCLUDED.nombre,
  requiere_monto = EXCLUDED.requiere_monto;
