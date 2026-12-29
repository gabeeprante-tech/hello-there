import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { Aurora, primaryClass, Wordmark } from "@/components/product/ui";
import { SessionGate } from "@/components/product/session-gate";
import { BRAND_NAME } from "@/config/brand";
import { LEGAL_PAGES_ENABLED } from "@/config/legal";
import { supabase } from "@/integrations/supabase/client";
import {
  authCallbackMessage,
  authRedirectUrl,
  isEmailConfirmation,
  parseAuthCallback,
  type AuthOtpType,
} from "@/lib/auth-callback";
import { passwordLongEnough, passwordsMatch, recoveryRedirectUrl } from "@/lib/auth-form";
import {
  buscaSearchForIdea,
  normalizeIdea,
  readPendingIdea,
  savePendingIdea,
} from "@/lib/pending-idea";
import { nichoParam } from "@/lib/search";

type AuthSearch = { nicho?: string; modo?: "criar"; mode?: "recovery" };
type Screen =
  "boot" | "form" | "confirm-email" | "confirmed" | "forgot" | "forgot-sent" | "recovery";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const result: AuthSearch = {};
    const nicho = search["nicho"];
    if (typeof nicho === "string" && nicho.trim()) result.nicho = nicho.trim().slice(0, 80);
    if (search["modo"] === "criar") result.modo = "criar";
    if (search["mode"] === "recovery") result.mode = "recovery";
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

function authMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (text.includes("email not confirmed")) return "Confirme o e-mail antes de entrar.";
  if (text.includes("already")) return "Esse e-mail já tem conta. Entre.";
  if (text.includes("password")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (text.includes("invalid") && text.includes("email")) return "Digite um e-mail válido.";
  if (text.includes("rate") || text.includes("too many")) return "Espere um pouco e tente de novo.";
  return "Não foi possível continuar. Tente de novo.";
}

