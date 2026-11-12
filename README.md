# INGENIA UNDC — Plataforma de Gestión de Investigación y Titulación
### Unidad de Investigación — Facultad de Ingeniería / Universidad Nacional de Cañete (UNDC)

[![Licencia SUNEDU](https://img.shields.io/badge/SUNEDU-Licenciada-0b3d91?style=for-the-badge)](https://www.undc.edu.pe)
[![Plataforma INGENIA](https://img.shields.io/badge/INGENIA-v2.0.0-d4af37?style=for-the-badge)](http://localhost:3000)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev)
[![Tests Passing](https://img.shields.io/badge/Tests-67%2F67%20PASS-16a34a?style=for-the-badge)](http://localhost:3000)

---

## 🏛️ Descripción del Sistema

**INGENIA UNDC** es la plataforma web institucional para la **Gestión de Investigación y Titulación Profesional** desarrollada para la **Facultad de Ingeniería de la Universidad Nacional de Cañete (UNDC)**, alineada a la **Ley Universitaria N° 30220**, el modelo de licenciamiento **SUNEDU**, y las directivas de **CONCYTEC / RENATI / ALICIA**.

El sistema articula transversalmente los dos grandes macroprocesos de la investigación universitaria:
1. **Proceso 1: Gestión de Titulación Profesional (7 Etapas)**: Desde la solicitud inicial de usuario y asesoría mediante Formato A1 hasta la publicación en acceso abierto en el Repositorio Institucional y la expedición de la Constancia de Entrega Final para el Diploma Oficial de Título.
2. **Proceso 2: Gestión de Ferias de Investigación (FINFO & Logística)**: Planificación operativa articulada a la plataforma **CEPLAN** y Meta POI, contrataciones logísticas bajo la Ley de Contrataciones del Estado (TDR) y liquidación presupuestal en las 4 fases del **SIAF-SP** (*Compromiso, Devengado, Girado y Pagado*).

---

## 🚀 Guía Rápida de Instalación y Ejecución Local

Para clonar y poner en marcha el proyecto en tu computadora, sigue estos pasos:

### 1. Clonar el Repositorio
```bash
git clone https://github.com/luz-espinoz/ingenia-undc.git
cd ingenia-undc
```

### 2. Instalar Dependencias
```bash
npm install
```

### 3. Iniciar el Servidor de Desarrollo
```bash
npm run dev
```

La aplicación iniciará automáticamente y estará disponible en:
👉 **`http://localhost:3000`**

### 4. Ejecutar Suite de Pruebas Automatizadas (Opcional)
Para validar las 67 reglas de negocio institucionales y trazabilidad:
```bash
npm test
```

---

## 🎨 Identidad Visual y Tecnológica

- **Frontend:** React 18 + TypeScript + Vite 6
- **Estilos:** Tailwind CSS con diseño responsivo (Mobile-First y Glassmorphism en Desktop)
- **Paleta Oficial UNDC:**
  - Azul Primario Institucional: `#0b3d91`
  - Azul Secundario: `#145da0`
  - Dorado Acanto: `#d4af37`
  - Fondo Canvas Nocturno: `#071633`
  - Fondo Claro de Trabajo: `#f4f6f9`
- **Iconografía:** Lucide React + Gráficos Vectoriales SVG inline

---

## 🔄 Macroprocesos y Flujo de Actividades

### Proceso 1: Gestión de Titulación (7 Etapas Regulatorias)

```mermaid
flowchart TD
    E1["Etapa 1: Solicitud y Designación de Asesor<br/>(8 Actividades • BOT Duplicidad • Padrón Docente • RD Asesor)"] --> E2["Etapa 2: Registro de Proyecto y Solicitud de Jurado<br/>(FUT • V°B° Asesor • Sesión Comité Terna)"]
    E2 --> E3["Etapa 3: Revisión y Dictamen del Proyecto<br/>(15 Días • Dictámenes de 3 Jurados • RD Aprobación Proyecto)"]
    E3 --> E4["Etapa 4: Ejecución e Informes Parciales<br/>(Línea de Tiempo 90, 180 y 270 días • Desbloqueo Informe Final)"]
    E4 --> E5["Etapa 5: Evaluación de Informe Final y Programación<br/>(Aptitud • Validación de Tasas • RD Sustentación Paraninfo)"]
    E5 --> E6["Etapa 6: Sustentación Pública y Levantamiento<br/>(Defensa • Calificación de Jurados • Acta Oficial • Hoja Conformidad)"]
    E6 --> E7["Etapa 7: Repositorio Institucional y Cierre<br/>(Metadatos Dublin Core • Constancia Repositorio ALICIA • Título)"]
```

---

### Proceso 2: Gestión de Ferias de Investigación (FINFO & Logística)

Dividido en dos subprocesos institucionales con **10 actividades exactas**:

```mermaid
flowchart LR
    subgraph SP21["Subproceso 2.1: Planificación y Presupuesto CEPLAN"]
        A1["1. Plan Trabajo FINFO<br/>(Unidad de Inv.)"] --> A2["2. Derivar a Decanato<br/>(Oficio STD N° 0128)"]
        A2 --> A3["3. Evaluar Presupuesto<br/>(OPP / CEPLAN / POI)"]
        A3 --> A4["4. Emitir RD Feria<br/>(Decanato RD-0440)"]
        A4 --> A5["5. Desarrollar Feria<br/>(Campus San Luis)"]
    end

    subgraph SP22["Subproceso 2.2: Adquisición Logística y Pago SIAF-SP"]
        A4 -.-> A6["6. Formular TDR<br/>(Stands, Sonido, Medallas)"]
        A6 --> A7["7. Tramitar DGA<br/>(Proveído STD)"]
        A7 --> A8["8. Cotizar y Orden<br/>(Abastecimiento OCS-001842)"]
        A5 & A8 --> A9["9. Conformidad Técnica<br/>(Informe INF-CONF-015)"]
        A9 --> A10["10. Pago SIAF-SP<br/>(Compromiso ➔ Devengado ➔ Girado ➔ Pagado)"]
    end
```

---

## 👥 Matriz de Roles y Perfiles Institucionales (12 Roles)

| Rol Institucional | Titular Representativo | Responsabilidad Clave |
|---|---|---|
| **Tesista / Graduando** | Bach. Carlos Alberto Mendoza Vega | Registro de tema, Formato A1, FUT, informes trimestrales y sustentación. |
| **Asesor / Coasesor** | Dr. Víctor Raúl Sánchez Paredes | V°B° de proyecto, calificación de informes a 90/180/270 días. |
| **Unidad de Investigación** | Dra. Elizabeth Ramos Huamán | Dirección de investigación, informes técnicos de viabilidad, FINFO y constancias. |
| **Comité de Investigación** | Dr. Manuel Antonio Zegarra Cuya | Evaluación ética/metodológica y propuesta de terna de jurados. |
| **Jurado Evaluador** | Dr. Roberto Carlos Flores Díaz | Dictamen de proyecto (15 días), aptitud y calificación de defensa. |
| **Decanato de Facultad** | Dr. Fernando Morales Bustamante | Emisión de Resoluciones Decanales oficiales (Asesor, Jurado, Sustentación, FINFO). |
| **Mesa de Partes (STD)** | Lic. Juana María Valdivia Cruz | Recepción física/digital, asignación de número STD y derivación. |
| **Biblioteca Central** | Lic. Miguel Ángel Chumpitaz Lara | Control Dublin Core, depósito en Repositorio ALICIA/RENATI y constancias. |
| **OPP (Planificación)** | Econ. Roberto Carlos Benavente | Certificación en CEPLAN, vinculación a Meta POI y clasificador de gasto. |
| **DGA (Administración)** | Mg. Carlos Alberto Yactayo | Proveído de autorización administrativa y supervisión financiera. |
| **Oficina de Abastecimiento** | Lic. Javier Miranda Castro | Estudio de mercado, cuadro comparativo de 3 postores RNP y Orden OCS. |
| **Contabilidad / Tesorería**| C.P.C. Patricia Mendoza Cuya | Procesamiento de las 4 fases SIAF-SP (Compromiso, Devengado, Giro CUT y Abono CCI). |

---

## 📦 Acervo Documentario Oficial Emitido (Visor `DocumentViewerModal`)

El sistema cuenta con plantillas oficiales que incluyen membrete institucional UNDC, código QR criptográfico, código de barras y firma digital:
1. `FUT` — Formato Único de Trámite Institucional (Mesa de Partes).
2. `FORMATO_A1` — Solicitud de Aprobación de Plan de Tesis y Designación de Asesor.
3. `INFORME_TECNICO` — Informe Técnico de Procedencia de Asesoría de Tesis (Unidad de Investigación).
4. `RESOLUCION_ASESOR` — Resolución Decanal de Designación de Asesor de Tesis.
5. `CERTIFICADO_ANTIPLAGIO` — Reporte de Verificación de Originalidad y No Duplicidad.
6. `RESOLUCION_JURADOS` — Resolución Decanal de Aprobación de Terna de Jurados.
7. `ACTA_COMITE` — Acta de Sesión de Comité de Investigación y Propuesta de Jurados.
8. `FORMATO_DICTAMEN` — Dictamen Individual de Proyecto de Investigación.
9. `RESOLUCION_APROBACION_PROYECTO` — Resolución Decanal de Aprobación de Proyecto.
10. `RESOLUCION_SUSTENTACION` — Resolución Decanal de Fijación de Fecha y Hora de Sustentación.
11. `ACTA_SUSTENTACION` — Acta Oficial de Sustentación Pública y Calificación.
12. `HOJA_CONFORMIDAD` — Hoja de Levantamiento de Observaciones Finales.
13. `CONSTANCIA_REPOSITORIO` — Constancia Oficial de Depósito en Repositorio Digital UNDC / ALICIA.
14. `CONSTANCIA_ENTREGA_FINAL` — Constancia de Cierre y Trámite Concluido para Diploma de Grado.
15. `PLAN_TRABAJO_FINFO` — Plan de Trabajo y Presupuesto de Ferias de Investigación.
16. `CERTIFICACION_CEPLAN_OPP` — Certificación Presupuestaria de Crédito Presupuestario (CCP).
17. `RESOLUCION_FINFO` — Resolución Decanal de Aprobación de la Feria Científica FINFO.
18. `TDR_LOGISTICO` — Términos de Referencia para Adquisición de Bienes y Servicios.
19. `ORDEN_SERVICIO_FINFO` — Orden de Compra / Servicio Oficial para Contratista RNP.
20. `CONFORMIDAD_LOGISTICA` — Informe Técnico de Conformidad de Recepción de Prestación.
21. `EXPEDIENTE_SIAF` — Resumen de Trazabilidad Financiera y Fases del Gasto SIAF-SP.

---

## 🏛️ Créditos Institucionales

**Universidad Nacional de Cañete (UNDC)**  
Facultad de Ingeniería • Escuela Profesional de Ingeniería de Sistemas  
*Cañete, Lima - Perú*
