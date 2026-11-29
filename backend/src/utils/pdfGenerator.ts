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
    const footerText = `UNDC - Plataforma GEDIPI | Verificacion: ${spec.verificationCode}`;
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
            'Propuesta de investigación científica presentada en el sistema GEDIPI conforme al Reglamento General de Grados y Títulos RCU N° 068-2026-UNDC.'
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
      { label: 'Asesor Propuesto', value: input.asesorNombre || 'Por designar' },
      { label: 'Coasesor Propuesto', value: input.coasesorNombre?.trim() ? input.coasesorNombre.trim() : 'No aplica' },
      { label: 'Canal Oficial de Ingreso', value: 'Módulo Interno de Mesa de Partes Virtual GEDIPI — UNDC' }
    ],
    sections: [
      {
        heading: 'I. FUNDAMENTACIÓN DEL PEDIDO:',
        paragraphs: [
          `Que, habiendo registrado satisfactoriamente la propuesta de investigación con código institucional ${input.codigoInstitucional} tras superar el filtro de originalidad en el sistema GEDIPI de la Universidad Nacional de Cañete, recurro a su despacho con el debido respeto para solicitar:`,
          `${asuntoExacto}, respecto al proyecto intitulado: "${input.titulo}", proponiendo como Docente Asesor a ${input.asesorNombre || 'Docente UNDC'}${input.coasesorNombre?.trim() ? ` y como Coasesor a ${input.coasesorNombre.trim()}` : ''}, conforme al Reglamento General de Grados y Títulos vigente.`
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
          `El presente Cargo acredita el ingreso formal del trámite ${input.codigoStd} en el Módulo Interno de Mesa de Partes Virtual del sistema INGENIA UNDC / GEDIPI, asignando el turno de atención al rol Mesa de Partes (STD) para su verificación formal y derivación a la Unidad de Investigación.`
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
    title: `SOLICITUD DE CREACIÓN DE USUARIO GEDIPI — EXPEDIENTE ${input.codigoStd}`,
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
          `SOLICITO HABILITACIÓN Y CREACIÓN DE CREDENCIALES DE ACCESO A LA PLATAFORMA GEDIPI UNDC — ${input.nombresApellidos.toUpperCase()}`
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
