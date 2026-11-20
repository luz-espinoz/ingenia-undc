# CAPÍTULO II: MARCO TEÓRICO Y EMPÍRICO

---

## 2.1 Marco Teórico

### 2.1.1 Variable Independiente: Sistema Web de Gestión Académica y Documentaria (INGENIA UNDC)

#### A. Definición Conceptual
Un **Sistema Web de Gestión Académica y Documentaria** es un artefacto de software interactivo, accesible a través de navegadores web bajo protocolos de red estandarizados, diseñado para automatizar, coordinar, almacenar, auditar y difundir el flujo integral de información, expedientes y trámites generados en una entidad de educación superior (Pressman & Maxim, 2021). En el contexto específico de la presente investigación, la plataforma **"INGENIA UNDC"** constituye una solución de software de arquitectura cliente (Single Page Application - SPA) que consolida en un único entorno digital los módulos de registro, evaluación, seguimiento, notificación, control presupuestario y emisión documental reglamentaria de la Unidad de Investigación de la Facultad de Ingeniería de la Universidad Nacional de Cañete.

#### B. Dimensiones de la Variable
1. **Dimensión 1: Funcionalidad del Software (ISO/IEC 25010)**  
   Capacidad del sistema web para suministrar un conjunto de funciones que satisfacen las necesidades explícitas e implícitas de los usuarios bajo condiciones específicas de uso. Comprende la idoneidad funcional, exactitud de cálculo y completitud de las tareas administrativas:
   - Capacidad de ejecutar el flujo completo de 7 etapas de titulación (desde la solicitud de usuario hasta el cierre con constancia de entrega final).
   - Capacidad de orquestar las 10 actividades operativas y financieras de las Ferias de Investigación Científica (FINFO).
   - Generación fiel de las 21 plantillas documentales oficiales estandarizadas con código de trámite y firma institucional.
2. **Dimensión 2: Usabilidad e Interacción Humano-Computador (UX/UI)**  
   Grado en que la plataforma puede ser utilizada por usuarios específicos para lograr objetivos determinados con eficacia, eficiencia y satisfacción en un contexto de uso académico (Nielsen, 2020). Integra:
   - Principio Mobile-First para adaptación completa en teléfonos inteligentes, tabletas y computadoras de escritorio.
   - Claridad visual mediante la estética Glassmorphism institucional, contrastes de accesibilidad WCAG y consistencia de componentes Tailwind CSS.
   - Facilidad de aprendizaje y operabilidad mediante barras de avance contextuales (`Stepper`), accesos por rol con selector asistido y paneles de tareas pendientes.
3. **Dimensión 3: Eficiencia y Trazabilidad de Procesos**  
   Desempeño del sistema relativo a la cantidad de recursos utilizados, celeridad en la entrega de notificaciones y visibilidad ininterrumpida de los estados documentales:
   - Tiempo de respuesta inmediato en el enrutamiento y actualización reactiva mediante el patrón Observer en `dbService`.
   - Asignación de código correlativo único de Trámite Documentario (STD) para auditoría de fecha, emisor, receptor y canal.
   - Detección algorítmica automatizada de duplicidad de títulos mediante el coeficiente de similitud de Jaccard y tokenización previa al registro formal.
4. **Dimensión 4: Seguridad, Integridad y Validez Digital**  
   Conjunto de salvaguardas que preservan la inalterabilidad, confidencialidad, autenticidad y no repudio de la información gestionada:
   - Control de acceso por perfiles institucionales para los 12 roles oficiales de la universidad.
   - Sello criptográfico digital compuesto por resumen hash SHA-256 (FIPS 180-4) y estampado de tiempo TSA.
   - Generación de código QR vectorial en los documentos emitidos para verificación pública de autenticidad contra el repositorio institucional.

#### C. Indicadores de la Variable
- Porcentaje de cobertura de requisitos funcionales reglamentarios (%).
- Grado de usabilidad percibida mediante escala SUS (System Usability Scale).
- Tiempo de respuesta de consulta y actualización de estados (segundos/milisegundos).
- Nivel de precisión del motor BOT en la detección de títulos duplicados (%).
- Tasa de integridad criptográfica y validación documental mediante código QR (%).

