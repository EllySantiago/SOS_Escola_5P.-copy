import { Row } from "@tanstack/react-table";
import { DenunciaRow } from "./gestor-data-table";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Badge } from "@/src/components/ui/badge";
import { ChevronLeft, ChevronRight, Eye, MapPin, Calendar, User, FileText, AlertCircle, ImageIcon } from "lucide-react";
import { useState } from "react";
import { parseImagens } from "@/src/lib/parse-imagens";

const situacaoStyle: Record<string, string> = {
  "em andamento": "text-orange-700 bg-orange-50 border-orange-300",
  "finalizada": "text-green-700 bg-green-50 border-green-300",
};

export function DescriptionCell({ row }: { row: Row<DenunciaRow> }) {
  const d = row.original;
  const sitStyle = situacaoStyle[d.situacao.toLowerCase()] || "text-gray-600 bg-gray-50 border-gray-300";
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const imagensList = parseImagens(d.imagens);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Eye className="h-4 w-4" />
          Ver
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">Detalhes da Denúncia</DialogTitle>
          <DialogDescription className="break-all">
            Protocolo: <span className="font-bold">{d.protocolo}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 py-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5" />
              Tipo
            </p>
            <p className="font-medium">{d.tipoDenuncia}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Data
            </p>
            <p className="font-medium">{d.dataOcorrencia}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              Denunciante
            </p>
            <p className="font-medium">{d.identificacao ? d.nomeDenunciante : "Anônimo"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Bairro
            </p>
            <p className="font-medium">{d.bairroOcorrencia}</p>
          </div>
          <div className="col-span-2 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              Situação
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge className={`px-3 py-1 text-sm font-medium border rounded-full ${sitStyle}`}>
                {d.situacao}
              </Badge>
              {d.prioritaria && (
                <Badge className="border border-red-300 bg-red-50 px-3 py-1 text-sm font-semibold text-red-700">
                  Prioritária
                </Badge>
              )}
            </div>
          </div>
          <div className="col-span-2 space-y-2 border-t pt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Descrição Completa
            </p>
            <p className="text-sm bg-muted p-4 rounded-lg leading-relaxed whitespace-pre-wrap break-all overflow-hidden max-h-48 overflow-y-auto">
              {d.descricaoOcorrencia}
            </p>
          </div>

          <div className="col-span-2 space-y-2 border-t pt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" />
              Fotos da Ocorrência
            </p>
            
            {imagensList.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {imagensList.map((src, i) => (
                  <button
                    key={`${src}-${i}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(i)}
                    aria-label={`Ampliar foto ${i + 1}`}
                    className="h-20 w-20 cursor-zoom-in overflow-hidden rounded-lg border border-stone-200 bg-stone-50 transition-colors hover:border-sky-400"
                  >
                    <img src={src} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-stone-400 italic">Nenhuma foto foi anexada a esta denúncia.</p>
            )}
          </div>
        </div>
      </DialogContent>
      <Dialog
        open={selectedImageIndex !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedImageIndex(null);
        }}
      >
        <DialogContent className="flex h-[90vh] max-h-[90vh] max-w-6xl flex-col border-0 bg-slate-950 p-4 text-white sm:p-6">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-white">Fotos da ocorrência</DialogTitle>
            <DialogDescription className="text-slate-300">
              {selectedImageIndex === null ? "" : `Foto ${selectedImageIndex + 1} de ${imagensList.length}`}
            </DialogDescription>
          </DialogHeader>
          {selectedImageIndex !== null && imagensList[selectedImageIndex] && (
            <div className="flex min-h-0 flex-1 items-center justify-center gap-3">
              {imagensList.length > 1 && (
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0 gap-1 px-3"
                  aria-label="Foto anterior"
                  onClick={() => setSelectedImageIndex((selectedImageIndex - 1 + imagensList.length) % imagensList.length)}
                >
                  <ChevronLeft />
                  <span>Anterior</span>
                </Button>
              )}
              <img
                src={imagensList[selectedImageIndex]}
                alt={`Foto ampliada ${selectedImageIndex + 1}`}
                className="max-h-full min-w-0 flex-1 object-contain"
              />
              {imagensList.length > 1 && (
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0 gap-1 px-3"
                  aria-label="Próxima foto"
                  onClick={() => setSelectedImageIndex((selectedImageIndex + 1) % imagensList.length)}
                >
                  <span>Próxima</span>
                  <ChevronRight />
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}