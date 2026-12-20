import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import postgres from 'postgres';
import { auth } from '@/auth';
import {
  type ImportResult,
  type ImportRowError,
  parseSpreadsheetDate,
  parseSpreadsheetFile,
  writeImportFailureLog,
} from '@/app/lib/spreadsheet';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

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

    // Ambil daftar customer dari database agar bisa lookup by email atau id
    const dbCustomers = await sql<{ id: string; email: string }[]>`
      SELECT id, email FROM customers
    `;
    const customerByEmail = new Map<string, string>();
    const customerById = new Set<string>();
    for (const c of dbCustomers) {
      customerByEmail.set(c.email.trim().toLowerCase(), c.id);
      customerById.add(c.id.toLowerCase());
    }

    const errors: ImportRowError[] = [];
    let successCount = 0;

    for (const row of parsed.rows) {
      const reasons: string[] = [];
      const raw = row.values;

      const customerEmailRaw = String(
        raw.customer_email ?? raw.email ?? '',
      ).trim();
      const customerIdRaw = String(raw.customer_id ?? '').trim();

      let resolvedCustomerId: string | null = null;
      if (customerEmailRaw) {
        const foundId = customerByEmail.get(customerEmailRaw.toLowerCase());
        if (foundId) {
          resolvedCustomerId = foundId;
        } else {
          reasons.push(
            `Kolom customer_email "${customerEmailRaw}" tidak ditemukan pada tabel customers.`,
          );
        }
      } else if (customerIdRaw) {
        if (customerById.has(customerIdRaw.toLowerCase())) {
          resolvedCustomerId = customerIdRaw;
        } else {
          reasons.push(
            `Kolom customer_id "${customerIdRaw}" tidak ditemukan pada tabel customers.`,
          );
        }
      } else {
        reasons.push(
          'Kolom customer_email (atau customer_id) wajib diisi.',
        );
      }

      // Validasi amount (USD -> cents)
      const amountRaw = String(raw.amount ?? raw.amount_usd ?? '')
        .replace(/[$,\s]/g, '')
        .trim();
      const amountNum = Number(amountRaw);
      if (!amountRaw || !Number.isFinite(amountNum) || amountNum <= 0) {
        reasons.push(
          `Kolom amount "${raw.amount ?? raw.amount_usd ?? ''}" tidak valid (harus angka lebih besar dari 0).`,
        );
      }

      // Validasi status ('pending' | 'paid')
      const statusRaw = String(raw.status ?? '')
        .trim()
        .toLowerCase();
      if (statusRaw !== 'pending' && statusRaw !== 'paid') {
        reasons.push(
          `Kolom status "${raw.status ?? ''}" tidak valid (harus "pending" atau "paid").`,
        );
      }

      // Validasi date ('YYYY-MM-DD')
      const parsedDate = parseSpreadsheetDate(raw.date);
      if (!parsedDate) {
        reasons.push(
          `Kolom date "${raw.date ?? ''}" tidak valid (gunakan format YYYY-MM-DD, contoh: 2026-12-18).`,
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

      const amountInCents = Math.round(amountNum * 100);
      try {
        await sql`
          INSERT INTO invoices (customer_id, amount, status, date)
          VALUES (${resolvedCustomerId!}, ${amountInCents}, ${statusRaw}, ${parsedDate!})
        `;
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
        'invoices',
        fileEntry.name,
        parsed.rows.length,
        successCount,
        errors,
      );
      logFile = written.logFile;
      logFileName = written.logFileName;
    }

    if (successCount > 0) {
      revalidatePath('/dashboard/invoices');
      revalidatePath('/dashboard/customers');
      revalidatePath('/dashboard');
    }

    const result: ImportResult = {
      entity: 'invoices',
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
    console.error('Error importing invoices:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat memproses import invoices.' },
      { status: 500 },
    );
  }
}
