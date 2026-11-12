<div align="center">

### **UNIVERSIDAD NACIONAL DE CAÑETE**
*“Principio Activo Innovador y Humanista”*  
**FACULTAD DE INGENIERÍA**  
**ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS**

<br/>

*(Escudo Oficial de la Universidad Nacional de Cañete — `/logo-undc.png`)*

<br/>

## **INFORME TÉCNICO DE EVIDENCIAS DE DESPLIEGUE Y FUNCIONALIDAD DE SOFTWARE**
### **PRÁCTICAS PRE PROFESIONALES — II**

*“Implementación y Despliegue de la Plataforma Web de Gestión de Titulación (Sistema de la Unidad de Investigación) y Ferias de Investigación (FINFO) para la Facultad de Ingeniería, 2026”*

</div>

<br/>

Realizado en:  
**UNIDAD DE INVESTIGACIÓN — FACULTAD DE INGENIERÍA (UNDC).**

| Campo | Detalle Institucional |
|:---|:---|
| **Área / Dependencia** | Unidad de Investigación — Facultad de Ingeniería (UNDC) |
| **Autor / Desarrollador** | **[Tu Nombre Completo]** |
| **Asesor / Jefe inmediato** | **[Nombre del Asesor o Jefe inmediato]** |
| **Entorno de Despliegue** | `http://localhost:3000` (Vite 6.0 / React 18 / TypeScript 5.7) |
| **Fecha de reporte** | Noviembre de 2026 |

<div align="center">

Cañete — Lima — Perú · 2026

</div>

---

## 1. PORTADA INSTITUCIONAL Y DATOS GENERALES

El presente documento técnico consolida las evidencias de configuración, despliegue, pruebas funcionales, validación de reglas normativas de extremo a extremo (E2E) y soporte operativo presencial correspondientes al sistema web implementado para la **Unidad de Investigación de la Facultad de Ingeniería de la Universidad Nacional de Cañete (UNDC)**, elaborado conforme a los lineamientos académicos de la **Escuela Profesional de Ingeniería de Sistemas**.

| **DATOS GENERALES DEL PROYECTO** | **DETALLE INSTITUCIONAL** |
|:---|:---|
| **Universidad:** | Universidad Nacional de Cañete (UNDC) — Licenciada por SUNEDU |
| **Facultad:** | Facultad de Ingeniería |
| **Escuela Profesional:** | Escuela Profesional de Ingeniería de Sistemas |
| **Título del Proyecto:** | Implementación y Despliegue de la Plataforma Web de Gestión de Titulación (Sistema de la Unidad de Investigación) y Ferias de Investigación (FINFO) para la Facultad de Ingeniería, 2026 |
| **Autor / Desarrollador:** | **[Tu Nombre Completo]** |
| **Asesor / Jefe inmediato:** | **[Nombre del Asesor / Jefe inmediato]** |
| **Área / Dependencia:** | Unidad de Investigación - Facultad de Ingeniería (UNDC) |
| **Entorno de Ejecución:** | `http://localhost:3000` |
| **Fecha de reporte:** | Noviembre de 2026 |

---

## 2. INTRODUCCIÓN Y OBJETIVOS DEL DESPLIEGUE

### 2.1 Introducción
En el contexto de la mejora continua y la modernización de los servicios universitarios dispuesta por la **Ley Universitaria N° 30220** y los estándares institucionales de la Universidad Nacional de Cañete (UNDC), la Unidad de Investigación de la Facultad de Ingeniería administra de forma permanente los trámites conducentes a la titulación profesional y la ejecución integral de las Ferias de Investigación (FINFO). El manejo tradicional en soporte físico limitaba la visibilidad en tiempo real del estado de cada expediente, dificultaba el monitoreo estricto de los plazos reglamentarios y generaba reprocesos administrativos entre dependencias.

