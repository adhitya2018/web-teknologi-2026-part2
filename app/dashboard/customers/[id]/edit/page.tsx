import Form from '@/app/ui/customers/edit-form';
import Breadcrumbs from '@/app/ui/invoices/breadcrumbs';
import {
  fetchCitiesByProvince,
  fetchCustomerById,
  fetchProvinces,
} from '@/app/lib/data';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/app/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const id = params.id;
  const [customer, provinces, { t }] = await Promise.all([
    fetchCustomerById(id),
    fetchProvinces(),
    getDictionary(),
  ]);

  if (!customer) {
    notFound();
  }

  const initialCities = customer.province
    ? await fetchCitiesByProvince(customer.province)
    : [];

  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: t.customers.title, href: '/dashboard/customers' },
          {
            label: t.customers.editCustomer,
            href: `/dashboard/customers/${id}/edit`,
            active: true,
          },
        ]}
      />
      <Form
        customer={customer}
        provinces={provinces}
        initialCities={initialCities}
      />
    </main>
  );
}
