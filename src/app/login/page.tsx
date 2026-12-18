import type { Metadata } from "next";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to Salunkhe Stone Crusher ERP or complete initial organization and owner setup.",
};

export default function LoginPage() {
  return <LoginClient demo={process.env.DEMO_MODE === "true"} />;
}
