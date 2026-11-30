"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

// Linha principal da conta sempre visível; os outros funis e os comentários abrem no clique
export function Acordeao({ cabecalho, rotulo, children }: { cabecalho: React.ReactNode; rotulo: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="border-t border-line first:border-t-0">
      {cabecalho}
      <div className="px-3 pb-2">
        <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} className="inline-flex items-center gap-1 text-xs text-tx2 hover:text-tx">
          <ChevronDown size={14} className={aberto ? "rotate-180" : ""} /> {aberto ? "Fechar" : rotulo}
        </button>
      </div>
      {aberto && <div className="bg-panel2/40 pb-2">{children}</div>}
    </div>
  );
}
