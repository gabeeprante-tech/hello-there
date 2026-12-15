import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Aurora, primaryClass, Wordmark } from "@/components/product/ui";
import { BRAND_NAME } from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";
import {
  authCallbackMessage,
  authRedirectUrl,
  isEmailConfirmation,
  parseAuthCallback,
  type AuthOtpType,
} from "@/lib/auth-callback";
import { nichoParam } from "@/lib/search";

type AuthSearch = { nicho?: string; modo?: "criar" };

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const result: AuthSearch = {};
    const nicho = search["nicho"];
    if (typeof nicho === "string" && nicho.trim()) result.nicho = nicho.trim().slice(0, 80);
    if (search["modo"] === "criar") result.modo = "criar";
    return result;
  },
  head: () => ({
    meta: [
      { title: `Entrar no ${BRAND_NAME}` },
      { name: "description", content: `Entre no ${BRAND_NAME} para ver a lista completa.` },
      { name: "theme-color", content: "#0A0A0B" },
    ],
  }),
  component: AuthPage,
});

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

function authMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (text.includes("email not confirmed")) return "Confirme o e-mail antes de entrar.";
  if (text.includes("already")) return "Esse e-mail já tem conta. Entre.";
  if (text.includes("password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (text.includes("invalid") && text.includes("email")) return "Digite um e-mail válido.";
  return "Não foi possível continuar. Tente de novo.";
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"entrar" | "criar">(
    search["modo"] === "criar" ? "criar" : "entrar",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState<"google" | "email" | "confirm" | null>(null);

  const afterLogin = useCallback(() => {
    return navigate({ to: "/app", search: nichoParam(search.nicho) });
  }, [navigate, search.nicho]);

  async function continueWithGoogle() {
    setPending("google");
    setError(null);
    setInfo(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: authRedirectUrl(window.location.origin, search.nicho) },
    });
    if (oauthError) {
      setPending(null);
      const text = oauthError.message.toLowerCase();
      setError(
        text.includes("provider") || text.includes("not enabled")
          ? "O Google ainda não está ligado. Use o e-mail por enquanto."
          : "Não foi possível continuar com o Google. Tente de novo.",
      );
    }
  }

  useEffect(() => {
    const callback = parseAuthCallback(window.location.href);
    let alive = true;

    const cleanAuthUrl = () => {
      const url = new URL(window.location.href);
      const nicho = url.searchParams.get("nicho");
      url.hash = "";
      url.search = "";
      if (nicho) url.searchParams.set("nicho", nicho);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    };

    void (async () => {
      if (callback.kind === "error") {
        cleanAuthUrl();
        if (alive) setError(callback.message);
        return;
      }

      let type: string | null = null;
      let sessionError: string | null = null;
      let hasSession = false;

      if (callback.kind === "session") {
        type = callback.type;
        const { data, error: sessionFailure } = await supabase.auth.setSession({
          access_token: callback.accessToken,
          refresh_token: callback.refreshToken,
        });
        hasSession = Boolean(data.session);
        sessionError = sessionFailure?.message ?? null;
      } else if (callback.kind === "code") {
        type = callback.type;
        const { data, error: exchangeFailure } = await supabase.auth.exchangeCodeForSession(
          callback.code,
        );
        hasSession = Boolean(data.session);
        sessionError = exchangeFailure?.message ?? null;
        if (!hasSession) {
          const existing = await supabase.auth.getSession();
          hasSession = Boolean(existing.data.session);
          if (hasSession) sessionError = null;
        }
      } else if (callback.kind === "otp") {
        type = callback.type;
        const { data, error: otpFailure } = await supabase.auth.verifyOtp({
          token_hash: callback.tokenHash,
          type: callback.type satisfies AuthOtpType,
        });
        hasSession = Boolean(data.session);
        sessionError = otpFailure?.message ?? null;
      } else {
        const { data } = await supabase.auth.getSession();
        hasSession = Boolean(data.session);
      }

      if (!alive) return;
      if (callback.kind !== "none") cleanAuthUrl();
      if (!hasSession) {
        if (sessionError) setError(authCallbackMessage(sessionError));
        return;
      }

      if (isEmailConfirmation(type)) {
        setConfirmed(true);
        setPending("confirm");
        await new Promise((resolve) => setTimeout(resolve, 900));
        if (!alive) return;
      }
      await afterLogin();
    })();

    return () => {
      alive = false;
    };
  }, [afterLogin]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending("email");
    setError(null);
    setInfo(null);
    const credentials = { email: email.trim(), password };
    if (mode === "entrar") {
      const { error: signError } = await supabase.auth.signInWithPassword(credentials);
      setPending(null);
      if (signError) {
        setError(authMessage(signError.message));
        return;
      }
      await afterLogin();
      return;
    }
    const { data, error: signError } = await supabase.auth.signUp({
      ...credentials,
      options: { emailRedirectTo: authRedirectUrl(window.location.origin, search.nicho) },
    });
    setPending(null);
    if (signError) {
      setError(authMessage(signError.message));
      return;
    }
    if (data.session) {
      await afterLogin();
      return;
    }
    setInfo("Enviamos um e-mail para confirmar sua conta.");
  }

  return (
    <div className="relative min-h-svh bg-bg text-fg">
      <Aurora />
      <header className="relative z-10 page-x pt-4">
        <Wordmark />
      </header>
      <main className="relative z-10 flex min-h-[calc(100svh-4.5rem)] items-center justify-center page-x py-10">
        <div className="auth-card w-full max-w-[400px] rounded-xl border border-hairline bg-surface-1 px-6 py-10 shadow-card md:px-8">
          <h1 className="type-h1 text-center">
            {confirmed ? "E-mail confirmado" : `Entrar no ${BRAND_NAME}`}
          </h1>
          <p className="mt-3 text-center text-base text-fg-secondary">
            {confirmed
              ? "Sua conta está pronta. Abrindo as ofertas…"
              : mode === "entrar"
                ? "A lista completa abre depois do login."
                : "Crie sua conta para ver todas as ofertas."}
          </p>
          <button
            type="button"
            className="google-btn mt-8 flex h-12 w-full items-center justify-center gap-3 rounded-full bg-[#F5F5F7] px-5 text-base font-medium text-[#0A0A0B] disabled:opacity-40"
            onClick={() => void continueWithGoogle()}
            disabled={pending !== null}
          >
            <GoogleMark />
            {pending === "google" ? "Aguarde…" : "Continuar com Google"}
          </button>
          <div className="mt-6 flex items-center gap-3 text-sm text-fg-muted">
            <span className="h-px flex-1 bg-hairline" />
            ou
            <span className="h-px flex-1 bg-hairline" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-full border border-hairline p-1">
            <button
              type="button"
              onClick={() => {
                setMode("entrar");
                setError(null);
                setInfo(null);
              }}
              className={
                mode === "entrar"
                  ? "h-11 rounded-full bg-surface-3 text-sm text-fg"
                  : "h-11 rounded-full text-sm text-fg-secondary"
              }
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("criar");
                setError(null);
                setInfo(null);
              }}
              className={
                mode === "criar"
                  ? "h-11 rounded-full bg-surface-3 text-sm text-fg"
                  : "h-11 rounded-full text-sm text-fg-secondary"
              }
            >
              Criar conta
            </button>
          </div>
          <form className="mt-6 flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)}>
            <label className="sr-only" htmlFor="auth-email">
              E-mail
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="E-mail"
              className="h-12 w-full rounded-full border border-hairline bg-bg px-4 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none"
            />
            <label className="sr-only" htmlFor="auth-password">
              Senha
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Senha"
              className="h-12 w-full rounded-full border border-hairline bg-bg px-4 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none"
            />
            {error && <p className="text-sm text-warning">{error}</p>}
            {info && <p className="text-sm text-fg-secondary">{info}</p>}
            <button type="submit" className={primaryClass} disabled={pending !== null}>
              {pending === "email"
                ? "Aguarde…"
                : mode === "entrar"
                  ? "Entrar"
                  : "Criar conta grátis"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