Con el objeto de superar dichas brechas operativas, se desarrolló y desplegó una plataforma web multi-rol diseñada para articular el trabajo de doce (12) perfiles universitarios diferenciados. En el **Proceso de Titulación Profesional**, el sistema automatiza secuencialmente las **siete (7) etapas normativas**, incorporando controles reglamentarios críticos tales como:
1. **Control de asesorías con límite de 3 tesistas por docente:** Validación de carga académica de los docentes investigadores al momento de emitir el Informe Técnico de designación en la Unidad de Investigación.
2. **Designación de jurados titulares y accesitarios:** Conformación colegiada propuesta por el Comité de Investigación e integrada por tres (3) miembros titulares (Presidente, Secretario, Vocal) y un (1) docente accesitario oficializados mediante Resolución Decanal.
3. **Seguimiento de informes de avance trimestrales:** Control progresivo y bloqueo secuencial a los 90, 180 y 270 días con conformidad previa del asesor para habilitar la entrega del Informe Final.
4. **Verificación de similitud y originalidad:** Análisis algorítmico en tiempo real del título y propuesta frente a registros previos para detectar duplicidad temática y garantizar el umbral máximo de similitud permitido por reglamento (≤ 15%).

Asimismo, la plataforma integra el **módulo de gestión logística y financiera de Ferias FINFO**, abarcando desde la planificación operativa y articulación al POI en CEPLAN hasta la formulación de Términos de Referencia (TDR), emisión de Órdenes de Compra/Servicio (OCS), conformidad técnica de recepción y seguimiento de las cuatro fases del gasto en el SIAF-SP (*Compromiso, Devengado, Girado y Pagado*).

### 2.2 Objetivos del Despliegue

#### Objetivo General
Desplegar, configurar y validar operativamente la plataforma web multi-rol para la gestión integral de titulación profesional y Ferias de Investigación (FINFO) en la Unidad de Investigación de la Facultad de Ingeniería de la UNDC, asegurando la disponibilidad del sistema, la trazabilidad de expedientes y el cumplimiento automatizado de los reglamentos universitarios.

#### Objetivos Específicos
1. **Configurar los parámetros de conexión, variables de entorno y estructura de desarrollo:** Implementar la base técnica del proyecto con React 18, TypeScript 5.7, Vite 6.0 y la capa transaccional `dbService` (`src/services/db.ts`).
2. **Implementar la autenticación minimalista y control de acceso basado en roles (RBAC):** Proveer un portal de inicio de sesión institucional limpio y restringir el menú lateral de una sola línea al flujo exclusivo de cada uno de los 12 roles.
3. **Automatizar la gestión de expedientes, bandejas STD y emisión de constancias:** Garantizar la verificación de originalidad y similitud, control de plazos de 90/180/270 días, carga de documentos PDF, gestión de bandejas de la Unidad de Investigación y emisión oficial de 18 documentos en PDF con sellos digitales QR SHA-256.
4. **Certificar la estabilidad del sistema en entorno real:** Ejecutar la batería de pruebas funcionales y E2E (67 aserciones automatizadas) y realizar soporte operativo presencial en las instalaciones de la Facultad de Ingeniería.

---

## 3. CONFIGURACIÓN Y ENTORNO DE DESARROLLO

### 3.1 Configuración de Parámetros de Conexión y Variables de Entorno
El código fuente del sistema fue organizado bajo una arquitectura modular orientada a componentes y separación de responsabilidades en **Visual Studio Code**. La configuración de parámetros operacionales, rutas y variables de entorno del sistema se estructura a través de los siguientes archivos clave:
- **`package.json`:** Especifica la configuración general del paquete (`version: 1.0.0`, `type: "module"`), las dependencias de interfaz (`react` `18.3.1`, `react-dom` `18.3.1`, `lucide-react` `0.469.0`, `clsx`, `tailwind-merge`), compilación (`typescript` `5.7.3`, `vite` `6.0.7`, `tailwindcss` `3.4.17`) y comandos operativos (`dev:frontend`, `build`, `test`).
- **`vite.config.ts` y `tsconfig.json`:** Establecen la resolución de módulos ESM, el puerto predeterminado del servidor web (`3000`), la inyección de variables de entorno de compilación (`VITE_*`) y las directivas estrictas de tipado estático de TypeScript (`strict: true`).
- **`src/services/db.ts`:** Define la capa de conexión y persistencia estructurada (`dbService`), declarando las llaves transaccionales de almacenamiento y sincronización entre roles para usuarios, expedientes de titulación, jurados titulares/accesitarios, informes parciales de avance, notificaciones y registros de ferias FINFO.
- **`tailwind.config.js`:** Configura los tokens visuales de identidad de la UNDC (`undc-primary`, `undc-secondary`, `undc-accent`).

