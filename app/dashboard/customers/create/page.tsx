import Form from '@/app/ui/customers/create-form';
import Breadcrumbs from '@/app/ui/invoices/breadcrumbs';
import { fetchProvinces } from '@/app/lib/data';
import { getDictionary } from '@/app/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const [provinces, { t }] = await Promise.all([
    fetchProvinces(),
    getDictionary(),
  ]);

  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: t.customers.title, href: '/dashboard/customers' },
          {
            label: t.customers.createCustomer,
            href: '/dashboard/customers/create',
            active: true,
          },
        ]}
      />
      <Form provinces={provinces} />
    </main>
  );
}
