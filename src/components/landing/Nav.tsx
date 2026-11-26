"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { DukaanLineWordmark } from "@/components/brand/Logo";

const LINKS = [
  { href: "#problem", label: "Problem" },
  { href: "#demo", label: "Voice Demo" },
  { href: "#how", label: "How It Works" },
  { href: "#architecture", label: "Architecture" },
  { href: "#roi", label: "Impact" },
];

export function Nav() {
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={[
        "sticky top-0 z-50 transition-colors duration-200",
        stuck
          ? "border-b border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-100)]/90 backdrop-blur"
          : "border-b border-transparent",
      ].join(" ")}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href="/" aria-label="DukaanLine home">
          <DukaanLineWordmark size={30} />
        </Link>

        <ul className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="text-sm text-[color:var(--color-ink-500)] transition-colors hover:text-[color:var(--color-ink-900)]"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/app"
            className="rounded-lg bg-[color:var(--color-forest-800)] px-4 py-2 text-sm font-semibold text-[color:var(--color-sand-50)] transition-colors hover:bg-[color:var(--color-forest-600)]"
          >
            Open Dashboard
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-100)] px-5 py-4 md:hidden">
          <ul className="space-y-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block text-sm text-[color:var(--color-ink-500)]"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <Link
            href="/app"
            onClick={() => setOpen(false)}
            className="mt-4 block rounded-lg bg-[color:var(--color-forest-800)] px-4 py-2.5 text-center text-sm font-semibold text-[color:var(--color-sand-50)]"
          >
            Open Dashboard
          </Link>
        </div>
      )}
    </header>
  );
}
