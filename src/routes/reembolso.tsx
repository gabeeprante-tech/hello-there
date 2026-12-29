import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/product/legal-page";
import { BRAND_NAME } from "@/config/brand";
import { SUPPORT_EMAIL } from "@/config/legal";
import { requireLegalPages } from "@/lib/legal-pages";

export const Route = createFileRoute("/reembolso")({
  beforeLoad: requireLegalPages,
  head: () => ({
    meta: [
      { title: `Política de Reembolso — ${BRAND_NAME}` },
      { name: "description", content: `Política de Reembolso e Cancelamento do ${BRAND_NAME}.` },
    ],
  }),
  component: RefundPage,
});

function RefundPage() {
  return (
    <LegalPage title="Política de Reembolso e Cancelamento">
      <LegalSection title="1. Direito de arrependimento">
        <p>
          Em compras online, o consumidor pode desistir em até 7 dias a contar da contratação ou do
          recebimento, conforme o art. 49 do Código de Defesa do Consumidor. Nesse prazo, os valores
          pagos são devolvidos, inclusive custos de contratação, na forma da lei.
        </p>
      </LegalSection>
      <LegalSection title="2. Como os tokens são debitados">
        <p>
          Uma busca reserva um teto de tokens e debita só o consumo real. O que não for usado volta
          automaticamente ao saldo quando a busca termina, é cancelada ou atinge o teto.
        </p>
      </LegalSection>
      <LegalSection title="3. Planos mensais">
        <p>
          Planos mensais creditam tokens no ciclo. Esses tokens não são acumulativos: o que não for
          usado até o fim do ciclo não passa para o mês seguinte. Você pode cancelar a qualquer
          momento, sem multa. O cancelamento vale até o fim do ciclo já pago, e o acesso e o saldo
          daquele ciclo permanecem até essa data.
        </p>
      </LegalSection>
      <LegalSection title="4. Pacotes avulsos">
        <p>
          Pacotes avulsos de tokens não expiram. O saldo permanece na conta até ser usado, salvo
          encerramento da conta por violação dos Termos ou pedido de exclusão.
        </p>
      </LegalSection>
      <LegalSection title="5. Reembolso de tokens não utilizados">
        <p>
          Dentro de 7 dias da compra, você pode pedir o reembolso dos tokens ainda não utilizados
          daquela compra. Tokens já consumidos em buscas concluídas não são reembolsados, porque o
          serviço correspondente já foi prestado. A devolução do valor segue o meio de pagamento
          usado na compra, quando a cobrança estiver ativa.
        </p>
      </LegalSection>
      <LegalSection title="6. Como pedir">
        <p>
          Envie o pedido para {SUPPORT_EMAIL} com o e-mail da conta, a data da compra e o que
          deseja: arrependimento, cancelamento do plano ou reembolso de tokens não usados.
          Respondemos no prazo informado na página de Contato. Esta política não limita direitos
          previstos no Código de Defesa do Consumidor.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
