import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TokenRingButton } from "@/components/app/token-ring";

describe("token ring button", () => {
  it("shows only the ring, with the balance in the tooltip, and opens plans", () => {
    const onClick = vi.fn();
    render(<TokenRingButton balance={400} capacity={500} onClick={onClick} />);
    const button = screen.getByRole("button", {
      name: "400 / 500 tokens. Abrir Tokens e Planos",
    });
    expect(button).toBeInTheDocument();
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button.querySelector("[data-token-core]")).not.toBeNull();
    expect(button.querySelector("linearGradient")).not.toBeNull();
    expect(button.querySelector(".type-num")).toBeNull();
    expect(screen.getByRole("tooltip")).toHaveTextContent("400 / 500 tokens");
    expect(screen.getByRole("tooltip").className).toContain("opacity-0");
    expect(button).toHaveAttribute("title", "400 / 500 tokens");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
