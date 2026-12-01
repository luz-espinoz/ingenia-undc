import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface InstitutionalPdfSection {
  heading: string;
  paragraphs: string[];
}

export interface InstitutionalPdfSpec {
  bannerTitle: string;
  bannerSubtitle: string;
  documentBadge: string;
  title: string;
  dateLine: string;
  metadataRows: Array<{ label: string; value: string }>;
  sections: InstitutionalPdfSection[];
  signerName: string;
  signerRole: string;
  verificationCode: string;
}

const WIN_ANSI_REPLACEMENTS: Record<string, string> = {
  '\u2014': '-',
  '\u2013': '-',
  '\u2212': '-',
  '\u2022': '-',
  '\u2018': "'",
  '\u2019': "'",
  '\u201C': '"',
  '\u201D': '"',
  '\u2026': '...',
  '\u2264': '<=',
  '\u2265': '>=',
  '\u2192': '->',
  '\u2713': '[OK]'
};

/**
 * Normaliza texto UTF-8 a bytes WinAnsi (latin1) y escapa caracteres reservados de literal PDF.
 */
function encodePdfText(input: string): string {
  let text = String(input || '');
  for (const [k, v] of Object.entries(WIN_ANSI_REPLACEMENTS)) {
    text = text.split(k).join(v);
  }
  let safe = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0x5c || code === 0x28 || code === 0x29) {
      safe += '\\' + text[i];
    } else if (code >= 0x20 && code <= 0xff) {
      safe += text[i];
    } else if (code === 0x0a || code === 0x0d || code === 0x09) {
      safe += ' ';
    } else {
      safe += ' ';
    }
  }
  return safe;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  if (!words.length || !words[0]) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Genera un documento PDF 1.4 binario válido multipágina con fuentes Type1 Helvetica + WinAnsiEncoding.
 */
export function generarPdfInstitucionalBuffer(spec: InstitutionalPdfSpec): Buffer {
  const PAGE_W = 595; // A4 pt
  const PAGE_H = 842;
  const MARGIN_X = 50;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const TOP_Y = PAGE_H - 50;
  const BOTTOM_Y = 58;

  type DrawLine = {
    x: number;
    y: number;
    text: string;
    font: 'F1' | 'F2' | 'F3';
    size: number;
    rgb: [number, number, number];
  };

  const pagesOps: string[] = [];
  let ops: string[] = [];
  let cursorY = TOP_Y;

  const startPage = (isFirst: boolean) => {
    ops = [];
    cursorY = TOP_Y;
    // Borde institucional superior e inferior
    ops.push('0.043 0.325 0.580 rg');
    ops.push(`${MARGIN_X} ${PAGE_H - 28} ${CONTENT_W} 4 re f`);
    ops.push('0.961 0.620 0.043 rg');
    ops.push(`${MARGIN_X} ${PAGE_H - 31} ${CONTENT_W} 2 re f`);

    if (isFirst) {
      cursorY -= 8;
      ops.push(`BT /F2 13 Tf 0.043 0.220 0.450 rg ${MARGIN_X} ${cursorY} Td (${encodePdfText(spec.bannerTitle)}) Tj ET`);
      cursorY -= 14;
      ops.push(`BT /F2 9.5 Tf 0.25 0.29 0.35 rg ${MARGIN_X} ${cursorY} Td (${encodePdfText(spec.bannerSubtitle)}) Tj ET`);
      cursorY -= 12;
      ops.push('0.15 0.20 0.28 RG 1.2 w');
      ops.push(`${MARGIN_X} ${cursorY} m ${PAGE_W - MARGIN_X} ${cursorY} l S`);
      cursorY -= 20;

      // Badge / número de documento
      ops.push('0.93 0.96 1.00 rg 0.043 0.325 0.580 RG 0.8 w');
      ops.push(`${MARGIN_X} ${cursorY - 6} ${CONTENT_W} 22 re B`);
      ops.push(`BT /F2 11 Tf 0.043 0.325 0.580 rg ${MARGIN_X + 10} ${cursorY} Td (${encodePdfText(spec.documentBadge)}) Tj ET`);
      cursorY -= 22;

      ops.push(`BT /F3 9 Tf 0.35 0.40 0.48 rg ${MARGIN_X} ${cursorY} Td (${encodePdfText(spec.dateLine)}) Tj ET`);
      cursorY -= 18;

      for (const tLine of wrapText(spec.title, 66)) {
        ops.push(`BT /F2 11.5 Tf 0.06 0.09 0.16 rg ${MARGIN_X} ${cursorY} Td (${encodePdfText(tLine)}) Tj ET`);
        cursorY -= 15;
      }
      cursorY -= 6;
    }
  };

  const flushPage = () => {
    // Pie de página con código de verificación
    const footerText = `UNDC - Plataforma INGENIA UNDC | Verificacion: ${spec.verificationCode}`;
    ops.push('0.80 0.83 0.88 RG 0.5 w');
    ops.push(`${MARGIN_X} ${BOTTOM_Y - 12} m ${PAGE_W - MARGIN_X} ${BOTTOM_Y - 12} l S`);
    ops.push(`BT /F1 8 Tf 0.40 0.45 0.52 rg ${MARGIN_X} ${BOTTOM_Y - 24} Td (${encodePdfText(footerText)}) Tj ET`);
    pagesOps.push(ops.join('\n'));
  };

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < BOTTOM_Y) {
      flushPage();
      startPage(false);
    }
  };

  const drawTextLine = (item: DrawLine) => {
    ops.push(
      `BT /${item.font} ${item.size} Tf ${item.rgb[0].toFixed(3)} ${item.rgb[1].toFixed(3)} ${item.rgb[2].toFixed(3)} rg ${item.x} ${item.y} Td (${encodePdfText(item.text)}) Tj ET`
    );
  };

  startPage(true);

  // Caja de metadatos del expediente
  if (spec.metadataRows.length > 0) {
    for (const row of spec.metadataRows) {
      const wrappedVal = wrapText(`${row.label}: ${row.value}`, 86);
      ensureSpace(wrappedVal.length * 13 + 4);
      wrappedVal.forEach((line, idx) => {
        drawTextLine({
          x: MARGIN_X + 6,
          y: cursorY,
          text: line,
          font: idx === 0 ? 'F2' : 'F1',
          size: 9.5,
          rgb: [0.12, 0.16, 0.24]
        });
        cursorY -= 13;
      });
    }
    cursorY -= 8;
  }

  // Secciones del cuerpo
  for (const sec of spec.sections) {
    ensureSpace(28);
    drawTextLine({
      x: MARGIN_X,
      y: cursorY,
      text: sec.heading,
      font: 'F2',
      size: 10.5,
      rgb: [0.043, 0.325, 0.58]
    });
    cursorY -= 15;

    for (const p of sec.paragraphs) {
      const lines = wrapText(p, 88);
      for (const l of lines) {
        ensureSpace(14);
        drawTextLine({
          x: MARGIN_X + 4,
          y: cursorY,
          text: l,
          font: 'F1',
          size: 9.5,
          rgb: [0.15, 0.18, 0.25]
        });
        cursorY -= 13;
      }
      cursorY -= 4;
    }
    cursorY -= 6;
  }

  // Bloque de firma
  ensureSpace(70);
  cursorY -= 16;
  ops.push('0.15 0.20 0.28 RG 0.8 w');
  ops.push(`${MARGIN_X + 120} ${cursorY} m ${PAGE_W - MARGIN_X - 120} ${cursorY} l S`);
  cursorY -= 14;
  drawTextLine({
    x: MARGIN_X + 135,
    y: cursorY,
    text: spec.signerName,
    font: 'F2',
    size: 10,
    rgb: [0.06, 0.09, 0.16]
  });
  cursorY -= 13;
  drawTextLine({
    x: MARGIN_X + 135,
    y: cursorY,
    text: spec.signerRole,
    font: 'F1',
    size: 9,
    rgb: [0.30, 0.35, 0.42]
  });

  flushPage();

  // Ensamblar objetos PDF con xref exacto en bytes
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length; // 1-indexed
  };

  const catalogObjId = addObj(''); // placeholder 1
  const pagesObjId = addObj(''); // placeholder 2
  const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const font3Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

  const pageIds: number[] = [];
  for (const streamStr of pagesOps) {
    const streamByteLen = Buffer.byteLength(streamStr, 'latin1');
    const contentId = addObj(`<< /Length ${streamByteLen} >>\nstream\n${streamStr}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R /F3 ${font3Id} 0 R >> >> ` +
      `/Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogObjId - 1] = `<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`;
  objects[pagesObjId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  const offsets: number[] = [0];
  let currentOffset = chunks[0].length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(currentOffset);
    const objChunk = Buffer.from(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`, 'latin1');
    chunks.push(objChunk);
    currentOffset += objChunk.length;
  }

  const xrefOffset = currentOffset;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n`, '0000000000 65535 f \n'];
  for (let i = 1; i < offsets.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xrefLines.join('') + trailer, 'latin1'));

  return Buffer.concat(chunks);
}

export function saveGeneratedPdfToUploads(
  uploadsDir: string,
  filenameBase: string,
  spec: InstitutionalPdfSpec
): { filename: string; fullPath: string; buffer: Buffer; sha256: string } {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const cleanBase = path.basename(filenameBase).replace(/[^a-zA-Z0-9._-]/g, '_');
  const ensuredPdf = cleanBase.toLowerCase().endsWith('.pdf') ? cleanBase : `${cleanBase}.pdf`;
  const filename = `${Date.now()}_${ensuredPdf}`;
  const fullPath = path.join(uploadsDir, filename);
  const buffer = generarPdfInstitucionalBuffer(spec);
  fs.writeFileSync(fullPath, buffer);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { filename, fullPath, buffer, sha256 };
}

export interface FormatoF1PdfInput {
  codigoInstitucional: string;
  codigoStd?: string;
  facultad: string;
  escuela: string;
  tesistaNombre: string;
  tesistaCodigo?: string;
  tesistaDni?: string;
  coautorNombre?: string;
  asesorNombre: string;
  coasesorNombre?: string;
  titulo: string;
  resumen?: string;
  objetivoGeneral?: string;
  objetivosEspecificos?: string;
  areaNombre?: string;
  lineaNombre?: string;
  sublineaNombre?: string;
  nivelAcademico?: string;
  modalidad?: string;
  tipoProyecto?: string;
  tipoDiseno?: string;
  tipoInvestigacion?: string;
  financiamiento?: string;
  duracionMeses?: number;
  similitudPorcentaje?: number | null;
  duplicidadValidadaEn?: string | null;
}

export function buildFormatoF1PdfSpec(input: FormatoF1PdfInput): InstitutionalPdfSpec {
  const sim = input.similitudPorcentaje !== undefined && input.similitudPorcentaje !== null
    ? Number(input.similitudPorcentaje)
    : 0;
  const orig = Number(Math.max(0, 100 - sim).toFixed(1));
  const fechaVal = input.duplicidadValidadaEn
    ? new Date(input.duplicidadValidadaEn).toLocaleString('es-PE')
    : new Date().toLocaleString('es-PE');

  return {
    bannerTitle: 'UNIVERSIDAD NACIONAL DE CAÑETE',
    bannerSubtitle: `${String(input.facultad || 'FACULTAD DE INGENIERÍA').toUpperCase()} - UNIDAD DE INVESTIGACIÓN`,
    documentBadge: `FORMATO N° 01 — REGISTRO DE PROYECTO (${input.codigoInstitucional})`,
    title: 'FORMATO N° 01: SOLICITUD DE VERIFICACIÓN DE REQUISITOS Y DESIGNACIÓN DE ASESOR',
    dateLine: `San Vicente de Cañete, ${new Date().toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })}`,
    metadataRows: [
      { label: 'Código Institucional', value: input.codigoInstitucional },
      { label: 'Expediente STD', value: input.codigoStd?.trim() ? input.codigoStd.trim() : 'Pendiente de Mesa de Partes Virtual' },
      { label: 'Escuela Profesional', value: input.escuela },
      {
        label: 'Autor Principal',
        value: `${input.tesistaNombre} (Cod: ${input.tesistaCodigo || '-'} | DNI: ${input.tesistaDni || '-'})`
      },
      ...(input.coautorNombre ? [{ label: 'Coautor', value: input.coautorNombre }] : []),
      {
        label: 'Asesor Propuesto',
        value: input.coasesorNombre
          ? `${input.asesorNombre} | Coasesor: ${input.coasesorNombre}`
          : input.asesorNombre
      },
      {
        label: 'Nivel y Modalidad',
        value: `${input.nivelAcademico || 'PREGRADO'} — ${input.modalidad || input.tipoProyecto || 'Tesis de Pregrado'}`
      },
      {
        label: 'Clasificación',
        value: `${input.tipoProyecto || 'Tesis'} | Diseño: ${input.tipoDiseno || 'Aplicado'} | Investigación: ${input.tipoInvestigacion || 'Aplicada'}`
      },
      {
        label: 'Área de Investigación',
        value: input.areaNombre || 'Área Institucional UNDC'
      },
      {
        label: 'Línea / Sublínea',
        value: `${input.lineaNombre || 'Línea UNDC'} -> ${input.sublineaNombre || 'Sublínea UNDC'}`
      },
      {
        label: 'Duración y Financiamiento',
        value: `${input.duracionMeses || 12} meses | ${input.financiamiento || 'Autofinanciado'}`
      },
      {
        label: 'Sello Originalidad Validada',
        value: `APROBADO — ${orig}% Originalidad (${sim}% Similitud) | Validado el ${fechaVal}`
      }
    ],
    sections: [
      {
        heading: 'I. TÍTULO DEL PROYECTO DE INVESTIGACIÓN:',
        paragraphs: [input.titulo]
      },
      {
        heading: 'II. RESUMEN DE LA PROPUESTA:',
        paragraphs: [
          input.resumen ||
            'Propuesta de investigación científica presentada en el sistema INGENIA UNDC conforme al Reglamento General de Grados y Títulos RCU N° 068-2026-UNDC.'
        ]
      },
      {
        heading: 'III. OBJETIVO GENERAL:',
        paragraphs: [
          input.objetivoGeneral || 'Desarrollar y validar la propuesta de investigación según metodología institucional.'
        ]
      },
      {
        heading: 'IV. OBJETIVOS ESPECÍFICOS:',
        paragraphs: [
          input.objetivosEspecificos || 'Establecer el diagnóstico, modelamiento metodológico y validación de resultados.'
        ]
      },
      {
        heading: 'V. DECLARACIÓN DE REQUISITOS PARA FASE 1 (15 DÍAS HÁBILES):',
        paragraphs: [
          '1. Formulario Único de Trámite (F.U.T.) firmado solicitando designación de asesor y coasesor de proyecto de investigación.',
          '2. FORMATO 01 – Firmado por Asesor, Coasesor (si aplica) y Tesista(s).',
          '3. Grado Académico de Bachiller y/o Historial Académico.'
        ]
      }
    ],
    signerName: input.tesistaNombre,
    signerRole: `Tesista Solicitante | Verificación Anti-Duplicidad: ${orig}% Originalidad`,
    verificationCode: `F01-${input.codigoInstitucional}`
  };
}

export interface FutDesignacionAsesorPdfInput {
  codigoInstitucional: string;
  codigoStd?: string;
  facultad: string;
  escuela: string;
  tesistaNombre: string;
  tesistaCodigo?: string;
  tesistaDni?: string;
  celular?: string;
  email?: string;
  coautorNombre?: string;
  asesorNombre: string;
  coasesorNombre?: string;
  titulo: string;
}

export function buildFutDesignacionAsesorPdfSpec(input: FutDesignacionAsesorPdfInput): InstitutionalPdfSpec {
  const nombreCompleto = (input.tesistaNombre || 'Tesista UNDC').trim();
  const asuntoExacto = `SOLICITO DESIGNACIÓN DE ASESOR Y COASESOR DE PROYECTO DE INVESTIGACIÓN - ${nombreCompleto}`;

  const asesorLimpio = String(input.asesorNombre || '').trim();
  const coasesorLimpio = String(input.coasesorNombre || '').trim();
  const textoPropuestaAsesor = asesorLimpio
    ? `proponiendo como Docente Asesor a ${asesorLimpio}${coasesorLimpio ? ` y como Coasesor a ${coasesorLimpio}` : ''}`
    : `solicitando a la Unidad de Investigación la designación de un Docente Asesor disponible${coasesorLimpio ? ` y considerando como Coasesor a ${coasesorLimpio}` : ''}`;

  return {
    bannerTitle: 'UNIVERSIDAD NACIONAL DE CAÑETE',
    bannerSubtitle: 'FORMULARIO ÚNICO DE TRÁMITE (F.U.T.) — ETAPA 1',
    documentBadge: `F.U.T. DESIGNACIÓN DE ASESOR (${input.codigoInstitucional})`,
    title: asuntoExacto,
    dateLine: `San Vicente de Cañete, ${new Date().toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })}`,
    metadataRows: [
      { label: 'SUMILLA / ASUNTO', value: asuntoExacto },
      { label: 'Dependencia Destino', value: `Unidad de Investigación — ${input.facultad || 'Facultad de Ingeniería'}` },
      { label: 'Código de Proyecto', value: input.codigoInstitucional },
      {
        label: 'N° Trámite STD',
        value: input.codigoStd?.trim() ? input.codigoStd.trim() : 'Pendiente de registro en Mesa de Partes Virtual'
      },
      {
        label: 'Solicitante',
        value: `${nombreCompleto} (Código: ${input.tesistaCodigo || '-'} | DNI: ${input.tesistaDni || '-'})`
      },
      ...(input.coautorNombre ? [{ label: 'Coautor / Segundo Tesista', value: input.coautorNombre }] : []),
      { label: 'Escuela Profesional', value: input.escuela || 'Ingeniería de Sistemas' },
      {
        label: 'Contacto Institucional',
        value: `Correo: ${input.email || '-'} | Celular: ${input.celular || '-'}`
      },
      { label: 'Asesor', value: asesorLimpio || 'Por designar por la Unidad de Investigación' },
      { label: 'Coasesor Propuesto', value: coasesorLimpio || 'No aplica' },
      { label: 'Canal Oficial de Ingreso', value: 'Módulo Interno de Mesa de Partes Virtual INGENIA UNDC — UNDC' }
    ],
    sections: [
      {
        heading: 'I. FUNDAMENTACIÓN DEL PEDIDO:',
        paragraphs: [
          `Que, habiendo registrado satisfactoriamente la propuesta de investigación con código institucional ${input.codigoInstitucional} tras superar el filtro de originalidad en el sistema INGENIA UNDC de la Universidad Nacional de Cañete, recurro a su despacho con el debido respeto para solicitar:`,
          `${asuntoExacto}, respecto al proyecto intitulado: "${input.titulo}", ${textoPropuestaAsesor}, conforme al Reglamento General de Grados y Títulos vigente.`
        ]
      },
      {
        heading: 'II. DOCUMENTOS ADJUNTOS EN MESA DE PARTES VIRTUAL INTERNA:',
        paragraphs: [
          '1. Formulario Único de Trámite (F.U.T.) debidamente firmado por el/los solicitante(s).',
          '2. FORMATO 01 – Firmado por Asesor, Coasesor (si aplica) y Tesista(s).',
          '3. Grado Académico de Bachiller y/o Historial Académico.'
        ]
      },
      {
        heading: 'III. POR LO EXPUESTO:',
        paragraphs: [
          'Ruego a usted acceder a mi solicitud por ser de justicia académica y disponer su derivación a la Unidad de Investigación de la Facultad para la evaluación y emisión del Informe Técnico correspondiente.'
        ]
      }
    ],
    signerName: nombreCompleto,
    signerRole: `Solicitante (${input.escuela || 'UNDC'}) — DNI: ${input.tesistaDni || '-'}`,
    verificationCode: `FUT-ASESOR-${input.codigoInstitucional}`
  };
}

export interface CargoMesaPartesPdfInput {
  codigoStd: string;
  codigoProyecto: string;
  fechaHoraIso?: string;
  tipoPersona?: string;
  dniRemitente: string;
  remitenteNombre: string;
  remitenteEmail?: string;
  remitenteCelular?: string;
  tipoTramite: string;
  asunto: string;
  archivos: Array<{
    tipo_documento: string;
    nombre_archivo: string;
    hash_sha256?: string;
  }>;
}

export function buildCargoMesaPartesPdfSpec(input: CargoMesaPartesPdfInput): InstitutionalPdfSpec {
  const fechaObj = input.fechaHoraIso ? new Date(input.fechaHoraIso) : new Date();
  const fechaHoraLegible = fechaObj.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const digestPayload = JSON.stringify({
    codigoStd: input.codigoStd,
    codigoProyecto: input.codigoProyecto,
    dni: input.dniRemitente,
    tipoTramite: input.tipoTramite,
    asunto: input.asunto,
    archivos: input.archivos.map(a => ({ n: a.nombre_archivo, h: a.hash_sha256 || '' }))
  });
  const sha256Full = crypto.createHash('sha256').update(digestPayload).digest('hex');

  const tipoTramiteLabel: Record<string, string> = {
    FUT_DESIGNACION_ASESOR: 'SOLICITUD DE DESIGNACIÓN DE ASESOR Y COASESOR DE PROYECTO DE INVESTIGACIÓN',
    FUT_DESIGNACION_JURADO: 'SOLICITUD DE DESIGNACIÓN DE JURADO EVALUADOR DE PROYECTO DE TESIS',
    FUT_FECHA_SUSTENTACION: 'SOLICITUD DE FECHA Y HORA DE SUSTENTACIÓN PÚBLICA DE TESIS'
  };

  return {
    bannerTitle: 'UNIVERSIDAD NACIONAL DE CAÑETE',
    bannerSubtitle: 'SISTEMA DE TRÁMITE DOCUMENTARIO (STD) — MESA DE PARTES VIRTUAL INTERNA',
    documentBadge: `CARGO OFICIAL DE RECEPCIÓN N° ${input.codigoStd}`,
    title: `CONSTANCIA DE RECEPCIÓN ELECTRÓNICA — EXPEDIENTE ${input.codigoStd}`,
    dateLine: `Fecha y Hora Exacta de Recepción: ${fechaHoraLegible}`,
    metadataRows: [
      { label: 'N° de Expediente STD', value: input.codigoStd },
      { label: 'Código de Proyecto', value: input.codigoProyecto },
      { label: 'Tipo de Persona', value: input.tipoPersona === 'PERSONA_NATURAL' ? 'Persona Natural — DNI' : input.tipoPersona || 'Persona Natural — DNI' },
      { label: 'Remitente', value: `${input.remitenteNombre} (DNI: ${input.dniRemitente})` },
      { label: 'Contacto', value: `Correo: ${input.remitenteEmail || '-'} | Celular: ${input.remitenteCelular || '-'}` },
      { label: 'Tipo de Trámite', value: tipoTramiteLabel[input.tipoTramite] || input.tipoTramite },
      { label: 'Dependencia Receptora', value: 'Mesa de Partes (STD) — Destino: Unidad de Investigación' },
      { label: 'Sello Criptográfico SHA-256', value: sha256Full.slice(0, 32).toUpperCase() }
    ],
    sections: [
      {
        heading: 'I. ASUNTO REGISTRADO:',
        paragraphs: [input.asunto]
      },
      {
        heading: 'II. RELACIÓN DE ARCHIVOS PDF ADJUNTOS Y VERIFICADOS:',
        paragraphs:
          input.archivos.length > 0
            ? input.archivos.map(
                (a, idx) =>
                  `${idx + 1}. [${a.tipo_documento}] ${a.nombre_archivo}${
                    a.hash_sha256 ? ` (SHA-256: ${a.hash_sha256.slice(0, 16).toUpperCase()}...)` : ''
                  }`
              )
            : ['Sin archivos adjuntos registrados.']
      },
      {
        heading: 'III. CONSTANCIA Y TRAZABILIDAD INSTITUCIONAL:',
        paragraphs: [
          `El presente Cargo acredita el ingreso formal del trámite ${input.codigoStd} en el Módulo Interno de Mesa de Partes Virtual del sistema INGENIA UNDC, asignando el turno de atención al rol Mesa de Partes (STD) para su verificación formal y derivación a la Unidad de Investigación.`
        ]
      }
    ],
    signerName: 'Mesa de Partes Virtual Interna — STD UNDC',
    signerRole: `Sello Electrónico Automatizado | SHA-256: ${sha256Full.slice(0, 20).toUpperCase()}`,
    verificationCode: `QR-STD-${input.codigoStd}-${sha256Full.slice(0, 8).toUpperCase()}`
  };
}

export interface CargoSolicitudUsuarioPdfInput {
  codigoStd: string;
  dniCodigo: string;
  nombresApellidos: string;
  emailInstitucional: string;
  celular?: string;
  escuelaProfesional?: string;
  googleVerificado?: boolean;
  sustentoNombre?: string;
  sustentoHashSha256?: string;
  fechaRecepcionIso?: string;
}

export function buildCargoSolicitudUsuarioPdfSpec(input: CargoSolicitudUsuarioPdfInput): InstitutionalPdfSpec {
  const fechaObj = input.fechaRecepcionIso ? new Date(input.fechaRecepcionIso) : new Date();
  const fechaHoraLegible = fechaObj.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const digestPayload = JSON.stringify({
    codigoStd: input.codigoStd,
    dni: input.dniCodigo,
    nombre: input.nombresApellidos,
    email: input.emailInstitucional,
    escuela: input.escuelaProfesional || '',
    sustentoHash: input.sustentoHashSha256 || ''
  });
  const sha256Full = crypto.createHash('sha256').update(digestPayload).digest('hex');

  return {
    bannerTitle: 'UNIVERSIDAD NACIONAL DE CAÑETE',
    bannerSubtitle: 'MESA DE PARTES VIRTUAL — SISTEMA DE TRÁMITE DOCUMENTARIO (STD)',
    documentBadge: `CARGO DE RECEPCIÓN N° ${input.codigoStd}`,
    title: `SOLICITUD DE CREACIÓN DE USUARIO INGENIA UNDC — EXPEDIENTE ${input.codigoStd}`,
    dateLine: `Fecha y Hora de Recepción: ${fechaHoraLegible}`,
    metadataRows: [
      { label: 'N° de Expediente STD', value: input.codigoStd },
      { label: 'Solicitante', value: `${input.nombresApellidos} (DNI / Código: ${input.dniCodigo})` },
      {
        label: 'Correo Registrado',
        value: `${input.emailInstitucional}${input.googleVerificado ? ' (Verificado con Google)' : ''}`
      },
      { label: 'Celular', value: input.celular || '-' },
      { label: 'Escuela Profesional', value: input.escuelaProfesional || '-' },
      { label: 'Dependencia Receptora', value: 'Mesa de Partes (STD) — Destino: Unidad de Investigación' },
      { label: 'Sello de Integridad SHA-256', value: sha256Full.slice(0, 32).toUpperCase() }
    ],
    sections: [
      {
        heading: 'I. ASUNTO DE LA SOLICITUD:',
        paragraphs: [
          `SOLICITO HABILITACIÓN Y CREACIÓN DE CREDENCIALES DE ACCESO A LA PLATAFORMA INGENIA UNDC — ${input.nombresApellidos.toUpperCase()}`
        ]
      },
      {
        heading: 'II. DOCUMENTO DE SUSTENTO ADJUNTO:',
        paragraphs: [
          input.sustentoNombre
            ? `1. [SUSTENTO PDF] ${input.sustentoNombre}${
                input.sustentoHashSha256 ? ` (SHA-256: ${input.sustentoHashSha256.slice(0, 16).toUpperCase()}...)` : ''
              }`
            : '1. Documento de sustento académico adjunto.'
        ]
      },
      {
        heading: 'III. CONSTANCIA DE RECEPCIÓN:',
        paragraphs: [
          `El presente Cargo acredita la recepción de la Solicitud de Acceso N° ${input.codigoStd} en Mesa de Partes (STD). Una vez revisado el sustento documental y derivado a la Unidad de Investigación para su aprobación, se emitirán las credenciales institucionales de acceso y quedará habilitado el inicio de sesión con cuenta Google o usuario institucional.`
        ]
      }
    ],
    signerName: 'Mesa de Partes Virtual — UNDC',
    signerRole: `Sello de Recepción | SHA-256: ${sha256Full.slice(0, 20).toUpperCase()}`,
    verificationCode: `QR-STD-USR-${input.codigoStd}-${sha256Full.slice(0, 8).toUpperCase()}`
  };
}

function loadUndcLogoJpeg(): { buffer: Buffer; width: number; height: number } | null {
  try {
    const candidates = [
      path.resolve(__dirname, '../../assets/logo-undc.jpg'),
      path.resolve(process.cwd(), 'backend/assets/logo-undc.jpg'),
      path.resolve(process.cwd(), 'assets/logo-undc.jpg')
    ];
    const logoPath = candidates.find(p => fs.existsSync(p));
    if (!logoPath) return null;
    const buffer = fs.readFileSync(logoPath);
    let width = 1024;
    let height = 1024;
    let i = 2;
    while (i + 9 < buffer.length) {
      if (buffer[i] !== 0xff) break;
      const marker = buffer[i + 1];
      const segLen = buffer.readUInt16BE(i + 2);
      if (marker === 0xc0 || marker === 0xc2) {
        height = buffer.readUInt16BE(i + 5);
        width = buffer.readUInt16BE(i + 7);
        break;
      }
      i += 2 + segLen;
    }
    return { buffer, width, height };
  } catch {
    return null;
  }
}

/**
 * Ensambla un PDF 1.4 multipágina válido a partir de streams de operadores por página (fuentes Times-Roman / Times-Bold / Helvetica),
 * con soporte opcional de imagen JPEG embebida (/ImLogo).
 */
function assembleMultiPagePdf(pagesOps: string[], useTimes = true, embedLogo = false): Buffer {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const objects: Buffer[] = [];
  const addObj = (body: string | Buffer): number => {
    objects.push(typeof body === 'string' ? Buffer.from(body, 'latin1') : body);
    return objects.length;
  };

  const fontRegular = useTimes ? 'Times-Roman' : 'Helvetica';
  const fontBold = useTimes ? 'Times-Bold' : 'Helvetica-Bold';
  const fontOblique = useTimes ? 'Times-Italic' : 'Helvetica-Oblique';

  const font1Id = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontRegular} /Encoding /WinAnsiEncoding >>`);
  const font2Id = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontBold} /Encoding /WinAnsiEncoding >>`);
  const font3Id = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontOblique} /Encoding /WinAnsiEncoding >>`);

  let logoObjId: number | null = null;
  if (embedLogo) {
    const logo = loadUndcLogoJpeg();
    if (logo) {
      const imgHeader = Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.buffer.length} >>\nstream\n`,
        'latin1'
      );
      const imgFooter = Buffer.from('\nendstream', 'latin1');
      logoObjId = addObj(Buffer.concat([imgHeader, logo.buffer, imgFooter]));
    }
  }

  const xObjectRes = logoObjId ? ` /XObject << /ImLogo ${logoObjId} 0 R >>` : '';
  const pageIds: number[] = [];
  const pagesObjId = addObj('<< /Type /Pages /Kids [] /Count 0 >>');

  for (const contentStream of pagesOps) {
    const streamBytes = Buffer.from(contentStream, 'latin1');
    const contentId = addObj(
      Buffer.concat([
        Buffer.from(`<< /Length ${streamBytes.length} >>\nstream\n`, 'latin1'),
        streamBytes,
        Buffer.from('\nendstream', 'latin1')
      ])
    );
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R /F3 ${font3Id} 0 R >>${xObjectRes} >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[pagesObjId - 1] = Buffer.from(
    `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`,
    'latin1'
  );
  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`);

  const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  let byteOffset = chunks[0].length;
  const offsets: number[] = [0];

  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    const head = Buffer.from(`${i + 1} 0 obj\n`, 'latin1');
    const tail = Buffer.from('\nendobj\n', 'latin1');
    const full = Buffer.concat([head, objects[i], tail]);
    chunks.push(full);
    byteOffset += full.length;
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, 'latin1'));
  return Buffer.concat(chunks);
}