***Figura 1. Configuración del sistema y parámetros en Visual Studio Code***  
Visualización de la estructura del proyecto en Visual Studio Code, mostrando el archivo de configuración de servicios/parámetros y las variables del entorno local de desarrollo.

> **[INSERTAR FIGURA 1: Captura de pantalla del código fuente o configuración principal en Visual Studio Code]**

---

### 3.2 Ejecución y Despliegue del Entorno Local y Contenedores
El sistema web se despliega localmente mediante el entorno de ejecución **Node.js** y el servidor de desarrollo **Vite 6.0.7** ejecutando el script `npm run dev:frontend`, lo cual levanta el servicio en el puerto `3000` (`http://localhost:3000`) con recarga en caliente de módulos (HMR). Para la generación del paquete productivo (`npm run build`), el compilador ejecuta el chequeo integral de tipos (`tsc`) seguido del empaquetado optimizado de Rollup (`vite build`), transformando los **1,659 módulos** de la aplicación sin errores hacia la carpeta `dist/`, apta para su despliegue inmediato en servidor web institucional o contenedorización mediante Docker / Nginx.

***Figura 2. Ejecución del entorno de despliegue en servidor local / contenedores***  
Verificación de la ejecución activa del servidor web local en el puerto `3000` o entorno de contenedores con los servicios operativos correspondientes al sistema de la Unidad de Investigación.

> **[INSERTAR FIGURA 2: Captura de pantalla del entorno de contenedores o servicios corriendo]**

---

## 4. MÓDULOS PRINCIPALES Y FUNCIONALIDAD DEL SISTEMA

### 4.1 Autenticación Institucional y Login Minimalista
La interfaz de inicio de sesión presenta un diseño minimalista y de alta legibilidad estructurado en dos columnas: en la zona institucional izquierda resalta el **escudo oficial de la Universidad Nacional de Cañete**, la acreditación de licenciamiento SUNEDU y el resumen funcional de los dos macroprocesos (Titulación y Ferias FINFO); en la zona derecha interactiva se dispone el portal de acceso seguro con soporte para el **Formulario de Credenciales** (selector de rol institucional, correo institucional `@undc.edu.pe` y clave) y un acceso ágil de **Ingreso Rápido por Rol (1 Clic)** que permite validar de forma inmediata los doce (12) perfiles operativos del sistema.

***Figura 3. Verificación de la interfaz de inicio de sesión con el escudo de la UNDC***  
Comprobación de la pantalla de Login institucional minimalista ejecutándose en `http://localhost:3000`, mostrando el escudo oficial de la UNDC y el selector de acceso por roles.

> **[INSERTAR FIGURA 3: Captura de pantalla de la pantalla de inicio de sesión con el escudo de la UNDC]**

---

### 4.2 Panel de Control (Dashboard) y Menús Laterales Limpios de Una Sola Línea
Una vez autenticado el usuario, el sistema enruta automáticamente hacia el panel exclusivo de su rol. El diseño privilegia la limpieza visual y la usabilidad:
- **Barra Lateral Izquierda (`Sidebar.tsx`):** Presenta en la cabecera un único botón institucional destacado (**Resumen General**) y debajo la secuencia de actividades en **formato limpio de una sola línea horizontal por módulo** (número de orden a la izquierda, nombre conciso del paso al centro e ícono de estado a la derecha: completado, en curso o bloqueado), eliminando subtítulos redundantes.
- **Área Central y Resumen de Expedientes:** En la vista de Resumen General se muestran los indicadores ejecutivos de avance por etapa, asesor designado (respetando el límite máximo de 3 tesistas por docente), jurados titulares y accesitario, código de expediente STD y acceso directo en un clic a cada módulo de trabajo sin desplazamiento vertical innecesario.

***Figura 4. Visualización del Panel de Control general y menú lateral de una sola línea***  
Revisión del Dashboard principal mostrando el Resumen General del expediente, indicadores de avance y la barra lateral izquierda limpia con los módulos organizados en una sola línea.

> **[INSERTAR FIGURA 4: Captura de pantalla del panel general y resumen de expedientes]**

---

### 4.3 Gestión de Expedientes, Bandejas de Trabajo, Control de Plazos y Emisión de Documentos
El núcleo operativo del sistema articula de forma secuencial las actividades de graduandos y autoridades administrativas:

