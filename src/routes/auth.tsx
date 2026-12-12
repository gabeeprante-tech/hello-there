import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Aurora, primaryClass, Wordmark } from "@/components/product/ui";
import { BRAND_NAME } from "@/config/brand";
import { supabase } from "@/integrations/supabase/client";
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
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive || !data.session) return;
      void navigate({ to: "/app", search: nichoParam(search.nicho) });
    });
    return () => {
      alive = false;
    };
  }, [navigate, search.nicho]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setInfo(null);
    const credentials = { email: email.trim(), password };
    if (mode === "entrar") {
      const { error: signError } = await supabase.auth.signInWithPassword(credentials);
      setPending(false);
      if (signError) {
        setError(authMessage(signError.message));
        return;
      }
      await navigate({ to: "/app", search: nichoParam(search.nicho) });
      return;
    }
    const { data, error: signError } = await supabase.auth.signUp(credentials);
    setPending(false);
    if (signError) {
      setError(authMessage(signError.message));
      return;
    }
    if (data.session) {
      await navigate({ to: "/app", search: nichoParam(search.nicho) });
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
        <div className="w-full max-w-[400px] rounded-xl border border-hairline bg-surface-1 px-6 py-10 shadow-card md:px-8">
          <h1 className="type-h1 text-center">Entrar no {BRAND_NAME}</h1>
          <p className="mt-3 text-center text-base text-fg-secondary">
            {mode === "entrar"
              ? "A lista completa abre depois do login."
              : "Crie sua conta para ver todas as ofertas."}
          </p>
          <div className="mt-8 grid grid-cols-2 gap-2 rounded-full border border-hairline p-1">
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
            <button type="submit" className={primaryClass} disabled={pending}>
              {pending ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Criar conta grátis"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
