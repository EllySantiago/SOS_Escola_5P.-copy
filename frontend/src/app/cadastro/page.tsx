import Link from "next/link";
import { AuthPageShell } from "@/src/components/auth-page-shell";
import { RegisterForm } from "@/src/components/register-form";

export default function CadastroPage() {
  return (
    <AuthPageShell
      footer={
        <>
          Já possui uma conta?{" "}
          <Link href="/login" className="font-semibold text-[#1669BB] hover:underline">
            Faça login
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthPageShell>
  );
}
