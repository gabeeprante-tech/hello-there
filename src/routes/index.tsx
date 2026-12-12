import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Command,
  Database,
  Eye,
  Filter,
  Layers3,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";

import { BRAND_NAME, BRAND_TAGLINE } from "@/config/brand";
import { landingQuery } from "@/lib/queries";
import {
  filterOffers,
  formatDateBR,
  formatInt,
  monthsLabel,
  nicheCount,
  priceBadgeKind,
  priceDisplay,
  sortOffers,
  uniquePlatforms,
  type OfferSort,
  type PriceKind,
} from "@/lib/offers";

const moneyStatus: Record<PriceKind, string> = {
  verified: "Preço conferido",
  unverified: "Consultar página",
  none: "Preço indisponível",
};

function Metric({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof BarChart3;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
      <div className="flex items-center justify-between text-sm text-fg-muted">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-fg-muted" />
      </div>
      <div className="mt-4 font-mono text-3xl font-medium tracking-tight text-fg">{value}</div>
      <p className="mt-1 text-xs text-fg-muted">{note}</p>
    </div>
  );
}

function OfferCard({ offer }: { offer: (typeof visibleOffersExample)[number] }) {
  const priceKind = priceBadgeKind(offer);
  return (
    <article className="group rounded-2xl border border-white/[0.08] bg-[#111114] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.15] hover:bg-[#141418]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-fg-muted">{offer.niche}</p>
          <h3 className="mt-2 truncate text-lg font-semibold tracking-tight text-fg">{offer.product || offer.advertiser}</h3>
          <p className="mt-1 truncate text-sm text-fg-secondary">{offer.advertiser}</p>
        </div>
        <span className="shrink-0 rounded-full border border-white/[0.09] px-2.5 py-1 font-mono text-[11px] text-fg-muted">
          #{String(offer.rank).padStart(2, "0")}
        </span>
      </div>
      <div className="my-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white/[0.035] p-3">
          <div className="flex items-center gap-1.5 text-xs text-fg-muted"><Eye className="h-3.5 w-3.5" /> Anúncios ativos</div>
          <p className="mt-2 font-mono text-xl text-fg">{formatInt(offer.active_ads)}</p>
        </div>
        <div className="rounded-xl bg-white/[0.035] p-3">
          <div className="flex items-center gap-1.5 text-xs text-fg-muted"><Clock3 className="h-3.5 w-3.5" /> Tempo no ar</div>
          <p className="mt-2 font-mono text-xl text-fg">{monthsLabel(offer.months_running)} <span className="text-xs text-fg-muted">meses</span></p>
        </div>
      </div>
      <div className="flex items-end justify-between gap-3 border-t border-white/[0.07] pt-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-fg-muted">Preço identificado</p>
          <p className="mt-1 text-sm font-medium text-fg">{priceDisplay(offer)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] ${priceKind === "verified" ? "bg-emerald-400/10 text-emerald-300" : priceKind === "unverified" ? "bg-amber-300/10 text-amber-200" : "bg-white/[0.06] text-fg-muted"}`}>
          {moneyStatus[priceKind]}
        </span>
      </div>
      {offer.checkout_platform && (
        <p className="mt-3 text-xs text-fg-muted">Checkout: <span className="text-fg-secondary">{offer.checkout_platform}</span></p>
      )}
    </article>
  );
}

// Keep the card's inferred shape aligned with the public sample query.
const visibleOffersExample = [] as Awaited<ReturnType<typeof landingQuery.queryFn>>["samples"];

function Index() {
  const { data, isLoading, isError } = useQuery(landingQuery);
  const [query, setQuery] = useState("");
  const [selectedNiche, setSelectedNiche] = useState("Todos");
  const [platform, setPlatform] = useState("Todas");
  const [sort, setSort] = useState<OfferSort>("rank");
  const [price, setPrice] = useState<"all" | PriceKind>("all");

  const samples = data?.samples ?? [];
  const run = data?.run ?? null;
  const niches = useMemo(() => ["Todos", ...Array.from(new Set(samples.map((item) => item.niche))).sort((a, b) => a.localeCompare(b, "pt-BR"))], [samples]);
  const platforms = useMemo(() => uniquePlatforms(samples), [samples]);
  const filtered = useMemo(() => {
    const result = filterOffers(samples, {
      niche: selectedNiche === "Todos" ? null : selectedNiche,
      query,
      platform: platform === "Todas" ? null : platform,
      price: price === "all" ? null : price,
    });
    return sortOffers(result, sort);
  }, [samples, selectedNiche, query, platform, price, sort]);

  const hasFilters = query.trim() !== "" || selectedNiche !== "Todos" || platform !== "Todas" || price !== "all";

  return (
    <main className="min-h-screen overflow-hidden bg-bg text-fg">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] overflow-hidden">
        <div className="absolute left-1/2 top-[-430px] h-[760px] w-[1100px] -translate-x-1/2 rounded-full bg-blue-500/[0.11] blur-[130px]" />
        <div className="absolute left-1/2 top-[80px] h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-indigo-400/[0.06] blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.32) 1px, transparent 1px)", backgroundSize: "28px 28px", maskImage: "linear-gradient(to bottom, black, transparent 78%)" }} />
      </div>

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6 md:px-8">
        <a href="#" className="flex items-center gap-3" aria-label="Adminer início">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] shadow-lg shadow-black/20"><Command className="h-4 w-4 text-blue-300" /></div>
          <span className="text-[17px] font-semibold tracking-[-0.04em]">{BRAND_NAME}<span className="text-blue-300">.</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-sm text-fg-secondary md:flex">
          <a href="#como-funciona" className="transition hover:text-fg">Como funciona</a>
          <a href="#amostra" className="transition hover:text-fg">Amostra de ofertas</a>
          <a href="#criterios" className="transition hover:text-fg">Critérios</a>
        </nav>
        <a href="#amostra" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-sm font-medium transition hover:bg-white/10">
          Explorar dados <ArrowUpRight className="h-4 w-4" />
        </a>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-16 text-center md:px-8 md:pb-24 md:pt-24">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/[0.07] px-3 py-1.5 text-xs text-blue-200">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-blue-300" /> Inteligência de ofertas por nicho
        </div>
        <h1 className="mx-auto mt-7 max-w-4xl text-4xl font-semibold leading-[1.06] tracking-[-0.055em] md:text-6xl lg:text-[72px]">
          Pare de procurar no escuro.
          <span className="mt-2 block bg-gradient-to-r from-blue-200 via-blue-400 to-indigo-300 bg-clip-text text-transparent">Encontre o que merece sua atenção.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-fg-secondary md:text-lg">
          {BRAND_TAGLINE} O Adminer organiza sinais públicos de anúncios, páginas e checkouts para você investigar oportunidades com mais contexto.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href="#amostra" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-blue-400 px-6 text-sm font-semibold text-[#07101f] shadow-lg shadow-blue-500/20 transition hover:bg-blue-300">
            Ver ofertas monitoradas <ArrowRight className="h-4 w-4" />
          </a>
          <a href="#como-funciona" className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 px-6 text-sm font-medium text-fg-secondary transition hover:border-white/20 hover:text-fg">
            Entender a análise
          </a>
        </div>
        <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/20 p-3.5"><Database className="h-4 w-4 text-blue-300" /><span className="text-xs text-fg-secondary">Dados observáveis</span></div>
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/20 p-3.5"><Layers3 className="h-4 w-4 text-blue-300" /><span className="text-xs text-fg-secondary">Organizados por nicho</span></div>
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/20 p-3.5"><ShieldCheck className="h-4 w-4 text-blue-300" /><span className="text-xs text-fg-secondary">Evidência identificada</span></div>
        </div>
      </section>

      <section className="relative z-10 border-y border-white/[0.07] bg-white/[0.015]">
        <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-xs font-medium uppercase tracking-[0.16em] text-fg-muted">Última coleta disponível</p><p className="mt-1 text-sm text-fg-secondary">{run ? formatDateBR(run.run_date) : "Aguardando primeira coleta"}</p></div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] px-3 py-1.5 text-[11px] text-fg-muted"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> {run ? "Dados conectados" : "Modo de demonstração"}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Ofertas mapeadas" value={formatInt(run?.offers_count)} note="Na coleta mais recente" icon={Layers3} />
            <Metric label="Anunciantes analisados" value={formatInt(run?.advertisers_analyzed)} note="Contas observadas" icon={Eye} />
            <Metric label="Anúncios ativos" value={formatInt(run?.total_active_ads)} note="Sinal observado na coleta" icon={TrendingUp} />
            <Metric label="Dias de coleta" value={formatInt(run?.days_collected)} note="Janela de observação" icon={Clock3} />
          </div>
        </div>
      </section>

      <section id="como-funciona" className="relative z-10 mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-300">Da pesquisa à clareza</p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] md:text-5xl">Menos abas abertas. Mais contexto para decidir.</h2>
          <p className="mt-5 text-base leading-7 text-fg-secondary">Uma leitura estruturada do que está visível no mercado — sem transformar sinais em promessas de faturamento.</p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { n: "01", title: "Mapeia anúncios", body: "Identifica anunciantes e criativos que permanecem ativos na Biblioteca de Anúncios da Meta.", icon: Search },
            { n: "02", title: "Investiga a oferta", body: "Relaciona produto, página, checkout e informações de preço quando estão disponíveis.", icon: Eye },
            { n: "03", title: "Organiza evidências", body: "Agrupa os sinais por nicho para facilitar comparação, priorização e pesquisa manual.", icon: BarChart3 },
          ].map(({ n, title, body, icon: Icon }) => (
            <div key={n} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6">
              <div className="flex items-center justify-between"><span className="font-mono text-xs text-fg-muted">{n}</span><Icon className="h-5 w-5 text-blue-300" /></div>
              <h3 className="mt-8 text-lg font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-fg-secondary">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="amostra" className="relative z-10 border-y border-white/[0.07] bg-[#0d0d10]">
        <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-300">Amostra pública</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] md:text-5xl">Veja os sinais. Tire suas próprias conclusões.</h2>
              <p className="mt-4 text-sm leading-6 text-fg-secondary">Uma seleção de ofertas disponibilizadas para demonstração, com os dados observados na coleta.</p>
            </div>
            <div className="text-xs text-fg-muted">{isLoading ? "Carregando dados…" : `${formatInt(filtered.length)} ofertas nesta visualização`}</div>
          </div>

          <div className="mt-9 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 md:p-5">
            <div className="flex flex-col gap-3 lg:flex-row">
              <label className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar produto, anunciante ou nicho…" className="h-11 w-full rounded-xl border border-white/[0.09] bg-black/20 pl-10 pr-4 text-sm text-fg outline-none placeholder:text-fg-muted focus:border-blue-300/40" />
              </label>
              <label className="relative">
                <span className="sr-only">Ordenar ofertas</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as OfferSort)} className="h-11 w-full appearance-none rounded-xl border border-white/[0.09] bg-[#151519] px-4 pr-10 text-sm text-fg-secondary outline-none focus:border-blue-300/40 lg:w-48">
                  <option value="rank">Ordenação original</option><option value="ads">Mais anúncios</option><option value="months">Mais tempo no ar</option>
                </select><ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-fg-muted"><Filter className="h-3.5 w-3.5" /> Nicho</span>
              {niches.map((niche) => <button key={niche} onClick={() => setSelectedNiche(niche)} className={`rounded-full border px-3 py-1.5 text-xs transition ${selectedNiche === niche ? "border-blue-300/30 bg-blue-300/10 text-blue-200" : "border-white/[0.08] text-fg-muted hover:border-white/20 hover:text-fg-secondary"}`}>{niche}</button>)}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="text-xs text-fg-muted"><span className="sr-only">Plataforma de checkout</span><select value={platform} onChange={(event) => setPlatform(event.target.value)} className="rounded-lg border border-white/[0.08] bg-[#151519] px-3 py-2 text-xs text-fg-secondary outline-none"><option>Todas</option>{platforms.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="text-xs text-fg-muted"><span className="sr-only">Status do preço</span><select value={price} onChange={(event) => setPrice(event.target.value as "all" | PriceKind)} className="rounded-lg border border-white/[0.08] bg-[#151519] px-3 py-2 text-xs text-fg-secondary outline-none"><option value="all">Todos os preços</option><option value="verified">Preço conferido</option><option value="unverified">Consultar página</option><option value="none">Sem preço</option></select></label>
              {hasFilters && <button onClick={() => { setQuery(""); setSelectedNiche("Todos"); setPlatform("Todas"); setPrice("all"); }} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs text-fg-muted transition hover:text-fg"><X className="h-3 w-3" /> Limpar filtros</button>}
            </div>
          </div>

          {isLoading ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]" />)}</div>
          ) : isError ? (
            <div className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/[0.05] p-6 text-sm text-amber-100">Não foi possível carregar a amostra agora. Tente novamente em instantes.</div>
          ) : filtered.length > 0 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((offer) => <OfferCard key={offer.id} offer={offer} />)}</div>
          ) : (
            <div className="mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-6 py-14 text-center">
              <CircleHelp className="mx-auto h-6 w-6 text-fg-muted" /><p className="mt-3 text-sm font-medium">Nenhuma oferta encontrada</p><p className="mt-1 text-xs text-fg-muted">Ajuste os filtros para ampliar a busca.</p>
            </div>
          )}
          {run && <p className="mt-5 text-center text-xs text-fg-muted">Coleta de {formatDateBR(run.run_date)} · {formatInt(run.days_collected)} dias de observação · {formatInt(run.niches.length)} nichos mapeados</p>}
        </div>
      </section>

      <section id="criterios" className="relative z-10 mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
        <div className="grid gap-10 md:grid-cols-[1fr_1.1fr] md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-300">Transparência primeiro</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] md:text-5xl">Um sinal não é uma promessa.</h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-fg-secondary">Tempo no ar, volume de anúncios e presença de checkout ajudam a orientar uma investigação. Eles não comprovam vendas, margem ou lucro.</p>
          </div>
          <div className="space-y-3">
            <div className="flex gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"><div className="mt-0.5 rounded-lg bg-emerald-300/10 p-2 text-emerald-300"><Check className="h-4 w-4" /></div><div><h3 className="text-sm font-semibold">Preço conferido</h3><p className="mt-1 text-sm leading-6 text-fg-secondary">Exibido apenas quando o valor foi identificado e marcado como verificado.</p></div></div>
            <div className="flex gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"><div className="mt-0.5 rounded-lg bg-amber-300/10 p-2 text-amber-200"><Eye className="h-4 w-4" /></div><div><h3 className="text-sm font-semibold">Preço a consultar</h3><p className="mt-1 text-sm leading-6 text-fg-secondary">Quando não foi possível confirmar o valor, a interface orienta a consulta na página original.</p></div></div>
            <div className="flex gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"><div className="mt-0.5 rounded-lg bg-blue-300/10 p-2 text-blue-200"><Clock3 className="h-4 w-4" /></div><div><h3 className="text-sm font-semibold">Persistência observada</h3><p className="mt-1 text-sm leading-6 text-fg-secondary">Anúncios ativos por mais tempo são um indicador para investigar, não uma garantia de desempenho comercial.</p></div></div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-xs text-fg-muted md:flex-row md:items-center md:justify-between md:px-8">
          <span className="font-semibold tracking-tight text-fg-secondary">{BRAND_NAME}<span className="text-blue-300">.</span></span>
          <span>Inteligência de mercado baseada em sinais públicos. Não é recomendação de investimento ou promessa de resultado.</span>
          <a href="#top" className="inline-flex items-center gap-1 transition hover:text-fg">Voltar ao topo <ArrowDownRight className="h-3 w-3 rotate-[-135deg]" /></a>
        </div>
      </footer>
    </main>
  );
}

export const Route = createFileRoute("/")({
  component: Index,
});
