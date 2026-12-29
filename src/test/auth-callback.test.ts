import { describe, expect, it } from "vitest";

import { authRedirectUrl, isEmailConfirmation, parseAuthCallback } from "@/lib/auth-callback";

describe("auth redirect", () => {
  it("always returns to /auth on the origin that started the signup", () => {
    expect(authRedirectUrl("https://adminer-preview.netlify.app")).toBe(
      "https://adminer-preview.netlify.app/auth",
    );
    expect(authRedirectUrl("http://localhost:5173", "culinaria")).toBe(
      "http://localhost:5173/auth?nicho=culinaria",
    );
    expect(authRedirectUrl("http://localhost:5173", "velas aromáticas", "criar")).toBe(
      "http://localhost:5173/auth?nicho=velas+arom%C3%A1ticas&modo=criar",
    );
    expect(authRedirectUrl("https://adminer-preview.netlify.app")).not.toContain("lovable.dev");
  });
});

describe("confirmation urls", () => {
  it("reads the implicit hash tokens from a signup confirmation", () => {
    const parsed = parseAuthCallback(
      "https://adminer-preview.netlify.app/auth#access_token=aaa&refresh_token=bbb&type=signup",
    );
    expect(parsed).toEqual({
      kind: "session",
      accessToken: "aaa",
      refreshToken: "bbb",
      type: "signup",
    });
    expect(isEmailConfirmation("signup")).toBe(true);
  });

  it("reads a pkce code and a token hash", () => {
    expect(
      parseAuthCallback("https://adminer-preview.netlify.app/auth?code=xyz&type=signup"),
    ).toEqual({
      kind: "code",
      code: "xyz",
      type: "signup",
    });
    expect(
      parseAuthCallback("https://adminer-preview.netlify.app/auth?token_hash=hash&type=email"),
    ).toEqual({ kind: "otp", tokenHash: "hash", type: "email" });
  });

  it("turns an expired link into a friendly error", () => {
    const parsed = parseAuthCallback(
      "https://adminer-preview.netlify.app/auth#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
    );
    expect(parsed.kind).toBe("error");
    if (parsed.kind === "error") expect(parsed.message).toContain("expirou");
  });
});
