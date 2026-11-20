# CAPÍTULO IV: DISEÑO METODOLÓGICO

---

## 4.1 Tipo de Investigación

La presente investigación es de **tipo aplicada** (también denominada tecnológica o práctica). Según Hernández-Sampieri y Mendoza (2018), la investigación aplicada tiene como propósito central la resolución de problemas prácticos e inmediatos en un contexto real delimitado, apoyándose en los conocimientos teóricos y metodológicos preexistentes de una disciplina científica.

En este estudio, los fundamentos de la ingeniería de software, las arquitecturas de aplicaciones web de una sola página (SPA), la gestión por procesos de negocio (BPM) y las directivas de interoperabilidad digital se aplican de manera directa para solucionar los cuellos de botella documentales, la falta de trazabilidad y las demoras en la titulación universitaria y gestión de ferias científicas de la Facultad de Ingeniería de la Universidad Nacional de Cañete.

Asimismo, la investigación se enmarca en un **enfoque cuantitativo**, dado que utiliza la recolección secuencial y rigurosa de datos numéricos (tiempos de atención medidos en días hábiles, porcentajes de cumplimiento de plazos y puntuaciones en escala ordinal de Likert) para contrastar estadísticamente las hipótesis formuladas mediante modelos probabilísticos e inferenciales.

Por su alcance y profundidad, el nivel de la investigación es **explicativo**, por cuanto no se limita a describir las deficiencias del proceso tradicional, sino que busca establecer y comprobar la relación de causa-efecto existente entre la implementación del sistema web independiente ($X$) y la optimización de los procesos de gestión universitaria dependientes ($Y$).

---

## 4.2 Diseño de la Investigación

La investigación adopta un **diseño pre-experimental con pre-prueba y post-prueba aplicado a un solo grupo** ($G \: O_1 \: X \: O_2$). De acuerdo con Campbell y Stanley (2015), este diseño permite evaluar el comportamiento de una unidad de estudio antes de la introducción del estímulo experimental ($O_1$), aplicar de manera controlada la variable independiente o tratamiento tecnológico ($X$), y medir posteriormente la variable dependiente ($O_2$) para evaluar el grado de cambio o impacto generado.

### Diagrama del Diseño Pre-Experimental:

$$
\begin{array}{ccccc}
G & : & O_1 & \longrightarrow X \longrightarrow & O_2
\end{array}
$$

Donde:
- **$G$:** Representa al grupo de estudio experimental, conformado por los usuarios directos de los procesos de titulación y ferias formativas de la Facultad de Ingeniería de la UNDC (tesistas, docentes asesores/jurados y personal administrativo).
- **$O_1$:** Representa la observación y medición inicial (**Pre-Test**), realizada sobre la gestión de expedientes físicos, tiempos de atención y trámites manuales previos al despliegue del sistema web.
- **$X$:** Representa el estímulo o tratamiento experimental, constituido por la implementación y uso operativo de la plataforma web **"INGENIA UNDC"** en sus módulos de titulación (Etapas 1 a 7) y ferias FINFO (Subprocesos 2.1 y 2.2).
- **$O_2$:** Representa la observación y medición final (**Post-Test**), ejecutada tras la puesta en marcha del sistema web, evaluando la reducción de tiempos de atención, el nivel de trazabilidad documentaria STD, la articulación presupuestal FINFO y la calidad del seguimiento académico.

---

## 4.3 Método de Investigación

El método general de la investigación es el **método científico**, complementado por dos métodos específicos consustanciales a la ingeniería de sistemas:

1. **Método Hipotético-Deductivo:**  
   Se parte de la formulación de hipótesis científicas deducidas de la teoría de sistemas y de la realidad problemática observada en la UNDC; posteriormente, dichas hipótesis son sometidas a contrastación y refutación empírica mediante la recolección objetiva de datos numéricos y su verificación con pruebas estadísticas de significancia (Popper, 2012).
2. **Método Sistémico e Ingenieril (Ciclo de Vida de Software):**  
   Concibe a la Unidad de Investigación y a las dependencias intervinientes como un sistema sociotécnico compuesto por entradas (solicitudes, planes de tesis, requerimientos de ferias), procesos de transformación (validación antiplagio, dictámenes de jurados, certificaciones presupuestales CEPLAN, emisión de resoluciones) y salidas (actas de sustentación, constancias de repositorio digital y títulos profesionales). Para el desarrollo del software se siguió un ciclo ágil iterativo e incremental basado en el marco de trabajo Scrum.

