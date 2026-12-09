import { Row, Table } from "@tanstack/react-table";
import { Button } from "@/src/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { AlertTriangle, Edit } from "lucide-react";
import { ConfirmationModal } from "./confimation-form-dialog";
import { type DenunciaRow } from "./gestor-data-table";
import { useState } from "react";
import { denunciasAPI } from "@/src/lib/api";
import { useDenunciasStore } from "@/src/store/useDenunciasStore";
import { toast } from "sonner";

type DenunciaChanges = Partial<Pick<DenunciaRow, "situacao" | "prioritaria">>;
type TableMeta = { updateRow?: (protocolo: string, changes: DenunciaChanges) => void };

export const EditStatusCell = ({ row, table }: { row: Row<DenunciaRow>; table?: Table<DenunciaRow> }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);

  const handleSelectNovaSituacao = (novaSituacao: string) => {
    if (novaSituacao.toLowerCase() === row.original.situacao.toLowerCase()) return;

    setPendingStatus(novaSituacao);
    setIsModalOpen(true);
  };

  const handleConfirmUpdate = async () => {
    setIsUpdating(true);

    try {
      const denuncias = useDenunciasStore.getState().denuncias;
      const denuncia = denuncias.find(d => d.protocolo === row.original.protocolo);
      const denunciaId = row.original.id ?? denuncia?.id;

      if (!denunciaId) {
        toast.error("Não foi possível identificar a denúncia para atualizar.");
        return;
      }

      const response = await denunciasAPI.update(denunciaId, { situacao: pendingStatus });
      if (!response.success) {
        toast.error(response.error || "Não foi possível atualizar o status no momento. Tente novamente.");
        return;
      }

      const changes: DenunciaChanges = { situacao: pendingStatus };
      const tableMeta = table?.options.meta as TableMeta | undefined;
      tableMeta?.updateRow?.(row.original.protocolo, changes);
      useDenunciasStore.getState().updateDenunciaLocalmente(row.original.protocolo, changes);
      toast.success(`Status atualizado para "${pendingStatus}"`);

    } catch {
      toast.error("Houve um problema ao salvar as alterações.");
    } finally {
      setIsUpdating(false);
      setIsModalOpen(false);
    }
  };

  const handleTogglePriority = async () => {
    if (isUpdating) return;
    const newPriority = !Boolean(row.original.prioritaria);
    const denuncia = useDenunciasStore.getState().denuncias
      .find((item) => item.protocolo === row.original.protocolo);
    const denunciaId = row.original.id ?? denuncia?.id;

    if (!denunciaId) {
      toast.error("Não foi possível identificar a denúncia para atualizar.");
      return;
    }

    setIsUpdating(true);
    try {
      const response = await denunciasAPI.update(denunciaId, { prioritaria: newPriority });
      if (!response.success) {
        toast.error(response.error || "Não foi possível atualizar a prioridade.");
        return;
      }

      const changes: DenunciaChanges = { prioritaria: newPriority };
      const tableMeta = table?.options.meta as TableMeta | undefined;
      tableMeta?.updateRow?.(row.original.protocolo, changes);
      useDenunciasStore.getState().updateDenunciaLocalmente(row.original.protocolo, changes);
      toast.success(newPriority ? "Denúncia marcada como prioritária." : "Prioridade removida.");
    } catch {
      toast.error("Houve um problema ao salvar a prioridade.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 cursor-pointer">
            <Edit className="w-3 h-3 mr-2" />
            Editar
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleTogglePriority} disabled={isUpdating}>
            <AlertTriangle className={`mr-2 h-4 w-4 ${row.original.prioritaria ? "text-red-600" : "text-amber-600"}`} />
            {row.original.prioritaria ? "Remover prioridade" : "Marcar como prioritária"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSelectNovaSituacao("Em andamento")}
            disabled={row.original.situacao.toLowerCase() === "em andamento"}
          >
            Em andamento
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSelectNovaSituacao("Finalizada")}
            disabled={row.original.situacao.toLowerCase() === "finalizada"}
          >
            Finalizada
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={() => !isUpdating && setIsModalOpen(false)}
        onConfirm={handleConfirmUpdate}
        title="Atualizar Situação"
        description={`Tem certeza que deseja alterar o status da denúncia (Protocolo: ${row.original.protocolo}) para "${pendingStatus.toUpperCase()}"?`}
        isPending={isUpdating}
      />
    </>
  );
};