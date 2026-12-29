import { describe, expect, it } from "vitest";

import type { MySearch, SearchEvent } from "@/lib/minely";
import { formatElapsed, honestMiningProgress, RUNNING_PROGRESS_CAP } from "@/lib/mining-progress";

function job(partial: Partial<MySearch> = {}): MySearch {
  return {
    id: "job-1",
    idea: "renda extra com ia",
    status: "running",
    percent: 99,
    stage: "audit",
    created_at: "2026-12-29T10:00:00.000Z",
    started_at: "2026-12-29T10:00:00.000Z",
    finished_at: null,
    tokens_reserved: 100,
    tokens_charged: null,
    tokens_refunded: null,
    reserved_tokens: 100,
    tokens_used: 41,
    pages_audited: 0,
    offers_delivered: 0,
    summary: null,
    error: null,
    cancel_requested: false,
    ...partial,
  };
}

function event(partial: Partial<SearchEvent> & Pick<SearchEvent, "seq" | "type">): SearchEvent {
  return {
    job_id: "job-1",
    stage: null,
    percent: 99,
    message: null,
    payload: {},
    created_at: null,
    ...partial,
  };
}

describe("honest mining progress", () => {
  it("ignores a parked worker percent and follows audited pages", () => {
    const progress = honestMiningProgress({
      job: job({ pages_audited: 14, percent: 99 }),
      events: [
        event({
          seq: 8,
          type: "landing_progress",
          payload: { pages_total: 20, pages: 14 },
        }),
      ],
      counters: { searches: 6, advertisers: 4, pages: 14, offers: 0 },
    });
    expect(progress.percent).toBeLessThanOrEqual(80);
    expect(progress.percent).toBeGreaterThan(40);
    expect(progress.percent).not.toBe(99);
    expect(progress.label).toBe("Auditando páginas de destino · 14 de ~20");
    expect(progress.settled).toBe(false);
  });

  it("caps a live confirm phase at 90 and counts delivered offers", () => {
    const progress = honestMiningProgress({
      job: job({ pages_audited: 20, offers_delivered: 3, percent: 99 }),
      events: [event({ seq: 12, type: "offer_found" })],
      counters: { searches: 8, advertisers: 5, pages: 20, offers: 3 },
      offerCount: 3,
    });
    expect(progress.phase).toBe("confirm");
    expect(progress.label).toBe("Confirmando ofertas · 3 encontradas");
    expect(progress.percent).toBeLessThanOrEqual(RUNNING_PROGRESS_CAP);
    expect(progress.percent).toBeGreaterThanOrEqual(80);
  });

  it("shows the finishing label at 90 while tokens are being returned", () => {
    const progress = honestMiningProgress({
      job: job({
        stage: "refund",
        pages_audited: 18,
        offers_delivered: 4,
        tokens_used: 100,
        percent: 99,
      }),
    });
    expect(progress.phase).toBe("finish");
    expect(progress.percent).toBe(90);
    expect(progress.label).toBe("Finalizando e devolvendo tokens não usados");
  });

  it("reaches 100 only after the job is settled", () => {
    expect(
      honestMiningProgress({ job: job({ status: "running", percent: 99 }) }).percent,
    ).toBeLessThan(100);
    expect(honestMiningProgress({ job: job({ status: "done", percent: 99 }) })).toEqual({
      percent: 100,
      phase: "done",
      label: "Mineração pronta",
      settled: true,
    });
  });

  it("formats elapsed time from the job start", () => {
    expect(formatElapsed("2026-12-29T10:00:00.000Z", Date.parse("2026-12-29T10:04:06.000Z"))).toBe(
      "4 min 06 s",
    );
  });
});