const fieldClass =
  "h-12 w-full rounded-lg border border-hairline bg-bg px-4 text-base text-fg placeholder:text-fg-muted focus:border-accent/60 focus:outline-none";

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [screen, setScreen] = useState<Screen>("boot");
  const pendingIdea =
    (search.modo === "criar" ? normalizeIdea(search.nicho) : null) ?? readPendingIdea();
  const [mode, setMode] = useState<"entrar" | "criar">(
    search["modo"] === "criar" || Boolean(pendingIdea) ? "criar" : "entrar",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const afterLogin = useCallback(() => {
    const idea =
      readPendingIdea() ?? (search.modo === "criar" ? normalizeIdea(search.nicho) : null);
    if (idea) {
      savePendingIdea(idea);
      return navigate({ to: "/app", search: buscaSearchForIdea(idea) });
    }
    return navigate({ to: "/app", search: nichoParam(search.nicho) });
  }, [navigate, search.modo, search.nicho]);

  useEffect(() => {
    if (search.modo === "criar" && search.nicho) savePendingIdea(search.nicho);
  }, [search.modo, search.nicho]);

  useEffect(() => {
    const callback = parseAuthCallback(window.location.href);
    const recoveryRequested =
      search.mode === "recovery" ||
      new URL(window.location.href).searchParams.get("mode") === "recovery";
    let alive = true;

    const cleanAuthUrl = (keepRecovery: boolean) => {
      const url = new URL(window.location.href);
      const nicho = url.searchParams.get("nicho");
      const modo = url.searchParams.get("modo");
      url.hash = "";
      url.search = "";
      if (nicho) url.searchParams.set("nicho", nicho);
      if (modo === "criar") url.searchParams.set("modo", "criar");
      if (keepRecovery) url.searchParams.set("mode", "recovery");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && alive) setScreen("recovery");
    });

    void (async () => {
      if (callback.kind === "error") {
        cleanAuthUrl(false);
        if (alive) {
          setError(callback.message);
          setScreen("form");
        }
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
      const recovery = recoveryRequested || type === "recovery";
      if (callback.kind !== "none") cleanAuthUrl(recovery);

      if (recovery) {
        if (!hasSession && sessionError) setError(authCallbackMessage(sessionError));
        setScreen("recovery");
        return;
      }

      if (!hasSession) {
        if (sessionError) setError(authCallbackMessage(sessionError));
        setScreen("form");
        return;
      }

      if (isEmailConfirmation(type)) {
        setScreen("confirmed");
        await new Promise((resolve) => setTimeout(resolve, 900));
        if (!alive) return;
      }
      await afterLogin();
    })();

    return () => {
      alive = false;
      authListener.subscription.unsubscribe();
    };
  }, [afterLogin, search.mode]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const tryRememberedLogin = useCallback(async () => {
    if (!email || !password) return false;
    const { error: signError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signError) return false;
    await afterLogin();
    return true;
  }, [afterLogin, email, password]);

  useEffect(() => {
    if (screen !== "confirm-email") return;
    let stopped = false;

    const attempt = () => {
      if (stopped || document.visibilityState !== "visible") return;
      void tryRememberedLogin();
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") attempt();
    };

    window.addEventListener("focus", attempt);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(attempt, 5000);
    return () => {
      stopped = true;
      window.removeEventListener("focus", attempt);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [screen, tryRememberedLogin]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === "criar") {
      if (!passwordLongEnough(password)) {
        setError("A senha precisa ter pelo menos 6 caracteres.");
        return;
      }
      if (!passwordsMatch(password, confirm)) {
        setError("As senhas não coincidem.");
        return;
      }
    }

    setPending(true);
    const credentials = { email: email.trim(), password };
    if (mode === "entrar") {
      const { error: signError } = await supabase.auth.signInWithPassword(credentials);
      setPending(false);
      if (signError) {
        setError(authMessage(signError.message));
        return;
      }
      await afterLogin();
      return;
    }

    const { data, error: signError } = await supabase.auth.signUp({
      ...credentials,
      options: {
        emailRedirectTo: authRedirectUrl(
          window.location.origin,
          readPendingIdea() ?? search.nicho,
          "criar",
        ),
      },
    });
    setPending(false);
    if (signError) {
      setError(authMessage(signError.message));
      return;
    }
    if (data.session) {
      await afterLogin();
      return;
    }
    setResendIn(60);
    setScreen("confirm-email");
  }

  async function onForgot(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: recoveryRedirectUrl(window.location.origin),
    });
    setPending(false);
    if (resetError) {
      setError(authMessage(resetError.message));
      return;
    }
    setScreen("forgot-sent");
  }

  async function onRecovery(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!passwordLongEnough(password)) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (!passwordsMatch(password, confirm)) {
      setError("As senhas não coincidem.");
      return;
    }
    setPending(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (updateError) {
      setError(authMessage(updateError.message));
      return;
    }
    await afterLogin();
  }

  async function onConfirmedClick() {
    setPending(true);
    setError(null);
    const ok = await tryRememberedLogin();
    setPending(false);
    if (!ok) setInfo("Ainda não confirmamos este e-mail. Abra o link e volte para esta aba.");
  }

  async function onResend() {
    if (resendIn > 0 || pending) return;
    setPending(true);
    setError(null);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: authRedirectUrl(
          window.location.origin,
          readPendingIdea() ?? search.nicho,
          "criar",
        ),
      },
    });
    setPending(false);
    if (resendError) {
      setError(authMessage(resendError.message));
      return;
    }
    setResendIn(60);
    setInfo("Enviamos o e-mail de novo.");
  }

  if (screen === "boot") return <SessionGate label="Abrindo o login…" />;

  const title =
    screen === "confirmed"
      ? "E-mail confirmado"
      : screen === "confirm-email"
        ? "Confira seu e-mail"
        : screen === "forgot" || screen === "forgot-sent"
          ? "Recuperar senha"
          : screen === "recovery"
            ? "Definir nova senha"
            : mode === "criar"
              ? `Criar conta no ${BRAND_NAME}`
              : `Entrar no ${BRAND_NAME}`;

  return (
    <div className="relative min-h-svh max-w-full overflow-x-clip bg-bg text-fg">
      <Aurora />
      <header className="relative z-10 page-x pt-4">
        <Wordmark />
      </header>
      <main className="relative z-10 flex min-h-[calc(100svh-4.5rem)] items-center justify-center page-x py-10">
        <div className="auth-card w-full max-w-[400px] rounded-xl border border-hairline bg-surface-1 px-6 py-10 shadow-card md:px-8">
          <h1 className="type-h1 text-center">{title}</h1>
          <p className="mt-3 text-center text-base text-fg-secondary">
            {screen === "confirmed"
              ? "Sua conta está pronta. Abrindo as ofertas…"
              : screen === "confirm-email"
                ? `Enviamos um link para ${email.trim()}.`
                : screen === "forgot"
                  ? "Enviaremos um link para você definir uma nova senha."
                  : screen === "forgot-sent"
                    ? "Se esse e-mail tiver conta, o link de recuperação já foi enviado."
                    : screen === "recovery"
                      ? "Escolha uma senha nova para entrar."
                      : pendingIdea
                        ? `Sua busca por “${pendingIdea}” fica salva — crie a conta e ganhe 100 tokens`
                        : mode === "entrar"
                          ? "A lista completa abre depois do login."
                          : "Crie sua conta para ver todas as ofertas."}
          </p>

          {screen === "form" && (
            <>
              <div
                className="mt-8 grid grid-cols-2 gap-2 rounded-lg border border-hairline p-1"
                role="tablist"
                aria-label="Entrar ou criar conta"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "entrar"}
                  onClick={() => {
                    setMode("entrar");
                    setError(null);
                    setInfo(null);
                    void navigate({
                      to: "/auth",
                      search: search.nicho ? { nicho: search.nicho } : {},
                      replace: true,
                    });
                  }}
                  className={
                    mode === "entrar"
                      ? "h-11 rounded-lg bg-surface-3 text-sm text-fg"
                      : "h-11 rounded-lg text-sm text-fg-secondary"
                  }
                >
                  Entrar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "criar"}
                  onClick={() => {
                    setMode("criar");
                    setError(null);
                    setInfo(null);
                    void navigate({
                      to: "/auth",
                      search: { ...(search.nicho ? { nicho: search.nicho } : {}), modo: "criar" },
                      replace: true,
                    });
                  }}
                  className={
                    mode === "criar"
                      ? "h-11 rounded-lg bg-surface-3 text-sm text-fg"
                      : "h-11 rounded-lg text-sm text-fg-secondary"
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
                  className={fieldClass}
                />
                <PasswordField
                  id="auth-password"
                  label="Senha"
                  value={password}
                  onChange={setPassword}
                  autoComplete={mode === "entrar" ? "current-password" : "new-password"}
                  visible={showPassword}
                  onToggle={() => setShowPassword((value) => !value)}
                />
                {mode === "criar" && (
                  <>
                    <PasswordField
                      id="auth-confirm"
                      label="Confirmar senha"
                      value={confirm}
                      onChange={setConfirm}
                      autoComplete="new-password"
                      visible={showPassword}
                      onToggle={() => setShowPassword((value) => !value)}
                    />
                    <p className="text-sm text-fg-muted">Mínimo de 6 caracteres</p>
                    {confirm.length > 0 && !passwordsMatch(password, confirm) && (
                      <p className="text-sm text-warning">As senhas não coincidem.</p>
                    )}
                  </>
                )}
                {mode === "entrar" && (
                  <button
                    type="button"
                    className="self-start text-sm text-fg-secondary hover:text-fg"
                    onClick={() => {
                      setScreen("forgot");
                      setError(null);
                      setInfo(null);
                    }}
                  >
                    Esqueci minha senha
                  </button>
                )}
                <Status error={error} info={info} />
                <button type="submit" className={primaryClass} disabled={pending}>
                  {pending ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Criar conta grátis"}
                </button>
                {mode === "criar" && LEGAL_PAGES_ENABLED && (
                  <p className="text-center text-sm text-fg-muted">
                    Ao criar sua conta você concorda com os{" "}
                    <Link
                      to="/termos"
                      className="text-fg-secondary underline-offset-2 hover:underline"
                    >
                      Termos de Uso
                    </Link>{" "}
                    e a{" "}
                    <Link
                      to="/privacidade"
                      className="text-fg-secondary underline-offset-2 hover:underline"
                    >
                      Política de Privacidade
                    </Link>
                  </p>
                )}
              </form>
            </>
          )}

          {screen === "confirm-email" && (
            <div className="mt-8 flex flex-col gap-3">
              <Status error={error} info={info} />
              <button
                type="button"
                className={primaryClass}
                disabled={pending}
                onClick={() => void onConfirmedClick()}
              >
                {pending ? "Aguarde…" : "Já confirmei"}
              </button>
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-hairline text-base text-fg disabled:opacity-40"
                disabled={pending || resendIn > 0}
                onClick={() => void onResend()}
              >
                {resendIn > 0 ? `Reenviar em ${resendIn}s` : "Reenviar e-mail"}
              </button>
              <button
                type="button"
                className="text-sm text-fg-secondary hover:text-fg"
                onClick={() => {
                  setScreen("form");
                  setMode("criar");
                  setPassword("");
                  setConfirm("");
                  setError(null);
                  setInfo(null);
                }}
              >
                Trocar e-mail
              </button>
            </div>
          )}

          {screen === "forgot" && (
            <form className="mt-8 flex flex-col gap-3" onSubmit={(event) => void onForgot(event)}>
              <label className="sr-only" htmlFor="forgot-email">
                E-mail
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="E-mail"
                className={fieldClass}
              />
              <Status error={error} info={info} />
              <button type="submit" className={primaryClass} disabled={pending}>
                {pending ? "Aguarde…" : "Enviar link"}
              </button>
              <button
                type="button"
                className="text-sm text-fg-secondary hover:text-fg"
                onClick={() => {
                  setScreen("form");
                  setError(null);
                }}
              >
                Voltar ao login
              </button>
            </form>
          )}

          {screen === "forgot-sent" && (
            <div className="mt-8">
              <Status error={null} info="Confira sua caixa de entrada." />
              <button
                type="button"
                className="mt-4 text-sm text-fg-secondary hover:text-fg"
                onClick={() => setScreen("form")}
              >
                Voltar ao login
              </button>
            </div>
          )}

          {screen === "recovery" && (
            <form className="mt-8 flex flex-col gap-3" onSubmit={(event) => void onRecovery(event)}>
              <PasswordField
                id="recovery-password"
                label="Nova senha"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                visible={showPassword}
                onToggle={() => setShowPassword((value) => !value)}
              />
              <PasswordField
                id="recovery-confirm"
                label="Confirmar senha"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
                visible={showPassword}
                onToggle={() => setShowPassword((value) => !value)}
              />
              <p className="text-sm text-fg-muted">Mínimo de 6 caracteres</p>
              {confirm.length > 0 && !passwordsMatch(password, confirm) && (
                <p className="text-sm text-warning">As senhas não coincidem.</p>
              )}
              <Status error={error} info={info} />
              <button type="submit" className={primaryClass} disabled={pending}>
                {pending ? "Aguarde…" : "Salvar senha"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

function Status({ error, info }: { error: string | null; info: string | null }) {
  if (!error && !info) return null;
  return (
    <p className={error ? "text-sm text-warning" : "text-sm text-fg-secondary"} aria-live="polite">
      {error ?? info}
    </p>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  visible,
  onToggle,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={visible ? "text" : "password"}
        required
        minLength={6}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        className={`${fieldClass} pr-24`}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-1 top-1 grid h-10 min-w-10 place-items-center rounded-lg px-2 text-sm text-fg-secondary hover:text-fg"
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
      >
        {visible ? "Ocultar" : "Mostrar"}
      </button>
    </div>
  );
}
