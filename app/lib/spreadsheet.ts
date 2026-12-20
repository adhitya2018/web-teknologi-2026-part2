import * as XLSX from 'xlsx';
import path from 'path';
import { mkdir, writeFile } from 'fs/promises';

export type ExportFormat = 'xlsx' | 'xls' | 'csv';

export const CUSTOMER_TEMPLATE_COLUMNS = [
  'name',
  'email',
  'gender',
  'birthdate',
  'phone_number',
  'address',
  'province',
  'city',
  'image_url',
];

export const CUSTOMER_TEMPLATE_SAMPLE_ROWS: Record<string, unknown>[] = [
  {
    name: 'Ahmad Fauzi',
    email: 'ahmad.fauzi@example.com',
    gender: 'M',
    birthdate: '1997-08-17',
    phone_number: '081234567890',
    address: 'Jl. Raya Jatiwaringin No. 12, Pondok Gede',
    province: '32',
    city: '32.75',
    image_url: '/customers/amy-burns.png',
  },
  {
    name: 'Siti Rahmawati',
    email: 'siti.rahmawati@example.com',
    gender: 'F',
    birthdate: '1999-03-22',
    phone_number: '085612345678',
    address: 'Jl. MH Thamrin No. 45, Menteng',
    province: '31',
    city: '31.71',
    image_url: '/customers/delba-de-oliveira.png',
  },
];

export const INVOICE_TEMPLATE_COLUMNS = [
  'customer_email',
  'amount',
  'status',
  'date',
];

export const INVOICE_TEMPLATE_SAMPLE_ROWS: Record<string, unknown>[] = [
  {
    customer_email: 'amy@burns.com',
    amount: 250.5,
    status: 'paid',
    date: '2026-12-18',
  },
  {
    customer_email: 'lee@robinson.com',
    amount: 175,
    status: 'pending',
    date: '2026-12-18',
  },
];

export type ImportRowError = {
  rowNumber: number;
  data: Record<string, unknown>;
  reasons: string[];
};

export type ImportResult = {
  entity: 'customers' | 'invoices';
  fileName: string;
  totalRows: number;
  successCount: number;
  failedCount: number;
  errors: ImportRowError[];
  logFile: string | null;
  logFileName: string | null;
  timestamp: string;
};

export function normalizeExportFormat(raw: string | null): ExportFormat {
  const lower = (raw ?? 'xlsx').toLowerCase().trim();
  if (lower === 'xls' || lower === 'csv' || lower === 'xlsx') {
    return lower;
  }
  return 'xlsx';
}

export function getExportMimeType(format: ExportFormat): string {
  switch (format) {
    case 'xls':
      return 'application/vnd.ms-excel';
    case 'csv':
      return 'text/csv; charset=utf-8';
    case 'xlsx':
    default:
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  }
}

