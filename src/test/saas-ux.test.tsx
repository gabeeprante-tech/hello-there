import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AccountMenu } from "@/components/app/account-menu";
import { SearchBox } from "@/components/app/app-screen";
import { HotFeed } from "@/components/app/hot-feed";
import { OfferTile } from "@/components/app/offer-tile";
import { TokenRingButton } from "@/components/app/token-ring";
import { authCallbackMessage } from "@/lib/auth-callback";
import { passwordLongEnough, passwordsMatch, recoveryRedirectUrl } from "@/lib/auth-form";
import { friendlyJobError, ledgerKindLabel, tileFromSources } from "@/lib/minely";
import { signedInHome } from "@/lib/session-home";

describe("session home", () => {
  it("sends a signed-in visitor to the app and a signed-out visitor to the landing page", () => {
    expect(signedInHome(true)).toBe("/app");
    expect(signedInHome(false)).toBe("/");
  });
});

describe("auth form rules", () => {
  it("requires six characters and a matching confirmation", () => {
    expect(passwordLongEnough("12345")).toBe(false);
    expect(passwordLongEnough("123456")).toBe(true);
    expect(passwordsMatch("secret1", "secret1")).toBe(true);
    expect(passwordsMatch("secret1", "secret2")).toBe(false);
  });

  it("sends password recovery back to /auth on this origin", () => {
    expect(recoveryRedirectUrl("https://minely.example")).toBe(
      "https://minely.example/auth?mode=recovery",
    );
  });

  it("does not mention Google when a confirmation link fails", () => {
    expect(authCallbackMessage("access_denied")).not.toMatch(/google/i);
    expect(authCallbackMessage("access_denied")).toContain("e-mail");
  });
});

describe("ledger labels", () => {
  it("translates every stored reason", () => {
    expect(ledgerKindLabel("plan_grant")).toBe("Crédito de plano");
    expect(ledgerKindLabel("welcome_grant")).toBe("Bônus de boas-vindas");
    expect(ledgerKindLabel("topup")).toBe("Recarga de tokens");
    expect(ledgerKindLabel("adjust")).toBe("Ajuste de saldo");
    expect(ledgerKindLabel("grant")).toBe("Crédito");
    expect(ledgerKindLabel("purchase")).toBe("Compra");
    expect(ledgerKindLabel("search")).toBe("Busca");
    expect(ledgerKindLabel("reserve")).toBe("Reserva de busca");
    expect(ledgerKindLabel("refund")).toBe("Estorno");
    expect(ledgerKindLabel("charge")).toBe("Cobrança");
    expect(ledgerKindLabel("weird_raw_reason")).toBe("Movimentação");
  });
});

describe("friendly job errors", () => {
  it("hides raw English backend text", () => {
    expect(friendlyJobError("upstream timeout while scraping")).toBe(
      "A busca demorou demais. Tente de novo.",
    );
    expect(friendlyJobError("TypeError: fetch failed")).toBe(
      "A busca não terminou. Tente de novo.",
    );
  });
});

