import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/product/legal-page";
import { BRAND_NAME } from "@/config/brand";
import { LEGAL_ID, LEGAL_NAME, SITE_DOMAIN, SUPPORT_EMAIL } from "@/config/legal";
import { requireLegalPages } from "@/lib/legal-pages";

export const Route = createFileRoute("/privacidade")({
  beforeLoad: requireLegalPages,
  head: () => ({
    meta: [
      { title: `Política de Privacidade — ${BRAND_NAME}` },
      {
        name: "description",
        content: `Política de Privacidade do ${BRAND_NAME}, conforme a LGPD.`,
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage title="Política de Privacidade">
      <LegalSection title="1. Controlador">
        <p>
          O controlador dos dados pessoais tratados no {BRAND_NAME} ({SITE_DOMAIN}) é {LEGAL_NAME},{" "}
          {LEGAL_ID}. O canal do encarregado e de atendimento ao titular é {SUPPORT_EMAIL}.
        </p>
      </LegalSection>
      <LegalSection title="2. Dados que coletamos">
        <ul className="list-disc space-y-2 pl-5">
          <li>Cadastro e autenticação: e-mail, senha protegida e confirmação de e-mail.</li>
          <li>
            Buscas e ideias: o nicho ou a ideia digitada, o andamento da mineração e os resultados.
          </li>
          <li>Tokens: saldo, reservas, débitos, devoluções e histórico do razão.</li>
          <li>Logs técnicos: endereço IP, data, rota acessada, erros e eventos de segurança.</li>
          <li>
            Cookies e armazenamento local: sessão de login, preferências como som da mineração e a
            ideia pendente guardada no navegador até a busca começar.
          </li>
        </ul>
      </LegalSection>
      <LegalSection title="3. Para que usamos">
        <p>
          Usamos os dados para criar e proteger a conta, executar as buscas pedidas, medir o consumo
          de tokens, prestar suporte, prevenir abuso e cumprir obrigações legais.
        </p>
      </LegalSection>
      <LegalSection title="4. Bases legais">
        <p>
          Tratamos dados para executar o contrato de uso do serviço, cumprir obrigação legal,
          exercer direitos em processo e, quando necessário, por legítimo interesse em segurança e
          melhoria do produto, sempre com avaliação de impacto sobre o titular. O consentimento é
          usado quando a lei exigir, e pode ser revogado.
        </p>
      </LegalSection>
      <LegalSection title="5. Compartilhamento com operadores">
        <p>Podemos compartilhar dados com operadores que nos ajudam a prestar o serviço:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Supabase, nos Estados Unidos, para autenticação e banco de dados.</li>
          <li>Hostinger, em VPS no Brasil, para hospedar a aplicação.</li>
          <li>Google Gemini API, para processamento de IA das buscas e páginas analisadas.</li>
          <li>
            Um gateway de pagamento, quando a cobrança estiver ativa, apenas para processar a
            compra.
          </li>
        </ul>
        <p>
          Esses operadores tratam dados conforme contrato e instruções nossas. Não vendemos dados
          pessoais.
        </p>
      </LegalSection>
      <LegalSection title="6. Transferência internacional">
        <p>
          Parte do tratamento ocorre fora do Brasil, em especial autenticação, banco de dados e
          processamento de IA. Nesses casos, adotamos salvaguardas compatíveis com a LGPD, como
          cláusulas contratuais e escolha de fornecedores com medidas de segurança adequadas.
        </p>
      </LegalSection>
      <LegalSection title="7. Retenção">
        <p>
          Mantemos dados da conta enquanto ela existir e pelo prazo necessário para cumprir deveres
          legais, resolver disputas e prevenir fraude. Logs técnicos ficam pelo tempo necessário à
          segurança e à operação. Depois disso, os dados são eliminados ou anonimizados, salvo
          guarda obrigatória.
        </p>
      </LegalSection>
      <LegalSection title="8. Direitos do titular">
        <p>Nos termos do art. 18 da LGPD, você pode pedir:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>confirmação de tratamento e acesso aos dados;</li>
          <li>correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>
            anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em
            desconformidade;
          </li>
          <li>
            portabilidade, informação sobre compartilhamentos e revisão de decisões automatizadas,
            quando cabível;
          </li>
          <li>eliminação dos dados tratados com consentimento, e revogação desse consentimento.</li>
        </ul>
        <p>
          Para exercer esses direitos, escreva para {SUPPORT_EMAIL}. Podemos pedir informações para
          confirmar sua identidade.
        </p>
      </LegalSection>
      <LegalSection title="9. Segurança">
        <p>
          Adotamos medidas técnicas e administrativas razoáveis, como controle de acesso, conexão
          criptografada e restrição de chaves de serviço ao servidor. Nenhum sistema é isento de
          risco. Se houver incidente relevante, comunicaremos os titulares e a autoridade quando a
          lei exigir.
        </p>
      </LegalSection>
      <LegalSection title="10. Alterações">
        <p>
          Esta política pode ser atualizada. A data da versão vigente aparece no topo da página.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
