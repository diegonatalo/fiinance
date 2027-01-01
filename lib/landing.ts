import { BRICK_SEGMENTS, RISK_PROFILES, type FiiType } from "@/types/fii";

/** Textos da landing (`/`). As seções ficam em `components/landing/`. */

export const HERO = {
  kicker: "Carteira de fundos imobiliários",
  title: "Sua carteira de FIIs em papel e tijolo.",
  subtitle:
    "Veja quanto você investiu, o peso de cada fundo e quanto a carteira deve render por mês. Dê uma nota a cada fundo e compare a carteira com a meta que as notas definem.",
  perks: ["Grátis, sem propaganda", "Salva na sua conta", "Celular e computador"],
};

export type Photo = { src: string; alt: string; width: number; height: number };

/** Fotos do Unsplash (licença do Unsplash: uso livre, crédito opcional). */
export const PHOTOS = {
  skyline: {
    src: "/landing/sp-skyline.webp",
    alt: "Prédios do centro de São Paulo ao entardecer",
    width: 1600,
    height: 1200,
  },
  brick: { src: "/landing/lajes.webp", alt: "Fachada de vidro de um prédio de escritórios", width: 900, height: 1350 },
  paper: { src: "/landing/papel.webp", alt: "Caderno aberto e canetas sobre uma mesa", width: 1000, height: 667 },
} satisfies Record<string, Photo>;

export const PHOTO_CREDITS = "Fotos de Draga Work, Fabian Kleiser e Kelly Sikkema no Unsplash.";

export type FundType = { type: FiiType; label: string; title: string; text: string; photo: Photo };

/** Os dois tipos de fundo, cada um com a sua régua. */
export const FUND_TYPES: FundType[] = [
  {
    type: "tijolo",
    label: "Tijolo",
    title: "Fundos donos de imóveis.",
    text: "Galpões, lajes corporativas, shoppings, renda urbana. Classifique cada um pelo segmento e veja como a carteira se divide.",
    photo: PHOTOS.brick,
  },
  {
    type: "papel",
    label: "Papel",
    title: "Fundos de títulos imobiliários.",
    text: `CRIs e outros títulos de crédito. Classifique cada um pelo perfil de risco: ${RISK_PROFILES.join(", ").replace(/, ([^,]*)$/, " ou $1")}.`,
    photo: PHOTOS.paper,
  },
];

export type Step = { title: string; text: string };

export const STEPS: Step[] = [
  {
    title: "Cadastre seus fundos",
    text: "Ticker, cotas, preço médio e último rendimento. Tijolo com o segmento, papel com o perfil de risco.",
  },
  {
    title: "Dê uma nota a cada um",
    text: "De 1 a 10. A nota define a meta do fundo na carteira: quanto maior, maior a fatia.",
  },
  {
    title: "Acompanhe a carteira",
    text: "O peso de cada fundo contra a meta, os proventos esperados e a diversificação por tipo, segmento e risco.",
  },
];

export type FeatureIcon = "target" | "coins" | "chart" | "calculator" | "device";

export type Feature = { icon: FeatureIcon; title: string; text: string };

/** Recursos, na ordem do bento: o primeiro é o card grande. */
export const FEATURES: Feature[] = [
  {
    icon: "target",
    title: "Meta pela nota",
    text: "Compare o peso de cada fundo com a meta que a nota define e veja na hora quem está acima ou abaixo dela.",
  },
  {
    icon: "coins",
    title: "Proventos esperados",
    text: "O último rendimento de cada fundo vezes as suas cotas.",
  },
  {
    icon: "chart",
    title: "Diversificação em donuts",
    text: "Tijolo por segmento e papel por risco. A fatia de cada tipo fica junto do total investido.",
  },
  {
    icon: "calculator",
    title: "Calculadoras",
    text: "Preço médio depois de uma compra e o número mágico: quantas cotas para o provento comprar uma cota nova.",
  },
  {
    icon: "device",
    title: "Instale como app",
    text: "No computador ou no celular, com tema claro ou escuro. A carteira é a mesma em todo lugar.",
  },
];

export type Screenshot = { light: string; dark: string; alt: string };

/** Prints gerados por `e2e/screenshots.spec.ts` (nunca à mão). */
export const SCREENSHOT: Screenshot = {
  light: "/landing/painel-claro.webp",
  dark: "/landing/painel-escuro.webp",
  alt: "Painel do FIInance com o total investido, os proventos esperados, a diversificação em donuts e o peso de cada fundo contra a meta.",
};

export type Faq = { question: string; answer: string };

export const FAQ: Faq[] = [
  { question: "É grátis?", answer: "É. Não tem plano pago nem propaganda; só pede uma conta com e-mail e senha." },
  {
    question: "Onde ficam os meus dados?",
    answer:
      "Na sua conta, num banco de dados (Neon), com o site hospedado na Vercel e os e-mails da conta entregues pelo Resend. Ninguém mais recebe seus dados, e você pode excluir a conta e tudo o que está nela quando quiser.",
  },
  {
    question: "Como vejo a carteira em outro aparelho?",
    answer: "É só entrar com a mesma conta. A carteira é a mesma no celular e no computador.",
  },
  {
    question: "É recomendação de investimento?",
    answer: "Não. O FIInance só organiza os seus números; as decisões são suas.",
  },
];

/** Tipos e segmentos que o app usa para classificar cada fundo (`types/fii.ts`). */
export const SEGMENTS: { type: FiiType; label: string }[] = [
  ...BRICK_SEGMENTS.filter((s) => s !== "outro").map((s) => ({
    type: "tijolo" as const,
    label: s.charAt(0).toUpperCase() + s.slice(1),
  })),
  ...RISK_PROFILES.map((r) => ({ type: "papel" as const, label: r })),
];
