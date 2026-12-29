import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { SheetClose } from "@/components/app/sheet-close";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { formatInt } from "@/lib/offers";
import { fetchTokenLedger, ledgerKindLabel, tokenFillRatio, type TokenMove } from "@/lib/minely";
import { METERED_FORMULA_LONG } from "@/lib/metered-tokens";

const PLANS = [
  { id: "starter", name: "Starter", price: "R$ 79/mês", tokens: 250 },
  { id: "pro", name: "Pro", price: "R$ 199/mês", tokens: 800 },
  { id: "escala", name: "Escala", price: "R$ 499/mês", tokens: 2200 },
] as const;

function when(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const TOPUPS = [
  { id: "rapida", tokens: 250, price: "R$ 59", badge: "Mais rápida" },
  { id: "custo", tokens: 600, price: "R$ 119", badge: "Melhor custo/token" },
] as const;

const CHECKOUT_NOTICE =
  "Checkout em ativação — fale no suporte ou aguarde a liberação de pagamentos";

export function TokensModal({
  balance,
  capacity,
  onClose,
}: {
  balance: number;
  capacity: number;
  onClose: () => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const ledger = useQuery({
    queryKey: ["token-ledger"],
    queryFn: fetchTokenLedger,
  });
  const meter = Math.round(tokenFillRatio(balance, capacity) * 100);
  useScrollLock(true);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar janela"
        data-backdrop="true"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tokens-title"
        className="relative flex max-h-[88dvh] w-full min-w-0 max-w-[520px] flex-col overflow-hidden rounded-t-2xl border border-hairline bg-bg shadow-card sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-5">
          <div className="min-w-0">
            <p className="type-eyebrow">Saldo</p>
            <h2 id="tokens-title" className="mt-1 text-2xl font-semibold text-fg">
              Saldo e recarga
            </h2>
          </div>
          <SheetClose onClose={onClose} />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <section className="rounded-xl border border-hairline bg-surface-1 p-4">
            <p className="text-sm text-fg-secondary">Seu saldo: {formatInt(balance)} tokens</p>
            <p className="mt-1 type-num text-4xl text-fg">{formatInt(balance)}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${meter}%`,
                  background: "linear-gradient(90deg, #9bb8ff, #5b8cff)",
                }}
              />
            </div>
            <p className="mt-3 text-sm text-fg-secondary">
              Você só paga pelo trabalho real dos agentes; tokens avulsos nunca expiram.
            </p>
            <p className="mt-1 text-xs leading-snug text-fg-muted">{METERED_FORMULA_LONG}</p>
          </section>

          <section className="mt-5">
            <h3 className="text-base font-semibold text-fg">Recargas avulsas (sem validade)</h3>
            <div className="mt-3 grid gap-3">
              {TOPUPS.map((pack) => (
                <article
                  key={pack.id}
                  className="rounded-xl border border-hairline bg-surface-1 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-fg">+{formatInt(pack.tokens)} tokens</p>
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] text-accent">
                      {pack.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-fg-secondary">{pack.price}</p>
                  <button
                    type="button"
                    className="mt-3 h-10 w-full rounded-lg border border-hairline text-sm text-fg hover:bg-surface-2"
                    onClick={() => setNotice(CHECKOUT_NOTICE)}
                  >
                    Recarregar {formatInt(pack.tokens)}
                  </button>
                </article>
              ))}
            </div>
          </section>

          <section className="mt-5">
            <h3 className="text-base font-semibold text-fg">
              Ou subir de plano mensal (tokens renovam todo mês)
            </h3>
            <div className="mt-3 grid gap-3">
              {PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={
                    plan.id === "pro"
                      ? "rounded-xl border border-accent/40 bg-surface-1 p-4"
                      : "rounded-xl border border-hairline bg-surface-1 p-4"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-fg">{plan.name}</p>
                    {plan.id === "pro" && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] text-accent">
                        Mais escolhido
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-fg-secondary">
                    {plan.price} · {formatInt(plan.tokens)} tokens/mês
                  </p>
                  <button
                    type="button"
                    className="mt-3 h-10 w-full rounded-lg border border-hairline text-sm text-fg hover:bg-surface-2"
                    onClick={() => setNotice(CHECKOUT_NOTICE)}
                  >
                    Escolher {plan.name}
                  </button>
                </article>
              ))}
            </div>
            {notice && (
              <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-sm text-fg" role="status">
                {notice}
              </p>
            )}
          </section>

          <section className="mt-5">
            <h3 className="text-base font-semibold text-fg">Movimentações recentes</h3>
            {ledger.isLoading && (
              <div className="mt-3 grid gap-2" aria-hidden="true">
                <div className="h-12 animate-pulse rounded-lg bg-surface-2" />
                <div className="h-12 animate-pulse rounded-lg bg-surface-2" />
                <div className="h-12 animate-pulse rounded-lg bg-surface-2" />
              </div>
            )}
            {ledger.isError && (
              <div className="mt-3 rounded-lg border border-hairline bg-surface-1 px-3 py-3">
                <p className="text-sm text-warning">Não foi possível carregar as movimentações.</p>
                <button
                  type="button"
                  className="mt-2 h-10 rounded-lg border border-hairline px-3 text-sm text-fg"
                  onClick={() => void ledger.refetch()}
                >
                  Tentar de novo
                </button>
              </div>
            )}
            {ledger.isSuccess && ledger.data.length === 0 && (
              <p className="mt-3 text-sm text-fg-secondary">Nenhuma movimentação ainda.</p>
            )}
            {ledger.isSuccess && ledger.data.length > 0 && (
              <ul className="mt-3 grid gap-2">
                {ledger.data.map((move, index) => (
                  <LedgerRow key={`${move.created_at ?? "move"}-${index}`} move={move} />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function LedgerRow({ move }: { move: TokenMove }) {
  const delta = move.delta ?? 0;
  return (
    <li className="flex items-start justify-between gap-3 rounded-lg bg-surface-1 px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-sm text-fg">{ledgerKindLabel(move.kind)}</p>
        <p className="text-xs text-fg-muted">{when(move.created_at)}</p>
      </div>
      <span
        className={delta < 0 ? "type-num text-sm text-warning" : "type-num text-sm text-success"}
      >
        {delta > 0 ? "+" : ""}
        {formatInt(delta)}
      </span>
    </li>
  );
}
