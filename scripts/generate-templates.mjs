import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';

const CUSTOMER_COLUMNS = [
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

const CUSTOMER_SAMPLE_ROWS = [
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

const INVOICE_COLUMNS = ['customer_email', 'amount', 'status', 'date'];

const INVOICE_SAMPLE_ROWS = [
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

function writeTemplateSet(prefix, sheetName, columns, rows, outDir) {
  const worksheet = XLSX.utils.json_to_sheet(rows, { header: columns });
  worksheet['!cols'] = columns.map((col) => {
    const maxLen = Math.max(
      col.length,
      ...rows.map((row) => String(row[col] ?? '').length),
    );
    return { wch: Math.min(Math.max(maxLen + 3, 12), 45) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  // .xlsx
  const xlsxBuf = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  fs.writeFileSync(path.join(outDir, `${prefix}-import-template.xlsx`), xlsxBuf);

  // .xls (BIFF8)
  const xlsBuf = XLSX.write(workbook, { type: 'buffer', bookType: 'biff8' });
  fs.writeFileSync(path.join(outDir, `${prefix}-import-template.xls`), xlsBuf);

  // .csv (UTF-8 with BOM)
  const csvStr = '\uFEFF' + XLSX.utils.sheet_to_csv(worksheet);
  fs.writeFileSync(path.join(outDir, `${prefix}-import-template.csv`), csvStr, 'utf8');
}

const outDir = path.join(process.cwd(), 'public', 'templates');
fs.mkdirSync(outDir, { recursive: true });

writeTemplateSet(
  'customers',
  'Template_Customers',
  CUSTOMER_COLUMNS,
  CUSTOMER_SAMPLE_ROWS,
  outDir,
);
writeTemplateSet(
  'invoices',
  'Template_Invoices',
  INVOICE_COLUMNS,
  INVOICE_SAMPLE_ROWS,
  outDir,
);

console.log('Template files berhasil dibuat di:', outDir);
for (const file of fs.readdirSync(outDir)) {
  const size = fs.statSync(path.join(outDir, file)).size;
  console.log(` - ${file} (${size} bytes)`);
}