export function buildSpreadsheetBuffer(
  rows: Record<string, unknown>[],
  columns: string[],
  sheetName: string,
  format: ExportFormat,
): Buffer {
  const safeRows = rows.length > 0 ? rows : [];
  const worksheet = XLSX.utils.json_to_sheet(safeRows, { header: columns });

  // Atur lebar kolom agar rapi saat dibuka di Excel
  worksheet['!cols'] = columns.map((col) => {
    const maxLen = Math.max(
      col.length,
      ...safeRows.map((row) => String(row[col] ?? '').length),
    );
    return { wch: Math.min(Math.max(maxLen + 3, 12), 45) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));

  if (format === 'csv') {
    const csvString = XLSX.utils.sheet_to_csv(worksheet);
    // Tambahkan UTF-8 BOM agar Excel membaca karakter UTF-8 dengan benar
    return Buffer.from('\uFEFF' + csvString, 'utf8');
  }

  const bookType: XLSX.BookType = format === 'xls' ? 'biff8' : 'xlsx';
  const out = XLSX.write(workbook, { type: 'buffer', bookType });
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}

const ALLOWED_IMPORT_EXTENSIONS = new Set(['.xlsx', '.xls', '.csv']);

export function parseSpreadsheetFile(
  fileName: string,
  buffer: Buffer,
): { headers: string[]; rows: Array<{ rowNumber: number; values: Record<string, unknown> }> } {
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_IMPORT_EXTENSIONS.has(ext)) {
    throw new Error(
      'Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv.',
    );
  }

  const workbook = XLSX.read(buffer, { type: 'buffer', raw: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File tidak memiliki sheet yang dapat dibaca.');
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (rawMatrix.length === 0) {
    throw new Error('File kosong (tidak ditemukan header kolom).');
  }

  const rawHeaders = (rawMatrix[0] ?? []).map((h) =>
    String(h ?? '')
      .replace(/^\uFEFF/, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_'),
  );

  const rows: Array<{ rowNumber: number; values: Record<string, unknown> }> = [];

  for (let i = 1; i < rawMatrix.length; i++) {
    const line = rawMatrix[i] ?? [];
    const values: Record<string, unknown> = {};
    let hasAnyValue = false;

    for (let colIdx = 0; colIdx < rawHeaders.length; colIdx++) {
      const key = rawHeaders[colIdx];
      if (!key) continue;
      const cellVal = line[colIdx] ?? '';
      if (String(cellVal).trim() !== '') {
        hasAnyValue = true;
      }
      values[key] = cellVal;
    }

    if (hasAnyValue) {
      // Baris 1 adalah header, maka data pertama berada di baris 2 pada Excel/CSV
      rows.push({ rowNumber: i + 1, values });
    }
  }

  return { headers: rawHeaders.filter(Boolean), rows };
}

/**
 * Mengonversi nilai tanggal dari string (YYYY-MM-DD) atau serial number Excel
 * menjadi string 'YYYY-MM-DD' yang valid.
 */
export function parseSpreadsheetDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed || !parsed.y || !parsed.m || !parsed.d) return null;
    const yyyy = String(parsed.y).padStart(4, '0');
    const mm = String(parsed.m).padStart(2, '0');
    const dd = String(parsed.d).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    ) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  return null;
}

/**
 * Menulis file log detail kegagalan import ke folder logs/ pada server.
 */
export async function writeImportFailureLog(
  entity: 'customers' | 'invoices',
  sourceFileName: string,
  totalRows: number,
  successCount: number,
  errors: ImportRowError[],
): Promise<{ logFile: string; logFileName: string }> {
  const now = new Date();
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace('T', '-')
    .slice(0, 15);
  const logFileName = `import-${entity}-errors-${stamp}.log`;
  const logsDir = path.join(process.cwd(), 'logs');
  await mkdir(logsDir, { recursive: true });

  const lines: string[] = [
    '========================================================================',
    `IMPORT ERROR LOG - ${entity.toUpperCase()}`,
    '========================================================================',
    `Timestamp    : ${now.toISOString()}`,
    `Source File  : ${sourceFileName}`,
    `Total Rows   : ${totalRows}`,
    `Success Rows : ${successCount}`,
    `Failed Rows  : ${errors.length}`,
    '------------------------------------------------------------------------',
    'DETAIL BARIS YANG GAGAL INSERT:',
    '------------------------------------------------------------------------',
  ];

  for (const err of errors) {
    lines.push(`[Baris ${err.rowNumber}] GAGAL INSERT`);
    lines.push(`  Data   : ${JSON.stringify(err.data)}`);
    lines.push(`  Detail :`);
    for (const reason of err.reasons) {
      lines.push(`    - ${reason}`);
    }
    lines.push('');
  }

  const fullPath = path.join(logsDir, logFileName);
  await writeFile(fullPath, lines.join('\n'), 'utf8');

  return {
    logFile: `logs/${logFileName}`,
    logFileName,
  };
}
