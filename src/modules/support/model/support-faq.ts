export type FaqTopic = "account" | "study";

export interface SupportFaqItem {
  /** Used by `/suporte?faq=<key>` to open and scroll to this question. */
  key: string;
  question: string;
  /** Optional intro line, "- " list lines, then an optional closing note. */
  answer: string;
  topic: FaqTopic;
  /** List lines are ordered steps (numbered) rather than loose points. */
  steps?: boolean;
}

export const FAQ_TOPIC_LABEL: Record<FaqTopic, string> = {
  account: "Conta e assinatura",
  study: "Usando o Cognix",
};

/**
 * Same questions as the app's support screen. The store-only ones (Google Play /
 * App Store existing subscription, restore purchase) become their web
 * subscription equivalents.
 */
export const SUPPORT_FAQ_ITEMS: readonly SupportFaqItem[] = [
  {
    key: "assinar_no_site",
    topic: "account",
    steps: true,
    question: "Como assinar pelo site?",
    answer:
      "Na página Assinatura:\n" +
      "- escolha o plano mensal ou o anual\n" +
      '- no mensal, marque "Usar cupom do primeiro mês" se ainda tiver direito\n' +
      "- toque em assinar e informe seu CPF\n" +
      "- conclua o pagamento com cartão no ambiente seguro da AbacatePay, colando o cupom COGNIX10 se for usar\n\n" +
      "Com o cupom, o primeiro mês sai por R$ 19,90 e depois R$ 29,90/mês. Ele vale uma vez por pessoa e é o mesmo desconto do primeiro mês oferecido no app.",
  },
  {
    key: "cancelar_no_site",
    topic: "account",
    steps: true,
    question: "Como cancelar a assinatura feita no site?",
    answer:
      "Na página Assinatura:\n" +
      '- toque em "Cancelar assinatura"\n' +
      "- confirme o cancelamento\n\n" +
      "As próximas cobranças param, e o acesso continua até o fim do período já pago.",
  },
  {
    key: "assinatura_pelo_app",
    topic: "account",
    question: "Assinei pelo app (Google Play/App Store), funciona no site?",
    answer:
      "Sim. O Premium fica vinculado à sua conta Cognix, não ao aparelho. Entre no site com a mesma conta usada no app e o acesso já aparece liberado.\n\n" +
      "Para gerenciar ou cancelar essa assinatura, use a loja onde ela foi feita: o Google Play ou, no iPhone, Ajustes > [seu nome] > Assinaturas.",
  },
  {
    key: "recuperar_acesso",
    topic: "account",
    steps: true,
    question: "Como recuperar o acesso à conta?",
    answer:
      "Se você perdeu o acesso:\n" +
      "- abra a tela de login\n" +
      '- toque em "Esqueci minha senha"\n' +
      "- informe o email usado no cadastro\n" +
      "- siga as instruções enviadas para redefinir sua senha\n\n" +
      "Se o email não chegar, confira spam, lixo eletrônico e se o endereço digitado está correto.",
  },
  {
    key: "trilha",
    topic: "study",
    question: "Como funciona a Trilha?",
    answer:
      "A Trilha organiza cada área do ENEM em blocos e unidades, do básico ao avançado:\n" +
      "- cada oval é uma rodada de 10 questões da unidade\n" +
      "- a unidade fica completa quando você responde todas as questões dela\n" +
      "- no fim de cada bloco há um checkpoint de 10 questões; acertando 7 ou mais, o próximo bloco é liberado\n" +
      '- toque em "Natureza ▾" no topo para trocar de área\n\n' +
      "Questões respondidas em outras partes do app também contam para a Trilha.",
  },
  {
    key: "metas_de_estudo",
    topic: "study",
    steps: true,
    question: "Onde ajusto minhas metas de estudo?",
    answer:
      'No Início, em "Plano da semana":\n' +
      '- toque em "Montar plano" (ou "Abrir plano", se já tiver um)\n' +
      "- escolha quantos dias por semana e quanto tempo por dia\n" +
      "- defina a meta de questões e o que pesa mais no seu progresso\n\n" +
      "Depois de salvar, o Início passa a mostrar quanto da meta da semana você já cumpriu.",
  },
  {
    key: "recomendacoes",
    topic: "study",
    question: "Como as recomendações são definidas?",
    answer:
      "As recomendações usam uma combinação de sinais do seu estudo:\n" +
      "- seu acerto por área e por assunto\n" +
      "- assuntos onde o acerto está mais baixo\n" +
      "- prioridades salvas no seu plano de estudo\n" +
      "- assuntos com pouca presença no seu histórico\n\n" +
      "A ideia é sugerir o próximo passo com mais impacto no momento, e não repetir os mesmos temas ao acaso.",
  },
  {
    key: "recomendacao_repetida",
    topic: "study",
    question: "Por que uma recomendação pode aparecer de novo?",
    answer:
      "Isso acontece quando aquele assunto continua importante para o seu momento:\n" +
      "- o acerto ainda está baixo\n" +
      "- ele segue como prioridade no seu plano\n" +
      "- ainda há poucas questões respondidas nele\n\n" +
      "As recomendações não são uma fila fixa. Elas são recalculadas conforme você estuda.",
  },
  {
    key: "sequencia",
    topic: "study",
    question: "Como a sequência de estudos funciona?",
    answer:
      "A sequência conta quantos dias seguidos você estudou:\n" +
      "- responder questões ou concluir simulados conta como estudo\n" +
      "- a contagem cresce a cada dia seguido com atividade\n" +
      "- um dia sem atividade interrompe a sequência\n\n" +
      'Ela aparece no Início, em "Sua semana", e no fogo do topo da Trilha.',
  },
];

export type AnswerBlock =
  | { kind: "text"; text: string; note: boolean }
  | { kind: "item"; text: string; index: number };

/** Splits an answer like the app: "- " lines are list items; text after the list is a muted note. */
export function parseAnswer(answer: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  let index = 0;
  let afterList = false;
  for (const line of answer.split("\n")) {
    if (line.trim() === "") continue;
    if (line.startsWith("- ")) {
      index += 1;
      blocks.push({ kind: "item", text: line.slice(2), index });
      afterList = true;
    } else {
      blocks.push({ kind: "text", text: line, note: afterList });
    }
  }
  return blocks;
}

/** Index of the FAQ named by `?faq=`, or null. */
export function faqIndexFromSearch(search: string): number | null {
  const key = new URLSearchParams(search).get("faq");
  if (!key) return null;
  const index = SUPPORT_FAQ_ITEMS.findIndex((item) => item.key === key);
  return index < 0 ? null : index;
}

export interface OpenSourceLicense {
  name: string;
  license: string;
}

/** Main open-source pieces the site ships (from package.json and the fonts in app/layout.tsx). */
export const OPEN_SOURCE_LICENSES: readonly OpenSourceLicense[] = [
  { name: "Next.js", license: "MIT" },
  { name: "React", license: "MIT" },
  { name: "Firebase JavaScript SDK", license: "Apache-2.0" },
  { name: "Tailwind CSS", license: "MIT" },
  { name: "Multiavatar", license: "Licença Multiavatar" },
  { name: "Archivo, Archivo Black, Atkinson Hyperlegible Next, Cinzel", license: "SIL Open Font License 1.1" },
];
