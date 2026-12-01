"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

const menuItems = [
  { label: "Fitur", href: "#fitur" },
  { label: "Peran", href: "#peran" },
  { label: "Alur Kerja", href: "#alur-kerja" },
  { label: "Antarmuka", href: "#antarmuka" },
];

export default function Navbar() {
  const [active, setActive] = useState<string>("");
  const [pill, setPill] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  // true selama halaman menggulir akibat klik menu
  const locked = useRef(false);
  const unlockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateRef = useRef<() => void>(() => {});

  function scheduleUnlock() {
    if (unlockTimer.current) clearTimeout(unlockTimer.current);
    unlockTimer.current = setTimeout(() => {
      locked.current = false;
      updateRef.current();
    }, 180);
  }

  // Scroll-spy: tentukan section mana yang sedang dilihat
  useEffect(() => {
    let ticking = false;

    function update() {
      if (locked.current) return;
      const line = window.innerHeight * 0.35;
      let current = "";

      for (const item of menuItems) {
        const el = document.getElementById(item.href.slice(1));
        if (el && el.getBoundingClientRect().top <= line) current = item.href;
      }

      // Mentok di dasar halaman: anggap section terakhir yang aktif
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = menuItems[menuItems.length - 1].href;

      setActive(current);
    }
    updateRef.current = update;

    function onScroll() {
      // Masih menggulir karena klik: tahan deteksi, perpanjang waktu tunggu
      if (locked.current) {
        scheduleUnlock();
        return;
      }
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          update();
        });
      }
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (unlockTimer.current) clearTimeout(unlockTimer.current);
    };
  }, []);

  function handleClick(href: string) {
    setActive(href);
    locked.current = true;
    // Kalau tidak ada gulir sama sekali (sudah di posisi itu), tetap dilepas otomatis
    scheduleUnlock();
  }

  // Posisi & ukuran penanda mengikuti menu aktif
  const measure = useCallback(() => {
    const el = active ? itemRefs.current[active] : null;
    if (!el) return;
    setPill({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
  }, [active]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <header className="animate-fade-in-down flex w-full max-w-5xl items-center justify-between rounded-full border border-white/10 bg-white/[0.04] px-6 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-bg shadow-[0_0_16px_rgba(77,216,246,0.5)]">
            <Sparkles size={18} />
          </div>
          <span className="text-lg font-bold text-heading">BiarPinter</span>
        </div>

        <nav className="relative hidden items-center gap-1 md:flex">
          {/* Penanda menu aktif */}
          <span
            aria-hidden
            className="pointer-events-none absolute rounded-full border border-primary/30 bg-primary-soft"
            style={{
              left: pill.left,
              top: pill.top,
              width: pill.width,
              height: pill.height,
              opacity: active ? 1 : 0,
              transition: "left 350ms ease, width 350ms ease, opacity 200ms ease",
            }}
          />

          {menuItems.map((item) => {
            const isActive = active === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                ref={(el) => {
                  itemRefs.current[item.href] = el;
                }}
                onClick={() => handleClick(item.href)}
                aria-current={isActive ? "true" : undefined}
                className={`relative z-10 rounded-full px-4 py-2 text-sm transition-colors duration-300 ${
                  isActive ? "font-medium text-primary" : "text-gray-300 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/login"
          className="rounded-full bg-white/10 px-5 py-2 text-sm font-medium text-heading transition-colors hover:bg-white/15"
        >
          Masuk
        </Link>
      </header>
    </div>
  );
}