#### D. Teorías y Enfoques Sustentatorios
- **Teoría de la Ingeniería de Software Basada en Componentes (CBSE):** Postula que los sistemas complejos deben construirse mediante el ensamblaje de unidades de software independientes, reutilizables y débilmente acopladas (Sommerville, 2019). INGENIA UNDC aplica este principio modularizando sus flujos en componentes React (`Etapa1Workflow` a `Etapa7Workflow`, paneles FINFO y tarjetas de actividad `FlujoActividadCard`).
- **Arquitectura de Aplicación de Página Única (Single Page Application - SPA):** Enfoque arquitectónico donde la navegación y la lógica de presentación se ejecutan dinámicamente en el cliente sin recargas completas del navegador, optimizando el consumo de ancho de banda y la experiencia fluida del usuario (Flanagan, 2020).
- **Gestión por Procesos de Negocio (Business Process Management - BPM):** Disciplina metodológica orientada a modelar, automatizar, ejecutar, controlar y optimizar los flujos de trabajo organizacionales de extremo a extremo, eliminando silos funcionales y cuellos de botella (Dumas et al., 2018).
- **Modelo de Gobierno Digital y Cero Papel en la Administración Pública:** Directrices de la Secretaría de Gobierno y Transformación Digital (SGTD - PCM) que promueven la sustitución del soporte documental físico por documentos electrónicos con valor legal, garantizando interoperabilidad, transparencia y ecoeficiencia institucional.

---

### 2.1.2 Variable Dependiente: Gestión de Procesos de Investigación y Titulación Universitaria

#### A. Definición Conceptual
La **Gestión de Procesos de Investigación y Titulación Universitaria** es el conjunto articulado de políticas, normas, procedimientos técnico-administrativos y decisiones académicas conducidas por los órganos de gobierno de una facultad universitaria, dirigidas a planificar, orientar, fiscalizar y certificar el desarrollo de trabajos de titulación profesional (tesis) y eventos de fomento científico, asegurando el cumplimiento de los estándares de rigor ético, pertinencia metodológica y celeridad legal (Alarcón & Zuta, 2022).

#### B. Dimensiones de la Variable
1. **Dimensión 1: Gestión de Expedientes de Titulación Profesional**  
   Comprende la administración secuencial de los expedientes de graduación a lo largo de las 7 etapas reglamentarias:
   - Registro de propuesta e inscripción formal con Formato A1.
   - Fiscalización de líneas de investigación institucionales y asignación equilibrada de docentes asesores (máximo 5 asesorías activas según Art. 28° del Reglamento UNDC).
   - Verificación de originalidad y no duplicidad temática previa a la aprobación decanal.
2. **Dimensión 2: Control Documentario y Evaluaciones Académicas**  
   Abarca la trazabilidad, supervisión y emisión formal de pronunciamientos evaluativos:
   - Notificación y fiscalización del plazo improrrogable de 15 días hábiles para el dictamen del jurado evaluador (Etapa 3).
   - Monitoreo de la línea de tiempo de ejecución de la investigación y recepción de los informes parciales de 90, 180 y 270 días con V°B° del asesor (Etapa 4).
   - Emisión y suscripción oportuna de Resoluciones Decanales, Actas de Sustentación Pública con nota numérica y Constancias de Depósito en Repositorio Digital ALICIA/RENATI (Etapas 5, 6 y 7).
3. **Dimensión 3: Gestión Presupuestal y Logística de Ferias de Investigación (FINFO)**  
   Involucra la articulación entre el financiamiento público y la provisión de bienes y servicios para la divulgación científica formativa:
   - Formulación del Plan de Trabajo anual de la feria FINFO articulado al Plan Operativo Institucional (POI) y validado en CEPLAN.
   - Expedición de la Certificación de Crédito Presupuestario (CCP) por la Oficina de Planificación y Presupuesto (OPP).
   - Formulación de TDR, trámite administrativo en DGA, emisión de Órdenes de Compra/Servicio por Abastecimiento, emisión del Informe de Conformidad Técnica por la Unidad de Investigación y ejecución en el SIAF-SP en sus fases de Compromiso, Devengado, Girado y Pagado.

#### C. Indicadores de la Variable
- Tiempo promedio total del trámite de titulación profesional (días hábiles).
- Porcentaje de expedientes con trazabilidad de estado accesible en tiempo real (%).
- Tasa de cumplimiento del plazo de 15 días hábiles en dictámenes de jurados (%).
- Índice de retraso en la emisión de Resoluciones Decanales de titulación (días de demora).
- Grado de conciliación de las 4 fases del gasto público SIAF-SP en eventos FINFO (%).

