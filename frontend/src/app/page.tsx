import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  LockKeyhole,
  Search,
  ShieldCheck,
} from "lucide-react";

const categories = [
  { title: "Foco de dengue", icon: "mosquito icon.png" },
  { title: "Iluminação pública", icon: "poste-de-iluminacao icon.png" },
  { title: "Falta d'água", icon: "abastecimento-de-agua icon.png" },
  { title: "Alagamento", icon: "enchente icon.png" },
  { title: "Descarte irregular de lixo", icon: "saco-de-lixo icon.png" },
  { title: "Buraco na via", icon: "buraco na via icon.png" },
];

const steps = [
  {
    number: "01",
    title: "Relate o problema",
    description: "Escolha uma categoria, informe o bairro e conte o que aconteceu.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Acompanhe o protocolo",
    description: "Consulte sua denúncia e acompanhe as atualizações pela plataforma.",
    icon: Search,
  },
  {
    number: "03",
    title: "A Prefeitura atua",
    description: "A equipe responsável recebe o registro e acompanha o atendimento.",
    icon: CheckCircle2,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-full bg-white font-sans text-slate-900">
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="S.O.S Cidade — início">
            <Image
              src="/homepage-assets/icon recife.png"
              alt="Prefeitura do Recife"
              width={160}
              height={46}
              priority
              className="h-9 w-auto object-contain sm:h-11"
            />
            <span className="hidden h-9 border-l border-slate-200 sm:block" />
            <span className="text-base font-bold tracking-tight text-[#1669BB] sm:text-lg">
              S.O.S Cidade
            </span>
          </Link>
          <nav aria-label="Acesso à plataforma" className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-sm font-semibold text-[#1669BB] transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1669BB] sm:px-4"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="rounded-xl bg-[#1669BB] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1669BB] focus-visible:ring-offset-2 sm:px-5"
            >
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <div>
        <section className="overflow-hidden bg-gradient-to-br from-blue-50 via-white to-sky-50">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#1669BB] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#1669BB]" />
                Participação cidadã no Recife
              </p>
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Uma cidade melhor começa com a sua voz.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Registre problemas urbanos, envie informações e acompanhe o andamento da sua denúncia em um só lugar.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1669BB] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1669BB] focus-visible:ring-offset-2"
                >
                  Fazer uma denúncia
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-[#1669BB] hover:text-[#1669BB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1669BB] focus-visible:ring-offset-2"
                >
                  <ClipboardList size={18} aria-hidden="true" />
                  Acompanhar protocolo
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={17} className="text-[#1669BB]" aria-hidden="true" />
                  Seus dados tratados com cuidado
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-[#1669BB]" aria-hidden="true" />
                  Acompanhamento pelo protocolo
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl">
              <div className="absolute -left-5 -top-5 h-28 w-28 rounded-full bg-sky-200/60 blur-2xl" />
              <div className="absolute -bottom-5 -right-4 h-32 w-32 rounded-full bg-blue-200/70 blur-2xl" />
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-2xl shadow-blue-950/15 ring-1 ring-slate-900/5">
                <Image
                  src="/homepage-assets/Recife-1024x683.jpg"
                  alt="Vista da cidade do Recife"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/5 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
                  <p className="text-sm font-semibold text-blue-100">S.O.S Cidade</p>
                  <p className="mt-1 text-xl font-bold sm:text-2xl">
                    Cuidar do Recife é uma construção coletiva.
                  </p>
                </div>
              </div>
              <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl sm:-left-7 sm:p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1669BB]">
                  <Camera size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-slate-900">Relato simples</span>
                  <span className="block text-xs text-slate-500">Do seu bairro para a cidade</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto mb-9 max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#1669BB]">Simples e transparente</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Como funciona
            </h2>
            <p className="mt-3 text-slate-600">
              Três etapas para registrar uma ocorrência e acompanhar seu encaminhamento.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map(({ number, title, description, icon: Icon }) => (
              <article
                key={number}
                className="flex h-full min-h-56 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1669BB]">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold tracking-widest text-blue-300">{number}</span>
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#1669BB]">Serviços urbanos</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                O que você pode denunciar
              </h2>
              <p className="mt-3 text-slate-600">
                Selecione a categoria mais próxima do problema que encontrou.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <article
                  key={category.title}
                  className="flex min-h-24 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                >
                  <span className="relative h-12 w-12 shrink-0">
                    <Image
                      src={`/homepage-assets/${category.icon}`}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-contain"
                    />
                  </span>
                  <h3 className="text-sm font-bold leading-5 text-slate-800">{category.title}</h3>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-8 rounded-[2rem] bg-[#1669BB] p-6 text-white sm:p-10 lg:grid-cols-[1fr_auto] lg:p-12">
            <div className="max-w-3xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                <LockKeyhole size={24} aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
                Privacidade e respeito à sua identidade
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-50 sm:text-base">
                Denúncias anônimas não exibem seu nome para gestores. Elas permanecem vinculadas à sua conta para que você possa acompanhar o protocolo. Consulte a Política de Privacidade antes de enviar.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1669BB] transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1669BB] lg:self-center"
            >
              Acessar a plataforma
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="border-t border-slate-100">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
            <p className="text-center text-sm text-slate-500 sm:text-left">
              Participação cidadã para uma cidade mais acolhedora.
            </p>
            <Image
              src="/homepage-assets/Cesarschool_id48SvLdR4_0.png"
              alt="CESAR School"
              width={132}
              height={118}
              className="h-14 w-auto object-contain"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
