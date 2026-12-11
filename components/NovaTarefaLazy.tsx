"use client";

import { Loader2, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { opcoesNovaTarefa, type OpcoesNovaTarefa } from "@/app/(app)/hoje/actions";
import { NovaTarefa } from "@/components/NovaTarefa";
import type { Opcao } from "@/lib/tipos";

// Na tela Hoje o formulário começa fechado: as listas dele (clientes, áreas, modelos, responsáveis padrão) só são buscadas no primeiro clique.
export function NovaTarefaLazy({ admin, socia, meuId, pessoas }: { admin: boolean; socia: boolean; meuId: string; pessoas: Opcao[] }) {
  const [op, setOp] = useState<OpcoesNovaTarefa | null>(null);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  function abrir() {
    setErro("");
    iniciar(async () => {
      const r = await opcoesNovaTarefa();
      if (r.erro) setErro(r.erro);
      else setOp(r);
    });
  }

  if (op) {
    return (
      <NovaTarefa
        abertoInicial
        admin={admin}
        socia={socia}
        meuId={meuId}
        clientes={op.clientes ?? []}
        areas={op.areas ?? []}
        pessoas={pessoas}
        papeisCliente={op.papeisCliente ?? []}
        padroes={op.padroes ?? []}
        lancamentos={op.lancamentos ?? []}
        modelos={op.modelos ?? []}
      />
    );
  }
  return (
    <div>
      <button type="button" className="btn btn-primary" disabled={pendente} onClick={abrir}>
        {pendente ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Nova tarefa
      </button>
      {erro && <p role="alert" className="mt-2 text-sm text-danger">{erro}</p>}
    </div>
  );
}
