import type { Metadata } from "next";
import { ForgotPasswordScreen } from "@/components/forgot-password-screen";

export const metadata: Metadata = {
  title: "Esqueci minha senha | FIInance",
  description: "Peça um link para escolher uma senha nova no FIInance.",
  alternates: { canonical: "/recuperar-senha" },
  robots: { index: false, follow: true },
};

export default function Page() {
  return <ForgotPasswordScreen />;
}
