import {
  asRecord,
  miningTerms,
  parseSearchMessage,
  type LiveOffer,
  type SearchEvent,
} from "@/lib/minely";

export type AgentId = "busca" | "biblioteca" | "criativos" | "ia";
export type AgentState = "standby" | "active" | "done";

export type AgentNode = {
  id: string;
  kind: "query" | "page" | "offer";
  label: string;
  detail: string | null;
  image: string | null;
};

export type AgentBoard = {
  mode: "queued" | "running" | "done";
  query: string | null;
  agents: {
    id: AgentId;
    label: string;
    state: AgentState;
    action: string | null;
    targets: string[];
  }[];
  nodes: AgentNode[];
  activeAgent: AgentId | null;
  offerCount: number;
};

const ACTIONS: Record<AgentId, string> = {
  busca: "varrendo",
  biblioteca: "escala",
  criativos: "thumb",
  ia: "pontuando",
};

/** Real nodes each agent can visit. Empty means that agent has nothing to inspect yet. */
export function agentTargets(agent: AgentId, nodes: AgentNode[]): string[] {
  if (agent === "busca")
    return nodes.filter((node) => node.kind === "query").map((node) => node.id);
  if (agent === "biblioteca")
    return nodes.filter((node) => node.kind === "page").map((node) => node.id);
  if (agent === "criativos") {
    const withImage = nodes.filter((node) => node.kind === "offer" && node.image);
    const offers = nodes.filter((node) => node.kind === "offer");
    return (withImage.length > 0 ? withImage : offers).map((node) => node.id);
  }
  return nodes.filter((node) => node.kind === "offer").map((node) => node.id);
}

const AGENTS: { id: AgentId; label: string }[] = [
  { id: "busca", label: "Busca" },
  { id: "biblioteca", label: "Biblioteca" },
  { id: "criativos", label: "Criativos" },
  { id: "ia", label: "IA" },
];

function text(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function hostOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Maps a real stage or event onto one of the four agents. Unknown signals stay unmapped. */
export function agentForSignal(
  stage: string | null | undefined,
  type?: string | null,
): AgentId | null {
  const hay = `${stage ?? ""} ${type ?? ""}`.toLowerCase();
  if (!hay.trim()) return null;
  if (/classif|score|gemini|rank|offer_final|offer_found|ia\b/.test(hay)) return "ia";
  if (/criativ|thumb|avatar|creative|image/.test(hay)) return "criativos";
  if (/biblioteca|library|advertiser|ad_|ads|scan|varred/.test(hay)) return "biblioteca";
  if (/busca|query|keyword|plano|plan|expand|search|term/.test(hay)) return "busca";
  if (type === "landing_progress") return "criativos";
  if (type === "advertiser_progress" || type === "phase_started") return "biblioteca";
  if (type === "search_progress" || type === "plan_ready" || type === "job_started") return "busca";
  return null;
}

function pageNodes(events: SearchEvent[]): AgentNode[] {
  const nodes: AgentNode[] = [];
  for (const event of events) {
    const payload = asRecord(event.payload);
    const label =
      text(payload["advertiser"]) ??
      text(payload["page_name"]) ??
      text(payload["page"]) ??
      hostOf(text(payload["landing_url"]) ?? text(payload["url"]) ?? text(payload["page_url"]));
    if (!label) continue;
    const id = `page-${label}`;
    if (nodes.some((node) => node.id === id)) continue;
    nodes.push({ id, kind: "page", label, detail: null, image: null });
  }
  return nodes;
}

function offerNodes(offers: LiveOffer[]): AgentNode[] {
  return offers.flatMap((offer) => {
    const label = offer.advertiser?.trim() || offer.offer_name?.trim();
    if (!label) return [];
    const detail = offer.active_ads != null ? `${offer.active_ads} ativos` : null;
    return [
      {
        id: `offer-${offer.page_id}`,
        kind: "offer" as const,
        label,
        detail,
        image: offer.creative_thumb_url ?? offer.page_avatar_url,
      },
    ];
  });
}

export function agentBoard(input: {
  idea: string | null;
  status: string | null;
  stage: string | null;
  events: SearchEvent[];
  offers: LiveOffer[];
}): AgentBoard {
  const query = input.idea?.trim() || null;
  const offerCount = input.offers.length;
  const mode = input.status === "done" ? "done" : input.status === "running" ? "running" : "queued";
  const latest = input.events.at(-1) ?? null;
  const activeAgent =
    mode === "running" ? (agentForSignal(input.stage, latest?.type) ?? "busca") : null;

  const adsByTerm = new Map<string, number>();
  for (const event of input.events) {
    const parsed = parseSearchMessage(event.message);
    if (parsed) adsByTerm.set(parsed.label, parsed.ads);
  }
  const queryNodes: AgentNode[] = miningTerms(input.events).map((term) => ({
    id: `query-${term}`,
    kind: "query",
    label: term,
    detail: adsByTerm.has(term) ? `${adsByTerm.get(term)} anúncios` : null,
    image: null,
  }));
  const nodes =
    mode === "queued"
      ? []
      : [...queryNodes, ...pageNodes(input.events), ...offerNodes(input.offers)].slice(-8);

  const agents = AGENTS.map((agent) => {
    const targets = mode === "running" ? agentTargets(agent.id, nodes) : [];
    let state: AgentState = "standby";
    if (mode === "done") state = "done";
    else if (mode === "running" && (targets.length > 0 || agent.id === activeAgent))
      state = "active";
    const latestForAgent = [...input.events]
      .reverse()
      .find((event) => agentForSignal(event.stage, event.type) === agent.id);
    const snippet = latestForAgent?.message?.trim();
    const action =
      state === "active" ? (snippet && snippet.length <= 22 ? snippet : ACTIONS[agent.id]) : null;
    return { ...agent, state, action, targets };
  });

  return { mode, query, agents, nodes, activeAgent, offerCount };
}