---

## 4.4 Población y Muestra

### 4.4.1 Población
La población estuvo constituida por la totalidad de los actores que intervienen directamente en los procesos de investigación formativa, titulación profesional y gestión de eventos científicos en la Facultad de Ingeniería de la Universidad Nacional de Cañete durante el año académico 2026.

La población total censada comprende:
- **Egresados y bachilleres** en proceso activo de obtención del título profesional de Ingeniero de Sistemas: 24 tesistas.
- **Docentes ordinarios** de la Facultad de Ingeniería que ejercen funciones de asesores de tesis y jurados evaluadores: 16 docentes (ordinarios en categorías Principal, Asociado y Auxiliar).
- **Autoridades, directivos y personal administrativo/técnico** involucrados en las etapas de aprobación y fiscalización (Directora de la Unidad de Investigación, Decano, Presidente de Comité, encargados de Mesa de Partes, Biblioteca Central, OPP, DGA, Abastecimiento y Tesorería): 8 profesionales.

**Población Total ($N$): 48 personas.**

### 4.4.2 Muestra
Dado que el tamaño de la población es finito y perfectamente cuantificable ($N = 48$), se aplicó un **muestreo censal no probabilístico**, seleccionando al 100% de la población como muestra del estudio ($n = N = 48$). Según Arias (2020), cuando la población es accesible y reducida, el censo muestral elimina el error de muestreo y maximiza la validez interna de los hallazgos.

### Tabla 5: Distribución de la Población y Muestra Estratificada

| Estrato de Usuarios Institucionales | Rol en el Sistema INGENIA | Población ($N$) | Muestra ($n$) | Porcentaje (%) |
|:---|:---|:---:|:---:|:---:|
| **Tesistas / Graduandos** | Tesista (Egresado) | 24 | 24 | 50.0 % |
| **Docentes Asesores y Jurados** | Asesor, Presidente, Secretario, Vocal | 16 | 16 | 33.3 % |
| **Directivos y Comités Académicos** | Dir. Unidad, Decano, Comité Inv. | 3 | 3 | 6.3 % |
| **Soporte Documentario y Biblioteca** | Mesa de Partes (STD), Biblioteca | 2 | 2 | 4.2 % |
| **Órganos de Gestión y Logística** | OPP, DGA, Abastecimiento, Tesorería | 3 | 3 | 6.2 % |
| **TOTAL** | **12 Roles Institucionales** | **48** | **48** | **100.0 %** |

### Criterios de Selección:
- **Criterios de Inclusión:**
  - Egresados de la Escuela Profesional de Ingeniería de Sistemas de la UNDC con plan de estudios culminado al año 2026.
  - Docentes ordinarios de la Facultad de Ingeniería con nombramiento vigente y asignación de carga de asesoría o jurado.
  - Funcionarios y servidores administrativos designados en las áreas de investigación, trámite documentario y administración financiera de la UNDC.
- **Criterios de Exclusión:**
  - Estudiantes de pregrado que no hayan alcanzado la condición de egresados.
  - Docentes contratados con vínculo laboral menor a un semestre o sin asignación de jurado.
  - Personal en licencia temporal por año sabático, salud o comisión de servicios.

---

## 4.5 Lugar de Estudio

El estudio se desarrolló en los ambientes físicos e infraestructura tecnológica de la **Facultad de Ingeniería de la Universidad Nacional de Cañete**, la cual cuenta con presencia distribuida en las siguientes sedes:

1. **Sede Central y Paraninfo Universitario (Casa Blanca):**  
   Ubicada en la Carretera Panamericana Sur Km. 144, distrito de San Vicente de Cañete, provincia de Cañete, departamento de Lima. En este recinto funcionan el Decanato, las ventanillas principales de Mesa de Partes (STD) y el Paraninfo Oficial donde se celebran los actos de sustentación pública (Etapa 6).
2. **Campus Universitario San Luis:**  
   Ubicado en el distrito de San Luis de Cañete. En esta sede se localizan los laboratorios de cómputo de la Escuela Profesional de Ingeniería de Sistemas, los módulos de la Dirección de la Unidad de Investigación y la explanada tecnológica donde se organizan las Ferias de Investigación Científica (FINFO).
3. **Sede Académica Imperial:**  
   Ubicada en el distrito de Imperial, Cañete, donde se ubican aulas de posgrado y bibliotecas especializadas.

