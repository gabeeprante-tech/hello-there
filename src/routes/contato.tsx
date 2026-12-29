import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/product/legal-page";
import { BRAND_NAME } from "@/config/brand";
import { LEGAL_NAME, SUPPORT_EMAIL } from "@/config/legal";
import { requireLegalPages } from "@/lib/legal-pages";

export const Route = createFileRoute("/contato")({
  beforeLoad: requireLegalPages,
  head: () => ({
    meta: [
      { title: `Contato — ${BRAND_NAME}` },
      { name: "description", content: `Canal de suporte do ${BRAND_NAME}.` },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <LegalPage title="Contato">
      <LegalSection title="Suporte">
        <p>
          O canal de suporte do {BRAND_NAME}, operado por {LEGAL_NAME}, é o e-mail {SUPPORT_EMAIL}.
          Use esse endereço para dúvidas da conta, tokens, privacidade, reembolso e pedidos do
          titular de dados.
        </p>
        <p>
          Respondemos em até 2 dias úteis. Pedidos de titular de dados seguem o prazo da LGPD, de
          até 15 dias, quando a lei assim determinar.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
