"use client";

import { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { CriarGestorModal } from "@/src/components/criar-gestor-modal";
import { DataTableSkeleton } from "@/src/components/data-table-skeleton";
import { GestoresDataTable } from "@/src/components/gestores-data-table";
import { Button } from "@/src/components/ui/button";
import { User, usersAPI } from "@/src/lib/api";

export default function GestoresPage() {
  const [data, setData] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchGestores = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await usersAPI.list("GESTOR");
      if (response.success && response.data) {
        setData(response.data);
      } else {
        setError(response.error || "Erro ao carregar gestores.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro desconhecido ao carregar gestores.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGestores();
  }, []);

  return (
    <div className="w-full space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">Gestores do Sistema</h1>
          <p className="text-sm text-slate-500 sm:text-base">
            Gerencie os usuários com permissão de acesso ao painel de gestão
          </p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="w-full shrink-0 cursor-pointer bg-sky-700 text-white hover:bg-sky-800 sm:w-auto"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Criar Usuário Gestor
        </Button>
      </div>

      {loading ? (
        <div className="w-full">
          <DataTableSkeleton columns={4} rows={6} />
        </div>
      ) : error ? (
        <div className="flex w-full items-center justify-center rounded-xl border border-red-200 bg-red-50 p-8">
          <div className="text-center">
            <p className="mb-4 text-red-700">Erro: {error}</p>
            <Button onClick={fetchGestores} variant="outline">
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : (
        <div className="w-full rounded-xl border border-stone-200 bg-white p-2 shadow-sm sm:p-4">
          <GestoresDataTable data={data} onRefresh={fetchGestores} />
        </div>
      )}

      <CriarGestorModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={fetchGestores}
      />
    </div>
  );
}
