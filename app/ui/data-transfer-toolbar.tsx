'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  DocumentArrowDownIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import type { ExportFormat, ImportResult } from '@/app/lib/spreadsheet';

type EntityType = 'invoices' | 'customers';

const FORMAT_OPTIONS: Array<{
  value: ExportFormat;
  label: string;
  description: string;
  accept: string;
}> = [
    {
      value: 'xlsx',
      label: 'Excel (.xlsx)',
      description: 'Format Excel modern (OpenXML)',
      accept:
        '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
    {
      value: 'xls',
      label: 'Excel 97–2003 (.xls)',
      description: 'Format Excel klasik (BIFF8)',
      accept: '.xls,application/vnd.ms-excel',
    },
    {
      value: 'csv',
      label: 'CSV (.csv)',
      description: 'Comma-Separated Values (UTF-8)',
      accept: '.csv,text/csv',
    },
  ];

const ENTITY_CONFIG: Record<
  EntityType,
  {
    label: string;
    columnsHint: string;
    notes: string;
  }
> = {
  invoices: {
    label: 'Invoices',
    columnsHint: 'customer_email, amount, status, date',
    notes:
      'Kolom customer_email harus terdaftar di tabel customers, amount berupa angka > 0 (USD), status berupa "pending" atau "paid", dan date berformat YYYY-MM-DD.',
  },
  customers: {
    label: 'Customers',
    columnsHint:
      'name, email, gender, birthdate, phone_number, address, province, city, image_url (opsional)',
    notes:
      'Kolom gender wajib "M" atau "F", birthdate berformat YYYY-MM-DD, serta province & city wajib menggunakan Kode Dagri valid pada tabel region (contoh: 32 dan 32.75).',
  },
};

export default function DataTransferToolbar({
  entity,
  query = '',
}: {
  entity: EntityType;
  query?: string;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Export popup state
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('xlsx');

  // Import popup state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<ExportFormat>('xlsx');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const config = ENTITY_CONFIG[entity];
  const encodedQuery = query ? `&query=${encodeURIComponent(query)}` : '';
  const activeImportFormatMeta =
    FORMAT_OPTIONS.find((opt) => opt.value === importFormat) ??
    FORMAT_OPTIONS[0];

  function handleExportDownload() {
    const url = `/api/${entity}/export?format=${exportFormat}${encodedQuery}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = `${entity}-export.${exportFormat}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setIsExportOpen(false);
  }

  function openImportModal() {
    setIsImportOpen(true);
    setUploadError(null);
  }

  function handleImportFormatChange(fmt: ExportFormat) {
    setImportFormat(fmt);
    setSelectedFile(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setUploadError(null);
    setImportResult(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const expectedExt = `.${importFormat}`;
    if (!lowerName.endsWith(expectedExt)) {
      setUploadError(
        `Format file tidak sesuai pilihan. Silakan pilih file berformat ${expectedExt} atau ubah format file di atas.`,
      );
      setSelectedFile(null);
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
  }

  async function handleImportSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedFile) {
      setUploadError(
        `Silakan pilih file .${importFormat} terlebih dahulu.`,
      );
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch(`/api/${entity}/import`, {
        method: 'POST',
        body: formData,
      });

      const payload = await response.json();
      if (!response.ok) {
        setUploadError(payload.error || 'Gagal melakukan import data.');
        return;
      }

      setImportResult(payload as ImportResult);
      if ((payload as ImportResult).successCount > 0) {
        router.refresh();
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setSelectedFile(null);
    } catch {
      setUploadError('Terjadi kesalahan jaringan saat mengunggah file.');
    } finally {
      setIsUploading(false);
    }
  }

  function handleDownloadErrorCsv() {
    if (!importResult || importResult.errors.length === 0) return;

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const lines = [
      'row_number,data,detail_error',
      ...importResult.errors.map((err) =>
        [
          err.rowNumber,
          escapeCsv(JSON.stringify(err.data)),
          escapeCsv(err.reasons.join(' | ')),
        ].join(','),
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `import-${entity}-errors.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* Tombol Export & Import berdekatan */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setIsExportOpen(true)}
          className="flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          <span>Export</span>
        </button>

        <button
          type="button"
          onClick={openImportModal}
          className="flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          <ArrowUpTrayIcon className="h-4 w-4" />
          <span>Import</span>
        </button>
      </div>

      {/* Popup Export */}
      {isExportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <div>
                <h2
                  id="export-modal-title"
                  className="text-base font-semibold text-gray-900"
                >
                  Export {config.label}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Pilih format file yang ingin di-export.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExportOpen(false)}
                className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Tutup popup export"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="px-5 py-4">
              {query && (
                <div className="mb-3 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                  Filter pencarian aktif:{' '}
                  <strong className="font-semibold">&ldquo;{query}&rdquo;</strong>
                  . Data yang di-export mengikuti hasil filter.
                </div>
              )}

              <fieldset>
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Pilih Format File
                </legend>
                <div className="space-y-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const checked = exportFormat === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 transition-colors ${checked
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                          }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name={`export-format-${entity}`}
                            value={opt.value}
                            checked={checked}
                            onChange={() => setExportFormat(opt.value)}
                            className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {opt.label}
                            </p>
                            <p className="text-xs text-gray-500">
                              {opt.description}
                            </p>
                          </div>
                        </div>
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-gray-600">
                          .{opt.value}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setIsExportOpen(false)}
                className="rounded-lg bg-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-300"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExportDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
              >
                <ArrowDownTrayIcon className="h-4 w-4" />
                Export .{exportFormat.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup Import */}
      {isImportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <div>
                <h2
                  id="import-modal-title"
                  className="text-base font-semibold text-gray-900"
                >
                  Import {config.label}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Pilih format file, unduh template jika diperlukan, lalu unggah
                  file untuk di-import.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Tutup popup import"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto px-5 py-4">
              {/* Format Selector */}
              <fieldset>
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">
                  1. Pilih Format File Import
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {FORMAT_OPTIONS.map((opt) => {
                    const checked = importFormat === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${checked
                            ? 'border-emerald-600 bg-emerald-50/70'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                          }`}
                      >
                        <input
                          type="radio"
                          name={`import-format-${entity}`}
                          value={opt.value}
                          checked={checked}
                          onChange={() => handleImportFormatChange(opt.value)}
                          className="h-4 w-4 border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900">
                            {opt.label}
                          </p>
                          <p className="truncate text-[11px] text-gray-500">
                            {opt.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Template Info */}
              <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">Kolom Template:</p>
                  <a
                    href={`/api/${entity}/template?format=${importFormat}`}
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <DocumentArrowDownIcon className="h-3.5 w-3.5" />
                    Unduh Template .{importFormat.toUpperCase()}
                  </a>
                </div>
                <p className="mt-1 font-mono text-[11px] text-blue-800">
                  {config.columnsHint}
                </p>
                <p className="mt-1.5 text-blue-800">{config.notes}</p>
              </div>

              {/* Upload Form */}
              <form onSubmit={handleImportSubmit} className="mt-4">
                <label
                  htmlFor={`import-file-${entity}`}
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  2. Pilih File (.{importFormat})
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    ref={fileInputRef}
                    id={`import-file-${entity}`}
                    type="file"
                    accept={activeImportFormatMeta.accept}
                    onChange={handleFileChange}
                    className="block w-full rounded-md border border-gray-200 text-xs text-gray-700 file:mr-3 file:cursor-pointer file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-200"
                  />
                  <button
                    type="submit"
                    disabled={!selectedFile || isUploading}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-4 text-xs font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    <ArrowUpTrayIcon className="h-4 w-4" />
                    {isUploading ? 'Memproses...' : 'Mulai Import'}
                  </button>
                </div>

                {uploadError && (
                  <p className="mt-2 text-xs font-medium text-red-600">
                    {uploadError}
                  </p>
                )}
              </form>

              {/* Import Result & Detailed Failure Log */}
              {importResult && (
                <div className="mt-5 space-y-4">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-center">
                      <p className="text-[11px] font-medium uppercase text-gray-500">
                        Total Baris
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900">
                        {importResult.totalRows}
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center">
                      <p className="text-[11px] font-medium uppercase text-emerald-700">
                        Berhasil Insert
                      </p>
                      <p className="mt-1 text-xl font-bold text-emerald-700">
                        {importResult.successCount}
                      </p>
                    </div>
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center">
                      <p className="text-[11px] font-medium uppercase text-red-700">
                        Gagal Insert
                      </p>
                      <p className="mt-1 text-xl font-bold text-red-700">
                        {importResult.failedCount}
                      </p>
                    </div>
                  </div>

                  {importResult.failedCount === 0 ? (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                      <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-600" />
                      <span>
                        Semua <strong>{importResult.successCount}</strong> baris
                        dari file <strong>{importResult.fileName}</strong>{' '}
                        berhasil di-insert tanpa error.
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-red-200 bg-red-50/40">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-3 py-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
                          <ExclamationTriangleIcon className="h-4 w-4 shrink-0 text-red-600" />
                          <span>
                            Log Detail Baris Gagal Insert (
                            {importResult.failedCount} baris)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {importResult.logFileName && (
                            <a
                              href={`/api/import-logs/${encodeURIComponent(importResult.logFileName)}`}
                              className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                            >
                              <ArrowDownTrayIcon className="h-3.5 w-3.5" />
                              Download Log (.log)
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={handleDownloadErrorCsv}
                            className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                          >
                            <ArrowDownTrayIcon className="h-3.5 w-3.5" />
                            Download Log (.csv)
                          </button>
                        </div>
                      </div>

                      {importResult.logFile && (
                        <div className="border-b border-red-100 bg-white px-3 py-1.5 text-[11px] text-gray-600">
                          File log tersimpan di server:{' '}
                          <code className="rounded bg-gray-100 px-1 py-0.5 text-gray-800">
                            {importResult.logFile}
                          </code>
                        </div>
                      )}

                      <div className="max-h-64 overflow-auto">
                        <table className="min-w-full divide-y divide-red-100 text-left text-xs">
                          <thead className="bg-red-50/70 text-[11px] uppercase text-red-900">
                            <tr>
                              <th className="whitespace-nowrap px-3 py-2 font-semibold">
                                Baris
                              </th>
                              <th className="px-3 py-2 font-semibold">
                                Data Baris
                              </th>
                              <th className="px-3 py-2 font-semibold">
                                Detail Penyebab Gagal Insert
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-red-100 bg-white">
                            {importResult.errors.map((err) => (
                              <tr key={err.rowNumber} className="align-top">
                                <td className="whitespace-nowrap px-3 py-2 font-semibold text-red-700">
                                  Baris {err.rowNumber}
                                </td>
                                <td className="max-w-[220px] px-3 py-2 font-mono text-[11px] text-gray-600">
                                  <div className="break-all">
                                    {JSON.stringify(err.data)}
                                  </div>
                                </td>
                                <td className="px-3 py-2 text-red-700">
                                  <ul className="list-disc space-y-0.5 pl-4">
                                    {err.reasons.map((reason, idx) => (
                                      <li key={idx}>{reason}</li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="rounded-lg bg-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-300"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
