import Image from 'next/image';
import { fetchFilteredCustomers } from '@/app/lib/data';
import { UpdateCustomer, DeleteCustomer } from '@/app/ui/customers/buttons';
import { getDictionary } from '@/app/lib/i18n/server';

export default async function CustomersTable({
  query,
  currentPage,
}: {
  query: string;
  currentPage: number;
}) {
  const [customers, { t }] = await Promise.all([
    fetchFilteredCustomers(query, currentPage),
    getDictionary(),
  ]);

  return (
    <div className="mt-6 flow-root">
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full align-middle">
          <div className="overflow-hidden rounded-md bg-gray-50 p-2 md:pt-0">
            <div className="md:hidden">
              {customers?.map((customer) => (
                <div
                  key={customer.id}
                  className="mb-2 w-full rounded-md bg-white p-4"
                >
                  <div className="flex items-center justify-between border-b pb-4">
                    <div>
                      <div className="mb-2 flex items-center">
                        <div className="flex items-center gap-3">
                          <Image
                            src={customer.image_url}
                            className="h-7 w-7 rounded-full object-cover"
                            alt={`${customer.name}'s profile picture`}
                            width={28}
                            height={28}
                            unoptimized={customer.image_url.startsWith(
                              '/customers/photo/',
                            )}
                          />
                          <p>{customer.name}</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-500">{customer.email}</p>
                      {(customer.phone_number || customer.city_name) && (
                        <p className="mt-1 text-xs text-gray-500">
                          {[
                            customer.gender ? `(${customer.gender})` : null,
                            customer.phone_number,
                            customer.city_name,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex w-full items-center justify-between border-b py-5">
                    <div className="flex w-1/2 flex-col">
                      <p className="text-xs">{t.customers.pendingLabel}</p>
                      <p className="font-medium">{customer.total_pending}</p>
                    </div>
                    <div className="flex w-1/2 flex-col">
                      <p className="text-xs">{t.customers.paidLabel}</p>
                      <p className="font-medium">{customer.total_paid}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-4 text-sm">
                    <p>
                      {customer.total_invoices} {t.customers.invoicesWord}
                    </p>
                    <div className="flex justify-end gap-2">
                      <UpdateCustomer id={customer.id} />
                      <DeleteCustomer id={customer.id} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <table className="hidden min-w-full rounded-md text-gray-900 md:table">
              <thead className="rounded-md bg-gray-50 text-left text-sm font-normal">
                <tr>
                  <th scope="col" className="px-4 py-5 font-medium sm:pl-6">
                    {t.customers.nameCol}
                  </th>
                  <th scope="col" className="px-3 py-5 font-medium">
                    {t.customers.emailCol}
                  </th>
                  <th scope="col" className="px-3 py-5 font-medium">
                    {t.customers.gender}
                  </th>
                  <th scope="col" className="px-3 py-5 font-medium">
                    {t.customers.phone}
                  </th>
                  <th scope="col" className="px-3 py-5 font-medium">
                    {t.customers.region}
                  </th>
                  <th scope="col" className="px-3 py-5 font-medium">
                    {t.customers.totalInvoices}
                  </th>
                  <th scope="col" className="px-3 py-5 font-medium">
                    {t.customers.totalPending}
                  </th>
                  <th scope="col" className="px-4 py-5 font-medium">
                    {t.customers.totalPaid}
                  </th>
                  <th scope="col" className="relative py-3 pl-6 pr-3">
                    <span className="sr-only">{t.common.edit}</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200 text-gray-900">
                {customers.map((customer) => (
                  <tr key={customer.id} className="group">
                    <td className="whitespace-nowrap bg-white py-5 pl-4 pr-3 text-sm text-black group-first-of-type:rounded-md group-last-of-type:rounded-md sm:pl-6">
                      <div className="flex items-center gap-3">
                        <Image
                          src={customer.image_url}
                          className="h-7 w-7 rounded-full object-cover"
                          alt={`${customer.name}'s profile picture`}
                          width={28}
                          height={28}
                          unoptimized={customer.image_url.startsWith(
                            '/customers/photo/',
                          )}
                        />
                        <p>{customer.name}</p>
                      </div>
                    </td>
                    <td className="whitespace-nowrap bg-white px-3 py-5 text-sm">
                      {customer.email}
                    </td>
                    <td className="whitespace-nowrap bg-white px-3 py-5 text-sm">
                      {customer.gender ?? '-'}
                    </td>
                    <td className="whitespace-nowrap bg-white px-3 py-5 text-sm">
                      {customer.phone_number ?? '-'}
                    </td>
                    <td className="whitespace-nowrap bg-white px-3 py-5 text-sm">
                      {customer.city_name || customer.province_name
                        ? [customer.city_name, customer.province_name]
                            .filter(Boolean)
                            .join(', ')
                        : '-'}
                    </td>
                    <td className="whitespace-nowrap bg-white px-3 py-5 text-sm">
                      {customer.total_invoices}
                    </td>
                    <td className="whitespace-nowrap bg-white px-3 py-5 text-sm">
                      {customer.total_pending}
                    </td>
                    <td className="whitespace-nowrap bg-white px-4 py-5 text-sm">
                      {customer.total_paid}
                    </td>
                    <td className="whitespace-nowrap bg-white py-3 pl-6 pr-3 group-first-of-type:rounded-md group-last-of-type:rounded-md">
                      <div className="flex justify-end gap-3">
                        <UpdateCustomer id={customer.id} />
                        <DeleteCustomer id={customer.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