describe("account menu", () => {
  it("keeps sign out behind the account button", () => {
    const onPlans = vi.fn();
    const onSignOut = vi.fn();
    render(<AccountMenu email="ana@minely.test" onPlans={onPlans} onSignOut={onSignOut} />);
    expect(screen.queryByRole("menuitem", { name: "Sair" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Conta" }));
    expect(screen.getByText("ana@minely.test")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Tokens e Planos" }));
    expect(onPlans).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Conta" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Sair" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});

describe("low balance search", () => {
  it("offers plans instead of a dead search button", () => {
    const onNeedTokens = vi.fn();
    render(
      <SearchBox
        idea="velas"
        balanceReady
        canAfford={false}
        starting={false}
        error={null}
        onIdea={() => {}}
        onLaunch={() => {}}
        onNeedTokens={onNeedTokens}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Modo de mineração: Minely Pulse · até 100" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/100 tokens/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recarregar para usar teto de 100" }));
    expect(onNeedTokens).toHaveBeenCalledTimes(1);
  });

  it("does not claim the balance is empty while it is still loading", () => {
    render(
      <SearchBox
        idea="velas"
        balanceReady={false}
        canAfford={false}
        starting={false}
        error={null}
        onIdea={() => {}}
        onLaunch={() => {}}
        onNeedTokens={() => {}}
      />,
    );
    expect(screen.queryByText("Carregando saldo…")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adicionar tokens" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buscar agora" })).toBeDisabled();
  });

  it("opens the mode menu and selects Minely Apex", () => {
    const onCap = vi.fn();
    render(
      <SearchBox
        idea="velas"
        balance={800}
        balanceReady
        canAfford
        cap={100}
        starting={false}
        error={null}
        onIdea={() => {}}
        onCap={onCap}
        onLaunch={() => {}}
        onNeedTokens={() => {}}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Modo de mineração: Minely Pulse · até 100" }),
    );
    expect(screen.getByRole("listbox", { name: "Modo de mineração" })).toBeInTheDocument();
    expect(screen.getByText("Minely Flash")).toBeInTheDocument();
    expect(screen.getByText("Varredura rápida para testar um nicho")).toBeInTheDocument();
    expect(
      screen.getByText("Consumo real: 25 base + 2/página + 5/oferta · sobras voltam pro saldo"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: /Minely Apex/ }));
    expect(onCap).toHaveBeenCalledWith(180);
  });

  it("fills the composer from a starter suggestion and focuses the field", () => {
    const onIdea = vi.fn();
    render(
      <SearchBox
        idea=""
        balanceReady
        canAfford
        starting={false}
        error={null}
        idle
        onIdea={onIdea}
        onLaunch={() => {}}
        onNeedTokens={() => {}}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Qual nicho vamos minerar hoje?" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Curso de confeitaria lucrativa" }));
    expect(onIdea).toHaveBeenCalledWith("Curso de confeitaria lucrativa");
    expect(screen.getByPlaceholderText("Digite um nicho, produto ou ideia...")).toHaveFocus();
    expect(screen.queryByText(/tokens/)).not.toBeInTheDocument();
  });

  it("focuses Começar mineração when the landing idea is already filled", () => {
    const onLaunch = vi.fn();
    render(
      <SearchBox
        idea="velas aromáticas"
        balance={100}
        balanceReady
        canAfford
        cap={100}
        starting={false}
        error={null}
        idle
        handoff
        onIdea={() => {}}
        onLaunch={onLaunch}
        onNeedTokens={() => {}}
      />,
    );
    const start = screen.getByRole("button", { name: "Começar mineração" });
    expect(start).toHaveFocus();
    expect(screen.getByDisplayValue("velas aromáticas")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Modo de mineração: Minely Pulse · até 100" }),
    ).toBeInTheDocument();
    fireEvent.click(start);
    expect(onLaunch).toHaveBeenCalledTimes(1);
  });
});

describe("token ring loading", () => {
  it("shows a loading ring without a zero balance", () => {
    render(<TokenRingButton balance={0} capacity={250} loading onClick={() => {}} />);
    expect(
      screen.getByRole("button", { name: "Carregando saldo. Abrir Tokens e Planos" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});

describe("offer card", () => {
  it("opens the drawer when the card is tapped", () => {
    render(
      <OfferTile
        offer={tileFromSources(
          {},
          { offer_name: "Curso de velas", advertiser: "Ateliê Norte" },
          "page-tap",
        )}
      />,
    );
    fireEvent.click(screen.getByText("Ateliê Norte"));
    expect(screen.getByRole("dialog", { name: "Curso de velas" })).toBeInTheDocument();
  });
});

describe("empty feed", () => {
  it("lets the visitor clear filters", () => {
    render(<HotFeed offers={[]} loading={false} error={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(
      screen.getByText("0 ofertas escaladas · 0 anúncios ativos · 0 nichos"),
    ).toBeInTheDocument();
  });
});
