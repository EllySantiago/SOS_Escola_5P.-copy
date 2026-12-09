"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Toaster } from "@/src/components/ui/sonner";
import { UserProfile, usersAPI } from "@/src/lib/api";
import { useAuthStore } from "@/src/store/useAuthStore";

function formatAcceptedAt(value: string | null) {
  if (!value) return "Não registrado";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Registrado"
    : `Aceito em ${date.toLocaleDateString("pt-BR")}`;
}

function ConsentStatus({
  title,
  acceptedAt,
  version,
}: {
  title: string;
  acceptedAt: string | null;
  version: string | null;
}) {
  const accepted = Boolean(acceptedAt);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
      {accepted ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
      ) : (
        <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="font-semibold text-slate-900">{title}</p>
        <p className="mt-1 text-sm text-slate-600">{formatAcceptedAt(acceptedAt)}</p>
        {accepted && version && (
          <p className="mt-1 text-xs text-slate-500">Versão {version}</p>
        )}
      </div>
    </div>
  );
}

export default function PerfilPage() {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);
  const sessionRole = useAuthStore((state) => state.user?.role);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    usersAPI.me().then((response) => {
      if (!active) return;
      if (response.success && response.data) {
        setProfile(response.data);
      } else {
        setLoadError(response.error || "Não foi possível carregar seu perfil.");
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async () => {
    if (confirmation !== "EXCLUIR" || deleting) return;

    setDeleting(true);
    const response = await usersAPI.deleteMe();
    if (response.success) {
      setUser(null);
      toast.success("Sua conta e seus dados foram excluídos.");
      router.replace("/login");
      router.refresh();
      return;
    }

    toast.error(response.error || "Não foi possível excluir sua conta.");
    setDeleting(false);
  };

  const homePath = (profile?.role ?? sessionRole) === "GESTOR"
    ? "/denuncias-recentes"
    : "/homepage-denunciante";

  return (
    <div className="min-h-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <Toaster position="top-center" />
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href={homePath}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#1669BB]"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Voltar ao painel
        </Link>

        <header className="mb-6">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#1669BB]">Conta e privacidade</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Meu Perfil</h1>
          <p className="mt-2 text-slate-600">
            Consulte seus dados de acesso e o registro de consentimento.
          </p>
        </header>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600" role="status">
            Carregando seus dados...
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800" role="alert">
            {loadError}
          </div>
        ) : profile ? (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1669BB]">
                  <UserRound size={22} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Dados da conta</h2>
                  <p className="text-sm text-slate-500">Informações associadas ao seu acesso.</p>
                </div>
              </div>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-slate-500">Nome completo</dt>
                  <dd className="mt-1 break-words font-semibold text-slate-900">{profile.name}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-sm font-medium text-slate-500">
                    <Mail size={15} aria-hidden="true" />
                    E-mail
                  </dt>
                  <dd className="mt-1 break-all font-semibold text-slate-900">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-slate-500">Perfil de acesso</dt>
                  <dd className="mt-1">
                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-[#1669BB]">
                      {profile.role === "GESTOR" ? "Gestor" : "Denunciante"}
                    </span>
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <ShieldCheck size={22} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Consentimentos</h2>
                  <p className="text-sm text-slate-500">Status e versão dos documentos aceitos.</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <ConsentStatus
                  title="Termos de Uso"
                  acceptedAt={profile.termsAcceptedAt}
                  version={profile.termsVersion}
                />
                <ConsentStatus
                  title="Política de Privacidade"
                  acceptedAt={profile.privacyAcceptedAt}
                  version={profile.privacyVersion}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
                  <LockKeyhole size={21} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Privacidade e Exclusão de Conta (LGPD)</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    A exclusão remove seus dados de acesso e desvincula suas denúncias da conta. Os registros das ocorrências são preservados sem sua identificação pessoal.
                  </p>
                  <Button
                    variant="destructive"
                    className="mt-5"
                    onClick={() => {
                      setConfirmation("");
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Excluir Minha Conta e Meus Dados
                  </Button>
                </div>
              </div>
            </section>
          </div>
        ) : null}
      </div>

      <Dialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!deleting) {
            setDeleteDialogOpen(open);
            if (!open) setConfirmation("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar exclusão da conta</DialogTitle>
            <DialogDescription>
              Esta ação é permanente. Seus dados de conta serão removidos e as denúncias vinculadas serão anonimizadas. Para confirmar, digite <strong>EXCLUIR</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label htmlFor="delete-account-confirmation" className="text-sm font-medium text-slate-700">
              Confirmação explícita
            </label>
            <Input
              id="delete-account-confirmation"
              autoComplete="off"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Digite EXCLUIR"
              disabled={deleting}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting || confirmation !== "EXCLUIR"}
              onClick={handleDelete}
            >
              <Trash2 size={16} aria-hidden="true" />
              {deleting ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
