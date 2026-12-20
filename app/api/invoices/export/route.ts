import { NextRequest, NextResponse } from 'next/server';
import postgres from 'postgres';
import { auth } from '@/auth';
import {
  buildSpreadsheetBuffer,
  getExportMimeType,
  normalizeExportFormat,
} from '@/app/lib/spreadsheet';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const format = normalizeExportFormat(searchParams.get('format'));
    const query = (searchParams.get('query') ?? '').trim();

    const rows = await sql`
      SELECT
        invoices.id,
        customers.name AS customer_name,
        customers.email AS customer_email,
        ROUND((invoices.amount / 100.0)::numeric, 2)::float8 AS amount_usd,
        invoices.status,
        TO_CHAR(invoices.date, 'YYYY-MM-DD') AS date
      FROM invoices
      JOIN customers ON invoices.customer_id = customers.id
      WHERE
        ${query === ''} OR
        customers.name ILIKE ${`%${query}%`} OR
        customers.email ILIKE ${`%${query}%`} OR
        invoices.amount::text ILIKE ${`%${query}%`} OR
        invoices.date::text ILIKE ${`%${query}%`} OR
        invoices.status ILIKE ${`%${query}%`}
      ORDER BY invoices.date DESC
    `;

    const columns = [
      'id',
      'customer_name',
      'customer_email',
      'amount_usd',
      'status',
      'date',
    ];

    const buffer = buildSpreadsheetBuffer(
      rows as unknown as Record<string, unknown>[],
      columns,
      'Invoices',
      format,
    );

    const fileName = `invoices-export.${format}`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': getExportMimeType(format),
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error exporting invoices:', error);
    return NextResponse.json(
      { error: 'Gagal melakukan export data invoices.' },
      { status: 500 },
    );
  }
}
