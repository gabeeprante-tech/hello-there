import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/product/legal-page";
import { BRAND_NAME } from "@/config/brand";
import { FORUM_CITY, LEGAL_ID, LEGAL_NAME, SITE_DOMAIN, SUPPORT_EMAIL } from "@/config/legal";
import { requireLegalPages } from "@/lib/legal-pages";

export const Route = createFileRoute("/termos")({
  beforeLoad: requireLegalPages,
  head: () => ({
    meta: [
      { title: `Termos de Uso — ${BRAND_NAME}` },
      { name: "description", content: `Termos de Uso do ${BRAND_NAME}.` },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Termos de Uso">
      <LegalSection title="1. Quem oferece o serviço">
        <p>
          Estes Termos regem o uso do {BRAND_NAME}, disponível em {SITE_DOMAIN}, oferecido por{" "}
          {LEGAL_NAME}, inscrito sob {LEGAL_ID}. Ao criar uma conta, você concorda com estes Termos
          e com a Política de Privacidade.
        </p>
      </LegalSection>
      <LegalSection title="2. O que o serviço faz">
        <p>
          O {BRAND_NAME} analisa dados públicos da Biblioteca de Anúncios da Meta para ajudar a
          encontrar ofertas, páginas e sinais de escala. O serviço não é afiliado, patrocinado nem
          endossado pela Meta Platforms, Inc. Marcas citadas pertencem aos seus titulares.
        </p>
        <p>
          O {BRAND_NAME} mostra referências e dados de anúncios públicos. Ele não licencia
          criativos, textos, marcas nem páginas de terceiros.
        </p>
      </LegalSection>
      <LegalSection title="3. Conta e segurança">
        <p>
          Você precisa informar um e-mail válido e manter a senha em sigilo. A conta é pessoal.
          Avise pelo e-mail {SUPPORT_EMAIL} se suspeitar de uso indevido. Podemos pedir confirmação
          do e-mail antes de liberar o acesso.
        </p>
      </LegalSection>
      <LegalSection title="4. Tokens e cobrança por consumo">
        <p>
          O uso de buscas consome tokens. Cada busca reserva um teto e debita apenas o consumo real:
          base, páginas conferidas e ofertas validadas, conforme a tabela vigente no produto. O que
          não for usado volta automaticamente ao saldo.
        </p>
        <p>
          Planos mensais creditam tokens no ciclo contratado. Tokens de plano não usados não passam
          para o ciclo seguinte. Pacotes avulsos, quando disponíveis, seguem a regra descrita na
          Política de Reembolso. Preços e tetos podem mudar para novas compras; o saldo já creditado
          permanece utilizável.
        </p>
      </LegalSection>
      <LegalSection title="5. Uso aceitável">
        <p>Você concorda em não:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>copiar criativos, marcas, textos ou páginas de terceiros como se fossem seus;</li>
          <li>violar direitos autorais, de imagem ou de propriedade industrial;</li>
          <li>usar o serviço para fraude, spam, engenharia reversa abusiva ou sobrecarga;</li>
          <li>compartilhar a conta ou revender o acesso sem autorização.</li>
        </ul>
        <p>
          Os resultados servem como referência de pesquisa. Qualquer uso comercial de conteúdo de
          terceiros é responsabilidade sua e depende de autorização do titular.
        </p>
      </LegalSection>
      <LegalSection title="6. Sem garantia de resultado">
        <p>
          O {BRAND_NAME} não garante vendas, lucro, aprovação de anúncios nem disponibilidade
          contínua da Biblioteca de Anúncios. Os dados públicos podem mudar, sumir ou estar
          incompletos. A decisão de anunciar, comprar ou vender é sua.
        </p>
      </LegalSection>
      <LegalSection title="7. Limitação de responsabilidade">
        <p>
          Na medida permitida pelo Código de Defesa do Consumidor, o {BRAND_NAME} não responde por
          lucros cessantes, perda de chance ou danos indiretos decorrentes do uso das referências
          exibidas. Nada nestes Termos afasta direitos que a lei assegura ao consumidor.
        </p>
      </LegalSection>
      <LegalSection title="8. Suspensão">
        <p>
          Podemos suspender ou encerrar o acesso em caso de uso ilegal, fraude, risco à segurança ou
          violação destes Termos. Quando a lei exigir, avisaremos o motivo e o caminho para
          contestação.
        </p>
      </LegalSection>
      <LegalSection title="9. Alterações">
        <p>
          Podemos atualizar estes Termos. A versão vigente indica a data no topo da página. Mudanças
          relevantes serão comunicadas no site ou por e-mail. O uso depois da publicação vale como
          ciência, sem prejuízo de direitos já adquiridos.
        </p>
      </LegalSection>
      <LegalSection title="10. Lei aplicável e foro">
        <p>
          Aplica-se a lei brasileira. Fica eleito o foro de {FORUM_CITY}, sem prejuízo do foro do
          domicílio do consumidor, quando a lei assim garantir.
        </p>
      </LegalSection>
      <LegalSection title="11. Contato">
        <p>Dúvidas sobre estes Termos: {SUPPORT_EMAIL}.</p>
      </LegalSection>
    </LegalPage>
  );
}