export interface Formato01OficialData {
  codigoAlumno?: string;
  apellidosNombres?: string;
  emailAlumno?: string;
  coautorCodigo?: string;
  coautorNombre?: string;
  coautorEmail?: string;
  modalidad?: string;
  universidad?: string;
  facultad?: string;
  escuelaProfesional?: string;
  asesor?: string;
  tituloProyecto?: string;
  codigoProyecto?: string;
  resumen?: string;
  objetivoGeneral?: string;
  objetivosEspecificos?: string;
  areaInvestigacion?: string;
  lineaInvestigacion?: string;
  fechaStr?: string;
  esPlantillaEnBlanco?: boolean;
}

/**
 * Genera el FORMATO N° 1 oficial UNDC (Modelo oficial Unidad de Investigación - FIA):
 * Tipografía Times New Roman sobre hoja blanca limpia, secciones I y II exactas,
 * fecha alineada a la derecha y dos recuadros de firma (Tesista y Asesor).
 */
export function generarPdfFormato01EnBlancoBuffer(data: Formato01OficialData = {}): Buffer {
  const PAGE_W = 595;
  const MARGIN_X = 56;
  const RIGHT_X = PAGE_W - MARGIN_X;
  const BOTTOM_SAFE_Y = 62;
  const TOP_CONT_Y = 775;

  const clean = (v?: string | null) => {
    const s = String(v || '').trim();
    return s === '-' || s === 'N/A' || s === 'undefined' || s === 'null' ? '' : s;
  };

  const pages: string[][] = [[]];
  let curPageIdx = 0;
  const curOps = () => pages[curPageIdx];
  const pushNewPage = () => {
    pages.push([]);
    curPageIdx = pages.length - 1;
    return TOP_CONT_Y;
  };

  const estimateWidth = (text: string, font: 'F1' | 'F2' | 'F3', size: number) => {
    let units = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === ' ') units += 0.26;
      else if (/[IÍl1i¡.,:;()\-']/.test(ch)) units += 0.31;
      else if (/[MWÑÁÉÓÚ]/.test(ch)) units += font === 'F2' ? 0.78 : 0.72;
      else if (/[A-Z]/.test(ch)) units += font === 'F2' ? 0.67 : 0.63;
      else units += font === 'F2' ? 0.48 : 0.44;
    }
    return units * size;
  };

  const drawCentered = (ops: string[], y: number, text: string, font: 'F1' | 'F2', size: number) => {
    const approxWidth = estimateWidth(text, font, size);
    const x = Math.max(MARGIN_X, Math.round((PAGE_W - approxWidth) / 2));
    ops.push(`BT /${font} ${size} Tf 0 0 0 rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawText = (ops: string[], x: number, y: number, text: string, font: 'F1' | 'F2' | 'F3', size: number) => {
    ops.push(`BT /${font} ${size} Tf 0 0 0 rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawLine = (ops: string[], x1: number, y1: number, x2: number, y2: number, width = 0.6) => {
    ops.push(`0 0 0 RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  const drawUnderlineText = (ops: string[], x: number, y: number, text: string, font: 'F2', size: number) => {
    drawText(ops, x, y, text, font, size);
    const w = Math.round(estimateWidth(text, font, size));
    drawLine(ops, x, y - 2, x + w, y - 2, 0.75);
  };

  const isBlankTemplate = Boolean(data.esPlantillaEnBlanco);

  const drawFieldOrBlank = (ops: string[], x: number, y: number, val: string, maxChars = 54) => {
    if (val) {
      const line = wrapText(val, maxChars)[0] || val;
      drawText(ops, x, y, line, 'F1', 10);
    } else if (isBlankTemplate) {
      drawLine(ops, x, y - 2, RIGHT_X, y - 2, 0.5);
    }
  };

  const drawParagraphFlow = (
    startY: number,
    val: string,
    blankLinesCount: number,
    lineHeight = 13.5,
    maxChars = 86,
    fontSize = 9.5
  ): number => {
    let curY = startY;
    if (val) {
      const lines = wrapText(val, maxChars);
      for (const l of lines) {
        if (curY - lineHeight < BOTTOM_SAFE_Y) {
          curY = pushNewPage();
        }
        curY -= lineHeight;
        drawText(curOps(), MARGIN_X + 12, curY, l, 'F1', fontSize);
      }
      return curY;
    }
    if (isBlankTemplate) {
      for (let i = 0; i < blankLinesCount; i++) {
        if (curY - 18 < BOTTOM_SAFE_Y) {
          curY = pushNewPage();
        }
        curY -= 18;
        drawLine(curOps(), MARGIN_X + 12, curY, RIGHT_X, curY, 0.5);
      }
    } else {
      curY -= 14;
    }
    return curY;
  };

  const formatModalidad = (raw?: string): string => {
    const m = clean(raw);
    if (!m) return 'Tesis';
    if (m.toUpperCase() === 'TESIS') return 'Tesis';
    return m;
  };

  const codigoAlumno = clean(data.codigoAlumno);
  const apellidosNombres = clean(data.apellidosNombres).toUpperCase();
  const emailAlumno = clean(data.emailAlumno);
  const coautorCodigo = clean(data.coautorCodigo);
  const coautorNombre = clean(data.coautorNombre).toUpperCase();
  const coautorEmail = clean(data.coautorEmail);
  const modalidad = formatModalidad(data.modalidad);
  const universidad = (clean(data.universidad) || 'UNIVERSIDAD NACIONAL DE CAÑETE').toUpperCase();
  const facultad = (clean(data.facultad) || 'FACULTAD DE INGENIERIA').toUpperCase();
  const escuela = clean(data.escuelaProfesional).toUpperCase();
  const asesor = clean(data.asesor).toUpperCase();
  const titulo = clean(data.tituloProyecto).toUpperCase();
  const codigoProyecto = clean(data.codigoProyecto);
  const resumen = clean(data.resumen).toUpperCase();
  const objGeneral = clean(data.objetivoGeneral).toUpperCase();
  const objEsp = clean(data.objetivosEspecificos).toUpperCase();
  const area = clean(data.areaInvestigacion).toUpperCase();
  const linea = clean(data.lineaInvestigacion);
  const fechaStr =
    clean(data.fechaStr) ||
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  // ==================== PÁGINA 1 ====================
  let y = 788;

  drawCentered(curOps(), y, 'UNIVERSIDAD NACIONAL DE CAÑETE', 'F1', 11.5);
  y -= 15;
  drawCentered(curOps(), y, 'FACULTAD DE INGENIERIA', 'F1', 11);
  y -= 15;
  drawCentered(curOps(), y, 'UNIDAD DE INVESTIGACIÓN', 'F1', 11);
  y -= 16;
  drawCentered(curOps(), y, 'SISTEMA DE EVALUACIÓN DEL TRABAJO FINAL DE CARRERA PROFESIONAL', 'F2', 9.8);
  y -= 12;
  drawCentered(
    curOps(),
    y,
    '(Basado en el Modelo de Calidad para la acreditación de las carreras profesionales de Ingeniería y Arquitectura - Dimensión II - Factor 3 - Estandar 47)',
    'F1',
    7.2
  );
  y -= 24;
  drawCentered(curOps(), y, 'FORMATO N° 1', 'F2', 11.5);
  y -= 18;
  drawCentered(curOps(), y, 'REGISTRO DEL PROYECTO DE INVESTIGACIÓN PARA VERIFICACION', 'F2', 13);
  y -= 16;
  drawCentered(curOps(), y, 'DE NO DUPLICIDAD', 'F2', 13);

  y -= 28;
  drawUnderlineText(curOps(), MARGIN_X, y, 'I. DATOS PERSONALES:', 'F2', 10.5);

  y -= 18;
  drawText(curOps(), MARGIN_X + 12, y, '01. DATOS DE LOS ALUMNOS:', 'F2', 10);
  y -= 16;
  drawUnderlineText(curOps(), MARGIN_X + 24, y, 'ALUMNO N°1:', 'F2', 10);

  const labelX = MARGIN_X + 24;
  const fieldX = MARGIN_X + 188;
  y -= 16;
  drawText(curOps(), labelX, y, 'CODIGO:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, codigoAlumno);
  y -= 16;
  drawText(curOps(), labelX, y, 'APELLIDOS Y NOMBRES:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, apellidosNombres);
  y -= 16;
  drawText(curOps(), labelX, y, 'EMAIL:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, emailAlumno);

  if (coautorNombre) {
    y -= 18;
    drawUnderlineText(curOps(), MARGIN_X + 24, y, 'ALUMNO N°2:', 'F2', 10);
    y -= 15;
    drawText(curOps(), labelX, y, 'CODIGO:', 'F2', 10);
    drawFieldOrBlank(curOps(), fieldX, y, coautorCodigo);
    y -= 15;
    drawText(curOps(), labelX, y, 'APELLIDOS Y NOMBRES:', 'F2', 10);
    drawFieldOrBlank(curOps(), fieldX, y, coautorNombre);
    y -= 15;
    drawText(curOps(), labelX, y, 'EMAIL:', 'F2', 10);
    drawFieldOrBlank(curOps(), fieldX, y, coautorEmail);
  }

  y -= 22;
  drawText(curOps(), MARGIN_X + 12, y, '02. MODALIDAD DE TITULACIÓN:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, modalidad);
  y -= 16;
  drawText(curOps(), MARGIN_X + 12, y, '03. UNIVERSIDAD DE ORIGEN:', 'F2', 10);
  drawText(curOps(), fieldX, y, universidad, 'F1', 10);
  y -= 16;
  drawText(curOps(), MARGIN_X + 12, y, '04. FACULTAD:', 'F2', 10);
  drawText(curOps(), fieldX, y, facultad, 'F1', 10);
  y -= 16;
  drawText(curOps(), MARGIN_X + 12, y, '05. ESCUELA PROFESIONAL:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, escuela);
  y -= 16;
  drawText(curOps(), MARGIN_X + 12, y, '06. ASESOR:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, asesor);

  y -= 26;
  drawUnderlineText(curOps(), MARGIN_X, y, 'II. DATOS DEL PROYECTO:', 'F2', 10.5);

  y -= 18;
  drawText(curOps(), MARGIN_X + 12, y, '01. TITULO DEL PROYECTO:', 'F2', 10);
  y = drawParagraphFlow(y - 2, titulo, 3, 13.5, 84, 9.5);

  y -= 20;
  if (y < BOTTOM_SAFE_Y + 20) y = pushNewPage();
  drawText(curOps(), MARGIN_X + 12, y, '02. CÓDIGO DEL PROYECTO:', 'F2', 10);
  drawFieldOrBlank(curOps(), fieldX, y, codigoProyecto);

  y -= 22;
  if (y < BOTTOM_SAFE_Y + 40) y = pushNewPage();
  drawText(curOps(), MARGIN_X + 12, y, '03. RESUMEN DEL PROYECTO:', 'F2', 10);
  y = drawParagraphFlow(y - 2, resumen, 6, 13, 86, 9.3);

  y -= 20;
  if (y < BOTTOM_SAFE_Y + 40) y = pushNewPage();
  drawText(curOps(), MARGIN_X + 12, y, '04. OBJETIVO GENERAL:', 'F2', 10);
  y = drawParagraphFlow(y - 2, objGeneral, 3, 13, 86, 9.5);

  // ==================== PÁGINA 2 ====================
  // En el modelo oficial, 05. OBJETIVOS ESPECIFICOS inicia en página 2
  let y2 = curPageIdx === 0 ? pushNewPage() : y - 22;
  if (y2 < BOTTOM_SAFE_Y + 50) y2 = pushNewPage();

  drawText(curOps(), MARGIN_X + 12, y2, '05. OBJETIVOS ESPECIFICOS:', 'F2', 10);
  y2 = drawParagraphFlow(y2 - 2, objEsp, 8, 13.5, 86, 9.5);

  y2 -= 24;
  if (y2 < BOTTOM_SAFE_Y + 35) y2 = pushNewPage();
  drawText(curOps(), MARGIN_X + 12, y2, '06. ÁREA DE INVESTIGACIÓN:', 'F2', 10);
  y2 -= 16;
  if (area) {
    drawText(curOps(), MARGIN_X + 12, y2, area, 'F1', 10);
  } else if (isBlankTemplate) {
    drawLine(curOps(), MARGIN_X + 12, y2, RIGHT_X, y2, 0.5);
  }

  y2 -= 24;
  if (y2 < BOTTOM_SAFE_Y + 35) y2 = pushNewPage();
  drawText(curOps(), MARGIN_X + 12, y2, '07. LINEA DE INVESTIGACIÓN:', 'F2', 10);
  y2 -= 16;
  if (linea) {
    drawText(curOps(), MARGIN_X + 12, y2, linea, 'F1', 10);
  } else if (isBlankTemplate) {
    drawLine(curOps(), MARGIN_X + 12, y2, RIGHT_X, y2, 0.5);
  }

  // Espacio para Fecha + 2 recuadros de firma (aprox 195pt)
  if (y2 - 195 < BOTTOM_SAFE_Y) {
    y2 = pushNewPage();
  } else {
    y2 -= 44;
  }

  const fechaTexto = `Fecha: Cañete, ${fechaStr}`;
  const fechaX = RIGHT_X - Math.round(estimateWidth(fechaTexto, 'F1', 10.5));
  drawText(curOps(), fechaX, y2, fechaTexto, 'F1', 10.5);

  // Dos recuadros limpios de firma (Tesista y Asesor) idénticos al Formato N° 1 oficial
  const boxW = 198;
  const boxH = 104;
  y2 -= boxH + 34;
  const leftBoxX = MARGIN_X + 22;
  const rightBoxX = RIGHT_X - boxW - 22;

  curOps().push('0 0 0 RG 0.8 w');
  curOps().push(`${leftBoxX} ${y2} ${boxW} ${boxH} re S`);
  curOps().push(`${rightBoxX} ${y2} ${boxW} ${boxH} re S`);

  const splitTwoLinesName = (fullName: string, fallback: string): string[] => {
    if (!fullName) return [fallback];
    const tokens = fullName.split(/\s+/).filter(Boolean);
    if (tokens.length >= 3 && fullName.length <= 42) {
      return [tokens.slice(0, 2).join(' '), tokens.slice(2).join(' ')];
    }
    return wrapText(fullName, 24).slice(0, 2);
  };

  const tesistaLines = splitTwoLinesName(apellidosNombres, '');
  const asesorLines = asesor ? splitTwoLinesName(asesor, '') : [];

  tesistaLines.filter(Boolean).forEach((l, idx) => {
    const lx = leftBoxX + Math.max(8, Math.round((boxW - estimateWidth(l, 'F1', 10)) / 2));
    drawText(curOps(), lx, y2 + 22 - idx * 14, l, 'F1', 10);
  });

  asesorLines.filter(Boolean).forEach((l, idx) => {
    const rx = rightBoxX + Math.max(8, Math.round((boxW - estimateWidth(l, 'F1', 10)) / 2));
    drawText(curOps(), rx, y2 + 22 - idx * 14, l, 'F1', 10);
  });

  return assembleMultiPagePdf(
    pages.map(ops => ops.join('\n')),
    true
  );
}

/**
 * Guarda en disco el FORMATO N° 1 oficial UNDC generado con `generarPdfFormato01EnBlancoBuffer`.
 */
export function saveFormato01PdfToUploads(
  uploadsDir: string,
  baseFileName: string,
  data: Formato01OficialData
): { filename: string; fullPath: string; buffer: Buffer; sha256: string } {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const safeBase = baseFileName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.pdf$/i, '');
  const filename = `${Date.now()}_${safeBase}.pdf`;
  const fullPath = path.join(uploadsDir, filename);
  const buffer = generarPdfFormato01EnBlancoBuffer(data);
  fs.writeFileSync(fullPath, buffer);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { filename, fullPath, buffer, sha256 };
}

export interface FutOficialUndcData {
  solicito?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  nombres?: string;
  nombreCompleto?: string;
  dni?: string;
  domicilio?: string;
  distrito?: string;
  provincia?: string;
  departamento?: string;
  email?: string;
  telefono?: string;
  celular?: string;
  asesorNombre?: string;
  tituloProyecto?: string;
  facultad?: string;
  escuelaProfesional?: string;
  fechaStr?: string;
  tipoFut?: 'ASESOR' | 'JURADO' | 'SUSTENTACION' | 'USUARIO_GEDIPI';
  fundamentacion?: string;
  documentosAdjuntos?: string;
}

function splitNombreCompletoPeru(raw?: string): { paterno: string; materno: string; nombres: string } {
  let clean = String(raw || '').trim();
  while (/^(dr\.?|dra\.?|mg\.?|msc\.?|ing\.?|lic\.?|bach\.?|c\.?p\.?c\.?|econ\.?)\s+/i.test(clean)) {
    clean = clean.replace(/^(dr\.?|dra\.?|mg\.?|msc\.?|ing\.?|lic\.?|bach\.?|c\.?p\.?c\.?|econ\.?)\s+/i, '').trim();
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 4) {
    // Ej: "Marco Antonio Huapaya Candela" -> Nombres: Marco Antonio, Paterno: Huapaya, Materno: Candela
    return {
      nombres: parts.slice(0, parts.length - 2).join(' ').toUpperCase(),
      paterno: parts[parts.length - 2].toUpperCase(),
      materno: parts[parts.length - 1].toUpperCase()
    };
  }
  if (parts.length === 3) {
    return {
      nombres: parts[0].toUpperCase(),
      paterno: parts[1].toUpperCase(),
      materno: parts[2].toUpperCase()
    };
  }
  if (parts.length === 2) {
    return { nombres: parts[0].toUpperCase(), paterno: parts[1].toUpperCase(), materno: '' };
  }
  return { nombres: clean.toUpperCase(), paterno: '', materno: '' };
}

/**
 * Genera el F.U.T. oficial UNDC (Solicitud de Designación de Asesor) replicando el formato tabular oficial
 * y rellenando automáticamente todos los datos disponibles del expediente y tesista.
 */
export function generarPdfFutAsesorEnBlancoBuffer(data: FutOficialUndcData = {}): Buffer {
  const PAGE_W = 595;
  const L = 42;
  const R = PAGE_W - 42;
  const W = R - L; // 511pt

  const ops: string[] = [];

  const clean = (v?: string | null) => {
    const s = String(v || '').trim();
    return s === '-' || s === 'N/A' ? '' : s;
  };

  const drawCentered = (x1: number, x2: number, y: number, text: string, font: 'F1' | 'F2', size: number) => {
    const approxW = text.length * size * 0.46;
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - approxW) / 2));
    ops.push(`BT /${font} ${size} Tf 0 0 0 rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawText = (x: number, y: number, text: string, font: 'F1' | 'F2', size: number, rgb = '0 0 0') => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawBox = (x: number, yBottom: number, w: number, h: number, fillGray?: number) => {
    if (fillGray !== undefined) {
      ops.push(`${fillGray} ${fillGray} ${fillGray} rg ${x} ${yBottom} ${w} ${h} re f`);
    }
    ops.push(`0 0 0 RG 0.7 w ${x} ${yBottom} ${w} ${h} re S`);
  };

  const drawLine = (x1: number, y1: number, x2: number, y2: number, w = 0.7) => {
    ops.push(`0 0 0 RG ${w} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  const drawCheck = (x: number, y: number, checked: boolean) => {
    ops.push(`0 0 0 RG 0.6 w ${x} ${y} 8 8 re S`);
    if (checked) {
      ops.push(`0 0 0 RG 0.8 w ${x + 1} ${y + 1} m ${x + 7} ${y + 7} l S`);
      ops.push(`0 0 0 RG 0.8 w ${x + 1} ${y + 7} m ${x + 7} ${y + 1} l S`);
    }
  };

  const parsedName = splitNombreCompletoPeru(data.nombreCompleto);
  const apePat = clean(data.apellidoPaterno).toUpperCase() || parsedName.paterno;
  const apeMat = clean(data.apellidoMaterno).toUpperCase() || parsedName.materno;
  const nombres = clean(data.nombres).toUpperCase() || parsedName.nombres;
  const dni = clean(data.dni);
  const domicilio = clean(data.domicilio);
  const distrito = clean(data.distrito);
  const provincia = clean(data.provincia);
  const departamento = clean(data.departamento);
  const email = clean(data.email);
  const telefono = clean(data.telefono);
  const celular = clean(data.celular);
  const asesor = clean(data.asesorNombre);
  const titulo = clean(data.tituloProyecto).toUpperCase();
  const facultad = (clean(data.facultad) || 'FACULTAD DE INGENIERÍA').toUpperCase();

  const meses = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
  ];
  const now = new Date();
  const fechaOficial =
    clean(data.fechaStr).toUpperCase() ||
    `SAN VICENTE, ${String(now.getDate()).padStart(2, '0')} DE ${meses[now.getMonth()]} DE ${now.getFullYear()}`;

  // ==================== ENCABEZADO CON LOGO OFICIAL UNDC ====================
  const hasLogo = Boolean(loadUndcLogoJpeg());
  if (hasLogo) {
    ops.push('q 62 0 0 62 72 756 cm /ImLogo Do Q');
  }
  drawCentered(hasLogo ? L + 75 : L, R, 796, 'UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 14);
  drawCentered(hasLogo ? L + 75 : L, R, 772, 'FORMULARIO ÚNICO DE TRÁMITE (FUT)', 'F2', 12);

  // ==================== BLOQUE I, II, III ====================
  let y = 744;
  // I. SOLICITO
  drawBox(L, y - 13, W, 13, 0.86);
  drawText(L + 5, y - 10, 'I. SOLICITO:', 'F2', 8);
  y -= 13;
  drawBox(L, y - 17, W, 17);
  const solicitoCustom = clean(data.solicito);
  const solicitoTxt = solicitoCustom
    ? wrapText(solicitoCustom, 88)[0] || solicitoCustom
    : data.tipoFut === 'USUARIO_GEDIPI'
    ? 'Solicitud de Cuenta de USUARIO INGENIA UNDC'
    : data.tipoFut === 'SUSTENTACION'
    ? 'SOLICITO PROGRAMACIÓN DE FECHA Y HORA DE SUSTENTACIÓN PÚBLICA DE TESIS'
    : data.tipoFut === 'JURADO'
    ? 'SOLICITUD DE DESIGNACIÓN DE JURADOS PARA EL PROYECTO DE TESIS'
    : 'SOLICITO DESIGNACIÓN DE ASESOR DE TESIS PARA OBTENER EL GRADO DE TITULO PROFESIONAL';
  drawText(L + 5, y - 12, solicitoTxt, 'F1', 9);
  y -= 17;

  // II. DEPENDENCIA
  drawBox(L, y - 13, W, 13, 0.86);
  drawText(L + 5, y - 10, 'II. DEPENDENCIA O AUTORIDAD A QUIEN SE DIRIGE LA SOLICITUD:', 'F2', 8);
  y -= 13;
  drawBox(L, y - 17, W, 17);
  drawText(L + 5, y - 12, `UNIDAD DE INVESTIGACIÓN DE LA ${facultad}`, 'F1', 9);
  y -= 17;

  // III. DERECHO DE TRAMITE
  drawBox(L, y - 13, W, 13);
  drawText(L + 5, y - 10, 'III. DERECHO DE TRAMITE (opcional)', 'F2', 8);
  y -= 13;
  const halfW = Math.round(W / 2);
  drawBox(L, y - 13, halfW, 13, 0.86);
  drawBox(L + halfW, y - 13, W - halfW, 13, 0.86);
  drawCentered(L, L + halfW, y - 10, 'N° COMPROBANTE DE PAGO', 'F2', 8);
  drawCentered(L + halfW, R, y - 10, 'FECHA DE PAGO', 'F2', 8);
  y -= 13;
  drawBox(L, y - 16, halfW, 16);
  drawBox(L + halfW, y - 16, W - halfW, 16);
  drawCentered(L, L + halfW, y - 11, '-', 'F1', 9);
  drawCentered(L + halfW, R, y - 11, '-', 'F1', 9);
  y -= 16;

  // ==================== BLOQUE IV. DATOS DEL SOLICITANTE ====================
  y -= 12;
  const c1 = 104;
  const c2 = 104;
  const c3 = 104;
  const c4 = W - c1 - c2 - c3; // 199pt
  const x1 = L;
  const x2 = L + c1;
  const x3 = x2 + c2;
  const x4 = x3 + c3;

  drawBox(L, y - 13, W, 13);
  drawText(L + 5, y - 10, 'IV. DATOS DEL SOLICITANTE:', 'F2', 8);
  y -= 13;

  // PERSONA NATURAL | DOCUMENTO DE IDENTIDAD
  drawBox(x1, y - 13, c1 + c2 + c3, 13, 0.86);
  drawBox(x4, y - 13, c4, 13, 0.86);
  drawText(x1 + 5, y - 10, 'PERSONA NATURAL', 'F2', 7.5);
  drawText(x4 + 5, y - 10, 'DOCUMENTO DE IDENTIDAD', 'F2', 7.5);
  y -= 13;

  // Apellido Paterno | Apellido Materno | Nombres | DNI [] L.E. [] C.E. [] OTRO []
  drawBox(x1, y - 15, c1, 15, 0.90);
  drawBox(x2, y - 15, c2, 15, 0.90);
  drawBox(x3, y - 15, c3, 15, 0.90);
  drawBox(x4, y - 15, c4, 15);
  drawCentered(x1, x2, y - 11, 'Apellido Paterno', 'F2', 7.5);
  drawCentered(x2, x3, y - 11, 'Apellido Materno', 'F2', 7.5);
  drawCentered(x3, x4, y - 11, 'Nombres', 'F2', 7.5);
  drawText(x4 + 10, y - 11, 'DNI', 'F2', 7);
  drawCheck(x4 + 27, y - 12, Boolean(dni));
  drawText(x4 + 44, y - 11, 'L.E.', 'F2', 7);
  drawCheck(x4 + 62, y - 12, false);
  drawText(x4 + 80, y - 11, 'C.E.', 'F2', 7);
  drawCheck(x4 + 98, y - 12, false);
  drawText(x4 + 116, y - 11, 'OTRO', 'F2', 7);
  drawCheck(x4 + 142, y - 12, false);
  y -= 15;

  // Fila de datos de Persona Natural
  drawBox(x1, y - 17, c1, 17);
  drawBox(x2, y - 17, c2, 17);
  drawBox(x3, y - 17, c3, 17);
  drawBox(x4, y - 17, c4, 17);
  if (apePat) drawCentered(x1, x2, y - 12, apePat.slice(0, 18), 'F1', 8.5);
  if (apeMat) drawCentered(x2, x3, y - 12, apeMat.slice(0, 18), 'F1', 8.5);
  if (nombres) drawCentered(x3, x4, y - 12, nombres.slice(0, 20), 'F1', 8.5);
  if (dni) drawCentered(x4, R, y - 12, dni, 'F1', 9);
  y -= 17;

  // PERSONA JURIDICA | RUC
  drawBox(x1, y - 13, c1 + c2 + c3, 13, 0.86);
  drawBox(x4, y - 13, c4, 13, 0.86);
  drawText(x1 + 5, y - 10, 'PERSONA JURIDICA', 'F2', 7.5);
  drawCentered(x4, R, y - 10, 'RUC', 'F2', 7.5);
  y -= 13;

  // Razón Social | N°
  drawBox(x1, y - 14, c1 + c2 + c3, 14);
  drawBox(x4, y - 14, c4, 14);
  drawText(x1 + 5, y - 10, 'Razón Social', 'F2', 7.5);
  y -= 14;
  drawBox(x1, y - 14, c1 + c2 + c3, 14);
  drawBox(x4, y - 14, c4, 14);
  drawCentered(x1, x4, y - 10, '------------------', 'F1', 8);
  drawText(x4 + 5, y - 10, 'N°', 'F2', 7.5);
  y -= 14;

  // REPRESENTANTE LEGAL | DOCUMENTO DE IDENTIDAD
  drawBox(x1, y - 13, c1 + c2 + c3, 13, 0.86);
  drawBox(x4, y - 13, c4, 13, 0.86);
  drawText(x1 + 5, y - 10, 'REPRESENTANTE LEGAL', 'F2', 7.5);
  drawText(x4 + 5, y - 10, 'DOCUMENTO DE IDENTIDAD', 'F2', 7.5);
  y -= 13;

  drawBox(x1, y - 14, c1, 14);
  drawBox(x2, y - 14, c2, 14);
  drawBox(x3, y - 14, c3, 14);
  drawBox(x4, y - 14, c4, 14);
  drawCentered(x1, x2, y - 10, 'Apellido Paterno', 'F2', 7.5);
  drawCentered(x2, x3, y - 10, 'Apellido Materno', 'F2', 7.5);
  drawCentered(x3, x4, y - 10, 'Nombres', 'F2', 7.5);
  drawText(x4 + 10, y - 10, 'DNI', 'F2', 7);
  drawCheck(x4 + 27, y - 11, false);
  drawText(x4 + 44, y - 10, 'L.E.', 'F2', 7);
  drawCheck(x4 + 62, y - 11, false);
  drawText(x4 + 80, y - 10, 'C.E.', 'F2', 7);
  drawCheck(x4 + 98, y - 11, false);
  drawText(x4 + 116, y - 10, 'OTRO', 'F2', 7);
  drawCheck(x4 + 142, y - 11, false);
  y -= 14;

  drawBox(x1, y - 14, c1, 14);
  drawBox(x2, y - 14, c2, 14);
  drawBox(x3, y - 14, c3, 14);
  drawBox(x4, y - 14, c4, 14);
  drawCentered(x1, x2, y - 10, '----------', 'F1', 8);
  drawCentered(x2, x3, y - 10, '----------', 'F1', 8);
  drawCentered(x3, x4, y - 10, '----------', 'F1', 8);
  y -= 14;

  // ==================== BLOQUE V. DIRECCION ====================
  y -= 12;
  drawBox(L, y - 13, W, 13);
  drawText(L + 5, y - 10, 'V. DIRECCION:', 'F2', 8);
  y -= 13;

  drawBox(L, y - 13, W, 13, 0.86);
  drawCentered(L, R, y - 10, 'DOMICILIO: AV. /CALLE / JIRÓN / DPTO. / MZ. / LOTE / URB.', 'F2', 7.5);
  y -= 13;
  drawBox(L, y - 18, W, 18);
  if (domicilio) drawCentered(L, R, y - 13, domicilio, 'F1', 9);
  y -= 18;

  const d1 = 165;
  const d2 = 171;
  const d3 = W - d1 - d2;
  drawBox(L, y - 13, d1, 13, 0.86);
  drawBox(L + d1, y - 13, d2, 13, 0.86);
  drawBox(L + d1 + d2, y - 13, d3, 13, 0.86);
  drawCentered(L, L + d1, y - 10, 'DISTRITO', 'F2', 7.5);
  drawCentered(L + d1, L + d1 + d2, y - 10, 'PROVINCIA', 'F2', 7.5);
  drawCentered(L + d1 + d2, R, y - 10, 'DEPARTAMENTO', 'F2', 7.5);
  y -= 13;

  drawBox(L, y - 17, d1, 17);
  drawBox(L + d1, y - 17, d2, 17);
  drawBox(L + d1 + d2, y - 17, d3, 17);
  if (distrito) drawCentered(L, L + d1, y - 12, distrito, 'F1', 9);
  if (provincia) drawCentered(L + d1, L + d1 + d2, y - 12, provincia, 'F1', 9);
  if (departamento) drawCentered(L + d1 + d2, R, y - 12, departamento, 'F1', 9);
  y -= 17;

  // Correo | Teléfono | Celular
  drawBox(L, y - 28, d1, 28);
  drawBox(L + d1, y - 28, d2, 28);
  drawBox(L + d1 + d2, y - 28, d3, 28);
  drawText(L + 5, y - 10, 'Autorizo se me notifique al siguiente correo', 'F2', 6.8);
  drawText(L + 5, y - 21, 'electrónico:', 'F2', 6.8);
  if (email) {
    drawText(L + 46, y - 21, email.slice(0, 28), 'F1', 7.2, '0.043 0.325 0.780');
  }
  drawText(L + d1 + 5, y - 11, 'TELÉFONO:', 'F2', 7.5);
  if (telefono) drawText(L + d1 + 55, y - 11, telefono, 'F1', 8.5);
  drawText(L + d1 + d2 + 5, y - 11, 'CELULAR:', 'F2', 7.5);
  if (celular) drawText(L + d1 + d2 + 50, y - 11, celular, 'F1', 8.5);
  y -= 28;

  // ==================== BLOQUE VI. FUNDAMENTACIÓN ====================
  y -= 12;
  drawBox(L, y - 13, W, 13);
  drawText(L + 5, y - 10, 'VI. FUNDAMENTACIÓN DE LA SOLICITUD:', 'F2', 8);
  y -= 13;

  const fundH = 98;
  drawBox(L, y - fundH, W, fundH);
  const asesorTxt = asesor || '__________________________________';
  const tituloTxt = titulo ? `"${titulo}"` : '"________________________________________________________________________"';
  const escuelaTxt = clean(data.escuelaProfesional) || 'Ingeniería de Sistemas';
  const p1Fund =
    data.tipoFut === 'USUARIO_GEDIPI'
      ? `Solicito la creación de mi cuenta en la plataforma INGENIA UNDC con la finalidad de registrar y presentar el título de mi proyecto de tesis, iniciar los trámites académicos correspondientes y avanzar progresivamente en el desarrollo de mi investigación.`
      : data.tipoFut === 'SUSTENTACION'
      ? `Habiendo culminado satisfactoriamente la ejecución de la tesis titulada ${tituloTxt} y obtenido el dictamen favorable (APTO) del Jurado Evaluador respecto al Informe Final, solicito la programación de fecha y hora para la sustentación pública.`
      : data.tipoFut === 'JURADO'
      ? `- Solicitud para la Designación de Jurado Evaluador para continuar con el proceso de mi tesis titulada ${tituloTxt}.`
      : asesor
      ? `Mediante la presente, solicito la designación como asesor al docente ${asesor} para el proyecto de tesis titulado ${tituloTxt}.`
      : titulo
      ? `Mediante la presente, solicito a la Unidad de Investigación la designación de un docente asesor disponible para el proyecto de tesis titulado ${tituloTxt}.`
      : `Mediante la presente, solicito la designación de asesor de tesis para el proyecto titulado ${tituloTxt}.`;
  const p2Fund =
    data.tipoFut === 'USUARIO_GEDIPI'
      ? `Cumpliendo con los procedimientos y requisitos establecidos por la institución para la obtención de mi título profesional en la Escuela Profesional de ${escuelaTxt}.`
      : data.tipoFut === 'SUSTENTACION'
      ? `ASESOR: ${asesorTxt}. Adjunto mi comprobante de pago por derecho de sustentación (TUPA N° 401) y la Constancia de Similitud / Antiplagio conforme al Reglamento de Grados y Títulos de la UNDC.`
      : data.tipoFut === 'JURADO'
      ? `ASESOR Y/O COASESOR: ${asesorTxt}. El proyecto cuenta con el Visto Bueno (V°B°) y firma del asesor designado.`
      : 'La presente solicitud tiene como finalidad contar con el asesoramiento académico correspondiente para el desarrollo de nuestro proyecto de tesis, como parte del proceso para la obtención del título profesional.';

  const fundCustom = clean(data.fundamentacion);
  let fy = y - 14;
  if (fundCustom) {
    const rawParas = fundCustom.split(/\r?\n/).map(p => p.trim()).filter(Boolean);
    let renderedLines = 0;
    for (const para of rawParas) {
      for (const line of wrapText(para, 92)) {
        if (renderedLines >= 7) break;
        drawText(L + 6, fy, line, 'F1', 9);
        fy -= 12.5;
        renderedLines++;
      }
      if (renderedLines >= 7) break;
      fy -= 3;
    }
  } else {
    for (const line of wrapText(p1Fund, 92).slice(0, 4)) {
      drawText(L + 6, fy, line, 'F1', 9);
      fy -= 13;
    }
    fy -= 6;
    for (const line of wrapText(p2Fund, 92).slice(0, 3)) {
      drawText(L + 6, fy, line, 'F1', 9);
      fy -= 13;
    }
  }
  y -= fundH;

  // ==================== BLOQUE VII. ANEXOS ====================
  y -= 12;
  drawBox(L, y - 13, W, 13);
  drawText(L + 5, y - 10, 'VII. ANEXOS (Relación de Documentos y Anexos que se adjunta:', 'F2', 8);
  y -= 13;

  const anexH = 68;
  drawBox(L, y - anexH, W, anexH);
  const anexCustom = clean(data.documentosAdjuntos);
  if (anexCustom) {
    const anexLines = anexCustom
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean)
      .flatMap(l => wrapText(l, 90))
      .slice(0, 4);
    anexLines.forEach((line, idx) => {
      drawText(L + 6, y - 14 - idx * 14, line, 'F1', 9);
    });
  } else if (data.tipoFut === 'USUARIO_GEDIPI') {
    drawText(L + 6, y - 14, '- DNI', 'F1', 9.5);
  } else if (data.tipoFut === 'SUSTENTACION') {
    drawText(L + 6, y - 14, '1.- F.U.T. firmado (Solicitud de Fecha y Hora de Sustentación)', 'F1', 9);
    drawText(L + 6, y - 28, '2.- Comprobante / Voucher de Pago TUPA N° 401 (S/. 450.00)', 'F1', 9);
    drawText(L + 6, y - 42, '3.- Constancia de Similitud / Antiplagio', 'F1', 9);
  } else if (data.tipoFut === 'JURADO') {
    drawText(L + 6, y - 14, '1.- DNI', 'F1', 9.5);
    drawText(L + 6, y - 28, '2.- Proyecto de Tesis (Anteproyecto PDF) con Visto Bueno y firma del Asesor', 'F1', 9);
    drawText(L + 6, y - 42, '3.- Copia de Resolución de Decanato de Designación de Asesor', 'F1', 9);
  } else {
    drawText(L + 6, y - 14, '- Formato N°1', 'F1', 9.5);
    drawText(L + 6, y - 28, '- Diploma de Bachiller', 'F1', 9.5);
  }
  y -= anexH;

  // ==================== FIRMA Y OBSERVACIONES ====================
  y -= 14;
  const footH = Math.min(92, Math.max(70, y - 34));
  const leftFootW = 248;
  const gapFoot = 24;
  const rightFootX = L + leftFootW + gapFoot;
  const rightFootW = W - leftFootW - gapFoot;

  // Caja izquierda: Firma + Lugar y Fecha
  drawBox(L, y - footH, leftFootW, footH);
  drawLine(L + 55, y - 38, L + leftFootW - 55, y - 38, 0.7);
  drawCentered(L, L + leftFootW, y - 50, 'FIRMA DEL USUARIO', 'F2', 8);
  drawCentered(L, L + leftFootW, y - footH + 18, fechaOficial, 'F2', 7.5);
  drawCentered(L, L + leftFootW, y - footH + 8, '(LUGAR Y FECHA)', 'F2', 7.5);

  // Caja derecha: Observaciones
  drawBox(rightFootX, y - 13, rightFootW, 13);
  drawText(rightFootX + 5, y - 10, 'OBSERVACIONES:', 'F2', 7.5);
  drawBox(rightFootX, y - footH, rightFootW, footH - 13);

  return assembleMultiPagePdf([ops.join('\n')], true, hasLogo);
}

export interface InformeTecnicoAsesorPdfData {
  numeroInforme: string;
  decanoNombre: string;
  directorUiNombre: string;
  expedienteAdmin: string;
  fechaFutStr: string;
  fechaInformeStr: string;
  codigoGedipi: string;
  tesistaNombre: string;
  programaEstudios: string;
  tituloProyecto: string;
  asesorNombre: string;
  coasesorNombre?: string;
  cargaAsesor: number;
  constanciaDuplicidadNro?: string;
  fechaBachillerStr?: string;
}

/**
 * Genera el INFORME TÉCNICO oficial UNDC (4 páginas) de Asignación de Asesor y Coasesor
 * replicando el modelo institucional (banner de 4 colores + escudo UNDC + Base Legal + Tabla + Conclusiones).
 */
export function generarPdfInformeTecnicoAsesorBuffer(data: InformeTecnicoAsesorPdfData): Buffer {
  const PAGE_W = 595;
  const L = 54;
  const R = PAGE_W - 54;
  const W = R - L; // 487pt
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const approxW = text.length * size * 0.48;
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - approxW) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const drawUnderlineTitle = (ops: string[], x: number, y: number, text: string, size = 10.5) => {
    drawText(ops, x, y, text, 'F2', size);
    const w = Math.round(text.length * size * 0.50);
    ops.push(`0 0 0 RG 0.8 w ${x} ${y - 2} m ${x + w} ${y - 2} l S`);
  };

  const drawParagraph = (
    ops: string[],
    x: number,
    startY: number,
    text: string,
    maxChars = 84,
    size = 9.5,
    leading = 13,
    font: 'F1' | 'F2' = 'F1'
  ): number => {
    let y = startY;
    for (const line of wrapText(text, maxChars)) {
      drawText(ops, x, y, line, font, size);
      y -= leading;
    }
    return y;
  };

  // Banner oficial de 4 bloques de colores + escudo UNDC en cada página
  const drawOfficialHeader = (ops: string[]): number => {
    const topY = 762;
    const bannerH = 44;
    if (hasLogo) {
      ops.push(`q 42 0 0 42 ${L} ${topY + 1} cm /ImLogo Do Q`);
    }
    const bx = L + 48;
    const bw = Math.floor((W - 48) / 4);
    const bw4 = W - 48 - bw * 3;

    // 1. Azul: UNIVERSIDAD NACIONAL DE CAÑETE
    ops.push(`0.067 0.298 0.580 rg ${bx} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx, bx + bw, topY + 28, 'UNIVERSIDAD', 'F2', 7.5, '1 1 1');
    drawCentered(ops, bx, bx + bw, topY + 18, 'NACIONAL DE', 'F2', 7.5, '1 1 1');
    drawCentered(ops, bx, bx + bw, topY + 8, 'CAÑETE', 'F2', 7.5, '1 1 1');

    // 2. Verde: VICERRECTORADO ACADÉMICO
    const bx2 = bx + bw;
    ops.push(`0.118 0.576 0.259 rg ${bx2} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx2, bx2 + bw, topY + 24, 'VICERRECTORADO', 'F2', 7.2, '1 1 1');
    drawCentered(ops, bx2, bx2 + bw, topY + 13, 'ACADÉMICO', 'F2', 7.2, '1 1 1');

    // 3. Rojo: DECANATO
    const bx3 = bx2 + bw;
    ops.push(`0.745 0.059 0.094 rg ${bx3} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx3, bx3 + bw, topY + 19, 'DECANATO', 'F2', 8, '1 1 1');

    // 4. Gris claro: UNIDAD DE INVESTIGACIÓN DE LA FACULTAD DE INGENIERÍA
    const bx4 = bx3 + bw;
    ops.push(`0.920 0.925 0.935 rg ${bx4} ${topY} ${bw4} ${bannerH} re f`);
    drawCentered(ops, bx4, bx4 + bw4, topY + 32, 'UNIDAD DE', 'F2', 6.8, '0 0 0');
    drawCentered(ops, bx4, bx4 + bw4, topY + 23, 'INVESTIGACIÓN DE', 'F2', 6.8, '0 0 0');
    drawCentered(ops, bx4, bx4 + bw4, topY + 14, 'LA FACULTAD DE', 'F2', 6.8, '0 0 0');
    drawCentered(ops, bx4, bx4 + bw4, topY + 5, 'INGENIERÍA', 'F2', 6.8, '0 0 0');

    drawCentered(
      ops,
      L,
      R,
      topY - 13,
      '"Año de la Esperanza y el Fortalecimiento de la Democracia"',
      'F3',
      8.5,
      '0.12 0.12 0.12'
    );
    return topY - 32;
  };

  const numInforme = data.numeroInforme || 'INFORME TÉCNICO N° 001-2026-UNDC/VRA/DFI/UIFI';
  const decano = data.decanoNombre || 'Dr. Fernando Morales Bustamante';
  const directorUi = data.directorUiNombre || 'Dra. Elizabeth Ramos Huamán';
  const expAdmin = data.expedienteAdmin || 'STD-2026-00001';
  const fechaFut = data.fechaFutStr || data.fechaInformeStr;
  const fechaInf = data.fechaInformeStr;
  const codGedipi = data.codigoGedipi || 'IS-2026-0001';
  const tesista = data.tesistaNombre || 'Bachiller UNDC';
  const programa = data.programaEstudios || 'Ingeniería de Sistemas';
  const titulo = (data.tituloProyecto || 'PROYECTO DE INVESTIGACIÓN UNDC').toUpperCase();
  const asesor = data.asesorNombre || 'Docente Asesor UNDC';
  const coasesor = (data.coasesorNombre || '').trim();
  const cargaStr = String(Math.max(1, Number(data.cargaAsesor || 1))).padStart(2, '0');
  const constDup = data.constanciaDuplicidadNro || '001-2026';

  // ==================== PÁGINA 1 ====================
  const p1: string[] = [];
  let y = drawOfficialHeader(p1);

  drawCentered(p1, L, R, y, numInforme, 'F2', 11.5);
  const titleW = Math.round(numInforme.length * 11.5 * 0.50);
  const titleX = Math.max(L, Math.round((PAGE_W - titleW) / 2));
  p1.push(`0 0 0 RG 0.9 w ${titleX} ${y - 2} m ${titleX + titleW} ${y - 2} l S`);
  y -= 24;

  const colVal = L + 96;
  drawText(p1, L, y, 'A', 'F2', 10);
  drawText(p1, L + 74, y, ':', 'F2', 10);
  drawText(p1, colVal, y, decano, 'F2', 10);
  y -= 13;
  drawText(p1, colVal, y, 'Decano Facultad de Ingeniería - UNDC', 'F1', 9.5);
  y -= 20;

  drawText(p1, L, y, 'DE', 'F2', 10);
  drawText(p1, L + 74, y, ':', 'F2', 10);
  drawText(p1, colVal, y, directorUi, 'F2', 10);
  y -= 13;
  drawText(p1, colVal, y, 'Director(a) de la Unidad de Investigación de la Facultad', 'F1', 9.5);
  y -= 12;
  drawText(p1, colVal, y, 'de Ingeniería - UNDC', 'F1', 9.5);
  y -= 20;

  drawText(p1, L, y, 'ASUNTO', 'F2', 10);
  drawText(p1, L + 74, y, ':', 'F2', 10);
  drawText(p1, colVal, y, coasesor ? 'ASIGNACIÓN DE ASESOR Y COASESOR' : 'ASIGNACIÓN DE ASESOR DE PROYECTO DE INVESTIGACIÓN', 'F2', 10);
  y -= 20;

  drawText(p1, L, y, 'REF.', 'F2', 10);
  drawText(p1, L + 74, y, ':', 'F2', 10);
  drawText(p1, colVal, y, `Expediente administrativo N.° ${expAdmin}`, 'F1', 9.5);
  y -= 13;
  drawText(p1, colVal, y, `F.U.T. S/N, de fecha ${fechaFut}`, 'F1', 9.5);
  y -= 20;

  drawText(p1, L, y, 'FECHA', 'F2', 10);
  drawText(p1, L + 74, y, ':', 'F2', 10);
  drawText(p1, colVal, y, `San Vicente, ${fechaInf}`, 'F1', 9.5);
  y -= 12;

  // Doble línea horizontal oficial
  p1.push(`0 0 0 RG 1.8 w ${L} ${y} m ${R} ${y} l S`);
  p1.push(`0 0 0 RG 0.7 w ${L} ${y - 3} m ${R} ${y - 3} l S`);
  y -= 24;

  drawUnderlineTitle(p1, L, y, 'I.    BASE LEGAL', 10.5);
  y -= 18;

  const baseLegalP1 = [
    '1. LEY N° 30220, LEY UNIVERSITARIA, de fecha 09 de julio de 2014.',
    '2. LEY N° 29488, LEY QUE CREA LA UNIVERSIDAD NACIONAL DE CAÑETE - UNDC, de fecha 22 de diciembre de 2009.',
    '3. RESOLUCIÓN DE CONSEJO DIRECTIVO N° 0042-2024-SUNEDU-CD, de fecha 30 de diciembre de 2024, que aprueba las "Disposiciones para la aplicación de la Ley N° 31803, Ley que modifica la Ley N° 30220, Ley Universitaria, a fin de promover la investigación para la obtención del grado académico de bachiller o del título profesional e impulsar la inserción de los graduandos de las universidades públicas y privadas en el mercado laboral".',
    '4. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 143-2022-UNDC, de fecha 14 de septiembre de 2022, que aprueba el Estatuto de la Universidad Nacional de Cañete.',
    '5. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 193-2022-UNDC, de fecha 21 de octubre de 2022, que aprueba la modificación del Estatuto de la Universidad Nacional de Cañete.',
    '6. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 215-2023-UNDC, de fecha 01 de septiembre de 2023, que aprueba el Reglamento General de la Universidad Nacional de Cañete.',
    '7. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 059-2025-CO/UNDC, de fecha 28 de enero de 2025, que aprueba el Reglamento General de Investigación de la Universidad Nacional de Cañete.',
    '8. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 115-2025-CO/UNDC, de fecha 20 de marzo de 2025, que aprueba el Reglamento de Grados y Títulos de la Universidad Nacional de Cañete.',
    '9. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 157-2025-UNDC/CO, de fecha 10 de abril de 2025, que aprueba la modificación del Reglamento de Grados y Títulos de la Universidad Nacional de Cañete.'
  ];

  for (const item of baseLegalP1) {
    y = drawParagraph(p1, L + 10, y, item, 86, 9, 12);
    y -= 2;
  }

  // ==================== PÁGINA 2 ====================
  const p2: string[] = [];
  let y2 = drawOfficialHeader(p2);

  const baseLegalP2 = [
    '10. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 170-2025-UNDC/CO, de fecha 16 de abril de 2025, que aprueba la modificación del Reglamento de Grados y Títulos de la Universidad Nacional de Cañete.',
    '11. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 323-2025-UNDC/CO, de fecha 15 de agosto de 2025, que aprueba la modificación del Reglamento de Grados y Títulos de la Universidad Nacional de Cañete.',
    '12. RESOLUCIÓN DE COMISIÓN ORGANIZADORA N° 527-2025-UNDC/CO, de fecha 12 de noviembre de 2025, que aprueba la modificación del Reglamento de Grados y Títulos de la Universidad Nacional de Cañete.',
    '13. RESOLUCIÓN DE CONSEJO UNIVERSITARIO N° 059-2026-CU-UNDC, de fecha 10 de agosto de 2026, que autoriza, de manera excepcional y transitoria, a los Decanos de las Facultades de la Universidad Nacional de Cañete para emitir resoluciones en los asuntos y materias que correspondan al Consejo de Facultad, mientras no se encuentren constituidos los respectivos Consejos de Facultad.',
    '14. RESOLUCIÓN DE DECANATO DE LA FACULTAD DE INGENIERÍA N° 016-2026-UNDC/VRA/DFI, de fecha 10 de agosto de 2026, que aprueba la reconformación del Comité de Investigación de la Unidad de Investigación de la Facultad de Ingeniería.',
    '15. Reglamento de Grados y Títulos de la Universidad Nacional de Cañete, aprobado mediante Resolución de Consejo Universitario N.° 068-2026-CU-UNDC, de fecha 14 de agosto de 2026, código R-M01-VRA-002, revisión 06.'
  ];

  for (const item of baseLegalP2) {
    y2 = drawParagraph(p2, L + 10, y2, item, 86, 9, 12);
    y2 -= 3;
  }

  y2 -= 14;
  drawUnderlineTitle(p2, L, y2, 'II.    ANTECEDENTE', 10.5);
  y2 -= 18;

  const antTxt = `Que, mediante Expediente Administrativo N.° ${expAdmin}, el/la bachiller ${tesista}, perteneciente al Programa de Estudios de ${programa} de la Facultad de Ingeniería de la Universidad Nacional de Cañete, solicita la designación de ${coasesor ? 'ASESOR y COASESOR' : 'ASESOR'} DE PROYECTO DE INVESTIGACIÓN conducente a la obtención del TÍTULO PROFESIONAL, adjuntando la documentación correspondiente para tal efecto. En ese sentido, corresponde evaluar la solicitud y verificar el cumplimiento de los requisitos y procedimientos establecidos en el Reglamento de Grados y Títulos de la Universidad Nacional de Cañete, cuya modificatoria fue aprobada mediante Resolución de Consejo Universitario N.° 068-2026-CU-UNDC, conforme al siguiente detalle:`;
  y2 = drawParagraph(p2, L, y2, antTxt, 86, 9.5, 13.5);
  y2 -= 14;

  // Tabla institucional con cabecera azul marino (exacta al modelo)
  const tc1 = 24;
  const tc2 = 64;
  const tc3 = 102;
  const tc4 = 185;
  const tc5 = W - tc1 - tc2 - tc3 - tc4; // 112pt
  const tx1 = L;
  const tx2 = tx1 + tc1;
  const tx3 = tx2 + tc2;
  const tx4 = tx3 + tc3;
  const tx5 = tx4 + tc4;
  const thH = 32;

  p2.push(`0.067 0.212 0.420 rg ${L} ${y2 - thH} ${W} ${thH} re f`);
  drawCentered(p2, tx1, tx2, y2 - 19, 'N°', 'F2', 8, '1 1 1');
  drawCentered(p2, tx2, tx3, y2 - 13, 'CÓDIGO', 'F2', 7.8, '1 1 1');
  drawCentered(p2, tx2, tx3, y2 - 23, 'CÓDIGO', 'F2', 7.8, '1 1 1');
  drawCentered(p2, tx3, tx4, y2 - 10, 'APELLIDOS Y', 'F2', 7.5, '1 1 1');
  drawCentered(p2, tx3, tx4, y2 - 19, 'NOMBRES DE', 'F2', 7.5, '1 1 1');
  drawCentered(p2, tx3, tx4, y2 - 28, 'TESISTA', 'F2', 7.5, '1 1 1');
  drawCentered(p2, tx4, tx5, y2 - 13, 'DENOMINACIÓN DE PROYECTO DE', 'F2', 7.5, '1 1 1');
  drawCentered(p2, tx4, tx5, y2 - 23, 'INVESTIGACIÓN', 'F2', 7.5, '1 1 1');
  drawCentered(p2, tx5, R, y2 - 13, 'ASESOR', 'F2', 7.5, '1 1 1');
  drawCentered(p2, tx5, R, y2 - 23, 'PROPUESTO', 'F2', 7.5, '1 1 1');
  y2 -= thH;

  const tituloLines = wrapText(titulo, 32).slice(0, 7);
  const tesistaLines = wrapText(tesista, 18).slice(0, 4);
  const asesorLines = wrapText(asesor, 18).slice(0, 4);
  const coasesorLines = coasesor ? wrapText(coasesor, 18).slice(0, 3) : [];
  const rowH = Math.max(82, Math.max(tituloLines.length, asesorLines.length + (coasesor ? coasesorLines.length + 2 : 0)) * 12 + 16);

  p2.push(`0.2 0.2 0.2 RG 0.6 w ${L} ${y2 - rowH} m ${R} ${y2 - rowH} l S`);
  drawText(p2, tx1 + 6, y2 - 14, '1.', 'F2', 8.5);
  wrapText(codGedipi, 10).forEach((l, i) => drawText(p2, tx2 + 4, y2 - 14 - i * 11, l, 'F2', 8.2));
  tesistaLines.forEach((l, i) => drawText(p2, tx3 + 4, y2 - 14 - i * 11, l, 'F2', 8.2));
  tituloLines.forEach((l, i) => drawText(p2, tx4 + 4, y2 - 14 - i * 11, l, 'F1', 8));
  asesorLines.forEach((l, i) => drawCentered(p2, tx5, R, y2 - 14 - i * 11, l, 'F2', 8));

  if (coasesor) {
    const coY = y2 - 14 - asesorLines.length * 11 - 6;
    p2.push(`0.067 0.212 0.420 rg ${tx5 + 2} ${coY - 12} ${tc5 - 4} 13 re f`);
    drawCentered(p2, tx5 + 2, R - 2, coY - 9, 'CO-ASESOR', 'F2', 7.5, '1 1 1');
    coasesorLines.forEach((l, i) => drawCentered(p2, tx5, R, coY - 23 - i * 11, l, 'F2', 8));
  }

  // ==================== PÁGINA 3 ====================
  const p3: string[] = [];
  let y3 = drawOfficialHeader(p3);

  drawUnderlineTitle(p3, L, y3, 'III.    DESCRIPCIÓN DEL CUMPLIMIENTO', 10.5);
  y3 -= 18;
  y3 = drawParagraph(
    p3,
    L,
    y3,
    'De conformidad con el REGLAMENTO DE GRADOS Y TÍTULOS DE LA UNIVERSIDAD NACIONAL DE CAÑETE, APROBADO MEDIANTE RESOLUCIÓN DE CONSEJO UNIVERSITARIO N.° 068-2026-CU-UNDC, corresponde evaluar la solicitud de designación de asesor de proyecto de investigación, así como verificar la documentación presentada y el cumplimiento de los requisitos aplicables al procedimiento.',
    86,
    9.5,
    13.5
  );

  y3 -= 14;
  drawUnderlineTitle(p3, L, y3, 'IV.    ANÁLISIS Y EVALUACIÓN', 10.5);
  y3 -= 18;
  drawText(p3, L, y3, 'Aspectos documentales:', 'F2', 9.5);
  y3 -= 18;

  const aspectos = [
    '1. Solicitud dirigida a la Facultad de Ingeniería. Se ha presentado el Formulario Único de Trámite (FUT), mediante el cual se solicita la designación de asesor de proyecto de investigación para la obtención del título profesional. La solicitud se evalúa conforme al artículo 25, inciso a), del REGLAMENTO DE GRADOS Y TÍTULOS VIGENTE DE LA UNIVERSIDAD NACIONAL DE CAÑETE, que regula la presentación de la solicitud para la designación de asesor y el registro del título del proyecto.',
    '2. Formato N.° 1. Se adjunta el Formato N.° 1, correspondiente al registro del proyecto de investigación para la verificación de no duplicidad, en el que se consigna el título del proyecto, los datos de los tesistas y el asesor propuesto.',
    `3. Grados académicos de bachiller. Se adjunta la documentación académica correspondiente al bachiller ${tesista.toUpperCase()} (Grado Académico de Bachiller y/o Historial Académico verificado en plataforma INGENIA UNDC).`,
    `4. Verificación de no duplicidad. Se adjunta la Constancia de Verificación de Duplicidad N.° ${constDup}, emitida por la Dirección de la Unidad de Investigación de la Facultad de Ingeniería.`,
    `5. Asesor${coasesor ? ' y coasesor' : ''} propuesto. Se consigna como asesor asignado a ${asesor}${coasesor ? `, y como coasesor a ${coasesor}` : ''}, en el marco de las disposiciones del reglamento vigente.`
  ];

  for (const asp of aspectos) {
    y3 = drawParagraph(p3, L, y3, asp, 86, 9.5, 13.5);
    y3 -= 6;
  }

  y3 -= 10;
  drawUnderlineTitle(p3, L, y3, 'V.    OBSERVACIONES Y COMENTARIOS', 10.5);
  y3 -= 18;
  y3 = drawParagraph(
    p3,
    L,
    y3,
    `Los documentos examinados están contenidos en archivos digitales al presente dictamen; se adjunta FUT S/N de fecha ${fechaFut}, cumpliendo así con lo establecido según el artículo 25° inciso a. del Reglamento de Grados y Títulos de la UNDC, aprobado mediante RCU N° 068-2026-CU-UNDC y sus modificatorias.`,
    86,
    9.5,
    13.5
  );

  // ==================== PÁGINA 4 ====================
  const p4: string[] = [];
  let y4 = drawOfficialHeader(p4);

  y4 = drawParagraph(
    p4,
    L,
    y4,
    `Que, el docente ordinario ${asesor}, según historial de proyectos activos reconocidos en la Unidad de Investigación de la Facultad de Ingeniería, a la emisión del presente cuenta con ${cargaStr} investigación(es) activa(s) en la(s) que tiene el cargo de ASESOR (dentro del tope reglamentario máximo de 03 tesistas).`,
    86,
    9.5,
    13.5
  );
  y4 -= 8;

  if (coasesor) {
    y4 = drawParagraph(
      p4,
      L,
      y4,
      `Asimismo, se consigna como docente COASESOR a ${coasesor}, conforme al marco reglamentario vigente.`,
      86,
      9.5,
      13.5
    );
    y4 -= 8;
  }

  y4 = drawParagraph(
    p4,
    L,
    y4,
    `Finalmente, debe tramitarse la designación de ${coasesor ? 'ASESOR Y COASESOR' : 'ASESOR'} DE PROYECTO DE INVESTIGACIÓN, dentro del principio del interés superior del estudiante.`,
    86,
    9.5,
    13.5
  );

  y4 -= 18;
  drawUnderlineTitle(p4, L, y4, 'VI.    CONCLUSIONES Y RECOMENDACIONES', 10.5);
  y4 -= 18;
  y4 = drawParagraph(
    p4,
    L,
    y4,
    'Teniendo en cuenta lo anterior expuesto y contando con la documentación necesaria prevista en las normas, la Dirección de la Unidad de Investigación de la Facultad de Ingeniería, CONCLUYE y RECOMIENDA a Decanato de la Facultad de Ingeniería:',
    86,
    9.5,
    13.5
  );
  y4 -= 8;
  y4 = drawParagraph(
    p4,
    L,
    y4,
    `Que, habiendo cumplido los requisitos exigidos y conforme lo dispuesto en la norma establecida, debe procederse a la EMISIÓN DE ACTO RESOLUTIVO DESIGNANDO ${coasesor ? 'ASESOR Y CO-ASESOR' : 'ASESOR'} DE PROYECTO DE INVESTIGACIÓN.`,
    86,
    9.5,
    13.5,
    'F2'
  );

  y4 -= 18;
  drawUnderlineTitle(p4, L, y4, 'VII.    DOCUMENTACIÓN QUE SE ADJUNTA: EN DIGITAL', 10.5);
  y4 -= 18;
  drawText(p4, L + 10, y4, '7.1 FUT S/N de solicitud de designación de asesor', 'F1', 9.5);
  y4 -= 14;
  drawText(p4, L + 10, y4, '7.2 Formato N° 01', 'F1', 9.5);
  y4 -= 14;
  drawText(p4, L + 10, y4, '7.3 Constancia de Verificación de No Duplicidad', 'F1', 9.5);
  y4 -= 14;
  drawText(p4, L + 10, y4, `7.4 Grado Académico de Bachiller — ${tesista}`, 'F1', 9.5);
  y4 -= 22;

  y4 = drawParagraph(
    p4,
    L,
    y4,
    'La documentación presentada por esta Unidad se ajusta a lo establecido en la normativa vigente.',
    86,
    9.5,
    13.5
  );

  // Firma digital oficial
  y4 -= 28;
  drawCentered(p4, L, R, y4, 'Atentamente,', 'F1', 10);
  y4 -= 62;
  p4.push(`0.15 0.15 0.15 RG 0.8 w ${L + 135} ${y4} m ${R - 135} ${y4} l S`);
  y4 -= 14;
  drawCentered(p4, L, R, y4, directorUi.toUpperCase(), 'F2', 10);
  y4 -= 13;
  drawCentered(p4, L, R, y4, 'Director(a) de la Unidad de Investigación de la', 'F1', 9.5);
  y4 -= 12;
  drawCentered(p4, L, R, y4, 'Facultad de Ingeniería - UNDC', 'F1', 9.5);

  return assembleMultiPagePdf([p1.join('\n'), p2.join('\n'), p3.join('\n'), p4.join('\n')], false, hasLogo);
}

export interface ResolucionDecanatoAsesorPdfData {
  numeroResolucion: string;
  fechaStr: string;
  decanoNombre: string;
  directorUiNombre: string;
  informeTecnicoNro: string;
  fechaInformeStr: string;
  fechaFutStr: string;
  tesistaNombre: string;
  asesorNombre: string;
  coasesorNombre?: string;
  tituloProyecto: string;
  escuelaProfesional: string;
}

export interface ResolucionDecanatoJuradoPdfData {
  numeroResolucion: string;
  fechaStr: string;
  decanoNombre: string;
  directorUiNombre: string;
  informeTecnicoNro: string;
  informeComiteNro: string;
  rdAsesorNro: string;
  fechaRdAsesorStr: string;
  tesistaNombre: string;
  asesorNombre: string;
  coasesorNombre?: string;
  tituloProyecto: string;
  escuelaProfesional: string;
  presidenteNombre: string;
  secretarioNombre: string;
  vocalNombre: string;
  accesitario1Nombre?: string;
  accesitario2Nombre?: string;
}

function createDecanatoPageHelpers(hasLogo: boolean, numeroResolucion: string, totalPages: number) {
  const PAGE_W = 595;
  const L = 54;
  const R = PAGE_W - 54;
  const W = R - L; // 487pt

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const approxW = text.length * size * 0.48;
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - approxW) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const drawParagraph = (
    ops: string[],
    x: number,
    startY: number,
    text: string,
    maxChars = 88,
    size = 9.2,
    leading = 12.8,
    font: 'F1' | 'F2' = 'F1'
  ): number => {
    let y = startY;
    for (const line of wrapText(text, maxChars)) {
      drawText(ops, x, y, line, font, size);
      y -= leading;
    }
    return y;
  };

  // Banner oficial de 3 colores (Azul UNDC / Verde VRA / Rojo Decanato) + pie institucional + Página X de N
  const drawHeaderAndFooter = (ops: string[], pageNum: number): number => {
    const topY = 762;
    const bannerH = 44;
    if (hasLogo) {
      ops.push(`q 42 0 0 42 ${L + 10} ${topY + 1} cm /ImLogo Do Q`);
    }
    const bx = L + 60;
    const totalBarW = W - 95;
    const bw = Math.floor(totalBarW / 3);
    const bw3 = totalBarW - bw * 2;

    // 1. Azul
    ops.push(`0.067 0.298 0.580 rg ${bx} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx, bx + bw, topY + 25, 'UNIVERSIDAD', 'F2', 8, '1 1 1');
    drawCentered(ops, bx, bx + bw, topY + 14, 'NACIONAL DE CAÑETE', 'F2', 7.5, '1 1 1');

    // 2. Verde
    const bx2 = bx + bw;
    ops.push(`0.118 0.576 0.259 rg ${bx2} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx2, bx2 + bw, topY + 25, 'VICERRECTORADO', 'F2', 7.5, '1 1 1');
    drawCentered(ops, bx2, bx2 + bw, topY + 14, 'ACADÉMICO', 'F2', 7.5, '1 1 1');

    // 3. Rojo
    const bx3 = bx2 + bw;
    ops.push(`0.745 0.059 0.094 rg ${bx3} ${topY} ${bw3} ${bannerH} re f`);
    drawCentered(ops, bx3, bx3 + bw3, topY + 19, 'DECANATO', 'F2', 8.5, '1 1 1');

    drawCentered(
      ops,
      L,
      R,
      topY - 12,
      '"Año de la Esperanza y el Fortalecimiento de la Democracia"',
      'F3',
      8.5,
      '0.12 0.12 0.12'
    );

    // Título de Resolución en cada página
    let y = topY - 34;
    for (const tLine of wrapText(`RESOLUCIÓN DE DECANATO DE FACULTAD DE INGENIERÍA N° ${numeroResolucion}`, 68)) {
      drawCentered(ops, L, R, y, tLine, 'F2', 10.5);
      y -= 13;
    }

    // Pie de página oficial
    ops.push(`0.15 0.15 0.15 RG 1.2 w ${L} 56 m ${R} 56 l S`);
    ops.push(`0.15 0.15 0.15 RG 0.5 w ${L} 53.5 m ${R} 53.5 l S`);
    drawCentered(ops, L, R, 42, 'Sede Académica: Casa de la Cultura Av. Mariscal Benavides S/N - Carretera a Imperial', 'F1', 8);
    drawCentered(ops, L, R, 32, 'Distrito de San Vicente - Provincia de Cañete', 'F1', 8);
    drawText(ops, R - 54, 64, `Página ${pageNum} de ${totalPages}`, 'F2', 8);

    return y - 6;
  };

  return { PAGE_W, L, R, W, drawText, drawCentered, drawParagraph, drawHeaderAndFooter };
}

/**
 * Genera la RESOLUCIÓN DE DECANATO DE DESIGNACIÓN DE ASESOR (3 páginas)
 * replicando exactamente el modelo oficial RESOLUCION2.pdf.
 */
export function generarPdfResolucionAsesorOficialBuffer(data: ResolucionDecanatoAsesorPdfData): Buffer {
  const hasLogo = Boolean(loadUndcLogoJpeg());
  const numClean = String(data.numeroResolucion || '007-2026-UNDC/VRA/DFI')
    .replace(/^RESOLUCIÓN DE DECANATO.*?N[°º]?\s*/i, '')
    .trim();
  const h = createDecanatoPageHelpers(hasLogo, numClean, 3);
  const { L, R, drawText, drawCentered, drawParagraph, drawHeaderAndFooter } = h;

  const decano = data.decanoNombre || 'Dr. Fernando Morales Bustamante';
  const directorUi = data.directorUiNombre || 'Dra. Elizabeth Ramos Huamán';
  const tesista = data.tesistaNombre || 'Bachiller UNDC';
  const asesor = data.asesorNombre || 'Docente Asesor UNDC';
  const coasesor = (data.coasesorNombre || '').trim();
  const titulo = data.tituloProyecto || 'Proyecto de Investigación UNDC';
  const escuela = data.escuelaProfesional || 'Ingeniería de Sistemas';
  const infNro = data.informeTecnicoNro || 'INFORME TÉCNICO N° 051-2026-UNDC/VRA/DFI/UIFI';

  // ==================== PÁGINA 1 ====================
  const p1: string[] = [];
  let y = drawHeaderAndFooter(p1, 1);

  drawText(p1, R - 185, y, `San Vicente de Cañete, ${data.fechaStr}`, 'F1', 9.2);
  y -= 20;
  drawText(p1, L + 16, y, 'EL DECANO DE LA FACULTAD DE INGENIERÍA DE LA UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 9.2);
  y -= 18;

  drawText(p1, L + 34, y, 'VISTOS:', 'F2', 9.5);
  y -= 14;
  y = drawParagraph(
    p1,
    L,
    y,
    `El ${infNro} de fecha ${data.fechaInformeStr}, emitido por el/la Director(a) de la Unidad de Investigación de la Facultad de Ingeniería, FUT S/N de fecha ${data.fechaFutStr}, Resolución de Consejo Universitario N° 068-2026-CU/UNDC de fecha 14 de agosto de 2026; y,`,
    88,
    9.2,
    12.5
  );

  y -= 8;
  drawText(p1, L + 34, y, 'CONSIDERANDO:', 'F2', 9.5);
  y -= 14;

  const consP1 = [
    'Que, la Constitución Política del Perú en su artículo 18° prevé que cada Universidad es autónoma en su régimen normativo, de gobierno, académico, administrativo y económico, y el artículo 8° de la Ley N° 30220, Ley Universitaria, establece que la referida autonomía inherente a las Universidades, se ejerce de conformidad con la Constitución y las Leyes de la República e implica las organizaciones de su sistema académico, económico y administrativo, así como la administración de sus bienes y rentas, elaborar su presupuesto y aplicar sus fondos con la responsabilidad que impone la Ley;',
    'Que, de conformidad con la Ley N° 29488 de fecha 22/12/2009, se creó la Universidad Nacional de Cañete, la misma que fue modificada por la Ley N° 30515, cuyo artículo 1° dispone: "créase la Universidad Nacional de Cañete con domicilio en la provincia de Cañete, Departamento de Lima". Asimismo, a través de la Resolución del Consejo Directivo N° 116-2018-SUNEDU/CD, el Consejo Directivo de la SUNEDU le otorgó la Licencia Institucional a la Universidad Nacional de Cañete;',
    'Que, la Universidad Nacional de Cañete se rige con la autonomía inherente a las Universidades y se ejerce de conformidad con lo establecido en la Constitución, la Ley y demás normativas aplicables, gozando de una autonomía administrativa que implica la potestad autodeterminativa para establecer principios, técnicas y prácticas de sistema de gestión, tendientes a facilitar la consecución de los fines de la institución universitaria;',
    'Que, el artículo 41° del Estatuto de esta universidad aprobado con Resolución de Comisión Organizadora N° 143-2022-CO/UNDC señala que el decanato está representado por el Decano, quien es la máxima autoridad de gobierno de la Facultad, representa a la Facultad ante el Consejo Universitario y la Asamblea Universitaria conforme lo dispone la Ley Universitaria vigente (...);',
    'Que, de acuerdo a la Ley Universitaria N° 30220, en el Artículo 68, el Decano es la máxima autoridad de gobierno de la Facultad, representa a la Facultad ante el Consejo Universitario y la Asamblea Universitaria conforme lo dispone la presente Ley. Es elegido por un periodo de cuatro (4) años y no hay reelección inmediata;',
    `Que, mediante Resolución Rectoral N° 006-2026-R-UNDC de fecha 26 de junio de 2026, se OFICIALIZA la elección del ${decano} como Decano de la Facultad de Ingeniería de la Universidad Nacional de Cañete, por el periodo de cuatro (4) años.`
  ];

  for (const c of consP1) {
    y = drawParagraph(p1, L, y, `     ${c}`, 88, 9, 12.2);
    y -= 6;
  }

  // ==================== PÁGINA 2 ====================
  const p2: string[] = [];
  let y2 = drawHeaderAndFooter(p2, 2);

  const consP2 = [
    'Que, de conformidad con la Resolución de Consejo Universitario N° 068-2026-CU/UNDC, de fecha 14 de agosto de 2026, artículo 25 inciso "a": El (o los) interesado(s) presentará a la Facultad correspondiente un documento solicitando la designación del asesor de acuerdo a la propuesta del interesado con el respectivo registro del título de su proyecto de investigación, y es la facultad que deriva dicha solicitud a la unidad de investigación a través del sistema de registro virtual de proyectos de investigación (plataforma web) para verificar si existe duplicidad.',
    `Que, mediante FUT S/N de fecha ${data.fechaFutStr}; el/la bachiller ${tesista}, solicita a la Unidad de Investigación de la Facultad de Ingeniería la designación de ${coasesor ? 'Asesor y Co-Asesor' : 'Asesor'} para el Proyecto de Investigación titulado: "${titulo}".`,
    `Que, mediante ${infNro}, de fecha ${data.fechaInformeStr}, ${directorUi}, Director(a) de la Unidad de Investigación de la Facultad de Ingeniería de la Universidad Nacional de Cañete, solicita la emisión resolutiva aprobando la designación de ${asesor}${coasesor ? ` como Asesor y a ${coasesor} como Co-Asesor` : ' como Asesor'} del Proyecto de Investigación denominado: "${titulo}", cuyo autor es el/la bachiller ${tesista}, aspirante al título profesional de ${escuela}.`,
    'Estando a las consideraciones que anteceden, y de conformidad con el artículo 18° de la Constitución Política del Perú; Ley N° 30220 - Ley Universitaria; Estatuto de la Universidad Nacional de Cañete aprobado mediante Resolución de Comisión Organizadora N° 505-2025-CO/UNDC;'
  ];

  for (const c of consP2) {
    y2 = drawParagraph(p2, L, y2, `     ${c}`, 88, 9.2, 12.8);
    y2 -= 8;
  }

  y2 -= 8;
  drawCentered(p2, L, R, y2, 'El Decano de la Facultad de Ingeniería de la Universidad Nacional de Cañete', 'F1', 9.5);
  y2 -= 18;
  drawText(p2, L, y2, 'RESUELVE:', 'F2', 9.5);
  y2 -= 18;

  const artsP2 = [
    `ARTÍCULO PRIMERO: DESIGNAR a ${asesor}, como Asesor${coasesor ? ` y a ${coasesor} como Co-Asesor` : ''} del Proyecto de Investigación denominado: "${titulo}", cuyo autor es el/la bachiller ${tesista}, aspirante al título profesional de ${escuela}.`,
    `ARTÍCULO SEGUNDO: NOTIFICAR la presente Resolución al Vicerrectorado Académico, Departamento Académico de ${escuela}, Escuela Profesional de ${escuela}, Unidad de Investigación de la Facultad de Ingeniería y demás dependencias competentes, para conocimiento y fines correspondientes.`,
    `ARTÍCULO TERCERO: HACER DE CONOCIMIENTO la presente Resolución de Decanatura de Facultad al/a la bachiller ${tesista} y al docente asesor designado, para su conocimiento y demás fines pertinentes.`
  ];

  for (const a of artsP2) {
    y2 = drawParagraph(p2, L, y2, a, 88, 9.2, 12.8);
    y2 -= 10;
  }

  // ==================== PÁGINA 3 ====================
  const p3: string[] = [];
  let y3 = drawHeaderAndFooter(p3, 3);

  y3 = drawParagraph(
    p3,
    L,
    y3,
    'ARTÍCULO CUARTO: ENCÁRGUESE a la Oficina de Comunicaciones e Imagen Institucional y a la Oficina de Tecnologías de la Información la publicación de la presente resolución en el portal de transparencia de la Universidad Nacional de Cañete para su difusión y en la sección web de la Facultad de Ingeniería.',
    88,
    9.2,
    13
  );

  y3 -= 28;
  drawCentered(p3, L, R, y3, 'REGÍSTRESE, COMUNÍQUESE, CÚMPLASE Y ARCHÍVESE.', 'F2', 10);

  y3 -= 82;
  p3.push(`0.15 0.15 0.15 RG 0.8 w ${L + 135} ${y3} m ${R - 135} ${y3} l S`);
  y3 -= 15;
  drawCentered(p3, L, R, y3, decano.toUpperCase(), 'F2', 10);
  y3 -= 13;
  drawCentered(p3, L, R, y3, 'Decano de la Facultad de Ingeniería', 'F1', 9.5);
  y3 -= 12;
  drawCentered(p3, L, R, y3, 'Universidad Nacional de Cañete', 'F1', 9.5);

  return assembleMultiPagePdf([p1.join('\n'), p2.join('\n'), p3.join('\n')], false, hasLogo);
}

/**
 * Genera la RESOLUCIÓN DE DECANATO DE DESIGNACIÓN DE JURADO EVALUADOR (4 páginas)
 * replicando exactamente el modelo oficial RESOLUCION.pdf (con tabla azul marino de Titulares y Accesitarios).
 */
export function generarPdfResolucionJuradoOficialBuffer(data: ResolucionDecanatoJuradoPdfData): Buffer {
  const hasLogo = Boolean(loadUndcLogoJpeg());
  const numClean = String(data.numeroResolucion || '112-2026-UNDC/VRA/DFI')
    .replace(/^RESOLUCIÓN DE DECANATO.*?N[°º]?\s*/i, '')
    .trim();
  const h = createDecanatoPageHelpers(hasLogo, numClean, 4);
  const { L, R, W, drawText, drawCentered, drawParagraph, drawHeaderAndFooter } = h;

  const decano = data.decanoNombre || 'Dr. Fernando Morales Bustamante';
  const directorUi = data.directorUiNombre || 'Dra. Elizabeth Ramos Huamán';
  const tesista = data.tesistaNombre || 'Bachiller UNDC';
  const asesor = data.asesorNombre || 'Docente Asesor UNDC';
  const coasesor = (data.coasesorNombre || '').trim();
  const titulo = data.tituloProyecto || 'Proyecto de Investigación UNDC';
  const escuela = data.escuelaProfesional || 'Ingeniería de Sistemas';

  const drawJuradoTable = (ops: string[], startY: number): number => {
    let ty = startY;
    const tc1 = 105;
    const tc2 = 252;
    const tc3 = W - tc1 - tc2; // 130pt
    const tx1 = L;
    const tx2 = L + tc1;
    const tx3 = tx2 + tc2;

    // Header azul marino
    ops.push(`0.067 0.212 0.420 rg ${L} ${ty - 24} ${W} 24 re f`);
    drawCentered(ops, tx1, tx2, ty - 15, 'MIEMBROS', 'F2', 9, '1 1 1');
    drawCentered(ops, tx2, tx3, ty - 15, 'DATOS DE DOCENTE', 'F2', 9, '1 1 1');
    drawCentered(ops, tx3, R, ty - 15, 'CONDICIÓN', 'F2', 9, '1 1 1');
    ty -= 24;

    const titulares = [
      { nombre: data.presidenteNombre || 'Docente Presidente UNDC', cond: 'Presidente' },
      { nombre: data.secretarioNombre || 'Docente Secretario UNDC', cond: 'Secretario' },
      { nombre: data.vocalNombre || 'Docente Vocal UNDC', cond: 'Vocal' }
    ];
    const accesitarios = [
      ...(data.accesitario1Nombre ? [{ nombre: data.accesitario1Nombre, cond: 'Accesitario 1' }] : []),
      ...(data.accesitario2Nombre ? [{ nombre: data.accesitario2Nombre, cond: 'Accesitario 2' }] : [])
    ];

    const rowH = 22;
    const titBlockH = titulares.length * rowH;
    drawCentered(ops, tx1, tx2, ty - Math.round(titBlockH / 2) - 3, 'Titulares', 'F1', 9.5);
    titulares.forEach((m, idx) => {
      const ry = ty - idx * rowH;
      drawText(ops, tx2 + 8, ry - 15, m.nombre, 'F1', 9.5);
      drawText(ops, tx3 + 12, ry - 15, m.cond, 'F1', 9.5);
      if (idx < titulares.length - 1) {
        ops.push(`0.35 0.35 0.35 RG 0.5 w ${tx2} ${ry - rowH} m ${R} ${ry - rowH} l S`);
      }
    });
    ty -= titBlockH;
    ops.push(`0.15 0.15 0.15 RG 0.8 w ${L} ${ty} m ${R} ${ty} l S`);

    if (accesitarios.length > 0) {
      const accBlockH = accesitarios.length * rowH;
      drawCentered(ops, tx1, tx2, ty - Math.round(accBlockH / 2) - 3, 'Accesitarios', 'F1', 9.5);
      accesitarios.forEach((m, idx) => {
        const ry = ty - idx * rowH;
        drawText(ops, tx2 + 8, ry - 15, m.nombre, 'F1', 9.5);
        drawText(ops, tx3 + 12, ry - 15, m.cond, 'F1', 9.5);
        if (idx < accesitarios.length - 1) {
          ops.push(`0.35 0.35 0.35 RG 0.5 w ${tx2} ${ry - rowH} m ${R} ${ry - rowH} l S`);
        }
      });
      ty -= accBlockH;
      ops.push(`0.15 0.15 0.15 RG 0.8 w ${L} ${ty} m ${R} ${ty} l S`);
    }
    return ty - 14;
  };

  // ==================== PÁGINA 1 ====================
  const p1: string[] = [];
  let y = drawHeaderAndFooter(p1, 1);

  drawText(p1, R - 185, y, `San Vicente de Cañete, ${data.fechaStr}`, 'F1', 9.2);
  y -= 20;
  drawText(p1, L + 16, y, 'EL DECANO DE LA FACULTAD DE INGENIERÍA DE LA UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 9.2);
  y -= 18;

  drawText(p1, L + 34, y, 'VISTOS:', 'F2', 9.5);
  y -= 14;
  y = drawParagraph(
    p1,
    L,
    y,
    `El ${data.informeTecnicoNro} de fecha ${data.fechaStr}, emitido por el/la Director(a) de la Unidad de Investigación de la Facultad de Ingeniería; ${data.informeComiteNro} emitido por el Comité Científico de la Unidad de Investigación de la Facultad de Ingeniería; RESOLUCIÓN DE DECANATO ${data.rdAsesorNro} de fecha ${data.fechaRdAsesorStr}; Resolución de Consejo Universitario N° 068-2026-CU/UNDC de fecha 14 de agosto de 2026; y,`,
    88,
    9.2,
    12.5
  );

  y -= 8;
  drawText(p1, L + 34, y, 'CONSIDERANDO:', 'F2', 9.5);
  y -= 14;

  const consP1 = [
    'Que, la Constitución Política del Perú en su artículo 18° prevé que cada Universidad es autónoma en su régimen normativo, de gobierno, académico, administrativo y económico, y el artículo 8° de la Ley N° 30220, Ley Universitaria, establece que la referida autonomía inherente a las Universidades se ejerce de conformidad con la Constitución y las Leyes de la República;',
    'Que, de conformidad con la Ley N° 29488 de fecha 22/12/2009, se creó la Universidad Nacional de Cañete, modificada por la Ley N° 30515, cuyo artículo 1° dispone: "créase la Universidad Nacional de Cañete con domicilio en la provincia de Cañete, Departamento de Lima". Asimismo, a través de la Resolución del Consejo Directivo N° 116-2018-SUNEDU/CD, la SUNEDU otorgó la Licencia Institucional a la Universidad Nacional de Cañete;',
    'Que, el artículo 41° del Estatuto de esta universidad aprobado con Resolución de Comisión Organizadora N° 143-2022-CO/UNDC señala que el decanato está representado por el Decano, quien es la máxima autoridad de gobierno de la Facultad;',
    'Que, de acuerdo a la Ley Universitaria N° 30220, Artículo 68, el Decano es la máxima autoridad de gobierno de la Facultad y representa a la Facultad ante el Consejo Universitario y la Asamblea Universitaria;',
    `Que, mediante Resolución Rectoral N° 006-2026-R-UNDC de fecha 26 de junio de 2026, se OFICIALIZA la elección del ${decano} como Decano de la Facultad de Ingeniería de la Universidad Nacional de Cañete.`
  ];
  for (const c of consP1) {
    y = drawParagraph(p1, L, y, `     ${c}`, 88, 9, 12.2);
    y -= 6;
  }

  // ==================== PÁGINA 2 ====================
  const p2: string[] = [];
  let y2 = drawHeaderAndFooter(p2, 2);

  const consP2 = [
    'Que, mediante RESOLUCIÓN DE CONSEJO UNIVERSITARIO N° 059-2026-CU-UNDC de fecha 10 de agosto de 2026, se autoriza de manera excepcional y transitoria a los Decanos de las Facultades de la Universidad Nacional de Cañete para emitir resoluciones en los asuntos que correspondan al Consejo de Facultad;',
    `Que, mediante RESOLUCIÓN DE DECANATO DE FACULTAD DE INGENIERÍA ${data.rdAsesorNro} de fecha ${data.fechaRdAsesorStr}, se designa a ${asesor}${coasesor ? ` como Asesor y a ${coasesor} como Co-Asesor` : ' como Asesor'} del Proyecto de Investigación denominado: "${titulo}", cuyo autor es el/la bachiller ${tesista}, aspirante al título profesional de ${escuela};`,
    'Que, mediante RESOLUCIÓN DE DECANATO DE FACULTAD DE INGENIERÍA N° 016-2026-UNDC/VRA/DFI de fecha 10 de agosto de 2026, se aprobó reconformar el Comité Científico de la Unidad de Investigación de la Facultad de Ingeniería;',
    `Que, mediante ${data.informeComiteNro} de fecha ${data.fechaStr}, emitido por el Comité Científico de la Unidad de Investigación de la Facultad de Ingeniería, notifica la DESIGNACIÓN DE JURADO EVALUADOR DEL PROYECTO DE INVESTIGACIÓN denominado: "${titulo}", cuyo autor es ${tesista}, de la siguiente manera:`
  ];
  for (const c of consP2) {
    y2 = drawParagraph(p2, L, y2, `     ${c}`, 88, 9, 12.4);
    y2 -= 7;
  }
  y2 -= 6;
  drawJuradoTable(p2, y2);

  // ==================== PÁGINA 3 ====================
  const p3: string[] = [];
  let y3 = drawHeaderAndFooter(p3, 3);

  y3 = drawParagraph(
    p3,
    L,
    y3,
    `     Que, mediante ${data.informeTecnicoNro} de fecha ${data.fechaStr}, emitido por ${directorUi}, Director(a) de la Unidad de Investigación de la Facultad de Ingeniería, solicita emisión de acto resolutivo designando al jurado evaluador del Proyecto de Investigación denominado: "${titulo}", cuyo autor es ${tesista};`,
    88,
    9.2,
    12.6
  );
  y3 -= 7;
  y3 = drawParagraph(
    p3,
    L,
    y3,
    '     Que, del análisis de la documentación adjunta al presente expediente, se advierte que se cumple con lo establecido en el artículo 25° del Reglamento para otorgar el Grado Académico de Bachiller y Título Profesional en la Universidad Nacional de Cañete; por lo que corresponde emitir el acto resolutivo correspondiente;',
    88,
    9.2,
    12.6
  );
  y3 -= 7;
  y3 = drawParagraph(
    p3,
    L,
    y3,
    '     Estando a las consideraciones que anteceden, y de conformidad con el artículo 18° de la Constitución Política del Perú; Ley N° 30220 - Ley Universitaria; Estatuto de la Universidad Nacional de Cañete aprobado mediante Resolución de Comisión Organizadora N° 505-2025-CO/UNDC;',
    88,
    9.2,
    12.6
  );
  y3 -= 10;
  drawCentered(p3, L, R, y3, 'El Decano de la Facultad de Ingeniería de la Universidad Nacional de Cañete', 'F1', 9.5);
  y3 -= 16;
  drawText(p3, L, y3, 'RESUELVE:', 'F2', 9.5);
  y3 -= 16;

  y3 = drawParagraph(
    p3,
    L,
    y3,
    `ARTÍCULO PRIMERO: APROBAR la designación de Jurado Evaluador del proyecto de investigación denominado: "${titulo}", cuyo autor es ${tesista}, de la siguiente manera:`,
    88,
    9.2,
    12.6
  );
  y3 -= 8;
  y3 = drawJuradoTable(p3, y3);
  y3 -= 4;
  drawParagraph(
    p3,
    L,
    y3,
    `ARTÍCULO SEGUNDO: NOTIFICAR la presente Resolución al Vicerrectorado Académico, Departamento Académico de ${escuela}, Escuela Profesional de ${escuela}, Unidad de Investigación de la Facultad de Ingeniería y demás dependencias competentes, para conocimiento y fines correspondientes.`,
    88,
    9.2,
    12.6
  );

  // ==================== PÁGINA 4 ====================
  const p4: string[] = [];
  let y4 = drawHeaderAndFooter(p4, 4);

  y4 = drawParagraph(
    p4,
    L,
    y4,
    `ARTÍCULO TERCERO: HACER DE CONOCIMIENTO la presente Resolución de Decanatura de Facultad al/a la Bach. ${tesista} y a los miembros del Jurado Evaluador designados, para su conocimiento y demás fines pertinentes.`,
    88,
    9.2,
    13
  );
  y4 -= 10;
  y4 = drawParagraph(
    p4,
    L,
    y4,
    'ARTÍCULO CUARTO: ENCÁRGUESE a la Oficina de Tecnologías de la Información la publicación de la presente resolución en el portal de transparencia de la Universidad Nacional de Cañete para su difusión y la publicación de la presente Resolución en la sección web de la Facultad de Ingeniería.',
    88,
    9.2,
    13
  );

  y4 -= 32;
  drawCentered(p4, L, R, y4, 'REGÍSTRESE, COMUNÍQUESE, CÚMPLASE Y ARCHÍVESE.', 'F2', 10);

  y4 -= 82;
  p4.push(`0.15 0.15 0.15 RG 0.8 w ${L + 135} ${y4} m ${R - 135} ${y4} l S`);
  y4 -= 15;
  drawCentered(p4, L, R, y4, decano.toUpperCase(), 'F2', 10);
  y4 -= 13;
  drawCentered(p4, L, R, y4, 'Decano de la Facultad de Ingeniería', 'F1', 9.5);
  y4 -= 12;
  drawCentered(p4, L, R, y4, 'Universidad Nacional de Cañete', 'F1', 9.5);

  return assembleMultiPagePdf([p1.join('\n'), p2.join('\n'), p3.join('\n'), p4.join('\n')], false, hasLogo);
}

export interface ResolucionAprobacionProyectoOficialData {
  numeroResolucion?: string;
  fechaStr?: string;
  decanoNombre?: string;
  rdAsesorNro?: string;
  rdJuradoNro?: string;
  tituloProyecto?: string;
  tesistaNombre?: string;
  asesorNombre?: string;
  escuelaProfesional?: string;
  juradosTexto?: string;
}

/**
 * Genera una Resolución de Decanato de Aprobación de Proyecto de Tesis (RDFI — Paso D3)
 * con membrete tricolor oficial UNDC mientras se proporciona la plantilla institucional definitiva.
 */
export function generarPdfResolucionAprobacionProyectoOficialBuffer(
  data: ResolucionAprobacionProyectoOficialData = {}
): Buffer {
  const PAGE_W = 595;
  const L = 58;
  const R = PAGE_W - 58;
  const W = R - L;
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const numRd = String(data.numeroResolucion || '095-2026-UNDC/VRA/DFI').trim();
  const fechaStr = String(data.fechaStr || '29 de noviembre de 2026').trim();
  const decano = String(data.decanoNombre || 'Dr. Fernando Morales Bustamante').trim();
  const rdAsesor = String(data.rdAsesorNro || 'RD de Designación de Asesor vigente').trim();
  const rdJurado = String(data.rdJuradoNro || 'RD de Designación de Jurado Evaluador vigente').trim();
  const titulo = String(data.tituloProyecto || 'PROYECTO DE INVESTIGACIÓN UNDC').trim();
  const tesista = String(data.tesistaNombre || 'Bachiller UNDC').trim();
  const asesor = String(data.asesorNombre || 'Docente Asesor UNDC').trim();
  const escuela = String(data.escuelaProfesional || 'Ingeniería de Sistemas').trim();
  const jurados = String(data.juradosTexto || 'Presidente, Secretario y Vocal del Jurado Evaluador').trim();

  const drawText = (ops: string[], x: number, y: number, txt: string, font: 'F1' | 'F2', size: number, rgb = '0 0 0') => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(txt)}) Tj ET`);
  };
  const drawCentered = (ops: string[], x1: number, x2: number, y: number, txt: string, font: 'F1' | 'F2', size: number, rgb = '0 0 0') => {
    const approxW = txt.length * size * 0.48;
    const x = Math.max(x1, Math.round(x1 + (x2 - x1 - approxW) / 2));
    drawText(ops, x, y, txt, font, size, rgb);
  };
  const drawPara = (ops: string[], x: number, y: number, txt: string, maxChars = 88, size = 9.5, lh = 13.2): number => {
    let curY = y;
    for (const line of wrapText(txt, maxChars)) {
      drawText(ops, x, curY, line, 'F1', size, '0.1 0.1 0.1');
      curY -= lh;
    }
    return curY;
  };

  const drawChrome = (ops: string[], pageNum: number): number => {
    const bTop = 804;
    const bH = 38;
    const bx = hasLogo ? L + 44 : L;
    const bw = R - bx;
    const s1 = Math.round(bw * 0.36);
    const s2 = Math.round(bw * 0.32);
    const s3 = bw - s1 - s2;
    if (hasLogo) {
      ops.push(`q 38 0 0 38 ${L} ${bTop - bH} cm /ImLogo Do Q`);
    }
    ops.push(`0.06 0.30 0.56 rg ${bx} ${bTop - bH} ${s1} ${bH} re f`);
    ops.push(`0.14 0.58 0.30 rg ${bx + s1} ${bTop - bH} ${s2} ${bH} re f`);
    ops.push(`0.75 0.08 0.10 rg ${bx + s1 + s2} ${bTop - bH} ${s3} ${bH} re f`);

    drawCentered(ops, bx, bx + s1, bTop - 16, 'UNIVERSIDAD', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx, bx + s1, bTop - 28, 'NACIONAL DE CAÑETE', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx + s1, bx + s1 + s2, bTop - 16, 'VICERRECTORADO', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx + s1, bx + s1 + s2, bTop - 28, 'ACADÉMICO', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx + s1 + s2, R, bTop - 22, 'DECANATO', 'F2', 9, '1 1 1');

    drawCentered(ops, L, R, bTop - bH - 12, '«Año de la Esperanza y el Fortalecimiento de la Democracia»', 'F2', 8.5, '0.15 0.15 0.15');
    drawCentered(ops, L, R, bTop - bH - 32, `RESOLUCIÓN DE DECANATO DE FACULTAD DE INGENIERÍA N° ${numRd}`, 'F2', 10.5, '0 0 0');

    // Footer
    ops.push(`0.15 0.15 0.15 RG 1.1 w ${L} 56 m ${R} 56 l S`);
    drawCentered(ops, L, R, 44, 'Sede Académica: Casa de la Cultura Av. Mariscal Benavides S/N - Carretera a Imperial', 'F1', 7.8, '0.2 0.2 0.2');
    drawCentered(ops, L, R, 34, `Distrito de San Vicente - Provincia de Cañete  |  Página ${pageNum} de 2`, 'F1', 7.8, '0.2 0.2 0.2');
    return bTop - bH - 54;
  };

  // ==================== PÁGINA 1 ====================
  const p1: string[] = [];
  let y1 = drawChrome(p1, 1);

  drawText(p1, R - 195, y1, `San Vicente de Cañete, ${fechaStr}`, 'F1', 9.2);
  y1 -= 20;
  drawText(p1, L, y1, 'EL DECANO DE LA FACULTAD DE INGENIERÍA DE LA UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 9.2);
  y1 -= 20;

  drawText(p1, L, y1, 'VISTOS:', 'F2', 9.5);
  y1 -= 15;
  y1 = drawPara(
    p1,
    L,
    y1,
    `Los dictámenes favorables emitidos por el Jurado Evaluador designado mediante ${rdJurado}, respecto al Proyecto de Tesis denominado "${titulo}", presentado por ${tesista}, asesorado por ${asesor} (designado mediante ${rdAsesor}), aspirante al Título Profesional en la Escuela Profesional de ${escuela}; y,`
  );
  y1 -= 10;

  drawText(p1, L, y1, 'CONSIDERANDO:', 'F2', 9.5);
  y1 -= 15;
  y1 = drawPara(
    p1,
    L,
    y1,
    'Que, la Constitución Política del Perú en su artículo 18° y la Ley N° 30220, Ley Universitaria, reconocen la autonomía normativa, de gobierno, académica, administrativa y económica de las universidades públicas;'
  );
  y1 -= 8;
  y1 = drawPara(
    p1,
    L,
    y1,
    'Que, de conformidad con el Reglamento General de Grados y Títulos de la Universidad Nacional de Cañete (RCU N° 068-2026-CU/UNDC), contando con los dictámenes aprobatorios del Jurado Evaluador designado para el Proyecto de Tesis, corresponde emitir la Resolución Decanal que formaliza su aprobación y autoriza el inicio de la etapa de ejecución e informes parciales;'
  );
  y1 -= 8;
  y1 = drawPara(
    p1,
    L,
    y1,
    `Que, el Jurado Evaluador conformado por ${jurados}, ha revisado el Proyecto de Tesis "${titulo}" y ha emitido dictamen favorable por unanimidad, declarando conforme la estructura metodológica y científica del proyecto;`
  );
  y1 -= 8;
  y1 = drawPara(
    p1,
    L,
    y1,
    'Estando a las consideraciones expuestas y en uso de las atribuciones conferidas al Decano de la Facultad de Ingeniería;'
  );
  y1 -= 12;

  drawText(p1, L, y1, 'SE RESUELVE:', 'F2', 10);
  y1 -= 16;
  y1 = drawPara(
    p1,
    L,
    y1,
    `ARTÍCULO PRIMERO: APROBAR el Proyecto de Tesis denominado "${titulo}", presentado por el/la Bach. ${tesista}, de la Escuela Profesional de ${escuela}, con asesoría de ${asesor}, conforme a los dictámenes favorables emitidos por el Jurado Evaluador.`
  );
  y1 -= 8;
  drawPara(
    p1,
    L,
    y1,
    'ARTÍCULO SEGUNDO: AUTORIZAR el inicio de la ejecución del Proyecto de Tesis y la presentación progresiva de los tres (03) Informes Parciales de Avance en la plataforma INGENIA UNDC, estableciendo el plazo reglamentario de dos (02) años calendario para su culminación.'
  );

  // ==================== PÁGINA 2 ====================
  const p2: string[] = [];
  let y2 = drawChrome(p2, 2);

  y2 = drawPara(
    p2,
    L,
    y2,
    `ARTÍCULO TERCERO: NOTIFICAR la presente Resolución a la Unidad de Investigación de la Facultad de Ingeniería, a la Escuela Profesional de ${escuela}, al Asesor designado (${asesor}), a los miembros del Jurado Evaluador y al/a la Bach. ${tesista}, para conocimiento y fines pertinentes.`
  );
  y2 -= 10;
  y2 = drawPara(
    p2,
    L,
    y2,
    'ARTÍCULO CUARTO: ENCÁRGUESE a la Oficina de Tecnologías de la Información la publicación de la presente Resolución en el portal institucional de la Universidad Nacional de Cañete.'
  );

  y2 -= 36;
  drawCentered(p2, L, R, y2, 'REGÍSTRESE, COMUNÍQUESE, CÚMPLASE Y ARCHÍVESE.', 'F2', 10);

  y2 -= 84;
  p2.push(`0.15 0.15 0.15 RG 0.8 w ${L + 135} ${y2} m ${R - 135} ${y2} l S`);
  y2 -= 15;
  drawCentered(p2, L, R, y2, decano.toUpperCase(), 'F2', 10);
  y2 -= 13;
  drawCentered(p2, L, R, y2, 'Decano de la Facultad de Ingeniería', 'F1', 9.5);
  y2 -= 12;
  drawCentered(p2, L, R, y2, 'Universidad Nacional de Cañete', 'F1', 9.5);

  return assembleMultiPagePdf([p1.join('\n'), p2.join('\n')], false, hasLogo);
}

export interface ResolucionSustentacionOficialData {
  numeroResolucion?: string;
  fechaStr?: string;
  decanoNombre?: string;
  tituloProyecto?: string;
  tesistaNombre?: string;
  asesorNombre?: string;
  escuelaProfesional?: string;
  juradosTexto?: string;
  fechaDefensa?: string;
  horaDefensa?: string;
  lugarDefensa?: string;
  modalidadDefensa?: string;
  voucherNumero?: string;
}

/**
 * Genera una Resolución de Decanato de Aprobación de Informe Final y Autorización de Sustentación (RDFI — Paso D4)
 * con membrete tricolor oficial UNDC mientras se proporciona el formato institucional definitivo.
 */
export function generarPdfResolucionSustentacionOficialBuffer(
  data: ResolucionSustentacionOficialData = {}
): Buffer {
  const PAGE_W = 595;
  const L = 58;
  const R = PAGE_W - 58;
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const numRd = String(data.numeroResolucion || '118-2026-UNDC/VRA/DFI').trim();
  const fechaStr = String(data.fechaStr || '29 de noviembre de 2026').trim();
  const decano = String(data.decanoNombre || 'Dr. Fernando Morales Bustamante').trim();
  const titulo = String(data.tituloProyecto || 'INFORME FINAL DE TESIS UNDC').trim();
  const tesista = String(data.tesistaNombre || 'Bachiller UNDC').trim();
  const asesor = String(data.asesorNombre || 'Docente Asesor UNDC').trim();
  const escuela = String(data.escuelaProfesional || 'Ingeniería de Sistemas').trim();
  const jurados = String(data.juradosTexto || 'Presidente, Secretario y Vocal del Jurado Evaluador').trim();
  const fechaDef = String(data.fechaDefensa || '05 de diciembre de 2026').trim();
  const horaDef = String(data.horaDefensa || '10:00 AM').trim();
  const lugarDef = String(data.lugarDefensa || 'Auditorio Central UNDC — Casa de la Cultura').trim();
  const modalidadDef = String(data.modalidadDefensa || 'PRESENCIAL').trim();
  const voucherNro = String(data.voucherNumero || 'TUPA N° 401 validado por Tesorería').trim();

  const drawText = (ops: string[], x: number, y: number, txt: string, font: 'F1' | 'F2', size: number, rgb = '0 0 0') => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(txt)}) Tj ET`);
  };
  const drawCentered = (ops: string[], x1: number, x2: number, y: number, txt: string, font: 'F1' | 'F2', size: number, rgb = '0 0 0') => {
    const approxW = txt.length * size * 0.48;
    const x = Math.max(x1, Math.round(x1 + (x2 - x1 - approxW) / 2));
    drawText(ops, x, y, txt, font, size, rgb);
  };
  const drawPara = (ops: string[], x: number, y: number, txt: string, maxChars = 88, size = 9.5, lh = 13.2): number => {
    let curY = y;
    for (const line of wrapText(txt, maxChars)) {
      drawText(ops, x, curY, line, 'F1', size, '0.1 0.1 0.1');
      curY -= lh;
    }
    return curY;
  };

  const drawChrome = (ops: string[], pageNum: number): number => {
    const bTop = 804;
    const bH = 38;
    const bx = hasLogo ? L + 44 : L;
    const bw = R - bx;
    const s1 = Math.round(bw * 0.36);
    const s2 = Math.round(bw * 0.32);
    const s3 = bw - s1 - s2;
    if (hasLogo) {
      ops.push(`q 38 0 0 38 ${L} ${bTop - bH} cm /ImLogo Do Q`);
    }
    ops.push(`0.06 0.30 0.56 rg ${bx} ${bTop - bH} ${s1} ${bH} re f`);
    ops.push(`0.14 0.58 0.30 rg ${bx + s1} ${bTop - bH} ${s2} ${bH} re f`);
    ops.push(`0.75 0.08 0.10 rg ${bx + s1 + s2} ${bTop - bH} ${s3} ${bH} re f`);

    drawCentered(ops, bx, bx + s1, bTop - 16, 'UNIVERSIDAD', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx, bx + s1, bTop - 28, 'NACIONAL DE CAÑETE', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx + s1, bx + s1 + s2, bTop - 16, 'VICERRECTORADO', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx + s1, bx + s1 + s2, bTop - 28, 'ACADÉMICO', 'F2', 8.5, '1 1 1');
    drawCentered(ops, bx + s1 + s2, R, bTop - 22, 'DECANATO', 'F2', 9, '1 1 1');

    drawCentered(ops, L, R, bTop - bH - 12, '«Año de la Esperanza y el Fortalecimiento de la Democracia»', 'F2', 8.5, '0.15 0.15 0.15');
    drawCentered(ops, L, R, bTop - bH - 32, `RESOLUCIÓN DE DECANATO DE FACULTAD DE INGENIERÍA N° ${numRd}`, 'F2', 10.5, '0 0 0');

    ops.push(`0.15 0.15 0.15 RG 1.1 w ${L} 56 m ${R} 56 l S`);
    drawCentered(ops, L, R, 44, 'Sede Académica: Casa de la Cultura Av. Mariscal Benavides S/N - Carretera a Imperial', 'F1', 7.8, '0.2 0.2 0.2');
    drawCentered(ops, L, R, 34, `Distrito de San Vicente - Provincia de Cañete  |  Página ${pageNum} de 2`, 'F1', 7.8, '0.2 0.2 0.2');
    return bTop - bH - 54;
  };

  // ==================== PÁGINA 1 ====================
  const p1: string[] = [];
  let y1 = drawChrome(p1, 1);

  drawText(p1, R - 195, y1, `San Vicente de Cañete, ${fechaStr}`, 'F1', 9.2);
  y1 -= 20;
  drawText(p1, L, y1, 'EL DECANO DE LA FACULTAD DE INGENIERÍA DE LA UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 9.2);
  y1 -= 20;

  drawText(p1, L, y1, 'VISTOS:', 'F2', 9.5);
  y1 -= 15;
  y1 = drawPara(
    p1,
    L,
    y1,
    `El expediente consolidado por la Unidad de Investigación de la Facultad de Ingeniería, el Dictamen de Aptitud favorable emitido por el Jurado Evaluador, el comprobante de pago de derechos de sustentación (${voucherNro}) validado por Contabilidad y Tesorería, y la solicitud de programación de fecha y hora de sustentación presentada por el/la Bach. ${tesista}, respecto al Informe Final de Tesis denominado "${titulo}"; y,`
  );
  y1 -= 10;

  drawText(p1, L, y1, 'CONSIDERANDO:', 'F2', 9.5);
  y1 -= 15;
  y1 = drawPara(
    p1,
    L,
    y1,
    'Que, de conformidad con la Constitución Política del Perú (Art. 18°), la Ley Universitaria N° 30220 y el Reglamento General de Grados y Títulos de la UNDC (RCU N° 068-2026-CU/UNDC), habiendo culminado los tres (03) informes parciales de avance y contando con el Visto Bueno del Asesor y Dictamen de Aptitud del Jurado Evaluador, corresponde autorizar el acto público de sustentación;'
  );
  y1 -= 8;
  y1 = drawPara(
    p1,
    L,
    y1,
    `Que, el Jurado Evaluador conformado por ${jurados}, ha declarado APTA la tesis titulada "${titulo}", asesorada por ${asesor}, para la obtención del Título Profesional en la Escuela Profesional de ${escuela};`
  );
  y1 -= 8;
  y1 = drawPara(
    p1,
    L,
    y1,
    'Estando a las consideraciones expuestas y en uso de las atribuciones conferidas al Decano de la Facultad de Ingeniería;'
  );
  y1 -= 12;

  drawText(p1, L, y1, 'SE RESUELVE:', 'F2', 10);
  y1 -= 16;
  y1 = drawPara(
    p1,
    L,
    y1,
    `ARTÍCULO PRIMERO: APROBAR el Informe Final de Tesis denominado "${titulo}", presentado por el/la Bach. ${tesista}, de la Escuela Profesional de ${escuela}, y AUTORIZAR la realización del acto público de Sustentación para optar el Título Profesional.`
  );
  y1 -= 8;
  drawPara(
    p1,
    L,
    y1,
    `ARTÍCULO SEGUNDO: PROGRAMAR el acto público de Sustentación conforme al siguiente detalle: Fecha: ${fechaDef} | Hora: ${horaDef} | Modalidad: ${modalidadDef} | Lugar: ${lugarDef}, ante el Jurado Evaluador conformado por ${jurados}.`
  );

  // ==================== PÁGINA 2 ====================
  const p2: string[] = [];
  let y2 = drawChrome(p2, 2);

  y2 = drawPara(
    p2,
    L,
    y2,
    `ARTÍCULO TERCERO: NOTIFICAR la presente Resolución a la Unidad de Investigación de la Facultad de Ingeniería, a la Escuela Profesional de ${escuela}, al Asesor (${asesor}), a los miembros del Jurado Evaluador y al/a la Bach. ${tesista}, para su conocimiento y cumplimiento.`
  );
  y2 -= 10;
  y2 = drawPara(
    p2,
    L,
    y2,
    'ARTÍCULO CUARTO: ENCÁRGUESE a la Oficina de Tecnologías de la Información la publicación de la presente Resolución en el portal institucional de la Universidad Nacional de Cañete.'
  );

  y2 -= 36;
  drawCentered(p2, L, R, y2, 'REGÍSTRESE, COMUNÍQUESE, CÚMPLASE Y ARCHÍVESE.', 'F2', 10);

  y2 -= 84;
  p2.push(`0.15 0.15 0.15 RG 0.8 w ${L + 135} ${y2} m ${R - 135} ${y2} l S`);
  y2 -= 15;
  drawCentered(p2, L, R, y2, decano.toUpperCase(), 'F2', 10);
  y2 -= 13;
  drawCentered(p2, L, R, y2, 'Decano de la Facultad de Ingeniería', 'F1', 9.5);
  y2 -= 12;
  drawCentered(p2, L, R, y2, 'Universidad Nacional de Cañete', 'F1', 9.5);

  return assembleMultiPagePdf([p1.join('\n'), p2.join('\n')], false, hasLogo);
}

export interface ConstanciaNoDuplicidadPdfData {
  numeroConstancia: string;
  anioNombre?: string;
  fechaStr: string;
  directorUiNombre: string;
  directorUiCargo?: string;
  tesistaNombre: string;
  tituloProyecto: string;
  originalidadPorcentaje?: number | null;
  similitudPorcentaje?: number | null;
  coincidenciasGedipi?: Array<{ titulo: string; similitud?: number; fuente?: string }>;
  resultadoAlicia?: string;
}

/**
 * Genera la Constancia Oficial de VERIFICACIÓN DE DUPLICIDAD (2 páginas) — Unidad de Investigación FIA UNDC.
 * Replica el modelo oficial UNDC con banner de 4 bloques, evidencia INGENIA UNDC (pág. 1),
 * evidencia ALICIA y firma del Director de Unidad de Investigación (pág. 2).
 */
export function generarPdfConstanciaNoDuplicidadBuffer(data: ConstanciaNoDuplicidadPdfData): Buffer {
  const PAGE_W = 595;
  const L = 58;
  const R = PAGE_W - 58;
  const W = R - L; // 479pt
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const clean = (v?: string | null) => String(v || '').trim();
  const numConst = clean(data.numeroConstancia) || `032- ${new Date().getFullYear()}`;
  const anioNombre =
    clean(data.anioNombre) || '"Año de la Esperanza y el Fortalecimiento de la Democracia"';
  const fechaStr =
    clean(data.fechaStr) ||
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
  const director = clean(data.directorUiNombre) || 'Dra. Elizabeth Ramos Huamán';
  const cargoDirector =
    clean(data.directorUiCargo) || 'Director(a) de la Unidad de Investigación de la';
  const tesista = clean(data.tesistaNombre).toUpperCase() || 'TESISTA UNDC';
  const titulo = clean(data.tituloProyecto).toUpperCase() || 'PROYECTO DE INVESTIGACIÓN UNDC';
  const coincidencias = Array.isArray(data.coincidenciasGedipi) ? data.coincidenciasGedipi : [];
  const resultadoAlicia =
    clean(data.resultadoAlicia) ||
    'No se encontró ninguna investigación similar en la base de datos de Alicia.';
  const origPct =
    typeof data.originalidadPorcentaje === 'number'
      ? Math.round(data.originalidadPorcentaje)
      : typeof data.similitudPorcentaje === 'number'
      ? Math.max(0, 100 - Math.round(data.similitudPorcentaje))
      : 100;

  const estW = (text: string, font: 'F1' | 'F2' | 'F3', size: number) => {
    let units = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === ' ') units += 0.25;
      else if (/[IÍl1i¡.,:;()\-']/.test(ch)) units += 0.30;
      else if (/[MWÑÁÉÓÚ]/.test(ch)) units += font === 'F2' ? 0.76 : 0.70;
      else if (/[A-Z]/.test(ch)) units += font === 'F2' ? 0.65 : 0.61;
      else units += font === 'F2' ? 0.47 : 0.43;
    }
    return units * size;
  };

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const w = estW(text, font, size);
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - w) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const drawHeaderAndFooter = (ops: string[]): number => {
    const topY = 760;
    const bannerH = 48;
    const bw = Math.floor(W / 4);
    const bw4 = W - bw * 3;

    // 1. Azul: UNIVERSIDAD NACIONAL DE CAÑETE
    ops.push(`0.067 0.298 0.580 rg ${L} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, L, L + bw, topY + 31, 'UNIVERSIDAD', 'F2', 8.5, '1 1 1');
    drawCentered(ops, L, L + bw, topY + 20, 'NACIONAL', 'F2', 8.5, '1 1 1');
    drawCentered(ops, L, L + bw, topY + 9, 'DE CAÑETE', 'F2', 8.5, '1 1 1');

    // 2. Verde: VICERRECTORADO ACADÉMICO
    const bx2 = L + bw;
    ops.push(`0.118 0.576 0.259 rg ${bx2} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx2, bx2 + bw, topY + 27, 'VICERRECTORADO', 'F2', 8, '1 1 1');
    drawCentered(ops, bx2, bx2 + bw, topY + 15, 'ACADÉMICO', 'F2', 8, '1 1 1');

    // 3. Rojo: DECANATO
    const bx3 = bx2 + bw;
    ops.push(`0.745 0.098 0.118 rg ${bx3} ${topY} ${bw} ${bannerH} re f`);
    drawCentered(ops, bx3, bx3 + bw, topY + 21, 'DECANATO', 'F2', 8.5, '1 1 1');

    // 4. Gris claro: UNIDAD DE INVESTIGACIÓN DE LA FACULTAD DE INGENIERÍA
    const bx4 = bx3 + bw;
    ops.push(`0.935 0.935 0.945 rg ${bx4} ${topY} ${bw4} ${bannerH} re f`);
    drawCentered(ops, bx4, bx4 + bw4, topY + 35, 'UNIDAD DE', 'F2', 7.4, '0 0 0');
    drawCentered(ops, bx4, bx4 + bw4, topY + 25, 'INVESTIGACIÓN DE', 'F2', 7.4, '0 0 0');
    drawCentered(ops, bx4, bx4 + bw4, topY + 15, 'LA FACULTAD DE', 'F2', 7.4, '0 0 0');
    drawCentered(ops, bx4, bx4 + bw4, topY + 5, 'INGENIERÍA', 'F2', 7.4, '0 0 0');

    // Nombre del año en cursiva debajo del bloque
    drawCentered(ops, L + 50, R - 50, topY - 12, anioNombre, 'F3', 8.5, '0.1 0.1 0.1');

    // Pie de página oficial UNDC
    drawCentered(
      ops,
      L,
      R,
      54,
      'Av. Mariscal Benavides 1370, Sede Académica: Casa de la Cultura, Código Postal 15701',
      'F1',
      8.5,
      '0.15 0.15 0.15'
    );
    drawCentered(
      ops,
      L,
      R,
      42,
      'San Vicente, Cañete, Lima, Perú  |  www.undc.edu.pe',
      'F1',
      8.5,
      '0.15 0.15 0.15'
    );

    return topY - 46;
  };

  // ==================== PÁGINA 1 ====================
  const p1: string[] = [];
  let y1 = drawHeaderAndFooter(p1);

  const tituloConst = `VERIFICACIÓN DE DUPLICIDAD N° ${numConst}`;
  const tw = Math.round(estW(tituloConst, 'F2', 12));
  const tx = Math.max(L, Math.round((PAGE_W - tw) / 2));
  drawText(p1, tx, y1, tituloConst, 'F2', 12);
  p1.push(`0 0 0 RG 0.9 w ${tx} ${y1 - 2} m ${tx + tw} ${y1 - 2} l S`);

  y1 -= 28;
  const fechaLine = `San Vicente de Cañete, ${fechaStr}`;
  const fw = Math.round(estW(fechaLine, 'F1', 10.5));
  drawText(p1, R - fw, y1, fechaLine, 'F1', 10.5);

  y1 -= 30;
  drawText(
    p1,
    L,
    y1,
    'EL DIRECTOR DE LA UNIDAD DE INVESTIGACIÓN DE LA FACULTAD DE',
    'F2',
    10.5
  );
  y1 -= 14;
  drawText(p1, L, y1, 'INGENIERÍA DE LA UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 10.5);

  y1 -= 28;
  drawText(p1, L, y1, 'Presente.-', 'F2', 10.5);
  p1.push(`0 0 0 RG 0.8 w ${L} ${y1 - 2} m ${L + 52} ${y1 - 2} l S`);

  y1 -= 24;
  const parrafo1 = `Que, de conformidad al inicio del proyecto de investigación, ubicándose en la fase de verificación de duplicidad del tesista ${tesista} con el proyecto titulado "${titulo}" pasó de manera correcta el filtro de la no duplicidad de su proyecto de investigación (Originalidad verificada: ${origPct}%). Se adjunta la evidencia correspondiente, a los proyectos similares encontrados en INGENIA UNDC, pero no iguales:`;
  for (const line of wrapText(parrafo1, 82)) {
    drawText(p1, L, y1, line, 'F1', 10.5);
    y1 -= 15.5;
  }

  // Cuadro visual de Evidencia 1: INGENIA UNDC (Repositorio Institucional)
  y1 -= 10;
  const boxH1 = 175;
  p1.push(`0.96 0.97 0.99 rg ${L} ${y1 - boxH1} ${W} ${boxH1} re f`);
  p1.push(`0.75 0.80 0.88 RG 0.8 w ${L} ${y1 - boxH1} ${W} ${boxH1} re S`);
  // Barra azul GEDIPI superior
  p1.push(`0.067 0.298 0.580 rg ${L} ${y1 - 22} ${W} 22 re f`);
  drawText(p1, L + 10, y1 - 15, 'INGENIA UNDC — EVIDENCIA DE VERIFICACIÓN EN BASE DE DATOS INTERNA', 'F2', 8.5, '1 1 1');

  let gy = y1 - 38;
  const resumenGedipi =
    coincidencias.length > 0
      ? `Se encontraron ${coincidencias.length} investigación(es) con coincidencia parcial no duplicada en INGENIA UNDC (Originalidad: ${origPct}%):`
      : `No se encontró ninguna investigación duplicada en la base de datos interna INGENIA UNDC (Originalidad verificada: ${origPct}%).`;
  for (const l of wrapText(resumenGedipi, 84).slice(0, 2)) {
    drawText(p1, L + 10, gy, l, 'F2', 8.5, '0.1 0.2 0.35');
    gy -= 12;
  }

  gy -= 4;
  if (coincidencias.length > 0) {
    // Cabecera de tabla
    p1.push(`0.88 0.91 0.96 rg ${L + 10} ${gy - 14} ${W - 20} 15 re f`);
    drawText(p1, L + 14, gy - 10, 'PROYECTO SIMILAR EN REPOSITORIO INGENIA UNDC', 'F2', 7.5, '0.1 0.15 0.25');
    drawText(p1, R - 75, gy - 10, 'SIMILITUD', 'F2', 7.5, '0.1 0.15 0.25');
    gy -= 24;
    coincidencias.slice(0, 5).forEach((c, idx) => {
      const rowTitle = wrapText(`${idx + 1}. ${String(c.titulo || '').toUpperCase()}`, 68)[0] || '';
      const simVal = typeof c.similitud === 'number' ? `${Math.round(c.similitud)}%` : 'No igual';
      drawText(p1, L + 14, gy, rowTitle, 'F1', 7.8, '0.12 0.12 0.12');
      drawText(p1, R - 72, gy, simVal, 'F2', 7.8, '0.07 0.38 0.22');
      p1.push(`0.85 0.87 0.90 RG 0.4 w ${L + 10} ${gy - 4} m ${R - 10} ${gy - 4} l S`);
      gy -= 16;
    });
  } else {
    p1.push(`0.92 0.98 0.94 rg ${L + 14} ${gy - 34} ${W - 28} 34 re f`);
    p1.push(`0.55 0.82 0.65 RG 0.7 w ${L + 14} ${gy - 34} ${W - 28} 34 re S`);
    drawCentered(
      p1,
      L + 14,
      R - 14,
      gy - 21,
      `FILTRO ANTI-DUPLICIDAD INGENIA UNDC APROBADO — ORIGINALIDAD ${origPct}% (0 DUPLICADOS)`,
      'F2',
      8.5,
      '0.07 0.42 0.22'
    );
  }

  y1 -= boxH1 + 22;
  const parrafo2 =
    'Del mismo modo el título de proyecto de investigación fue filtrado en la base de datos de la plataforma ALICIA, base de datos que emite el siguiente reporte de similitud:';
  for (const line of wrapText(parrafo2, 82)) {
    drawText(p1, L, y1, line, 'F1', 10.5);
    y1 -= 15.5;
  }

  // ==================== PÁGINA 2 ====================
  const p2: string[] = [];
  let y2 = drawHeaderAndFooter(p2);

  // Cuadro visual de Evidencia 2: ALICIA (CONCYTEC)
  const boxH2 = 175;
  p2.push(`0.96 0.97 0.99 rg ${L} ${y2 - boxH2} ${W} ${boxH2} re f`);
  p2.push(`0.75 0.80 0.88 RG 0.8 w ${L} ${y2 - boxH2} ${W} ${boxH2} re S`);
  p2.push(`0.067 0.298 0.580 rg ${L} ${y2 - 22} ${W} 22 re f`);
  drawText(p2, L + 10, y2 - 15, 'PLATAFORMA ALICIA — BUSCAR PROYECTOS EN ALICIA (CONCYTEC)', 'F2', 8.5, '1 1 1');

  let ay = y2 - 42;
  drawCentered(p2, L + 12, R - 12, ay, 'INFORMACIÓN DE VERIFICACIÓN ALICIA', 'F2', 9.5, '0.067 0.298 0.580');
  ay -= 20;
  p2.push(`1 1 1 rg ${L + 16} ${ay - 52} ${W - 32} 54 re f`);
  p2.push(`0.80 0.84 0.90 RG 0.7 w ${L + 16} ${ay - 52} ${W - 32} 54 re S`);
  let aLineY = ay - 14;
  for (const l of wrapText(resultadoAlicia, 76).slice(0, 3)) {
    drawCentered(p2, L + 20, R - 20, aLineY, l, 'F1', 9, '0.1 0.1 0.1');
    aLineY -= 14;
  }

  ay -= 74;
  drawCentered(p2, L + 12, R - 12, ay, 'PROYECTOS EVALUADOS', 'F2', 8.5, '0.2 0.2 0.2');
  ay -= 16;
  const tituloShort = wrapText(`Título consultado: ${titulo}`, 82)[0] || '';
  drawCentered(p2, L + 12, R - 12, ay, tituloShort, 'F1', 8, '0.25 0.25 0.25');

  y2 -= boxH2 + 28;
  const parrafoCierre =
    'Según los resultados emitidos por ambas plataformas, se expide el presente documento, para continuación de trámite, según corresponda.';
  for (const line of wrapText(parrafoCierre, 82)) {
    drawText(p2, L, y2, line, 'F1', 10.5);
    y2 -= 15.5;
  }

  // Espacio limpio para firma digital del Director de Unidad de Investigación
  y2 -= 105;
  if (hasLogo) {
    // Sello sutil institucional en el área de firma
    p2.push(`0.35 0.35 0.35 RG 0.7 w ${L + 130} ${y2 + 16} m ${R - 130} ${y2 + 16} l S`);
  }
  drawCentered(p2, L, R, y2, director, 'F2', 11.5);
  y2 -= 16;
  drawCentered(p2, L, R, y2, cargoDirector, 'F1', 10.5);
  y2 -= 14;
  drawCentered(p2, L, R, y2, 'Facultad de Ingeniería–UNDC', 'F1', 10.5);

  return assembleMultiPagePdf([p1.join('\n'), p2.join('\n')], true, hasLogo);
}

export interface ConstanciaAptitudPdfData {
  numeroConstancia: string;
  anioNombre?: string;
  fechaStr: string;
  directorUiNombre: string;
  directorUiCargo?: string;
  codigoProyecto: string;
  tesistaNombre: string;
  escuelaProfesional: string;
  asesorNombre: string;
  juradosTexto: string;
  tituloProyecto: string;
}

/**
 * Genera la Constancia Oficial de APTITUD PARA SUSTENTACIÓN (1 página) — Unidad de Investigación FIA UNDC.
 */
export function generarPdfConstanciaAptitudBuffer(data: ConstanciaAptitudPdfData): Buffer {
  const PAGE_W = 595;
  const L = 58;
  const R = PAGE_W - 58;
  const W = R - L;
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const clean = (v?: string | null) => String(v || '').trim();
  const numConst = clean(data.numeroConstancia) || `CA-${new Date().getFullYear()}-001`;
  const anioNombre =
    clean(data.anioNombre) || '"Año de la Esperanza y el Fortalecimiento de la Democracia"';
  const fechaStr =
    clean(data.fechaStr) ||
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
  const director = clean(data.directorUiNombre) || 'Dra. Elizabeth Ramos Huamán';
  const cargoDirector =
    clean(data.directorUiCargo) || 'Director(a) de la Unidad de Investigación';
  const codProy = clean(data.codigoProyecto) || 'EXP-UNDC-2026';
  const tesista = clean(data.tesistaNombre).toUpperCase() || 'TESISTA UNDC';
  const escuela = clean(data.escuelaProfesional) || 'Ingeniería de Sistemas';
  const asesor = clean(data.asesorNombre) || 'Docente Asesor UNDC';
  const jurados = clean(data.juradosTexto) || 'Jurado Evaluador Designado';
  const titulo = clean(data.tituloProyecto).toUpperCase() || 'TESIS DE PREGRADO UNDC';

  const estW = (text: string, font: 'F1' | 'F2' | 'F3', size: number) => {
    let units = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === ' ') units += 0.25;
      else if (/[IÍl1i¡.,:;()\-']/.test(ch)) units += 0.30;
      else if (/[MWÑÁÉÓÚ]/.test(ch)) units += font === 'F2' ? 0.76 : 0.70;
      else if (/[A-Z]/.test(ch)) units += font === 'F2' ? 0.65 : 0.61;
      else units += font === 'F2' ? 0.47 : 0.43;
    }
    return units * size;
  };

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const w = estW(text, font, size);
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - w) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const p1: string[] = [];
  const topY = 760;
  const bannerH = 48;
  const bw = Math.floor(W / 4);
  const bw4 = W - bw * 3;

  p1.push(`0.067 0.298 0.580 rg ${L} ${topY} ${bw} ${bannerH} re f`);
  drawCentered(p1, L, L + bw, topY + 31, 'UNIVERSIDAD', 'F2', 8.5, '1 1 1');
  drawCentered(p1, L, L + bw, topY + 20, 'NACIONAL', 'F2', 8.5, '1 1 1');
  drawCentered(p1, L, L + bw, topY + 9, 'DE CAÑETE', 'F2', 8.5, '1 1 1');

  const bx2 = L + bw;
  p1.push(`0.118 0.576 0.259 rg ${bx2} ${topY} ${bw} ${bannerH} re f`);
  drawCentered(p1, bx2, bx2 + bw, topY + 27, 'VICERRECTORADO', 'F2', 8, '1 1 1');
  drawCentered(p1, bx2, bx2 + bw, topY + 15, 'ACADÉMICO', 'F2', 8, '1 1 1');

  const bx3 = bx2 + bw;
  p1.push(`0.745 0.098 0.118 rg ${bx3} ${topY} ${bw} ${bannerH} re f`);
  drawCentered(p1, bx3, bx3 + bw, topY + 21, 'DECANATO', 'F2', 8.5, '1 1 1');

  const bx4 = bx3 + bw;
  p1.push(`0.935 0.935 0.945 rg ${bx4} ${topY} ${bw4} ${bannerH} re f`);
  drawCentered(p1, bx4, bx4 + bw4, topY + 35, 'UNIDAD DE', 'F2', 7.4, '0 0 0');
  drawCentered(p1, bx4, bx4 + bw4, topY + 25, 'INVESTIGACIÓN DE', 'F2', 7.4, '0 0 0');
  drawCentered(p1, bx4, bx4 + bw4, topY + 15, 'LA FACULTAD DE', 'F2', 7.4, '0 0 0');
  drawCentered(p1, bx4, bx4 + bw4, topY + 5, 'INGENIERÍA', 'F2', 7.4, '0 0 0');

  drawCentered(p1, L + 50, R - 50, topY - 12, anioNombre, 'F3', 8.5, '0.1 0.1 0.1');

  drawCentered(
    p1,
    L,
    R,
    54,
    'Av. Mariscal Benavides 1370, Sede Académica: Casa de la Cultura, Código Postal 15701',
    'F1',
    8.5,
    '0.15 0.15 0.15'
  );
  drawCentered(p1, L, R, 42, 'San Vicente, Cañete, Lima, Perú  |  www.undc.edu.pe', 'F1', 8.5, '0.15 0.15 0.15');

  let y = topY - 48;
  const tituloDoc = `CONSTANCIA DE APTITUD PARA SUSTENTACIÓN N° ${numConst}`;
  const tw = Math.round(estW(tituloDoc, 'F2', 11.5));
  const tx = Math.max(L, Math.round((PAGE_W - tw) / 2));
  drawText(p1, tx, y, tituloDoc, 'F2', 11.5, '0.04 0.30 0.56');
  p1.push(`0.04 0.30 0.56 RG 0.9 w ${tx} ${y - 2} m ${tx + tw} ${y - 2} l S`);

  y -= 26;
  const fechaLine = `San Vicente de Cañete, ${fechaStr}`;
  const fw = Math.round(estW(fechaLine, 'F1', 10));
  drawText(p1, R - fw, y, fechaLine, 'F1', 10);

  y -= 28;
  const intro =
    `La Dirección de la Unidad de Investigación de la Facultad de Ingeniería de la Universidad Nacional de Cañete hace constar que el Informe Final de Tesis correspondiente al expediente ${codProy}:`;
  for (const line of wrapText(intro, 84)) {
    drawText(p1, L, y, line, 'F1', 10);
    y -= 15;
  }

  y -= 6;
  const boxH = 112;
  p1.push(`0.95 0.98 0.96 rg ${L} ${y - boxH} ${W} ${boxH} re f`);
  p1.push(`0.55 0.78 0.63 RG 0.8 w ${L} ${y - boxH} ${W} ${boxH} re S`);
  let by = y - 16;
  drawText(p1, L + 12, by, `TESISTA: ${tesista}`, 'F2', 9.2, '0.07 0.25 0.14');
  by -= 14;
  drawText(p1, L + 12, by, `ESCUELA PROFESIONAL: ${escuela}`, 'F1', 9, '0.12 0.12 0.12');
  by -= 14;
  drawText(p1, L + 12, by, `ASESOR: ${asesor}`, 'F1', 9, '0.12 0.12 0.12');
  by -= 14;
  for (const jLine of wrapText(`JURADO EVALUADOR: ${jurados}`, 76).slice(0, 2)) {
    drawText(p1, L + 12, by, jLine, 'F1', 8.7, '0.15 0.15 0.15');
    by -= 13;
  }
  for (const tLine of wrapText(`TÍTULO: ${titulo}`, 76).slice(0, 2)) {
    drawText(p1, L + 12, by, tLine, 'F2', 8.5, '0.067 0.298 0.580');
    by -= 13;
  }

  y -= boxH + 22;
  const cuerpo =
    'Ha obtenido DICTAMEN FAVORABLE (APTO) por mayoría calificada de su Jurado Evaluador en la Etapa de Informe Final (Art. 42° del Reglamento de Grados y Títulos UNDC), quedando EXPEDITO para solicitar programación de fecha y hora de sustentación pública.';
  for (const line of wrapText(cuerpo, 84)) {
    drawText(p1, L, y, line, 'F1', 10);
    y -= 15;
  }

  y -= 10;
  drawText(p1, L, y, 'REQUISITOS OBLIGATORIOS A PRESENTAR POR MESA DE PARTES VIRTUAL (STD):', 'F2', 9.2, '0.067 0.298 0.580');
  y -= 16;
  const reqs = [
    '1. F.U.T. de Solicitud de Fecha y Hora de Sustentación debidamente firmado.',
    '2. La presente Constancia de Aptitud emitida por la Unidad de Investigación.',
    '3. Comprobante / Voucher de Pago TUPA N° 401 (S/. 450.00) validado por Contabilidad / Tesorería.'
  ];
  for (const rq of reqs) {
    drawText(p1, L + 8, y, rq, 'F1', 9.2, '0.15 0.15 0.15');
    y -= 14;
  }

  y -= 14;
  drawText(
    p1,
    L,
    y,
    'Se expide la presente constancia electrónica para los fines académicos y administrativos correspondientes.',
    'F1',
    9.8
  );

  y -= 86;
  p1.push(`0.35 0.35 0.35 RG 0.7 w ${L + 130} ${y + 16} m ${R - 130} ${y + 16} l S`);
  drawCentered(p1, L, R, y, director, 'F2', 11);
  y -= 15;
  drawCentered(p1, L, R, y, cargoDirector, 'F1', 10);
  y -= 14;
  drawCentered(p1, L, R, y, 'Facultad de Ingeniería — UNDC', 'F1', 10);

  return assembleMultiPagePdf([p1.join('\n')], false, hasLogo);
}

export interface InformeSustentacionPdfData {
  numeroInforme: string;
  anioNombre?: string;
  fechaStr: string;
  decanoNombre: string;
  directorUiNombre: string;
  expedienteAdmin: string;
  codigoGedipi: string;
  tesistaNombre: string;
  programaEstudios: string;
  tituloProyecto: string;
  asesorNombre: string;
  juradosTexto: string;
  fechaDefensa: string;
  horaDefensa: string;
  lugarDefensa: string;
  modalidadDefensa: string;
  voucherNumero?: string;
  similitudPorcentaje?: string;
}

/**
 * Genera el INFORME OFICIAL de Conformidad y Programación de Sustentación (UI -> Decanato)
 * replicando el modelo institucional UNDC (banner 4 colores, cabecera A/DE/ASUNTO/REF/FECHA y programación).
 */
export function generarPdfInformeSustentacionBuffer(data: InformeSustentacionPdfData): Buffer {
  const PAGE_W = 595;
  const L = 54;
  const R = PAGE_W - 54;
  const W = R - L;
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const clean = (v?: string | null) => String(v || '').trim();
  const numInf = clean(data.numeroInforme) || `INFORME N° 088-${new Date().getFullYear()}-UNDC/VRA/DFI/UIFI`;
  const anioNombre =
    clean(data.anioNombre) || '"Año de la Esperanza y el Fortalecimiento de la Democracia"';
  const fechaStr =
    clean(data.fechaStr) ||
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
  const decano = clean(data.decanoNombre) || 'Dr. Fernando Morales Bustamante';
  const director = clean(data.directorUiNombre) || 'Dra. Elizabeth Ramos Huamán';
  const expAdmin = clean(data.expedienteAdmin) || clean(data.codigoGedipi) || 'STD-2026';
  const codGedipi = clean(data.codigoGedipi) || 'IS-2026';
  const tesista = clean(data.tesistaNombre) || 'Tesista UNDC';
  const escuela = clean(data.programaEstudios) || 'Ingeniería de Sistemas';
  const titulo = clean(data.tituloProyecto) || 'Tesis de Pregrado UNDC';
  const asesor = clean(data.asesorNombre) || 'Docente Asesor UNDC';
  const jurados = clean(data.juradosTexto) || 'Presidente, Secretario y Vocal del Jurado Evaluador';
  const fechaDef = clean(data.fechaDefensa) || 'Por confirmar';
  const horaDef = clean(data.horaDefensa) || '10:00';
  const lugarDef = clean(data.lugarDefensa) || 'Auditorio Principal UNDC';
  const modDef = clean(data.modalidadDefensa) || 'PRESENCIAL';
  const voucher = clean(data.voucherNumero) || 'TUPA N° 401 (S/. 450.00 - Validado)';
  const simPct = clean(data.similitudPorcentaje) || 'Conforme (< 20%)';

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const approxW = text.length * size * 0.48;
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - approxW) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const p1: string[] = [];
  const topY = 760;
  const bannerH = 48;
  const bw = Math.floor(W / 4);
  const bw4 = W - bw * 3;

  p1.push(`0.067 0.298 0.580 rg ${L} ${topY} ${bw} ${bannerH} re f`);
  drawCentered(p1, L, L + bw, topY + 31, 'UNIVERSIDAD', 'F2', 8.5, '1 1 1');
  drawCentered(p1, L, L + bw, topY + 20, 'NACIONAL', 'F2', 8.5, '1 1 1');
  drawCentered(p1, L, L + bw, topY + 9, 'DE CAÑETE', 'F2', 8.5, '1 1 1');

  const bx2 = L + bw;
  p1.push(`0.118 0.576 0.259 rg ${bx2} ${topY} ${bw} ${bannerH} re f`);
  drawCentered(p1, bx2, bx2 + bw, topY + 27, 'VICERRECTORADO', 'F2', 8, '1 1 1');
  drawCentered(p1, bx2, bx2 + bw, topY + 15, 'ACADÉMICO', 'F2', 8, '1 1 1');

  const bx3 = bx2 + bw;
  p1.push(`0.745 0.098 0.118 rg ${bx3} ${topY} ${bw} ${bannerH} re f`);
  drawCentered(p1, bx3, bx3 + bw, topY + 21, 'DECANATO', 'F2', 8.5, '1 1 1');

  const bx4 = bx3 + bw;
  p1.push(`0.935 0.935 0.945 rg ${bx4} ${topY} ${bw4} ${bannerH} re f`);
  drawCentered(p1, bx4, bx4 + bw4, topY + 35, 'UNIDAD DE', 'F2', 7.4, '0 0 0');
  drawCentered(p1, bx4, bx4 + bw4, topY + 25, 'INVESTIGACIÓN DE', 'F2', 7.4, '0 0 0');
  drawCentered(p1, bx4, bx4 + bw4, topY + 15, 'LA FACULTAD DE', 'F2', 7.4, '0 0 0');
  drawCentered(p1, bx4, bx4 + bw4, topY + 5, 'INGENIERÍA', 'F2', 7.4, '0 0 0');

  drawCentered(p1, L + 50, R - 50, topY - 12, anioNombre, 'F3', 8.5, '0.1 0.1 0.1');

  drawCentered(
    p1,
    L,
    R,
    54,
    'Av. Mariscal Benavides 1370, Sede Académica: Casa de la Cultura, Código Postal 15701',
    'F1',
    8.5,
    '0.15 0.15 0.15'
  );
  drawCentered(p1, L, R, 42, 'San Vicente, Cañete, Lima, Perú  |  www.undc.edu.pe', 'F1', 8.5, '0.15 0.15 0.15');

  let y = topY - 40;
  drawText(p1, L, y, numInf, 'F2', 11, '0.04 0.30 0.56');
  y -= 20;

  const metaRows: Array<[string, string]> = [
    ['A', `${decano} — Decano(a) de la Facultad de Ingeniería`],
    ['DE', `${director} — Director(a) de la Unidad de Investigación`],
    ['ASUNTO', `Aprobación de Informe Final y Programación de Sustentación (${codGedipi})`],
    ['REFERENCIA', `Expediente ${expAdmin} • F.U.T. de Fecha de Sustentación`],
    ['FECHA', `San Vicente de Cañete, ${fechaStr}`]
  ];
  for (const [k, v] of metaRows) {
    drawText(p1, L, y, `${k}:`, 'F2', 9.2);
    const valLines = wrapText(v, 70);
    for (const vl of valLines.slice(0, 2)) {
      drawText(p1, L + 78, y, vl, 'F1', 9.2);
      y -= 13;
    }
  }
  p1.push(`0 0 0 RG 0.8 w ${L} ${y - 2} m ${R} ${y - 2} l S`);
  y -= 18;

  drawText(p1, L, y, 'I. ANTECEDENTES Y DICTAMEN DE APTITUD', 'F2', 9.8, '0.067 0.298 0.580');
  y -= 15;
  const antTxt =
    `Mediante el expediente ${expAdmin}, el(la) bachiller ${tesista} de la Escuela Profesional de ${escuela} solicita la programación de fecha y hora para sustentar su tesis titulada "${titulo}", contando con el asesoramiento de ${asesor} y dictamen favorable (APTO) de su Jurado Evaluador (${jurados}).`;
  for (const l of wrapText(antTxt, 86)) {
    drawText(p1, L, y, l, 'F1', 9.3);
    y -= 13.5;
  }

  y -= 8;
  drawText(p1, L, y, 'II. VERIFICACIÓN DE REQUISITOS DERIVADOS POR MESA DE PARTES (STD)', 'F2', 9.8, '0.067 0.298 0.580');
  y -= 15;
  const reqItems = [
    `• F.U.T. de Solicitud de Fecha y Hora de Sustentación: CONFORME (derivado por Mesa de Partes STD).`,
    `• Comprobante de Pago TUPA N° 401 (S/. 450.00): ${voucher}.`,
    `• Constancia de Similitud / Antiplagio: ${simPct}.`
  ];
  for (const rItem of reqItems) {
    for (const rl of wrapText(rItem, 84)) {
      drawText(p1, L + 6, y, rl, 'F1', 9.1);
      y -= 13;
    }
  }

  y -= 10;
  drawText(p1, L, y, 'III. PROGRAMACIÓN PROPUESTA PARA EL ACTO DE SUSTENTACIÓN', 'F2', 9.8, '0.067 0.298 0.580');
  y -= 10;
  const boxH = 74;
  p1.push(`0.94 0.97 1.0 rg ${L} ${y - boxH} ${W} ${boxH} re f`);
  p1.push(`0.65 0.78 0.92 RG 0.8 w ${L} ${y - boxH} ${W} ${boxH} re S`);
  let by = y - 18;
  drawText(p1, L + 12, by, `FECHA DE SUSTENTACIÓN: ${fechaDef}`, 'F2', 9.5, '0.04 0.25 0.48');
  drawText(p1, L + 250, by, `HORA: ${horaDef} hrs`, 'F2', 9.5, '0.04 0.25 0.48');
  by -= 18;
  drawText(p1, L + 12, by, `MODALIDAD: ${modDef}`, 'F2', 9.2);
  by -= 18;
  for (const lLine of wrapText(`LUGAR / AUDITORIO: ${lugarDef}`, 76).slice(0, 2)) {
    drawText(p1, L + 12, by, lLine, 'F2', 9.2);
    by -= 14;
  }

  y -= boxH + 18;
  drawText(p1, L, y, 'IV. CONCLUSIÓN Y RECOMENDACIÓN', 'F2', 9.8, '0.067 0.298 0.580');
  y -= 15;
  const concTxt =
    'Habiéndose verificado el cumplimiento íntegro de los requisitos reglamentarios, se eleva el presente expediente a su Despacho para la emisión de la Resolución Decanal que apruebe el Informe Final y autorice el acto público de sustentación en la fecha, hora y lugar programados.';
  for (const cl of wrapText(concTxt, 86)) {
    drawText(p1, L, y, cl, 'F1', 9.3);
    y -= 13.5;
  }

  y -= 56;
  p1.push(`0.35 0.35 0.35 RG 0.7 w ${L + 130} ${y + 15} m ${R - 130} ${y + 15} l S`);
  drawCentered(p1, L, R, y, director, 'F2', 10.5);
  y -= 14;
  drawCentered(p1, L, R, y, 'Director(a) de la Unidad de Investigación — FIA UNDC', 'F1', 9.5);

  return assembleMultiPagePdf([p1.join('\n')], false, hasLogo);
}

