import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MiningPill } from "@/components/app/mining-pill";
import { MiningLive, MiningTelemetry } from "@/components/app/mining-live";
import {
  cancelSearch,
  eventLabel,
  miningPipeline,
  miningTerms,
  statusLabel,
  type MySearch,
  type SearchEvent,
} from "@/lib/minely";

vi.mock("@/lib/minely", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/minely")>();
  return {
    ...actual,
    cancelSearch: vi.fn(async () => {}),
    fetchJobEvents: vi.fn(async () => []),
    fetchJobOffers: vi.fn(async () => []),
  };
});

vi.mock("@/integrations/supabase/client", () => {
  const channel = {
    on() {
      return channel;
    },
    subscribe() {
      return channel;
    },
  };
  return {
    supabase: {
      channel: () => channel,
      removeChannel: vi.fn(),
    },
  };
});

function job(partial: Partial<MySearch> = {}): MySearch {
  return {
    id: "job-1",
    idea: "renda extra com ia",
    status: "running",
    percent: 28,
    stage: "library",
    created_at: null,
    started_at: null,
    finished_at: null,
    tokens_reserved: 100,
    tokens_charged: null,
    tokens_refunded: null,
    summary: null,
    error: null,
    cancel_requested: false,
    ...partial,
  };
}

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

describe("mining copy", () => {
  it("uses Mineração language for status and events", () => {
    expect(statusLabel("running")).toBe("Minerando…");
    expect(statusLabel("queued")).toBe("Na fila");
    expect(eventLabel(event({ seq: 1, type: "job_started" }))).toBe("A mineração começou.");
    expect(eventLabel(event({ seq: 2, type: "offer_found" }))).toBe(
      "Uma oferta entrou na mineração.",
    );
  });
});

describe("mining pipeline", () => {
  it("starts on niche expansion and advances when later events arrive", () => {
    const start = miningPipeline("queued", [], {
      searches: 0,
      advertisers: 0,
      pages: 0,
      offers: 0,
    });
    expect(start[0]?.state).toBe("active");
    expect(start[1]?.state).toBe("pending");

    const scanning = miningPipeline(
      "running",
      [event({ seq: 1, type: "search_progress", payload: { searches: 4 } })],
      { searches: 4, advertisers: 0, pages: 0, offers: 0 },
    );
    expect(scanning[0]?.state).toBe("done");
    expect(scanning[1]?.state).toBe("active");
    expect(scanning[1]?.count).toBe(4);
  });

  it("reads generated search terms from event payloads", () => {
    expect(
      miningTerms([
        event({
          seq: 1,
          type: "plan_ready",
          payload: { queries: ["renda extra", "renda extra com ia"] },
        }),
      ]),
    ).toEqual(["renda extra", "renda extra com ia"]);
  });
});

describe("mining telemetry", () => {
  it("shows the live steps, term pills, and a connecting state before the first event", () => {
    render(
      <MiningTelemetry
        status="queued"
        steps={miningPipeline("queued", [], {
          searches: 0,
          advertisers: 0,
          pages: 0,
          offers: 0,
        })}
        terms={["renda extra com ia"]}
        counters={{ searches: 0, advertisers: 0, pages: 0, offers: 0 }}
        events={[]}
        percent={0}
        indeterminate
        queued
      />,
    );
    expect(screen.getByText("Expandindo variações do nicho")).toBeInTheDocument();
    expect(screen.getByText("Varrendo Biblioteca de Anúncios")).toBeInTheDocument();
    expect(screen.getByText("Auditando páginas e preços")).toBeInTheDocument();
    expect(screen.getByText("Classificando ofertas escaladas")).toBeInTheDocument();
    expect(screen.getByText("renda extra com ia")).toBeInTheDocument();
    expect(screen.getByText("Conectando ao motor de mineração…")).toBeInTheDocument();
    expect(screen.getByText("Mesa de agentes")).toBeInTheDocument();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText("Buscas feitas")).not.toBeInTheDocument();
  });

  it("shows the real phase label, elapsed time, and estimate instead of a parked 99%", () => {
    render(
      <MiningTelemetry
        status="running"
        steps={miningPipeline(
          "running",
          [event({ seq: 3, type: "landing_progress", payload: { pages: 14, pages_total: 20 } })],
          { searches: 6, advertisers: 2, pages: 14, offers: 0 },
        )}
        terms={[]}
        counters={{ searches: 6, advertisers: 2, pages: 14, offers: 0 }}
        events={[]}
        percent={68}
        indeterminate={false}
        queued={false}
        phaseLabel="Auditando páginas de destino · 14 de ~20"
        elapsedLabel="4 min 06 s"
        estimateLabel="costuma levar 8–20 min"
      />,
    );
    expect(screen.getByText("Auditando páginas de destino · 14 de ~20")).toBeInTheDocument();
    expect(screen.getByText("Há 4 min 06 s · costuma levar 8–20 min")).toBeInTheDocument();
    expect(screen.getByText("68%")).toBeInTheDocument();
    expect(screen.queryByText("99%")).not.toBeInTheDocument();
    expect(screen.getByText("Mesa de agentes")).toBeInTheDocument();
  });
});

describe("cancel search", () => {
  beforeEach(() => {
    vi.mocked(cancelSearch).mockReset();
    vi.mocked(cancelSearch).mockResolvedValue(undefined);
  });

  it("keeps Cancelando… locked after cancelSearch resolves while the job is still running", async () => {
    const onChanged = vi.fn();
    render(
      <MiningLive
        job={job()}
        onBrowse={() => {}}
        onRetry={() => {}}
        onNewSearch={() => {}}
        onChanged={onChanged}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancelar busca" }));
    await waitFor(() => {
      expect(cancelSearch).toHaveBeenCalledWith("job-1");
    });
    await waitFor(() => {
      expect(onChanged).toHaveBeenCalled();
    });

    const button = screen.getByRole("button", { name: "Cancelando…" });
    expect(button).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Cancelar busca" })).not.toBeInTheDocument();
    expect(screen.getByText("Cancelando mineração…")).toBeInTheDocument();
  });

  it("does not park the live bar at 99% and tells the user they can leave the tab", async () => {
    render(
      <MiningLive
        job={job({ percent: 99, pages_audited: 14, started_at: "2026-12-29T10:00:00.000Z" })}
        onBrowse={() => {}}
        onRetry={() => {}}
        onNewSearch={() => {}}
        onChanged={() => {}}
      />,
    );
    expect(
      await screen.findByText(/Auditando páginas de destino · 14 conferidas/),
    ).toBeInTheDocument();
    expect(screen.queryByText("99%")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Pode fechar ou trocar de aba — sua mineração continua e os resultados ficam salvos em Minhas buscas",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/costuma levar 8–20 min/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar busca" })).toBeInTheDocument();
    expect(screen.getByText("Mesa de agentes")).toBeInTheDocument();
  });
});

describe("mining pill", () => {
  it("opens the live mining view from the floating status", () => {
    const onOpen = vi.fn();
    render(<MiningPill idea="renda extra com i.a" offers={3} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: /Minerando "renda extra com i.a"/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/3 ofertas/)).toBeInTheDocument();
  });
});
