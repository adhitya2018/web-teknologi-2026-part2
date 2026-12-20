import Pagination from '@/app/ui/invoices/pagination';
import Search from '@/app/ui/search';
import CustomersTable from '@/app/ui/customers/table';
import { CreateCustomer } from '@/app/ui/customers/buttons';
import DataTransferToolbar from '@/app/ui/data-transfer-toolbar';
import { lusitana } from '@/app/ui/fonts';
import { InvoicesTableSkeleton } from '@/app/ui/skeletons';
import { Suspense } from 'react';
import { fetchCustomersPages } from '@/app/lib/data';
import { getDictionary } from '@/app/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function Page(props: {
  searchParams?: Promise<{
    query?: string;
    page?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  const query = searchParams?.query || '';
  const currentPage = Number(searchParams?.page) || 1;
  const [totalPages, { t }] = await Promise.all([
    fetchCustomersPages(query),
    getDictionary(),
  ]);

  return (
    <div className="w-full">
      <div className="flex w-full items-center justify-between">
        <h1 className={`${lusitana.className} text-2xl`}>
          {t.customers.title}
        </h1>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 md:mt-8">
        <Search placeholder={t.customers.searchPlaceholder} />
        <div className="flex items-center gap-2">
          <DataTransferToolbar entity="customers" query={query} />
          <CreateCustomer label={t.customers.createCustomer} />
        </div>
      </div>
      <Suspense key={query + currentPage} fallback={<InvoicesTableSkeleton />}>
        <CustomersTable query={query} currentPage={currentPage} />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <Pagination totalPages={totalPages} />
      </div>
    </div>
  );
}