1. **Módulo de Titulación, Verificación de Similitud y Control de Plazos Trimestrales:** En el registro de propuesta (Paso T2), el sistema aplica el control automático de originalidad y verificación de similitud (umbral ≤ 15%), bloqueando temas duplicados. Durante la etapa de ejecución (Paso T6), el componente gráfico `IndicadorPlazosTrimestrales` supervisa el avance obligatorio de los informes a **90, 180 y 270 días**, exigiendo la conformidad secuencial del asesor antes de desbloquear la entrega del Informe Final (Paso T7).
2. **Carga de Documentos PDF y Conformidades:** Permite al graduando adjuntar el Proyecto Formal de Tesis con V°B° del Asesor (Paso T4) y el Informe Final Completo en formato PDF, validando la legibilidad del archivo y generando trazabilidad inmediata hacia la asesoría y la Unidad de Investigación.
3. **Bandejas de Trabajo de la Unidad de Investigación y Sistema de Trámite Documentario (STD):** Centralizan la recepción y derivación de solicitudes (Formato A1, FUT, propuestas de terna de 3 jurados titulares y 1 accesitario), el seguimiento del **límite de hasta 3 tesistas por asesor**, el monitoreo de la Feria FINFO (CEPLAN/SIAF-SP) y la generación de hojas de ruta y notificaciones en `UNDC Mail` con separación de recibidos frente a enviados.
4. **Emisión Oficial de Constancias y 18 Documentos en PDF:** Mediante el visor documental (`DocumentViewerModal.tsx`), la Unidad de Investigación, Decanato, Jurados y Biblioteca Central expiden documentos con membrete oficial, firmas digitales y sello de verificación QR SHA-256, destacando la Constancia de Depósito en el Repositorio Institucional (**ALICIA / RENATI**) y la Constancia de Entrega Final.

***Figura 5. Módulo de titulación, control de originalidad y plazos de 90/180/270 días***  
Verificación de la interfaz de evaluación de similitud/duplicidad y línea temporal trimestral para el control reglamentario de informes parciales de tesis.

> **[INSERTAR FIGURA 5: Captura de pantalla de los módulos de titulación y control de plazos]**

***Figura 6. Interfaz de subida de archivos PDF de Proyecto e Informe Final***  
Comprobación del cargador de archivos PDF con previsualización institucional y verificación del visto bueno otorgado por el docente asesor.

> **[INSERTAR FIGURA 6: Captura de pantalla de subida de archivos PDF y conformidades]**

***Figura 7. Bandejas de trabajo de la Unidad de Investigación y Trámite Documentario (STD)***  
Revisión de las bandejas operativas sincronizadas para la supervisión de expedientes, asignación de asesores dentro del límite reglamentario y seguimiento de derivaciones STD.

> **[INSERTAR FIGURA 7: Captura de pantalla de las bandejas de la Unidad de Investigación y STD]**

***Figura 8. Emisión oficial de constancias y documentos normativos en PDF***  
Verificación del generador oficial de constancias institucionales (Repositorio ALICIA/RENATI y Entrega Final) y formatos normativos en PDF con membrete UNDC y sello digital QR.

> **[INSERTAR FIGURA 8: Captura de pantalla del módulo de emisión de constancias y documentos oficiales PDF]**

---

## 5. EVIDENCIAS DE ACTIVIDADES Y SOPORTE TÉCNICO

### 5.1 Pruebas Funcionales, Pruebas E2E y Soporte Operativo Presencial en la Facultad de Ingeniería
Para certificar la confiabilidad integral de las reglas universitarias antes de su adopción operativa, se ejecutó la suite de pruebas automatizadas E2E implementada en `tests/run-tests.js`, evaluando **67 aserciones críticas distribuidas en 9 suites de validación**: control de permisos por rol (12 perfiles), filtro de originalidad y duplicidad, dictámenes de Etapa 3 (aprobación unánime y rechazo con reinicio), secuencia obligatoria de informes a 90/180/270 días, emisión de constancias de repositorio, liquidación SIAF-SP del módulo FINFO, cobertura de los 18 formatos oficiales y resolución de bucles de excepción. El resultado obtenido fue de **67 pruebas superadas (PASS) y 0 fallidas (100% de éxito)**.

Paralelamente, se ejecutaron actividades de soporte operativo presencial en las instalaciones de la **Facultad de Ingeniería de la UNDC**, realizando despliegues de prueba en red local, verificación de parámetros de conectividad en estaciones clientes, mantenimiento preventivo de puestos de cómputo y jornadas guiadas de validación funcional con usuarios de la Unidad de Investigación.

