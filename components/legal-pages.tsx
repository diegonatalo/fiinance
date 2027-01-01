import Link from "next/link";
import { LandingHeader } from "@/components/landing/landing-header";
import { LegalPage } from "@/components/legal-page";
import { SiteFooter } from "@/components/site-footer";
import { PRIVACY_EMAIL, SOURCE_URL } from "@/lib/site";

/** Data da última mudança em cada texto (`AAAA-MM-DD`). */
const PRIVACY_UPDATED_AT = "2027-01-01";
const TERMS_UPDATED_AT = "2026-12-03";

const linkClass = "font-medium text-paper-strong underline underline-offset-2";

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-full flex-col bg-bg text-fg">
    <LandingHeader sections={false} />
    {children}
    <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl="https://diegonatalo.dev" />
  </div>
);

const Contact = () => (
  <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>
    {PRIVACY_EMAIL}
  </a>
);

/** Um dado da política: o que é, para quê, a base legal (LGPD, art. 7º) e por quanto tempo fica. */
const DataItem = ({ name, purpose, basis, keep }: { name: string; purpose: string; basis: string; keep: string }) => (
  <li>
    <strong>{name}:</strong> {purpose} Base legal: {basis}. <strong>Por quanto tempo:</strong> {keep}
  </li>
);

