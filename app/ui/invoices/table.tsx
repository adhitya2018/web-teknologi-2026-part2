import Image from 'next/image';
import { UpdateInvoice, DeleteInvoice } from '@/app/ui/invoices/buttons';
import InvoiceStatus from '@/app/ui/invoices/status';
import { formatDateToLocal, formatCurrency } from '@/app/lib/utils';
import { fetchFilteredInvoices } from '@/app/lib/data';
import { getDictionary } from '@/app/lib/i18n/server';

export default async function InvoicesTable({
  query,
  currentPage,
}: {
  query: string;
  currentPage: number;
}) {
  const [invoices, { locale, t }] = await Promise.all([
    fetchFilteredInvoices(query, currentPage),
    getDictionary(),
  ]);
  const dateLocale = locale === 'id' ? 'id-ID' : 'en-US';

  return (
    <div className="mt-6 flow-root">
      <div className="inline-block min-w-full align-middle">
        <div className="rounded-lg bg-gray-50 p-2 md:pt-0">
          <div className="md:hidden">
            {invoices?.map((invoice) => (
              <div
                key={invoice.id}
                className="mb-2 w-full rounded-md bg-white p-4"
              >
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <div className="mb-2 flex items-center">
                      <Image
                        src={invoice.image_url}
                        className="mr-2 h-7 w-7 rounded-full object-cover"
                        width={28}
                        height={28}
                        alt={`${invoice.name}'s profile picture`}
                        unoptimized={invoice.image_url.startsWith(
                          '/customers/photo/',
                        )}
                      />
                      <p>{invoice.name}</p>
                    </div>
                    <p className="text-sm text-gray-500">{invoice.email}</p>
                  </div>
                  <InvoiceStatus
                    status={invoice.status}
                    pendingLabel={t.invoices.pending}
                    paidLabel={t.invoices.paid}
                  />
                </div>
                <div className="flex w-full items-center justify-between pt-4">
                  <div>
                    <p className="text-xl font-medium">
                      {formatCurrency(invoice.amount)}
                    </p>
                    <p>{formatDateToLocal(invoice.date, dateLocale)}</p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <UpdateInvoice id={invoice.id} />
                    <DeleteInvoice id={invoice.id} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <table className="hidden min-w-full text-gray-900 md:table">
            <thead className="rounded-lg text-left text-sm font-normal">
              <tr>
                <th scope="col" className="px-4 py-5 font-medium sm:pl-6">
                  {t.invoices.customer}
                </th>
                <th scope="col" className="px-3 py-5 font-medium">
                  {t.invoices.email}
                </th>
                <th scope="col" className="px-3 py-5 font-medium">
                  {t.invoices.amount}
                </th>
                <th scope="col" className="px-3 py-5 font-medium">
                  {t.invoices.date}
                </th>
                <th scope="col" className="px-3 py-5 font-medium">
                  {t.invoices.status}
                </th>
                <th scope="col" className="relative py-3 pl-6 pr-3">
                  <span className="sr-only">{t.common.edit}</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {invoices?.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="w-full border-b py-3 text-sm last-of-type:border-none [&:first-child>td:first-child]:rounded-tl-lg [&:first-child>td:last-child]:rounded-tr-lg [&:last-child>td:first-child]:rounded-bl-lg [&:last-child>td:last-child]:rounded-br-lg"
                >
                  <td className="whitespace-nowrap py-3 pl-6 pr-3">
                    <div className="flex items-center gap-3">
                      <Image
                        src={invoice.image_url}
                        className="h-7 w-7 rounded-full object-cover"
                        width={28}
                        height={28}
                        alt={`${invoice.name}'s profile picture`}
                        unoptimized={invoice.image_url.startsWith(
                          '/customers/photo/',
                        )}
                      />
                      <p>{invoice.name}</p>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {invoice.email}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {formatCurrency(invoice.amount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {formatDateToLocal(invoice.date, dateLocale)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <InvoiceStatus
                      status={invoice.status}
                      pendingLabel={t.invoices.pending}
                      paidLabel={t.invoices.paid}
                    />
                  </td>
                  <td className="whitespace-nowrap py-3 pl-6 pr-3">
                    <div className="flex justify-end gap-3">
                      <UpdateInvoice id={invoice.id} />
                      <DeleteInvoice id={invoice.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
