/**
 * Excel (.xlsx) and CSV Export Utility for Vaziro Admin Workbench
 *
 * The .xlsx writer is dependency-free (the previous `xlsx`/SheetJS package
 * has known high-severity advisories with no fixed npm release). An .xlsx
 * file is a zip of XML parts; we write a store-only (uncompressed) zip,
 * which Excel, LibreOffice and Google Sheets all open normally. String
 * cells use inlineStr, so cell text can never be interpreted as a formula.
 */

export interface ExcelColumn<T = any> {
  header: string;
  accessor: (item: T) => string | number | boolean | null | undefined;
}

type CellValue = string | number | boolean | null | undefined;

const xmlEscape = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Strip characters that are invalid in XML 1.0.
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

const columnLetter = (index: number): string => {
  let n = index + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
};

// CRC-32 (IEEE) table for zip entries.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

/** Build a store-only zip archive from name -> text content entries. */
const buildZip = (entries: { name: string; content: string }[]): Blob => {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = encoder.encode(entry.content);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); // local file header signature
    local.setUint16(4, 20, true); // version needed
    local.setUint16(6, 0x0800, true); // UTF-8 filename flag
    local.setUint16(8, 0, true); // store (no compression)
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); // central directory signature
    dir.setUint16(4, 20, true); // version made by
    dir.setUint16(6, 20, true); // version needed
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, nameBytes.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), nameBytes);

    offset += 30 + nameBytes.length + data.length;
  }

  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); // end of central directory
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
};

const sheetXml = (headers: string[], rows: CellValue[][]): string => {
  const widths = headers.map((h, idx) => {
    let max = h.length;
    for (const r of rows) {
      const val = r[idx];
      const len = val !== null && val !== undefined ? String(val).length : 0;
      if (len > max) max = Math.min(len, 50);
    }
    return Math.max(max + 3, 14);
  });
  const cols = widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const cellXml = (val: CellValue, ref: string): string => {
    if (val === null || val === undefined || val === '') return `<c r="${ref}"/>`;
    if (typeof val === 'number' && Number.isFinite(val)) {
      return `<c r="${ref}"><v>${val}</v></c>`;
    }
    if (typeof val === 'boolean') {
      return `<c r="${ref}" t="b"><v>${val ? 1 : 0}</v></c>`;
    }
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(val))}</t></is></c>`;
  };

  const rowXml = (cells: CellValue[], rowIndex: number): string =>
    `<row r="${rowIndex + 1}">${cells
      .map((val, i) => cellXml(val, `${columnLetter(i)}${rowIndex + 1}`))
      .join('')}</row>`;

  const allRows = [headers as CellValue[], ...rows]
    .map((cells, i) => rowXml(cells, i))
    .join('');

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<cols>${cols}</cols><sheetData>${allRows}</sheetData></worksheet>`
  );
};

const downloadXlsx = (filename: string, sheetName: string, headers: string[], rows: CellValue[][]): void => {
  const safeSheetName =
    (sheetName || 'Sheet1').replace(/[\[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Sheet1';

  const blob = buildZip([
    {
      name: '[Content_Types].xml',
      content:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
        `</Types>`,
    },
    {
      name: '_rels/.rels',
      content:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      content:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
        `<sheets><sheet name="${xmlEscape(safeSheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content:
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
        `</Relationships>`,
    },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml(headers, rows) },
  ]);

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Export structured data items to genuine Microsoft Excel (.xlsx) file
 */
export const exportToExcel = async <T extends Record<string, any>>(
  filename: string,
  sheetName: string,
  columns: ExcelColumn<T>[],
  data: T[]
): Promise<void> => {
  const headers = columns.map((c) => c.header);
  const rows = data.map((item) =>
    columns.map((col) => {
      const val = col.accessor(item);
      if (val === null || val === undefined) return '';
      return val;
    })
  );
  downloadXlsx(filename, sheetName, headers, rows);
};

/**
 * Export raw headers and 2D row array to Microsoft Excel (.xlsx) file
 */
export const exportRawToExcel = async (
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<void> => {
  const cleanRows = rows.map((r) =>
    r.map((val) => (val === null || val === undefined ? '' : val))
  );
  downloadXlsx(filename, sheetName, headers, cleanRows);
};

/**
 * Fallback CSV Exporter
 */
export const exportToCSV = (
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void => {
  const csvContent =
    'data:text/csv;charset=utf-8,\uFEFF' +
    [
      headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
      ...rows.map((row) =>
        row
          .map((cell) => {
            if (cell === null || cell === undefined) return '""';
            // Neutralise spreadsheet formula injection (=, +, -, @ at cell start)
            const safe = /^[=+\-@\t\r]/.test(String(cell)) ? `'${cell}` : String(cell);
            return `"${safe.replace(/"/g, '""')}"`;
          })
          .join(',')
      ),
    ].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