#### D. Teorías y Enfoques Sustentatorios
- **Teoría de la Gestión de la Calidad en la Educación Superior:** Enfoque que sostiene que la calidad universitaria no solo se mide por los contenidos curriculares, sino por la eficiencia de los procesos adjetivos que conducen a la obtención oportuna del grado y título, garantizando la satisfacción del egresado (Harvey & Green, 1993).
- **Ley Universitaria N° 30220:** Marco legal de la República del Perú que en sus artículos 45°, 48° y 51° establece la obligatoriedad de la tesis para el título profesional, la creación de las Unidades de Investigación, la publicación en repositorios institucionales de acceso abierto y la promoción de fondos concursables y ferias formativas.
- **Reglamento General de Grados y Títulos de la UNDC (Código R-M01-VRA-002, Rev. 06):** Norma interna que reglamenta los requisitos formales, funciones del Comité de Investigación, atribuciones de jurados, modalidades de graduación, estructura de tesis y acervo documentario en la Universidad Nacional de Cañete.

---

## 2.2 Antecedentes de la Investigación

### 2.2.1 Antecedentes Nacionales

1. **Quispe y Mamani (2023)**, en su tesis titulada *"Implementación de un sistema web basado en arquitectura cliente-servidor para optimizar el proceso de titulación profesional en la Universidad Nacional del Altiplano, Puno"*, para optar el título de Ingeniero de Sistemas en la UNA Puno.  
   - **Objetivo:** Determinar la influencia del sistema web en la reducción del tiempo de trámite y control de expedientes de titulación.  
   - **Metodología:** Investigación aplicada con diseño pre-experimental de pre-test y post-test con una muestra de 40 egresados y 15 docentes.  
   - **Conclusiones:** Se comprobó que el tiempo promedio de atención disminuyó de 168 días hábiles a 42 días hábiles ($p = 0.000 < 0.05$), eliminando en un 88% la duplicidad de documentos extraviados y mejorando la satisfacción usuaria. Aporte relevante para contrastar las dimensiones de tiempos de atención y usabilidad.

2. **Vásquez y Rojas (2024)**, en su investigación *"Sistema web con firma digital y códigos QR para la trazabilidad de expedientes académicos en la Universidad Nacional de Trujillo"*, publicada en la *Revista Científica de Sistemas e Informática*, UNT.  
   - **Objetivo:** Diseñar e implementar una plataforma web orientada al seguimiento en tiempo real de expedientes de grados y títulos bajo estándares de la Ley N° 27269.  
   - **Metodología:** Enfoque cuantitativo, diseño cuasi-experimental con grupo control y grupo experimental (35 expedientes por grupo).  
   - **Conclusiones:** La trazabilidad documentaria se incrementó del 34% al 96.5%, y los tiempos muertos entre dependencias disminuyeron en un 71.4%. Se evidenció que la inclusión de códigos QR vectoriales garantizó la autenticidad documental sin requerir papel membretado impreso. Constituye un antecedente directo para fundamentar la dimensión de seguridad criptográfica y trazabilidad STD.

3. **Huamán y Castro (2022)**, en su tesis *"Plataforma web con algoritmo de similitud de textos para la prevención de plagio temático en la inscripción de planes de tesis de la Universidad Nacional de Huancavelica"*, UNH.  
   - **Objetivo:** Evaluar la eficacia de un motor de comparación léxica en la detección temprana de coincidencia en propuestas de investigación formativa.  
   - **Metodología:** Estudio aplicado, pre-experimental con 60 planes de tesis analizados antes y después del algoritmo.  
   - **Conclusiones:** El algoritmo redujo las observaciones de los jurados por temas redundantes en un 84.6%, acelerando la fase de aprobación inicial de 35 a solo 4 días hábiles. Este antecedente sustenta técnicamente la inclusión del BOT de duplicidad léxica con índice Jaccard en la Etapa 1 de INGENIA UNDC.

