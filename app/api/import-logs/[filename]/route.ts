import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { readFile } from 'fs/promises';
import { auth } from '@/auth';

const SAFE_LOG_FILENAME = /^import-(customers|invoices)-errors-[0-9T-]+\.log$/;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { filename } = await context.params;
  if (!SAFE_LOG_FILENAME.test(filename)) {
    return NextResponse.json(
      { error: 'Nama file log tidak valid.' },
      { status: 400 },
    );
  }

  try {
    const filePath = path.join(process.cwd(), 'logs', filename);
    const content = await readFile(filePath, 'utf8');

    return new NextResponse(content, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'File log tidak ditemukan.' },
      { status: 404 },
    );
  }
}
