import { LoginForm } from "@/src/components/login-form";
import { AuthPageShell } from "@/src/components/auth-page-shell";
import Link from "next/link";

export default function LoginPage() {
  return (
    <AuthPageShell
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="font-semibold text-[#1669BB] hover:underline">
            Cadastre-se
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthPageShell>
  );
}
