import { createClient } from "@supabase/supabase-js";

function readEnv(name: "url" | "key"): string | undefined {
  if (name === "url") {
    return (
      import.meta.env["VITE_SUPABASE_URL"] ||
      (typeof process !== "undefined" ? process.env["SUPABASE_URL"] : undefined)
    );
  }
  return (
    import.meta.env["VITE_SUPABASE_ANON_KEY"] ||
    (typeof process !== "undefined" ? process.env["SUPABASE_ANON_KEY"] : undefined)
  );
}

function createSupabaseClient() {
  const url = readEnv("url");
  const key = readEnv("key");
  if (!url || !key) {
    const missing = [
      ...(!url ? ["VITE_SUPABASE_URL"] : []),
      ...(!key ? ["VITE_SUPABASE_ANON_KEY"] : []),
    ];
    throw new Error(`Faltam variáveis do Supabase: ${missing.join(", ")}.`);
  }

  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

let client: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!client) client = createSupabaseClient();
    return Reflect.get(client, prop, receiver);
  },
});