export interface ConstanciaSimilitudAnexo2PdfData {
  codigoConstancia?: string | null;
  facultad?: string | null;
  escuelaProfesional?: string | null;
  directorUiNombre?: string | null;
  tituloProyecto?: string | null;
  tesistaNombre?: string | null;
  gradoOTitulo?: string | null;
  similitudPorcentaje?: number | null;
  originalidadPorcentaje?: number | null;
  fechaStr?: string | null;
}

/**
 * Replica el ANEXO 2 oficial del Reglamento de Similitud y Originalidad (RCO N° 503-2025-UNDC/CO):
 * Código F-M02.02-VRI-029 | Versión: 02 | Fecha de Aprobación: 26/09/2025.
 */
export function generarPdfConstanciaSimilitudAnexo2Buffer(
  data: ConstanciaSimilitudAnexo2PdfData = {}
): Buffer {
  const PAGE_W = 595;
  const L = 58;
  const R = PAGE_W - 58;
  const W = R - L;
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const clean = (v?: string | null) => String(v || '').trim();
  const codConst = clean(data.codigoConstancia) || `001-${new Date().getFullYear()}`;
  const facultad = clean(data.facultad) || 'FACULTAD DE INGENIERÍA';
  const director = clean(data.directorUiNombre) || 'Dra. Elizabeth Ramos Huamán';
  const titulo = clean(data.tituloProyecto) || 'TESIS / TRABAJO DE INVESTIGACIÓN UNDC';
  const autores = clean(data.tesistaNombre) || 'BACHILLER / TESISTA UNDC';
  const grado =
    clean(data.gradoOTitulo) ||
    `Título Profesional en ${clean(data.escuelaProfesional) || 'Ingeniería de Sistemas'}`;
  const simVal =
    typeof data.similitudPorcentaje === 'number' && !Number.isNaN(data.similitudPorcentaje)
      ? Math.max(0, Math.min(100, Number(data.similitudPorcentaje.toFixed(1))))
      : 12;
  const origVal =
    typeof data.originalidadPorcentaje === 'number' && !Number.isNaN(data.originalidadPorcentaje)
      ? Math.max(0, Math.min(100, Number(data.originalidadPorcentaje.toFixed(1))))
      : Number((100 - simVal).toFixed(1));
  const fechaStr =
    clean(data.fechaStr) ||
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const estW = (text: string, font: 'F1' | 'F2' | 'F3', size: number) =>
    text.length * size * (font === 'F2' ? 0.52 : 0.48);

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const w = estW(text, font, size);
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - w) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const p1: string[] = [];
  if (hasLogo) {
    p1.push('q 46 0 0 46 58 760 cm /ImLogo Do Q');
  }
  drawCentered(p1, L + 40, R, 792, 'UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 12, '0.06 0.25 0.48');
  drawCentered(p1, L + 40, R, 779, 'Ley de Creación N° 29488 | Licenciada RCD N° 116-2018-SUNEDU/CD', 'F1', 8, '0.25 0.25 0.25');

  // Caja verde institucional F-M02.02-VRI-029
  const boxY = 720;
  const boxH = 30;
  const midX = L + Math.floor(W * 0.65);
  p1.push(`0.08 0.45 0.22 rg ${L} ${boxY} ${W} ${boxH} re f`);
  p1.push(`1 1 1 RG 0.8 w ${midX} ${boxY} m ${midX} ${boxY + boxH} l S`);
  drawText(p1, L + 10, boxY + 18, 'Código: F-M02.02-VRI-029', 'F2', 8.5, '1 1 1');
  drawText(p1, L + 10, boxY + 6, 'Fecha de Aprobación: 26/09/2025', 'F1', 8, '1 1 1');
  drawText(p1, midX + 12, boxY + 12, 'Versión: 02', 'F2', 8.5, '1 1 1');

  let y = 696;
  drawCentered(p1, L, R, y, 'VICERRECTORADO DE INVESTIGACIÓN', 'F2', 9.8);
  y -= 14;
  drawCentered(p1, L, R, y, `UNIDAD DE INVESTIGACIÓN DE LA ${facultad.toUpperCase()}`, 'F2', 9.3, '0.06 0.28 0.52');
  y -= 18;
  drawText(p1, R - 135, y, `Código N° ${codConst}`, 'F2', 9.5);
  y -= 24;
  drawCentered(p1, L, R, y, 'CONSTANCIA DE VERIFICACIÓN DE SIMILITUD Y ORIGINALIDAD', 'F2', 11.8, '0 0 0');
  p1.push(`0 0 0 RG 0.8 w ${L + 38} ${y - 4} m ${R - 38} ${y - 4} l S`);

  y -= 28;
  const introTxt = `Yo, ${director}, Director(a) de la Unidad de Investigación de la ${facultad}, declaro que se ha realizado la verificación de similitud mediante el programa informático correspondiente, respecto al siguiente trabajo académico:`;
  for (const l of wrapText(introTxt, 84)) {
    drawText(p1, L, y, l, 'F1', 9.8);
    y -= 14.5;
  }

  y -= 10;
  drawText(p1, L, y, 'Título:', 'F2', 9.8);
  y -= 14;
  for (const l of wrapText(titulo, 82)) {
    drawText(p1, L + 10, y, l, 'F1', 9.6);
    y -= 13.5;
  }

  y -= 8;
  drawText(p1, L, y, 'Autor(es):', 'F2', 9.8);
  y -= 14;
  drawText(p1, L + 10, y, autores, 'F1', 9.6);

  y -= 22;
  drawText(p1, L, y, 'Para optar el grado académico y/o título profesional de:', 'F2', 9.8);
  y -= 14;
  drawText(p1, L + 10, y, grado, 'F1', 9.6);

  y -= 24;
  const bodyTxt = `El proceso de verificación de similitud determinó un porcentaje de ${simVal} %, cuyo resultado se encuentra respaldado en el reporte automatizado de similitud. En atención a ello, y conforme a lo establecido en el Reglamento de Similitud y Originalidad de la Universidad Nacional de Cañete (RCO N° 503-2025-UNDC/CO), se deja constancia que el trabajo académico presentado cumple con los principios de integridad científica, así como con las disposiciones normativas vigentes en materia de citación y referenciación.`;
  for (const l of wrapText(bodyTxt, 84)) {
    drawText(p1, L, y, l, 'F1', 9.6);
    y -= 14.2;
  }

  y -= 12;
  const tblX = L + 70;
  const tblW = W - 140;
  const colW = Math.floor(tblW / 2);
  p1.push(`0.94 0.96 0.98 rg ${tblX} ${y - 20} ${tblW} ${20} re f`);
  p1.push(`0.2 0.2 0.2 RG 0.8 w ${tblX} ${y - 44} ${tblW} ${44} re S`);
  p1.push(`0.2 0.2 0.2 RG 0.8 w ${tblX} ${y - 20} m ${tblX + tblW} ${y - 20} l S`);
  p1.push(`0.2 0.2 0.2 RG 0.8 w ${tblX + colW} ${y - 44} m ${tblX + colW} ${y} l S`);
  drawCentered(p1, tblX, tblX + colW, y - 14, 'ORIGINALIDAD', 'F2', 9.5);
  drawCentered(p1, tblX + colW, tblX + tblW, y - 14, 'SIMILITUD', 'F2', 9.5);
  drawCentered(p1, tblX, tblX + colW, y - 36, `${origVal} %`, 'F2', 11, '0.06 0.45 0.22');
  drawCentered(p1, tblX + colW, tblX + tblW, y - 36, `${simVal} %`, 'F2', 11, '0.06 0.25 0.48');

  y -= 70;
  drawText(p1, R - 195, y, `Cañete, ${fechaStr}`, 'F1', 9.6);

  y -= 62;
  p1.push(`0.25 0.25 0.25 RG 0.8 w ${L + 140} ${y + 15} m ${R - 140} ${y + 15} l S`);
  drawCentered(p1, L, R, y, director, 'F2', 10);
  drawCentered(p1, L, R, y - 13, 'Director(a) de la Unidad de Investigación', 'F1', 9);

  drawText(p1, L, 68, 'Se adjunta: Resumen del reporte automatizado de similitud y Recibo Digital.', 'F1', 8.2, '0.25 0.25 0.25');
  drawCentered(p1, L, R, 44, 'ANEXO 2 — REGLAMENTO DE SIMILITUD Y ORIGINALIDAD UNDC (RCO N° 503-2025-UNDC/CO)', 'F1', 8, '0.35 0.35 0.35');

  return assembleMultiPagePdf([p1.join('\n')], false, hasLogo);
}

