import type { ReactNode } from "react";

import { LAST_UPDATED } from "@/config/legal";
import { LegalLinks } from "@/components/product/legal-links";
import { Wordmark } from "@/components/product/ui";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-svh bg-bg text-fg">
      <header className="page-x border-b border-hairline py-4">
        <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <LegalLinks className="text-sm text-fg-muted" />
        </div>
      </header>
      <main className="page-x py-10">
        <article className="legal-copy mx-auto max-w-[760px]">
          <p className="text-sm text-fg-muted">Versão de {LAST_UPDATED}</p>
          <h1 className="type-h1 mt-3">{title}</h1>
          <div className="mt-8 space-y-6 text-base leading-7 text-fg-secondary">{children}</div>
        </article>
      </main>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}
