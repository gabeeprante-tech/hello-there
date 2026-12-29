const OTP_TYPES = ["signup", "invite", "magiclink", "recovery", "email_change", "email"] as const;

export type AuthOtpType = (typeof OTP_TYPES)[number];

export type AuthCallback =
  | { kind: "none" }
  | { kind: "error"; message: string }
  | { kind: "code"; code: string; type: string | null }
  | { kind: "session"; accessToken: string; refreshToken: string; type: string | null }
  | { kind: "otp"; tokenHash: string; type: AuthOtpType };

/** Where Supabase should send the browser after e-mail or OAuth. Always this origin. */
export function authRedirectUrl(
  origin: string,
  nicho?: string | null,
  modo?: "criar" | null,
): string {
  const url = new URL("/auth", origin);
  const niche = nicho?.trim();
  if (niche) url.searchParams.set("nicho", niche.slice(0, 80));
  if (modo === "criar") url.searchParams.set("modo", "criar");
  return url.toString();
}

export function isEmailConfirmation(type: string | null | undefined): boolean {
  return type === "signup" || type === "email" || type === "invite" || type === "magiclink";
}

export function authCallbackMessage(raw: string): string {
  const text = raw.toLowerCase();
  if (text.includes("expired") || text.includes("otp_expired") || text.includes("invalid")) {
    return "Esse link expirou. Entre ou crie a conta de novo.";
  }
  if (text.includes("access_denied") || text.includes("access denied")) {
    return "O link não abriu nesta página. Entre com seu e-mail.";
  }
  return "Não foi possível confirmar o e-mail. Tente de novo.";
}

function isOtpType(value: string | null): value is AuthOtpType {
  return value != null && (OTP_TYPES as readonly string[]).includes(value);
}

/** Reads ?code=, ?token_hash=, or #access_token= from a confirmation or OAuth return. */
export function parseAuthCallback(href: string): AuthCallback {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return { kind: "none" };
  }

  const query = url.searchParams;
  const hash = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "");
  const pick = (key: string) => query.get(key) || hash.get(key);

  const error = pick("error_description") || pick("error_code") || pick("error");
  if (error) return { kind: "error", message: authCallbackMessage(error) };

  const tokenHash = pick("token_hash");
  const type = pick("type");
  if (tokenHash && isOtpType(type)) return { kind: "otp", tokenHash, type };

  const code = pick("code");
  if (code) return { kind: "code", code, type };

  const accessToken = pick("access_token");
  const refreshToken = pick("refresh_token");
  if (accessToken && refreshToken) return { kind: "session", accessToken, refreshToken, type };

  return { kind: "none" };
}
