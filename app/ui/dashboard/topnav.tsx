'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { logout } from '@/app/lib/actions';
import { useLanguage } from '@/app/ui/language-provider';
import LanguageSwitcher from '@/app/ui/language-switcher';

type TopNavUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function TopNav({ user }: { user: TopNavUser }) {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const displayName = user.name?.trim() || user.email || 'User';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-end gap-3 border-b border-gray-200 bg-white/95 px-6 py-3 backdrop-blur md:px-12">
      {/* User Account Trigger + Dropdown Menu */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex items-center gap-2.5 rounded-full border border-gray-200 bg-white py-1 pl-1.5 pr-3 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={displayName}
              className="h-8 w-8 rounded-full border border-gray-200 object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
              {getInitials(user.name)}
            </span>
          )}
          <span className="max-w-[160px] truncate text-sm font-medium text-gray-800">
            {displayName}
          </span>
          <ChevronDownIcon
            className={`h-4 w-4 text-gray-500 transition-transform ${
              menuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-56 origin-top-right overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg ring-1 ring-black/5"
          >
            <div className="border-b border-gray-100 bg-gray-50/70 px-4 py-3">
              <p className="truncate text-sm font-semibold text-gray-900">
                {displayName}
              </p>
              {user.email && (
                <p className="truncate text-xs text-gray-500">{user.email}</p>
              )}
            </div>

            <div className="py-1">
              <Link
                href="/dashboard/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
              >
                <UserCircleIcon className="h-5 w-5 text-gray-500" />
                <span>{t.accountMenu.profile}</span>
              </Link>

              <Link
                href="/dashboard/settings"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
              >
                <Cog6ToothIcon className="h-5 w-5 text-gray-500" />
                <span>{t.accountMenu.settings}</span>
              </Link>
            </div>

            <div className="border-t border-gray-100 py-1">
              <form action={logout}>
                <button
                  type="submit"
                  role="menuitem"
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <ArrowRightOnRectangleIcon className="h-5 w-5 text-red-500" />
                  <span>{t.accountMenu.logout}</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Country Flag Language Switcher (ID & EN) */}
      <LanguageSwitcher />
    </header>
  );
}
