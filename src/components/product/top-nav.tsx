import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

import { primaryClass, Wordmark } from "./ui";

const LINKS = [
  { hash: "como-funciona", label: "Como funciona" },
  { hash: "resultados", label: "Resultados" },
  { hash: "precos", label: "Preços" },
  { hash: "faq", label: "FAQ" },
] as const;

export function TopNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40",
        scrolled && "border-b border-hairline bg-bg/60 backdrop-blur-[16px]",
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 page-x md:h-16">
        <Wordmark />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Seções">
          {LINKS.map((link) => (
            <Link
              key={link.hash}
              to="/"
              hash={link.hash}
              className="inline-flex h-11 items-center rounded-full px-3 text-sm text-fg-secondary transition-colors hover:text-fg"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link
            to="/auth"
            className="inline-flex h-11 items-center rounded-full px-3 text-sm text-fg transition-colors hover:bg-surface-2"
          >
            Entrar
          </Link>
          <Link
            to="/auth"
            search={{ modo: "criar" }}
            className={cn(primaryClass, "hidden h-11 px-5 md:inline-flex")}
          >
            Começar
          </Link>
        </div>
      </div>
    </header>
  );
}