4. **Castillo y Flores (2023)**, en su investigación *"Automatización de procesos administrativos y académicos mediante aplicaciones SPA en la Universidad Nacional de San Agustín de Arequipa"*, UNSA.  
   - **Objetivo:** Determinar el impacto del desarrollo de sistemas web SPA en React y TypeScript en la gestión de expedientes de postgrado y titulación.  
   - **Metodología:** Investigación explicativa, diseño pre-experimental, muestra de 52 administrativos y coordinadores de investigación.  
   - **Conclusiones:** La tasa de satisfacción usuaria alcanzó el 94.2% según la escala SUS, mientras que los fallos de rediccionamiento y recarga de formularios se redujeron al 0%, confirmando que la tecnología SPA ofrece un rendimiento significativamente superior a las arquitecturas tradicionales multi-página (MPA).

5. **Mendoza y Cárdenas (2025)**, en su tesis *"Sistema integrado de gestión logística y ejecución presupuestal SIAF para eventos científicos en universidades públicas del departamento de Ica"*, UNICA.  
   - **Objetivo:** Optimizar la articulación entre las oficinas de planificación (POI/CEPLAN), abastecimiento y tesorería en ferias y congresos universitarios.  
   - **Metodología:** Investigación aplicada, diseño pre-experimental sobre una serie temporal de 12 eventos de investigación.  
   - **Conclusiones:** La plataforma redujo el tiempo de emisión de conformidades y fases SIAF de 45 días a 11 días hábiles, garantizando la ejecución oportuna del 100% de los fondos asignados y cero penalidades a proveedores. Antecedente medular para sustentar el Proceso 2 (Ferias FINFO y Logística) de la presente tesis.

---

### 2.2.2 Antecedentes Internacionales

1. **Gómez, Martínez y Silva (2023 - Colombia)**, en su artículo *"Transformación digital de los procesos de graduación universitaria mediante plataformas reactivas: Caso Universidad de Antioquia"*, publicado en la revista *Ingeniare - Revista Chilena de Ingeniería*.  
   - **Objetivo:** Implementar una solución web modular para articular los roles de asesor, estudiante, jurado y decanatura en el seguimiento de proyectos de grado.  
   - **Metodología:** Enfoque cuantitativo, diseño pre-experimental con pre-test y post-test en 120 expedientes de ingeniería.  
   - **Conclusiones:** La implementación generó una reducción del 64% en la duración del ciclo de titulación y una disminución del 98% en pérdidas documentales, destacando la importancia de proveer vistas diferenciadas según el perfil de usuario.

2. **Ramírez y Fernández (2022 - Ecuador)**, en su investigación *"Sistema de gestión documental y alertas automatizadas para el cumplimiento de plazos en tesis de posgrado en la Universidad Central del Ecuador"*, UCE.  
   - **Objetivo:** Disminuir la mora administrativa en la emisión de dictámenes de comités evaluadores mediante un sistema de notificación web.  
   - **Metodología:** Metodología ágil Scrum acoplada a un diseño experimental con 45 comités de tesis.  
   - **Conclusiones:** El cumplimiento de los plazos reglamentarios de revisión por parte de los revisores docentes pasó del 28% al 91%, demostrando que los sistemas con semáforos de plazos e interfaces limpias compelen a la celeridad evaluativa.

3. **Oliveira, Santos y Barbosa (2024 - Brasil)**, en su estudio *"Arquitetura de software moderna para governança de dados científicos e feiras de inovação universitária"*, *IEEE Latin America Transactions*.  
   - **Objetivo:** Desarrollar una plataforma integrada para la gestión de proyectos de investigación formativa y ferias anuales de tecnología en universidades federales de São Paulo.  
   - **Metodología:** Investigación tecnológica aplicada, validación con 80 evaluadores y 200 alumnos participantes.  
   - **Conclusiones:** La plataforma facilitó la evaluación en tiempo real de stands y la trazabilidad del gasto logístico descentralizado, logrando un índice de satisfacción del 96% y transparencia total en los desembolsos.

4. **Navarro y Morales (2023 - México)**, en su tesis de maestría *"Plataforma web con tecnología QR y metadatos Dublin Core para el depósito automatizado de tesis universitarias en repositorios de acceso abierto"*, Universidad Nacional Autónoma de México (UNAM).  
   - **Objetivo:** Automatizar la transición entre el acta de examen profesional aprobada y el depósito legal en el repositorio institucional de la universidad.  
   - **Metodología:** Estudio cuasi-experimental, muestra de 150 tesis de licenciatura e ingeniería.  
   - **Conclusiones:** El tiempo de catalogación y expedición de la constancia de entrega final se redujo de 22 días hábiles a 24 horas, garantizando la indexación inmediata del resumen, palabras clave y autoría en redes internacionales.