export interface AutorizacionRepositorioPdfData {
  tituloProyecto?: string | null;
  modalidad?: string | null;
  tesistaNombre?: string | null;
  tesistaCorreo?: string | null;
  tesistaDni?: string | null;
  tesistaOrcid?: string | null;
  asesorNombre?: string | null;
  asesorCorreo?: string | null;
  asesorDni?: string | null;
  asesorOrcid?: string | null;
  escuelaProfesional?: string | null;
  fechaStr?: string | null;
}

/**
 * Formato oficial de Autorización de Publicación en el Repositorio Institucional UNDC
 * (Manual de Usuario Estudiantes GEDIPI, pág. 24).
 */
export function generarPdfAutorizacionRepositorioBuffer(
  data: AutorizacionRepositorioPdfData = {}
): Buffer {
  const PAGE_W = 595;
  const L = 58;
  const R = PAGE_W - 58;
  const W = R - L;
  const hasLogo = Boolean(loadUndcLogoJpeg());

  const clean = (v?: string | null) => String(v || '').trim();
  const titulo = clean(data.tituloProyecto) || '________________________________________________';
  const modalidad = clean(data.modalidad) || 'Tesis de Pregrado';
  const tesista = clean(data.tesistaNombre) || '________________________________';
  const tesistaCorreo = clean(data.tesistaCorreo) || '____________________';
  const tesistaDni = clean(data.tesistaDni) || '__________';
  const tesistaOrcid = clean(data.tesistaOrcid) || '____________________';
  const asesor = clean(data.asesorNombre) || '________________________________';
  const asesorCorreo = clean(data.asesorCorreo) || '____________________';
  const asesorDni = clean(data.asesorDni) || '__________';
  const asesorOrcid = clean(data.asesorOrcid) || '____________________';
  const fechaStr =
    clean(data.fechaStr) ||
    new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });

  const drawText = (
    ops: string[],
    x: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${encodePdfText(text)}) Tj ET`);
  };

  const estW = (text: string, font: 'F1' | 'F2' | 'F3', size: number) =>
    text.length * size * (font === 'F2' ? 0.52 : 0.48);

  const drawCentered = (
    ops: string[],
    x1: number,
    x2: number,
    y: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb = '0 0 0'
  ) => {
    const w = estW(text, font, size);
    const x = Math.max(x1 + 2, Math.round(x1 + (x2 - x1 - w) / 2));
    drawText(ops, x, y, text, font, size, rgb);
  };

  const p1: string[] = [];
  if (hasLogo) {
    p1.push('q 44 0 0 44 58 762 cm /ImLogo Do Q');
  }
  drawCentered(p1, L + 40, R, 792, 'UNIVERSIDAD NACIONAL DE CAÑETE', 'F2', 11.5, '0.06 0.25 0.48');
  drawCentered(
    p1,
    L + 40,
    R,
    776,
    'AUTORIZACIÓN DE PUBLICACIÓN EN EL REPOSITORIO INSTITUCIONAL DE LA UNDC',
    'F2',
    9.8,
    '0 0 0'
  );
  p1.push(`0.06 0.25 0.48 RG 0.9 w ${L} ${754} m ${R} ${754} l S`);

  let y = 734;
  drawText(p1, L, y, 'I. INFORMACIÓN DEL DOCUMENTO', 'F2', 10, '0.06 0.25 0.48');
  y -= 16;
  drawText(p1, L, y, '1.1 Título del documento:', 'F2', 9.2);
  y -= 13;
  for (const l of wrapText(titulo, 84)) {
    drawText(p1, L + 8, y, l, 'F1', 9.2);
    y -= 13;
  }

  y -= 6;
  const esTrabajoBach = modalidad.toLowerCase().includes('bachiller');
  drawText(p1, L, y, `1.2 Descripción:  [${esTrabajoBach ? '  ' : 'X'}] Tesis de Pregrado    [${esTrabajoBach ? 'X' : '  '}] Trabajo de Investigación`, 'F2', 9.2);

  y -= 18;
  drawText(p1, L, y, '1.3 Autor(es) del documento:', 'F2', 9.2);
  y -= 14;
  drawText(p1, L + 8, y, `Apellidos y Nombres: ${tesista}`, 'F1', 9);
  y -= 13;
  drawText(p1, L + 8, y, `DNI: ${tesistaDni}    ORCID: ${tesistaOrcid}    Correo: ${tesistaCorreo}`, 'F1', 9);

  y -= 18;
  drawText(p1, L, y, '1.4 Asesor(es):', 'F2', 9.2);
  y -= 14;
  drawText(p1, L + 8, y, `Apellidos y Nombres: ${asesor}`, 'F1', 9);
  y -= 13;
  drawText(p1, L + 8, y, `DNI: ${asesorDni}    ORCID: ${asesorOrcid}    Correo: ${asesorCorreo}`, 'F1', 9);

  y -= 24;
  drawText(p1, L, y, 'II. AUTORIZACIÓN DE PUBLICACIÓN Y LICENCIA DE USO', 'F2', 10, '0.06 0.25 0.48');
  y -= 16;
  const clausulas = [
    '2.1 Por medio del presente documento, afirmo y garantizo ser el (los) legítimo(s) titular(es) de todos los derechos de propiedad intelectual sobre el documento entregado para su inclusión en el Repositorio Institucional de la Universidad Nacional de Cañete (UNDC).',
    '2.2 Autorizo a la UNDC a publicar los Contenidos en el Repositorio Institucional y en el Repositorio Nacional Digital ALICIA / RENATI (Ley N° 30035), bajo modalidad:  [ X ] Acceso Abierto Inmediato   [   ] Publicación Diferida (Embargo).',
    '2.3 La Universidad tendrá la facultad de preservar, difundir y divulgar el contenido de manera gratuita con fines académicos y científicos bajo licencia Creative Commons (CC BY-NC-ND 4.0).'
  ];
  for (const c of clausulas) {
    for (const l of wrapText(c, 84)) {
      drawText(p1, L, y, l, 'F1', 9.2);
      y -= 13.5;
    }
    y -= 6;
  }

  y -= 42;
  p1.push(`0.25 0.25 0.25 RG 0.8 w ${L + 30} ${y + 15} m ${L + 230} ${y + 15} l S`);
  drawCentered(p1, L + 30, L + 230, y, 'Firma del Autor(es)', 'F2', 9);
  drawText(p1, L + 30, y - 13, `DNI: ${tesistaDni}`, 'F1', 8.5);

  drawText(p1, R - 180, y + 4, `Cañete, ${fechaStr}`, 'F1', 9.2);
  drawCentered(p1, L, R, 44, 'PLATAFORMA INGENIA UNDC — REPOSITORIO INSTITUCIONAL UNDC', 'F1', 8, '0.35 0.35 0.35');

  return assembleMultiPagePdf([p1.join('\n')], false, hasLogo);
}
