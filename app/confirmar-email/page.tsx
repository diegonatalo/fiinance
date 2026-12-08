import type { Metadata } from "next";
import { ConfirmEmailScreen } from "@/components/confirm-email-screen";

export const metadata: Metadata = {
  title: "Confirmar e-mail | FIInance",
  description: "Confirmação do e-mail da sua conta do FIInance.",
  alternates: { canonical: "/confirmar-email" },
  robots: { index: false, follow: true },
};

export default function Page() {
  return <ConfirmEmailScreen />;
}
