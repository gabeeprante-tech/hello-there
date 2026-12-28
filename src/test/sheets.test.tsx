import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HotFeed } from "@/components/app/hot-feed";
import { OfferDrawer } from "@/components/app/offer-drawer";
import { TokensModal } from "@/components/app/tokens-modal";
import { tileFromSources } from "@/lib/minely";

vi.mock("@/lib/minely", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/minely")>();
  return { ...actual, fetchTokenLedger: async () => [] };
});

function renderTokens(onClose: () => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TokensModal balance={0} capacity={250} cost={100} onClose={onClose} />
    </QueryClientProvider>,
  );
}

const offer = tileFromSources(
  {},
  { offer_name: "Curso de velas", advertiser: "Ateliê Norte" },
  "page-1",
);

describe("sheet dismiss", () => {
  it("closes Tokens e Planos from the close button and the backdrop", () => {
    const onClose = vi.fn();
    const view = renderTokens(onClose);
    expect(screen.getByRole("button", { name: "Fechar" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    onClose.mockClear();
    view.unmount();
    renderTokens(onClose);
    fireEvent.click(document.querySelector("[data-backdrop='true']")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes the offer drawer from the close button and the backdrop", () => {
    const onClose = vi.fn();
    const view = render(<OfferDrawer offer={offer} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    onClose.mockClear();
    view.unmount();
    render(<OfferDrawer offer={offer} onClose={onClose} />);
    fireEvent.click(document.querySelector("[data-backdrop='true']")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes the mobile filters sheet from the close button and the backdrop", () => {
    render(<HotFeed offers={[]} loading={false} error={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.getByRole("dialog", { name: "Filtros" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    fireEvent.click(document.querySelector("[data-backdrop='true']")!);
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
  });
});
