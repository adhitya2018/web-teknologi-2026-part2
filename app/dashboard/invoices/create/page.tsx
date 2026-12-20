import Form from '@/app/ui/invoices/create-form';
import Breadcrumbs from '@/app/ui/invoices/breadcrumbs';
import { fetchCustomers } from '@/app/lib/data';
import { getDictionary } from '@/app/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const [customers, { t }] = await Promise.all([
    fetchCustomers(),
    getDictionary(),
  ]);

  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: t.invoices.title, href: '/dashboard/invoices' },
          {
            label: t.invoices.createInvoice,
            href: '/dashboard/invoices/create',
            active: true,
          },
        ]}
      />
      <Form customers={customers} />
    </main>
  );
}