export const PrivacyPage = () => (
  <Shell>
    <LegalPage
      title="Privacidade"
      summary="O FIInance guarda a sua carteira na sua conta, num banco de dados, para você ver os mesmos números em qualquer aparelho. Aqui está o que fica guardado, para quê, por quanto tempo e como apagar. Nada é vendido nem usado para propaganda."
      updatedAt={PRIVACY_UPDATED_AT}
      sections={[
        {
          id: "responsavel",
          title: "Quem é o responsável",
          content: (
            <p>
              O FIInance é mantido por Diego Natalo, como projeto pessoal, que é o responsável pelos seus dados
              (controlador, na LGPD). O contato está no fim desta página.
            </p>
          ),
        },
        {
          id: "o-que-fica-guardado",
          title: "O que fica guardado e por quanto tempo",
          content: (
            <>
              <ul className="list-disc space-y-2 pl-5">
                <DataItem
                  name="Nome, e-mail e senha da conta"
                  purpose="para você entrar e ver a sua carteira. A senha é guardada só como hash (não dá para lê-la de volta)."
                  basis="execução de contrato"
                  keep="até você excluir a conta."
                />
                <DataItem
                  name="Sessões abertas, com o IP e o navegador de cada uma"
                  purpose="para manter você conectado."
                  basis="legítimo interesse (segurança)"
                  keep="até você sair ou até 30 dias sem uso. A sessão vencida sai na limpeza automática, explicada abaixo."
                />
                <DataItem
                  name="Contagem de tentativas por IP (login, cadastro e e-mails) e de gravações da conta"
                  purpose="para limitar tentativas e gravações em excesso. A contagem por IP não fica ligada à conta."
                  basis="legítimo interesse (segurança)"
                  keep="1 dia depois da última tentativa, e então sai na limpeza automática. A de gravações sai também com a conta."
                />
                <DataItem
                  name="Contagem de e-mails enviados para cada endereço"
                  purpose="para ninguém encher a sua caixa de entrada. No lugar do e-mail fica um código calculado a partir dele (hash), que não mostra o endereço."
                  basis="legítimo interesse (segurança)"
                  keep="1 dia depois do envio, e então sai na limpeza automática, ou na hora, se você excluir a conta."
                />
                <DataItem
                  name="Links para confirmar o e-mail e para trocar a senha"
                  purpose="para confirmar que o e-mail é seu."
                  basis="execução de contrato"
                  keep="vencem em 24 horas (confirmação) ou 1 hora (senha) e saem na limpeza automática depois disso, ou na hora, se você excluir a conta."
                />
                <DataItem
                  name="Cadastro que nunca confirmou o e-mail"
                  purpose="para você poder confirmar depois."
                  basis="execução de contrato"
                  keep="7 dias, e então sai na limpeza automática."
                />
                <DataItem
                  name="A carteira: os fundos que você cadastra (ticker, tipo, segmento ou perfil de risco, cotas, preço médio, último rendimento e a nota que você dá a cada um)"
                  purpose="para mostrar e calcular a sua carteira."
                  basis="execução de contrato"
                  keep="até você apagar o fundo ou excluir a conta."
                />
              </ul>
              <p>
                <strong>Limpeza automática:</strong> roda quando alguém entra no FIInance, seja quem for, no máximo uma
                vez por hora. O que passou do prazo é apagado nela: em geral, no primeiro login de qualquer pessoa depois
                do prazo, e não no minuto em que ele termina.
              </p>
              <p>Não pedimos CPF, dados da corretora nem dados sensíveis (saúde, religião, opinião política etc.).</p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies e o que fica no navegador",
          content: (
            <>
              <p>
                Usamos só o cookie necessário para entrar. Não usamos cookies de propaganda, de rastreamento nem de
                estatística de visitas.
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <code>better-auth.session_token</code>, que em endereços https, como o do site publicado, aparece
                  com um prefixo: <code>__Secure-better-auth.session_token</code>. Mantém você conectado. Dura até você
                  sair ou até 30 dias sem uso. Os scripts da página não o leem, e ele só vai para este site.
                </li>
                <li>
                  <code>fiinance:theme:v1</code>, no armazenamento do navegador: a sua escolha de tema claro ou escuro.
                  Fica até você escolher &quot;Sistema&quot; ou limpar o navegador.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "terceiros",
          title: "Quem mais recebe dados",
          content: (
            <>
              <p>
                <strong>Vercel</strong> (Vercel Inc., Estados Unidos): a hospedagem do site e do servidor. O servidor
                que lê e grava roda em <strong>São Paulo</strong>. A Vercel registra dados técnicos de cada acesso (IP,
                navegador e a página pedida) para entregar o site e evitar abusos. Esses registros incluem o endereço
                dos links dos e-mails: o link de confirmação leva o seu e-mail e o id da conta, codificados no
                próprio link.
              </p>
              <p>
                <strong>Neon</strong> (Neon Inc., Estados Unidos): o banco de dados onde ficam a conta e a carteira,
                guardado na região de <strong>São Paulo</strong>. O Neon mantém por pouco tempo um histórico para
                recuperar o banco em caso de falha.
              </p>
              <p>
                <strong>Resend</strong> (Estados Unidos): entrega os e-mails da conta, o link para confirmar o e-mail e
                o link para trocar a senha. Ele recebe só o seu <strong>e-mail</strong> e o conteúdo dessas
                mensagens. O FIInance não manda propaganda nem newsletter.
              </p>
              <p>
                As três empresas ficam nos <strong>Estados Unidos</strong> e podem tratar dados lá, por exemplo em
                suporte, manutenção e registros técnicos (transferência internacional, LGPD, art. 33).
              </p>
              <p>Ninguém mais recebe seus dados. Não usamos estatísticas de visita nem propaganda.</p>
            </>
          ),
        },
        {
          id: "seus-direitos",
          title: "Seus direitos",
          content: (
            <>
              <p>
                Pela LGPD (art. 18), você pode confirmar que tratamos seus dados, ver, corrigir, levar ou apagar esses
                dados. Pelo próprio app, em <strong>Conta</strong>:
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>ver</strong>: a conta e toda a carteira aparecem no app;
                </li>
                <li>
                  <strong>corrigir o nome</strong>: em &quot;Seu nome&quot;;
                </li>
                <li>
                  <strong>levar</strong>: &quot;Baixar meus dados&quot; gera um arquivo JSON com a conta e a carteira;
                </li>
                <li>
                  <strong>apagar</strong>: &quot;Excluir conta&quot; (veja abaixo).
                </li>
              </ul>
              <p>
                Para o que o app não faz sozinho, como trocar o e-mail da conta, escreva para <Contact />. Respondemos em
                até 15 dias.
              </p>
            </>
          ),
        },
        {
          id: "como-apagar",
          title: "Como apagar",
          content: (
            <p>
              Em <strong>Conta → Excluir conta</strong>, com a sua senha. A conta, as sessões, os links de troca de
              senha, toda a carteira, o contador de gravações e o de e-mails enviados para você são apagados do banco na
              hora e não podem ser recuperados. O contador de tentativas por IP não fica ligado à conta e sai na limpeza
              automática, depois de 1 dia. O histórico
              de recuperação do Neon e o registro de envio do Resend somem sozinhos, no prazo de cada serviço.
            </p>
          ),
        },
        {
          id: "mudancas",
          title: "Mudanças",
          content: <p>Quando esta página mudar, a data no topo muda junto.</p>,
        },
        {
          id: "contato",
          title: "Contato",
          content: (
            <p>
              Dúvidas ou pedidos sobre os seus dados: <Contact />.
            </p>
          ),
        },
      ]}
    />
  </Shell>
);

export const TermsPage = () => (
  <Shell>
    <LegalPage
      title="Termos de uso"
      summary="As regras para usar o FIInance. Ao usar o app, você concorda com elas."
      updatedAt={TERMS_UPDATED_AT}
      sections={[
        {
          id: "o-que-e",
          title: "O que é o FIInance",
          content: (
            <p>
              Um painel gratuito para acompanhar uma carteira de fundos imobiliários, mantido por Diego Natalo como
              projeto pessoal. O código é aberto, no{" "}
              <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                GitHub
              </a>
              .
            </p>
          ),
        },
        {
          id: "nao-e-recomendacao",
          title: "Não é recomendação de investimento",
          content: (
            <p>
              O FIInance só organiza e calcula os números que você informa. Nada nele é recomendação de compra ou
              venda, e as decisões de investimento são suas. Confira os números na sua corretora antes de decidir.
            </p>
          ),
        },
        {
          id: "seus-dados",
          title: "Seus dados",
          content: (
            <p>
              A carteira fica na sua conta, e você é responsável por manter a sua senha em segredo. Você pode excluir a
              conta e todos os dados quando quiser, em Conta. Detalhes em{" "}
              <Link href="/privacidade" className={linkClass}>
                Privacidade
              </Link>
              .
            </p>
          ),
        },
        {
          id: "disponibilidade",
          title: "Disponibilidade",
          content: (
            <p>
              O FIInance é oferecido &quot;como está&quot;, sem garantia de que vai funcionar sempre ou sem erros. Ele
              pode mudar ou sair do ar.
            </p>
          ),
        },
        {
          id: "contato",
          title: "Contato",
          content: (
            <p>
              <Contact />
            </p>
          ),
        },
      ]}
    />
  </Shell>
);