```text
========================================================================================
                    EVIDENCIAS DEL DESPLIEGUE Y SOPORTE TÉCNICO
                              ACTIVIDADES COMPLEMENTARIAS
========================================================================================
```

***Figura 9. Pruebas de despliegue del sistema en campo***  
El desarrollador realizando pruebas de despliegue local, verificación de acceso desde navegador y validación de conectividad en estaciones de la Facultad de Ingeniería.

> **[INSERTAR FIGURA 9: Fotografía del desarrollador realizando pruebas de despliegue en campo]**

***Figura 10. Configuración técnica de equipos y entorno de red en la Facultad de Ingeniería***  
Labores presenciales de revisión técnica de equipos de cómputo, verificación de conexiones de red y preparación operativa de puestos de trabajo administrativos.

> **[INSERTAR FIGURA 10: Fotografía del desarrollador realizando configuración técnica o soporte físico en campo]**

***Figura 11. Soporte técnico presencial y validación operativa de flujos con usuarios***  
Actividades de acompañamiento técnico presencial, verificación de bandejas de trabajo y pruebas funcionales en vivo con personal de la Unidad de Investigación.

> **[INSERTAR FIGURA 11: Fotografía del desarrollador realizando soporte operativo presencial o validación en campo]**

---

## 6. CONCLUSIONES Y RECOMENDACIONES

### 6.1 Conclusiones
1. **Automatización Integral en la Unidad de Investigación:** La implementación y despliegue de la Plataforma Web de Gestión de Titulación y Ferias FINFO optimiza de manera sustancial los flujos académicos y administrativos de la Facultad de Ingeniería de la UNDC, sustituyendo el seguimiento disperso en papel por bandejas digitales unificadas y auditables.
2. **Cumplimiento Riguroso de la Normativa Universitaria:** El sistema garantiza de forma automatizada reglas reglamentarias clave, incluyendo el control del límite máximo de tres (3) tesistas por docente asesor, la conformación de jurados con miembros titulares y accesitario, la verificación de originalidad y similitud temática, y el control estricto de los informes de avance a 90, 180 y 270 días.
3. **Estandarización Documentaria y Transparencia FINFO:** La integración del visor oficial para los 18 documentos normativos en PDF (desde el Formato A1 hasta la Constancia de Repositorio ALICIA/RENATI y la liquidación SIAF-SP en Ferias FINFO), respaldados con sellos QR criptográficos SHA-256, aporta celeridad, seguridad y trazabilidad en cada trámite institucional.
4. **Solidez Técnica Verificada:** La compilación limpia de producción con TypeScript y Vite (`npm run build`) junto con la aprobación del 100% de las **67 pruebas automatizadas E2E** respaldan la estabilidad funcional del software desplegado en la Facultad de Ingeniería.

### 6.2 Recomendaciones
1. **Despliegue en Servidor Centralizado y Motor PostgreSQL:** Para escalar el uso concurrente hacia todas las escuelas profesionales de la UNDC, se recomienda desplegar el sistema sobre servidores de la Oficina de Tecnologías de la Información (OTI) conectando la capa de servicios a una base de datos relacional PostgreSQL mediante API REST.
2. **Integración Institucional y Firma Digital Certificada:** Vincular el módulo de autenticación minimalista con el directorio institucional (`@undc.edu.pe`) y habilitar firma digital mediante certificados acreditados por RENIEC/INDECOPI bajo la Ley N° 27269 para otorgar plena validez jurídica remota a las resoluciones y actas.
3. **Capacitación Periódica y Mesa de Ayuda:** Programar inducciones al inicio de cada ciclo académico para graduandos, docentes asesores, jurados evaluadores y personal de Mesa de Partes con el fin de maximizar la eficiencia operativa de la plataforma.
4. **Política de Respaldos Automatizados:** Implementar rutinas diarias de respaldo de la base de datos y de los repositorios documentales PDF hacia servidores redundantes para asegurar la continuidad operativa permanente.

---

```text
========================================================================================
                          FIN DEL INFORME TÉCNICO OFICIAL
          Universidad Nacional de Cañete — Facultad de Ingeniería (Perú)
========================================================================================
```

