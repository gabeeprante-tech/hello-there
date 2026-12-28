import { useMemo, useState } from "react";

import { OfferTile } from "@/components/app/offer-tile";
import { hotToTile, type HotOffer } from "@/lib/minely";
import { normalize } from "@/lib/offers";

export function HotFeed({
  offers,
  loading,
  error,
  initialNiche,
}: {
  offers: HotOffer[];
  loading: boolean;
  error: string | null;
  initialNiche?: string | undefined;
}) {
  const [query, setQuery] = useState(initialNiche ?? "");
  const [niche, setNiche] = useState<string | null>(null);

  const niches = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const offer of offers) {
      const name = offer.niche?.trim();
      if (!name || seen.has(normalize(name))) continue;
      seen.add(normalize(name));
      list.push(name);
    }
    return list;
  }, [offers]);

  const visible = useMemo(() => {
    const q = normalize(query);
    return offers.filter((offer) => {
      if (niche && normalize(offer.niche ?? "") !== normalize(niche)) return false;
      if (!q) return true;
      const hay = normalize(
        `${offer.offer_name ?? ""} ${offer.advertiser ?? ""} ${offer.niche ?? ""}`,
      );
      return hay.includes(q);
    });
  }, [offers, query, niche]);

  return (
    <section>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="type-eyebrow">Descoberta</p>
          <h1 className="type-h2 mt-2">Ofertas quentes</h1>
          <p className="mt-2 max-w-[46ch] text-base text-fg-secondary">
            O que mais aparece nas buscas, ordenado pelo índice de calor. A lista não diz quem
            pesquisou.
          </p>
        </div>
        <label className="block w-full md:max-w-xs">
          <span className="sr-only">Buscar no feed</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Oferta, anunciante ou nicho"
            className="h-12 w-full rounded-full border border-hairline bg-surface-1 px-4 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none"
          />
        </label>
      </div>

      {niches.length > 0 && (
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setNiche(null)}
            className={
              niche == null
                ? "h-10 shrink-0 rounded-full bg-accent px-3.5 text-sm text-on-accent"
                : "h-10 shrink-0 rounded-full border border-hairline bg-surface-1 px-3.5 text-sm text-fg-secondary"
            }
          >
            Todos
          </button>
          {niches.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setNiche(name)}
              className={
                niche === name
                  ? "h-10 shrink-0 rounded-full bg-accent px-3.5 text-sm text-on-accent"
                  : "h-10 shrink-0 rounded-full border border-hairline bg-surface-1 px-3.5 text-sm text-fg-secondary"
              }
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {loading && <p className="mt-8 text-sm text-fg-secondary">Carregando ofertas quentes…</p>}
      {error && <p className="mt-8 text-sm text-warning">{error}</p>}
      {!loading && !error && visible.length === 0 && (
        <p className="mt-8 text-base text-fg-secondary">
          Nenhuma oferta quente com esse filtro. Tente outro nicho ou faça uma busca.
        </p>
      )}

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {visible.map((offer) => (
          <OfferTile key={offer.page_id} offer={hotToTile(offer)} />
        ))}
      </div>
    </section>
  );
}