---

## 4.6 Técnicas e Instrumentos de Recolección de Datos

Para recoger las evidencias empíricas antes y después de la intervención tecnológica, se seleccionaron dos técnicas principales con sus respectivos instrumentos estructurados:

### 4.6.1 Técnica 1: Encuesta
- **Instrumento:** **Cuestionario Estructurado sobre Gestión de Procesos de Investigación y Titulación**.
- **Características:** Compuesto por 20 reactivos o ítems cerrados formulados en escala de Likert de 5 puntos (1 = Totalmente en Desacuerdo, 2 = En Desacuerdo, 3 = Indiferente/Neutro, 4 = De Acuerdo, 5 = Totalmente de Acuerdo). El instrumento mide las dimensiones de *Funcionalidad/Celeridad*, *Trazabilidad Documentaria STD*, *Control Presupuestal FINFO* y *Calidad del Seguimiento Académico*.
- **Validez de Contenido:** El cuestionario fue evaluado y validado mediante **Juicio de Tres Expertos** (dos Doctores en Ingeniería de Sistemas con especialidad en Gestión de Tecnologías y un Metodólogo de Investigación Universitaria), quienes emitieron un Coeficiente de Validez de Contenido (Aiken) superior a $V = 0.92$, certificando la pertinencia, coherencia y claridad de los reactivos.
- **Confiabilidad:** Se calculó el coeficiente de consistencia interna mediante el estadístico **Alfa de Cronbach**, arrojando un valor de $\alpha = 0.912$, lo cual indica una excelente y sólida confiabilidad interna del instrumento según los estándares de George y Mallery (2020).

### 4.6.2 Técnica 2: Observación Documental Sistemática
- **Instrumento:** **Ficha Técnica de Observación y Registro Temporal de Procesos**.
- **Características:** Instrumento formalizado en hoja de cálculo en el cual se registraron los tiempos reales (en días hábiles) incurridos en cada una de las 7 etapas de titulación (desde la fecha de recepción del Formato A1 hasta la fecha de la Constancia de Entrega Final) y en las 10 actividades de las ferias FINFO (desde el Plan de Trabajo hasta la confirmación de pago interbancario CCI en el SIAF-SP), comparando las series históricas físicas (Pre-Test) frente a las métricas del sistema web (Post-Test).

---

## 4.7 Métodos de Análisis y Procesamiento de Datos

Los datos recolectados en el Pre-Test y Post-Test fueron organizados, tabulados y analizados mediante los softwares estadísticos **IBM SPSS Statistics versión 28** y **Microsoft Excel 365**.

El procedimiento de análisis comprendió las siguientes etapas:

1. **Análisis Estadístico Descriptivo:**  
   Cálculo de medidas de tendencia central (media aritmética, mediana) y medidas de dispersión (desviación estándar, varianza, valores mínimos y máximos). Para las variables cualitativas ordinales se elaboraron tablas de frecuencias absolutas ($f_i$) y relativas porcentuales ($\%$) con sus correspondientes diagramas de barras comparativos.
2. **Prueba de Normalidad de los Datos:**  
   Al tratarse de una muestra de tamaño $n = 48$ ($n < 50$), se seleccionó como prueba de bondad de ajuste la prueba de **Shapiro-Wilk**.  
   - Si el valor de significancia calculada es $p > 0.05$, se asume que los datos provienen de una distribución normal, aplicándose una prueba paramétrica (**Prueba T de Student para muestras relacionadas**).  
   - Si el valor de significancia calculada es $p < 0.05$, se rechaza la normalidad, empleándose la prueba no paramétrica homóloga (**Prueba de Rangos con Signo de Wilcoxon para muestras relacionadas**).
3. **Prueba de Hipótesis Inferencial:**  
   Se contrastaron las diferencias de medias y medianas entre el estado Pre-Test y Post-Test para la hipótesis general y las cuatro hipótesis específicas, fijando un nivel de significancia del $\alpha = 0.05$ (5%) y un nivel de confianza del 95% ($1 - \alpha = 0.95$). La regla de decisión estadística adoptada fue:
   - Si $p\text{-valor} < 0.05$: Se rechaza la hipótesis nula ($H_0$) y se acepta la hipótesis alterna del investigador ($H_1$).
   - Si $p\text{-valor} \ge 0.05$: No se rechaza la hipótesis nula ($H_0$).

