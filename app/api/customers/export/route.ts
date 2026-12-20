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
        customers.id,
        customers.name,
        customers.email,
        COALESCE(customers.gender, '') AS gender,
        COALESCE(TO_CHAR(customers.birthdate, 'YYYY-MM-DD'), '') AS birthdate,
        COALESCE(customers.phone_number, '') AS phone_number,
        COALESCE(customers.address, '') AS address,
        COALESCE(customers.province, '') AS province_code,
        COALESCE(prov.name, '') AS province_name,
        COALESCE(customers.city, '') AS city_code,
        COALESCE(city_reg.name, '') AS city_name,
        customers.image_url,
        COUNT(invoices.id)::int AS total_invoices,
        ROUND((COALESCE(SUM(CASE WHEN invoices.status = 'pending' THEN invoices.amount ELSE 0 END), 0) / 100.0)::numeric, 2)::float8 AS total_pending_usd,
        ROUND((COALESCE(SUM(CASE WHEN invoices.status = 'paid' THEN invoices.amount ELSE 0 END), 0) / 100.0)::numeric, 2)::float8 AS total_paid_usd
      FROM customers
      LEFT JOIN invoices ON customers.id = invoices.customer_id
      LEFT JOIN region prov ON customers.province = prov.code
      LEFT JOIN region city_reg ON customers.city = city_reg.code
      WHERE
        ${query === ''} OR
        customers.name ILIKE ${`%${query}%`} OR
        customers.email ILIKE ${`%${query}%`}
      GROUP BY
        customers.id,
        customers.name,
        customers.email,
        customers.gender,
        customers.birthdate,
        customers.phone_number,
        customers.address,
        customers.province,
        prov.name,
        customers.city,
        city_reg.name,
        customers.image_url
      ORDER BY customers.name ASC
    `;

    const columns = [
      'id',
      'name',
      'email',
      'gender',
      'birthdate',
      'phone_number',
      'address',
      'province_code',
      'province_name',
      'city_code',
      'city_name',
      'image_url',
      'total_invoices',
      'total_pending_usd',
      'total_paid_usd',
    ];

    const buffer = buildSpreadsheetBuffer(
      rows as unknown as Record<string, unknown>[],
      columns,
      'Customers',
      format,
    );

    const fileName = `customers-export.${format}`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': getExportMimeType(format),
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error exporting customers:', error);
    return NextResponse.json(
      { error: 'Gagal melakukan export data customers.' },
      { status: 500 },
    );
  }
}