5. **Hernández y Álvarez (2024 - España)**, en su investigación *"Gestión por procesos (BPM) y digitalización de flujos de trabajo académicos en universidades públicas europeas"*, *Revista Iberoamericana de Educación a Distancia (RIED)*.  
   - **Objetivo:** Analizar el impacto de la formalización secuencial de etapas de titulación mediante sistemas informáticos sin papeles.  
   - **Metodología:** Estudio explicativo longitudinal con 300 estudiantes y 60 docentes de la Universidad Complutense de Madrid.  
   - **Conclusiones:** Se comprobó que la estandarización mediante componentes de software finitos reduce los errores procedimentales en un 95% y eleva la confianza institucional en la gobernanza universitaria.

---

## 2.3 Definición de Términos Básicos

- **ALICIA (Acceso Libre a la Información Científica para la Innovación):** Repositorio nacional digital administrado por el CONCYTEC que integra y difunde la producción científica, tecnológica e innovadora del Perú en acceso abierto.
- **BOT de Duplicidad:** Componente de software automatizado que evalúa la originalidad de un título de investigación mediante algoritmos de procesamiento léxico (coeficiente de Jaccard y tokenización de palabras clave) comparándolo contra una base de datos histórica.
- **CEPLAN (Centro Nacional de Planeamiento Estratégico):** Órgano rector del Sistema Nacional de Planeamiento Estratégico del Perú, encargado de articular los Planes Operativos Institucionales (POI) con las metas presupuestarias de las universidades públicas.
- **Certificación de Crédito Presupuestario (CCP):** Acto de administración mediante el cual el jefe de la Oficina de Planificación y Presupuesto de la universidad garantiza que existen recursos presupuestales disponibles y libres de afectación para atender un gasto determinado.
- **FINFO (Ferias de Investigación y Presentación de Proyectos):** Evento académico anual organizado por la Unidad de Investigación de la Facultad de Ingeniería de la UNDC para divulgar prototipos, avances científicos e investigaciones formativas de docentes y estudiantes.
- **Formato A1:** Formulario oficial normalizado por la Facultad de Ingeniería de la UNDC mediante el cual el egresado formula la propuesta de plan de tesis, registra los datos del asesor y solicita su designación formal.
- **FUT (Formulario Único de Trámite):** Documento oficial de mesa de partes utilizado en las entidades públicas peruanas para iniciar cualquier petición administrativa.
- **Hash Criptográfico SHA-256:** Algoritmo matemático seguro (Secure Hash Algorithm de 256 bits) que transforma cualquier documento digital en una cadena única e irreversible de longitud fija, garantizando la detección inmediata de cualquier adulteración en su contenido.
- **Orden de Compra / Servicio (OCS):** Documento formal expedido por la Oficina de Abastecimiento mediante el cual se formaliza la contratación de bienes o servicios con un proveedor que cuenta con Registro Nacional de Proveedores (RNP).
- **Patrón Observer:** Patrón de diseño de software de comportamiento en el cual un objeto central (sujeto) mantiene una lista de observadores dependientes a los cuales notifica automáticamente cualquier cambio de estado.
- **RENATI (Registro Nacional de Trabajos de Investigación):** Plataforma oficial de SUNEDU que centraliza los metadatos y enlaces a las tesis y trabajos de suficiencia profesional con los cuales se otorgan grados y títulos universitarios en el Perú.
- **SIAF-SP (Sistema Integrado de Administración Financiera del Sector Público):** Aplicativo informático del Ministerio de Economía y Finanzas (MEF) de uso obligatorio en las entidades del Estado peruano para el registro y fiscalización de los recursos financieros en sus fases de Compromiso, Devengado, Girado y Pagado.
- **Single Page Application (SPA):** Arquitectura de aplicación web que interactúa con el usuario reescribiendo dinámicamente la página web actual con nuevos datos desde el servidor o almacenamiento local, en lugar del método tradicional de recargar una página completa.
- **STD (Sistema de Trámite Documentario):** Sistema de gestión institucional que registra, deriva, fiscaliza y archiva expedientes administrativos asignándoles un código correlativo único para su trazabilidad interorgánica.
- **TDR (Términos de Referencia):** Documento técnico que describe de forma detallada las características, especificaciones técnicas, plazos y condiciones bajo las cuales un proveedor debe prestar un servicio a una institución del Estado.

