'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import settings from '@/content/settings.json';
import Img from './components/Img';

/* eslint-disable @next/next/no-img-element */

function HomeIcon({ className }: { className: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  );
}

// Desktop link. The <Link> is the full bar height so it's easy to hit,
// the highlight pill lives on the inner span so it still looks the same.
function BarLink({ href, active, label, children }: {
  href: string;
  active: boolean;
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className="group flex h-16 items-center"
    >
      <span className={`flex items-center rounded-md px-3 py-2 transition-transform group-hover:scale-110 ${active ? 'bg-gray-700' : ''}`}>
        {children}
      </span>
    </Link>
  );
}

export default function Navigation() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false); // phone menu
  const [jamOpen, setJamOpen] = useState(false); // desktop game jam dropdown
  const jamRef = useRef<HTMLDivElement>(null);
  const jamToggleRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const jamOpenedByHover = useRef(false);

  // Escape closes whatever is open, tapping outside closes the jam dropdown
  // (the phone menu has its own backdrop for that).
  useEffect(() => {
    if (!menuOpen && !jamOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (jamOpen && jamRef.current?.contains(document.activeElement)) jamToggleRef.current?.focus();
      if (menuOpen) menuButtonRef.current?.focus();
      setJamOpen(false);
      setMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!jamRef.current?.contains(e.target as Node)) setJamOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen, jamOpen]);

  const closeMenu = () => setMenuOpen(false);

  const phoneRow = (active: boolean) =>
    `flex min-h-12 items-center gap-3 rounded-md px-3 ${active ? 'bg-gray-700' : 'active:bg-gray-700/60'}`;

  return (
    <nav className="sticky top-0 z-50 bg-gray-800 text-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-16 items-center">
          <Link href="/" className="mr-2 flex h-16 items-center md:mr-4">
            <Img src="/images/logo.png" alt="VGDC Logo" sizes="48px" className="h-11 md:h-12" />
          </Link>

          {/* Desktop / tablet */}
          <div className="hidden h-16 items-center gap-1 md:flex">
            <BarLink href="/" active={pathname === '/'} label="Home">
              <HomeIcon className="h-5 w-5" />
            </BarLink>
            <BarLink href="/about" active={pathname === '/about'}>
              <img src="/images/about.png" alt="About" className="h-4" />
            </BarLink>
            <BarLink href="/resources" active={pathname === '/resources'}>
              <img src="/images/resources.png" alt="Resources" className="h-4" />
            </BarLink>

            {/* Game Jam goes straight to itch. Hovering with a mouse opens the
                Past Jams dropdown, and the chevron opens it for touch and keyboard
                since there's no hover there. Pointer type is checked because touch
                fires its own enter events right before the click. */}
            <div
              ref={jamRef}
              className="relative flex h-16 items-center"
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                jamOpenedByHover.current = true;
                setJamOpen(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return;
                jamOpenedByHover.current = false;
                setJamOpen(false);
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setJamOpen(false);
              }}
            >
              <a
                href={settings.gameJamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-16 items-center pl-3"
              >
                <img src="/images/gamejam.png" alt="Game Jam" className="h-8 transition-transform group-hover:scale-110" />
              </a>
              <button
                ref={jamToggleRef}
                type="button"
                aria-label="Show past jams"
                aria-expanded={jamOpen}
                aria-controls="jam-menu"
                onClick={() => {
                  // a mouse already opened it on the way in, don't close it out from under them
                  if (jamOpenedByHover.current) {
                    jamOpenedByHover.current = false;
                    return;
                  }
                  setJamOpen((open) => !open);
                }}
                className="flex h-16 w-9 items-center justify-center"
              >
                <svg className={`h-4 w-4 transition-transform ${jamOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {jamOpen && (
                <div
                  id="jam-menu"
                  className="absolute inset-x-0 top-full -mx-2 overflow-hidden rounded-b-md bg-gray-800 shadow-2xl transition duration-100 ease-out starting:-translate-y-1 starting:opacity-0"
                >
                  <Link
                    href="/past-jams"
                    onClick={() => setJamOpen(false)}
                    aria-current={pathname === '/past-jams' ? 'page' : undefined}
                    className="group flex items-center justify-center px-3 py-3"
                  >
                    <img src="/images/pastjams.png" alt="Past Jams" className="h-8 transition-transform group-hover:scale-110" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Phone menu button */}
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-md active:bg-gray-700 md:hidden"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Phone menu. Backdrop first so the panel paints on top of it. The
          starting: classes are a CSS-only fade in, closing is instant. */}
      {menuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-x-0 bottom-0 top-16 bg-black/50 transition-opacity duration-150 starting:opacity-0 md:hidden"
          />
          <div
            id="phone-menu"
            className="absolute inset-x-0 top-full border-t border-gray-700 bg-gray-800 shadow-2xl transition duration-150 ease-out starting:-translate-y-2 starting:opacity-0 md:hidden"
          >
            <ul className="space-y-1 px-4 py-3">
              <li>
                <Link href="/" onClick={closeMenu} aria-label="Home" aria-current={pathname === '/' ? 'page' : undefined} className={phoneRow(pathname === '/')}>
                  <HomeIcon className="h-5 w-5" />
                </Link>
              </li>
              <li>
                <Link href="/about" onClick={closeMenu} aria-current={pathname === '/about' ? 'page' : undefined} className={phoneRow(pathname === '/about')}>
                  <img src="/images/about.png" alt="About" className="h-4" />
                </Link>
              </li>
              <li>
                <Link href="/resources" onClick={closeMenu} aria-current={pathname === '/resources' ? 'page' : undefined} className={phoneRow(pathname === '/resources')}>
                  <img src="/images/resources.png" alt="Resources" className="h-4" />
                </Link>
              </li>
              <li>
                <a href={settings.gameJamUrl} target="_blank" rel="noopener noreferrer" onClick={closeMenu} className={`${phoneRow(false)} py-2`}>
                  <img src="/images/gamejam.png" alt="Game Jam" className="h-8" />
                  <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  <span className="sr-only">(opens itch.io in a new tab)</span>
                </a>
              </li>
              {/* indented under Game Jam, same as the desktop dropdown */}
              <li className="ml-3 border-l border-gray-700 pl-3">
                <Link href="/past-jams" onClick={closeMenu} aria-current={pathname === '/past-jams' ? 'page' : undefined} className={`${phoneRow(pathname === '/past-jams')} py-2`}>
                  <img src="/images/pastjams.png" alt="Past Jams" className="h-8" />
                </Link>
              </li>
            </ul>
          </div>
        </>
      )}
    </nav>
  );
}
