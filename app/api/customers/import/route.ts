import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import postgres from 'postgres';
import crypto from 'crypto';
import { auth } from '@/auth';
import {
  type ImportResult,
  type ImportRowError,
  parseSpreadsheetDate,
  parseSpreadsheetFile,
  writeImportFailureLog,
} from '@/app/lib/spreadsheet';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]+$/;

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const fileEntry = formData.get('file');

    if (!(fileEntry instanceof File) || fileEntry.size === 0) {
      return NextResponse.json(
        { error: 'Silakan pilih file .xlsx, .xls, atau .csv untuk di-import.' },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    let parsed;
    try {
      parsed = parseSpreadsheetFile(fileEntry.name, buffer);
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : 'Gagal membaca file spreadsheet.',
        },
        { status: 400 },
      );
    }

    if (parsed.rows.length === 0) {
      return NextResponse.json(
        { error: 'File tidak berisi baris data untuk di-import.' },
        { status: 400 },
      );
    }

    // Muat data referensi wilayah (Kode Dagri) dan email pelanggan eksisting
    const [dbRegions, dbCustomers] = await Promise.all([
      sql<{ code: string; level: string; parent_code: string | null }[]>`
        SELECT code, level, parent_code FROM region
      `,
      sql<{ email: string }[]>`
        SELECT LOWER(email) AS email FROM customers
      `,
    ]);

    const provinceSet = new Set<string>();
    const cityParentMap = new Map<string, string>();
    for (const r of dbRegions) {
      if (r.level === 'province') {
        provinceSet.add(r.code);
      } else if (r.level === 'city' && r.parent_code) {
        cityParentMap.set(r.code, r.parent_code);
      }
    }

    const existingEmails = new Set<string>(
      dbCustomers.map((c) => c.email.trim().toLowerCase()),
    );

    const errors: ImportRowError[] = [];
    let successCount = 0;

    for (const row of parsed.rows) {
      const reasons: string[] = [];
      const raw = row.values;

      const name = String(raw.name ?? '').trim();
      const email = String(raw.email ?? '')
        .trim()
        .toLowerCase();
      const gender = String(raw.gender ?? '')
        .trim()
        .toUpperCase();
      const birthdate = parseSpreadsheetDate(raw.birthdate);
      const phoneNumber = String(raw.phone_number ?? raw.phone ?? '').trim();
      const address = String(raw.address ?? '').trim();
      const province = String(raw.province ?? raw.province_code ?? '').trim();
      const city = String(raw.city ?? raw.city_code ?? '').trim();
      const imageUrlRaw = String(raw.image_url ?? '').trim();
      const imageUrl = imageUrlRaw || '/customers/amy-burns.png';

      if (name.length < 2) {
        reasons.push(
          `Kolom name "${name}" tidak valid (minimal 2 karakter).`,
        );
      }

      if (!email || !EMAIL_REGEX.test(email)) {
        reasons.push(`Kolom email "${raw.email ?? ''}" bukan format email yang valid.`);
      } else if (existingEmails.has(email)) {
        reasons.push(
          `Kolom email "${email}" sudah terdaftar (duplikat di database atau file import).`,
        );
      }

      if (gender !== 'M' && gender !== 'F') {
        reasons.push(
          `Kolom gender "${raw.gender ?? ''}" tidak valid (harus "M" atau "F").`,
        );
      }

      if (!birthdate) {
        reasons.push(
          `Kolom birthdate "${raw.birthdate ?? ''}" tidak valid (gunakan format YYYY-MM-DD, contoh: 1998-05-15).`,
        );
      }

      if (
        phoneNumber.length < 8 ||
        phoneNumber.length > 30 ||
        !PHONE_REGEX.test(phoneNumber)
      ) {
        reasons.push(
          `Kolom phone_number "${phoneNumber}" tidak valid (8-30 karakter, hanya angka/+/spasi/-).`,
        );
      }

      if (address.length < 5) {
        reasons.push(
          `Kolom address "${address}" tidak valid (minimal 5 karakter).`,
        );
      }

      if (!province) {
        reasons.push('Kolom province (Kode Dagri) wajib diisi.');
      } else if (!provinceSet.has(province)) {
        reasons.push(
          `Kolom province "${province}" tidak ditemukan di tabel region (Kode Dagri provinsi tidak valid).`,
        );
      }

      if (!city) {
        reasons.push('Kolom city (Kode Dagri) wajib diisi.');
      } else if (!cityParentMap.has(city)) {
        reasons.push(
          `Kolom city "${city}" tidak ditemukan di tabel region (Kode Dagri kab/kota tidak valid).`,
        );
      } else if (province && cityParentMap.get(city) !== province) {
        reasons.push(
          `Kolom city "${city}" tidak termasuk dalam provinsi "${province}" (seharusnya provinsi "${cityParentMap.get(city)}").`,
        );
      }

      if (
        imageUrlRaw &&
        !imageUrlRaw.startsWith('/') &&
        !imageUrlRaw.startsWith('http://') &&
        !imageUrlRaw.startsWith('https://')
      ) {
        reasons.push(
          `Kolom image_url "${imageUrlRaw}" tidak valid (harus path diawali "/" seperti /customers/amy-burns.png).`,
        );
      }

      if (reasons.length > 0) {
        errors.push({
          rowNumber: row.rowNumber,
          data: raw,
          reasons,
        });
        continue;
      }

      const id = crypto.randomUUID();
      try {
        await sql`
          INSERT INTO customers (
            id, name, email, image_url, gender, birthdate, phone_number, address, province, city
          )
          VALUES (
            ${id}, ${name}, ${email}, ${imageUrl}, ${gender}, ${birthdate!}, ${phoneNumber}, ${address}, ${province}, ${city}
          )
        `;
        existingEmails.add(email);
        successCount++;
      } catch (dbErr) {
        const pgErr = dbErr as { message?: string; code?: string; detail?: string };
        const detailMsg = [
          pgErr.code ? `[PG ${pgErr.code}]` : null,
          pgErr.message ?? 'Database insert error',
          pgErr.detail ? `(${pgErr.detail})` : null,
        ]
          .filter(Boolean)
          .join(' ');
        errors.push({
          rowNumber: row.rowNumber,
          data: raw,
          reasons: [`Gagal insert ke database: ${detailMsg}`],
        });
      }
    }

    let logFile: string | null = null;
    let logFileName: string | null = null;
    if (errors.length > 0) {
      const written = await writeImportFailureLog(
        'customers',
        fileEntry.name,
        parsed.rows.length,
        successCount,
        errors,
      );
      logFile = written.logFile;
      logFileName = written.logFileName;
    }

    if (successCount > 0) {
      revalidatePath('/dashboard/customers');
      revalidatePath('/dashboard/invoices/create');
      revalidatePath('/dashboard');
    }

    const result: ImportResult = {
      entity: 'customers',
      fileName: fileEntry.name,
      totalRows: parsed.rows.length,
      successCount,
      failedCount: errors.length,
      errors,
      logFile,
      logFileName,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Error importing customers:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat memproses import customers.' },
      { status: 500 },
    );
  }
}
