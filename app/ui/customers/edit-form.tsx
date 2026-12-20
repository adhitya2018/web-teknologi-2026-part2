'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AtSymbolIcon,
  CalendarIcon,
  HomeIcon,
  MapPinIcon,
  PhoneIcon,
  PhotoIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/app/ui/button';
import { type Customer, type Region } from '@/app/lib/definitions';
import { updateCustomer, type CustomerState } from '@/app/lib/actions';

export default function EditCustomerForm({
  customer,
  provinces,
  initialCities,
}: {
  customer: Customer;
  provinces: Region[];
  initialCities: Region[];
}) {
  const initialState: CustomerState = { message: null, errors: {} };
  const updateCustomerWithId = updateCustomer.bind(null, customer.id);
  const [state, formAction, isPending] = useActionState(
    updateCustomerWithId,
    initialState,
  );

  const [selectedProvince, setSelectedProvince] = useState(
    customer.province ?? '',
  );
  const [selectedCity, setSelectedCity] = useState(customer.city ?? '');
  const [cities, setCities] = useState<Region[]>(initialCities);
  const [loadingCities, setLoadingCities] = useState(false);

  const [photoPreview, setPhotoPreview] = useState<string | null>(
    customer.image_url || null,
  );
  const [isObjectUrl, setIsObjectUrl] = useState(false);
  const [photoFileInfo, setPhotoFileInfo] = useState<string | null>(null);
  const [photoClientError, setPhotoClientError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (isObjectUrl && photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [isObjectUrl, photoPreview]);

  async function handleProvinceChange(provinceCode: string) {
    setSelectedProvince(provinceCode);
    setSelectedCity('');

    if (!provinceCode) {
      setCities([]);
      return;
    }

    setLoadingCities(true);
    try {
      const res = await fetch(
        `/api/regions?parent_code=${encodeURIComponent(provinceCode)}`,
      );
      if (res.ok) {
        const json = await res.json();
        setCities(json.data ?? []);
      } else {
        setCities([]);
      }
    } catch {
      setCities([]);
    } finally {
      setLoadingCities(false);
    }
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPhotoClientError(null);

    if (!file) {
      setPhotoPreview(customer.image_url || null);
      setIsObjectUrl(false);
      setPhotoFileInfo(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      setPhotoClientError(
        'Format file tidak valid. Upload harus berupa format gambar (JPG, PNG, WEBP, GIF).',
      );
      event.target.value = '';
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    setIsObjectUrl(true);
    const sizeKB = (file.size / 1024).toFixed(1);
    setPhotoFileInfo(`${file.name} (${sizeKB} KB)`);
  }

  return (
    <form action={formAction}>
      <div className="rounded-md bg-gray-50 p-4 md:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Customer Name */}
          <div>
            <label htmlFor="name" className="mb-2 block text-sm font-medium">
              Customer Name
            </label>
            <div className="relative">
              <input
                id="name"
                name="name"
                type="text"
                defaultValue={customer.name}
                placeholder="Enter customer full name"
                className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500"
                aria-describedby="name-error"
                required
              />
              <UserCircleIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="name-error" aria-live="polite" aria-atomic="true">
              {state.errors?.name?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Customer Email */}
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">
              Customer Email
            </label>
            <div className="relative">
              <input
                id="email"
                name="email"
                type="email"
                defaultValue={customer.email}
                placeholder="Enter customer email address"
                className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500"
                aria-describedby="email-error"
                required
              />
              <AtSymbolIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="email-error" aria-live="polite" aria-atomic="true">
              {state.errors?.email?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Gender */}
          <fieldset>
            <legend className="mb-2 block text-sm font-medium">Gender</legend>
            <div className="flex h-[38px] items-center gap-6 rounded-md border border-gray-200 bg-white px-4">
              <label
                htmlFor="gender-m"
                className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
              >
                <input
                  id="gender-m"
                  name="gender"
                  type="radio"
                  value="M"
                  defaultChecked={(customer.gender ?? 'M') === 'M'}
                  className="h-4 w-4 cursor-pointer border-gray-300 text-blue-600 focus:ring-2"
                  aria-describedby="gender-error"
                />
                <span>M (Male)</span>
              </label>
              <label
                htmlFor="gender-f"
                className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
              >
                <input
                  id="gender-f"
                  name="gender"
                  type="radio"
                  value="F"
                  defaultChecked={customer.gender === 'F'}
                  className="h-4 w-4 cursor-pointer border-gray-300 text-blue-600 focus:ring-2"
                  aria-describedby="gender-error"
                />
                <span>F (Female)</span>
              </label>
            </div>
            <div id="gender-error" aria-live="polite" aria-atomic="true">
              {state.errors?.gender?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </fieldset>

          {/* Birthdate */}
          <div>
            <label
              htmlFor="birthdate"
              className="mb-2 block text-sm font-medium"
            >
              Birthdate
            </label>
            <div className="relative">
              <input
                id="birthdate"
                name="birthdate"
                type="date"
                defaultValue={customer.birthdate ?? ''}
                className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 
                  placeholder:text-gray-500"
                aria-describedby="birthdate-error"
                required
              />
              <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 
                  text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="birthdate-error" aria-live="polite" aria-atomic="true">
              {state.errors?.birthdate?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label
              htmlFor="phone_number"
              className="mb-2 block text-sm font-medium"
            >
              Phone Number
            </label>
            <div className="relative">
              <input
                id="phone_number"
                name="phone_number"
                type="tel"
                defaultValue={customer.phone_number ?? ''}
                placeholder="e.g. 081234567890"
                className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 
                  placeholder:text-gray-500"
                aria-describedby="phone-error"
                required
              />
              <PhoneIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 
                  text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="phone-error" aria-live="polite" aria-atomic="true">
              {state.errors?.phone_number?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Province Dropdown (Kode Dagri) */}
          <div>
            <label
              htmlFor="province"
              className="mb-2 block text-sm font-medium"
            >
              Province (Kode Dagri)
            </label>
            <div className="relative">
              <select
                id="province"
                name="province"
                value={selectedProvince}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="peer block w-full cursor-pointer rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2"
                aria-describedby="province-error"
                required
              >
                <option value="">Select a province</option>
                {provinces.map((prov) => (
                  <option key={prov.code} value={prov.code}>
                    {prov.code} - {prov.name}
                  </option>
                ))}
              </select>
              <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500" />
            </div>
            <div id="province-error" aria-live="polite" aria-atomic="true">
              {state.errors?.province?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* City Dropdown (Kode Dagri) */}
          <div>
            <label htmlFor="city" className="mb-2 block text-sm font-medium">
              City / Regency (Kode Dagri)
            </label>
            <div className="relative">
              <select
                id="city"
                name="city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                disabled={!selectedProvince || loadingCities}
                className="peer block w-full cursor-pointer rounded-md border border-gray-200 py-2 pl-10 
                    text-sm outline-2 disabled:cursor-not-allowed disabled:bg-gray-100"
                aria-describedby="city-error"
                required
              >
                <option value="">
                  {loadingCities
                    ? 'Loading cities...'
                    : selectedProvince
                      ? 'Select a city / regency'
                      : 'Select province first'}
                </option>
                {cities.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
              <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] 
              -translate-y-1/2 text-gray-500" />
            </div>
            <div id="city-error" aria-live="polite" aria-atomic="true">
              {state.errors?.city?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Address */}
          <div className="md:col-span-2">
            <label htmlFor="address" className="mb-2 block text-sm font-medium">
              Address
            </label>
            <div className="relative">
              <textarea
                id="address"
                name="address"
                rows={3}
                defaultValue={customer.address ?? ''}
                placeholder="Enter full street address"
                className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 pr-3 text-sm 
                  outline-2 placeholder:text-gray-500"
                aria-describedby="address-error"
                required
              />
              <HomeIcon className="pointer-events-none absolute left-3 top-3 h-[18px] w-[18px] 
                  text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="address-error" aria-live="polite" aria-atomic="true">
              {state.errors?.address?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Photo Profile Upload */}
          <div className="md:col-span-2">
            <label htmlFor="photo" className="mb-2 block text-sm font-medium">
              Photo Profile (Biarkan kosong jika tidak ingin mengganti)
            </label>
            <div className="flex flex-col gap-4 rounded-md border border-gray-200 bg-white p-4 
                sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden 
                rounded-full border border-gray-200 bg-gray-100">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoPreview}
                    alt={`${customer.name}'s profile photo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PhotoIcon className="h-8 w-8 text-gray-400" />
                )}
              </div>
              <div className="flex-1">
                <input
                  id="photo"
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={handlePhotoChange}
                  className="block w-full text-sm text-gray-700 file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 
                    file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                  aria-describedby="photo-error"
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  Format gambar (JPG, PNG, WEBP, GIF). Foto baru otomatis
                  di-resize &lt; 500KB dan disimpan ke{' '}
                  <code className="rounded bg-gray-100 px-1 py-0.5 text-gray-700">
                    public/customers/photo
                  </code>
                  .
                </p>
                {photoFileInfo && (
                  <p className="mt-1 text-xs font-medium text-blue-600">
                    File baru dipilih: {photoFileInfo}
                  </p>
                )}
              </div>
            </div>
            <div id="photo-error" aria-live="polite" aria-atomic="true">
              {photoClientError && (
                <p className="mt-2 text-sm text-red-500">{photoClientError}</p>
              )}
              {state.errors?.photo?.map((error) => (
                <p className="mt-2 text-sm text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>
        </div>

        {state.message && (
          <p className="mt-4 text-sm text-red-500" aria-live="polite">
            {state.message}
          </p>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-4">
        <Link
          href="/dashboard/customers"
          className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200"
        >
          Cancel
        </Link>
        <Button type="submit" aria-disabled={isPending} disabled={isPending}>
          {isPending ? 'Saving...' : 'Edit Customer'}
        </Button>
      </div>
    </form>
  );
}
