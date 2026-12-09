import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Toaster } from "@/src/components/ui/sonner";

export function AuthPageShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-br from-sky-100 via-blue-50 to-transparent"
      />
      <Toaster position="top-center" />
      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="mb-6 flex items-center justify-center gap-3 text-slate-900"
          aria-label="S.O.S Cidade — página inicial"
        >
          <Image src="/logo.svg" alt="" width={44} height={44} priority />
          <span className="text-xl font-bold tracking-tight">S.O.S Cidade</span>
        </Link>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          {children}
        </section>
        <p className="mt-6 text-center text-sm text-slate-600">{footer}</p>
      </div>
    </div>
  );
}
