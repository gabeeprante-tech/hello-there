import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AgentDesk } from "@/components/app/agent-desk";
import { agentBoard } from "@/lib/agent-board";
import type { LiveOffer, SearchEvent } from "@/lib/minely";

function event(partial: Partial<SearchEvent> & Pick<SearchEvent, "seq" | "type">): SearchEvent {
  return {
    job_id: "job",
    stage: null,
    percent: null,
    message: null,
    payload: {},
    created_at: null,
    ...partial,
  };
}

const offer: LiveOffer = {
  page_id: "page-1",
  offer_name: "Curso de velas",
  niche: "Artesanato",
  advertiser: "Ateliê Norte",
  page_avatar_url: null,
  ad_copy: null,
  cta_text: null,
  creative_thumb_url: null,
  creative_type: null,
  sample_creatives: [],
  active_ads: 18,
  months_running: null,
  earliest_start: null,
  verified_price: null,
  price: null,
  price_status: null,
  currency: null,
  checkout_platform: null,
  checkout_url: null,
  funnel: null,
  landing_url: null,
  ad_library_url: null,
  example_ad_url: null,
  distinct_searches: null,
  times_seen: null,
  hot_score: null,
  score: null,
  face_dependent: null,
  last_seen: null,
  rank: 1,
};

describe("agent board", () => {
  it("keeps the four agents on standby around the real query while queued", () => {
    const board = agentBoard({
      idea: "renda extra com ia",
      status: "queued",
      stage: null,
      events: [],
      offers: [],
    });
    expect(board.mode).toBe("queued");
    expect(board.query).toBe("renda extra com ia");
    expect(board.agents.every((agent) => agent.state === "standby")).toBe(true);
    expect(board.nodes).toEqual([]);
    render(<AgentDesk board={board} />);
    expect(screen.getByText("Mesa de agentes")).toBeInTheDocument();
    expect(screen.getByText("Aguardando fila")).toBeInTheDocument();
    expect(screen.getByText("renda extra com ia")).toBeInTheDocument();
    expect(screen.queryByText("Ateliê Norte")).not.toBeInTheDocument();
    expect(document.querySelectorAll(".agent-cursor").length).toBe(4);
  });

  it("lights the matching agent and shows only real event and offer nodes", () => {
    const board = agentBoard({
      idea: "renda extra com ia",
      status: "running",
      stage: "library",
      events: [
        event({
          seq: 1,
          type: "plan_ready",
          payload: { queries: ["renda extra"] },
        }),
        event({
          seq: 2,
          type: "advertiser_progress",
          payload: { advertiser: "Ateliê Norte" },
        }),
      ],
      offers: [offer],
    });
    expect(board.mode).toBe("running");
    expect(board.activeAgent).toBe("biblioteca");
    expect(board.nodes.map((node) => node.label)).toEqual([
      "renda extra",
      "Ateliê Norte",
      "Ateliê Norte",
    ]);
    expect(board.nodes.find((node) => node.kind === "offer")?.detail).toBe("18 ativos");
    expect(
      board.agents.filter((agent) => agent.state === "active").map((agent) => agent.id),
    ).toEqual(["busca", "biblioteca", "criativos", "ia"]);
    expect(board.agents.find((agent) => agent.id === "busca")?.targets).toEqual([
      "query-renda extra",
    ]);
    render(<AgentDesk board={board} />);
    expect(screen.getAllByText("Ateliê Norte").length).toBeGreaterThan(0);
    expect(screen.getByText("18 ativos")).toBeInTheDocument();
    expect(screen.getAllByText(/Biblioteca/).length).toBeGreaterThan(0);
    expect(document.querySelector("[data-inspecting='true']")).not.toBeNull();
    expect(document.querySelector(".agent-cursor")).not.toBeNull();
  });

  it("turns real quoted search messages into board nodes", () => {
    const board = agentBoard({
      idea: "emagrecimento",
      status: "running",
      stage: "search",
      events: [
        event({
          seq: 1,
          type: "search_progress",
          message: '"dieta cetogênica passo a passo": 13 anúncios ativos (8/12)',
        }),
        event({
          seq: 2,
          type: "search_progress",
          message: '"chá para emagrecer": 27 anúncios ativos (7/12)',
        }),
        event({
          seq: 3,
          type: "search_progress",
          message: '"jejum intermitente guia": 9 anúncios ativos (6/12)',
        }),
      ],
      offers: [],
    });
    expect(board.nodes.map((node) => ({ label: node.label, detail: node.detail }))).toEqual([
      { label: "dieta cetogênica passo a passo", detail: "13 anúncios" },
      { label: "chá para emagrecer", detail: "27 anúncios" },
      { label: "jejum intermitente guia", detail: "9 anúncios" },
    ]);
    render(<AgentDesk board={board} />);
    expect(screen.getByText("chá para emagrecer")).toBeInTheDocument();
    expect(screen.getByText("27 anúncios")).toBeInTheDocument();
    expect(screen.getByText("emagrecimento")).toBeInTheDocument();
  });

  it("settles with checks and the real offer count when the job is done", () => {
    const board = agentBoard({
      idea: "renda extra com ia",
      status: "done",
      stage: null,
      events: [],
      offers: [offer],
    });
    expect(board.agents.every((agent) => agent.state === "done")).toBe(true);
    expect(board.offerCount).toBe(1);
    render(<AgentDesk board={board} />);
    expect(screen.getByText("1 oferta encontrada")).toBeInTheDocument();
    expect(screen.queryByText("Aguardando fila")).not.toBeInTheDocument();
  });
});
