"use client";

import { FileSpreadsheet, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { importarPlanilhaLancamento, type ResultadoPlanilha } from "@/app/(app)/lancamentos/actions";
import { ddmm } from "@/lib/datas";
import { nomeEtapa } from "@/lib/lancamentos";

// Importa um lançamento inteiro de um .xlsx: lançamento, entregáveis (peça com esteira) e tarefas simples.
// Primeiro confere (nada é gravado), depois grava tudo de uma vez.
export function ImportarLancamento() {
  const [aberto, setAberto] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [res, setRes] = useState<ResultadoPlanilha | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  const [pendente, iniciar] = useTransition();

  function rodar(confirmar: boolean) {
    if (!arquivo) return;
    const fd = new FormData();
    fd.set("arquivo", arquivo);
    iniciar(async () => {
      const r = await importarPlanilhaLancamento(fd, confirmar);
      setRes(r);
      setConfirmado(confirmar && !!r.id);
    });
  }

  const p = res?.previa;
  const naoCabem = p?.cartoes.filter((c) => c.prazoPedido && c.prazoFinal && c.prazoFinal > c.prazoPedido) ?? [];

  return (
    <div className="w-full">
      <button type="button" className="btn" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
        <FileSpreadsheet size={15} /> Importar planilha de lançamento
      </button>
      {aberto && (
        <div className="panel mt-2 space-y-3 p-5">
          <p className="text-[13px] text-tx2">
            Envie o .xlsx com as abas <b className="font-medium text-tx">Lançamento</b>, <b className="font-medium text-tx">Entregáveis</b> e, se quiser, <b className="font-medium text-tx">Tarefas simples</b>.
            Primeiro você confere o que será criado; só depois grava. Se algo estiver errado, nada é criado.
          </p>
          <label className="btn btn-ghost cursor-pointer">
            {arquivo ? arquivo.name : "Escolher arquivo .xlsx"}
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => { setArquivo(e.target.files?.[0] ?? null); setRes(null); setConfirmado(false); }}
            />
          </label>

          {res?.erros && (
            <ul role="alert" className="space-y-1 rounded-lg bg-dangerbg px-3 py-2 text-[13px] text-danger">
              {res.erros.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          {res?.erro && <p role="alert" className="rounded-lg bg-dangerbg px-3 py-2 text-[13px] text-danger">{res.erro}</p>}

          {p && (
            <div className="space-y-3 text-[13px]">
              <p className="text-[14px]">
                <b className="font-medium">{p.lancamento.nome}</b> ({p.lancamento.codigo}) · {p.lancamento.cliente}
                <span className="text-tx2"> · etapas: {p.lancamento.etapas.map((e) => nomeEtapa(e).toLowerCase()).join(", ")}
                  {p.lancamento.abertura ? ` · carrinho ${ddmm(p.lancamento.abertura)}` : ""}{p.lancamento.fechamento ? ` a ${ddmm(p.lancamento.fechamento)}` : ""}</span>
              </p>

              <div>
                <p className="label mb-1.5">{p.cartoes.length} peças com esteira</p>
                <ul className="space-y-1.5">
                  {p.cartoes.map((c, i) => {
                    const estoura = !!(c.prazoPedido && c.prazoFinal && c.prazoFinal > c.prazoPedido);
                    return (
                      <li key={i} className="rounded-lg bg-panel2 px-3 py-2">
                        <p><span className="font-medium">{c.titulo}</span> <span className="text-tx2">· {c.peca} · {nomeEtapa(c.etapa).toLowerCase()}</span></p>
                        <p className="text-tx2">{c.quem}</p>
                        <p className={estoura ? "text-danger" : "text-tx2"}>
                          {c.prazoPedido ? `Pedido para ${ddmm(c.prazoPedido)}` : "Sem prazo final"}
                          {c.prazoFinal ? ` · esteira termina em ${ddmm(c.prazoFinal)}` : ""}
                          {estoura ? " (não cabe nos dias úteis que sobram)" : ""}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <p className="label mb-1.5">{p.tarefas.length} tarefas simples</p>
                <ul className="space-y-0.5 text-tx2">
                  {p.tarefas.map((t, i) => (
                    <li key={i}>{t.prazo ? ddmm(t.prazo) : "sem prazo"}{t.horario ? ` ${t.horario}` : ""} · {t.quem} · <span className="text-tx">{t.titulo}</span></li>
                  ))}
                </ul>
              </div>

              {p.ignoradas.length > 0 && (
                <div>
                  <p className="label mb-1.5">{p.ignoradas.length} tarefas que não entram</p>
                  <ul className="space-y-0.5 text-tx2">
                    {p.ignoradas.map((t, i) => <li key={i}><span className="text-tx">{t.titulo}</span>: {t.motivo}</li>)}
                  </ul>
                </div>
              )}

              <p className="text-tx2">Também nascem {p.checklist} itens de checklist do lançamento, pelas datas de abertura e fechamento.</p>
              {naoCabem.length > 0 && !confirmado && (
                <p role="alert" className="rounded-lg bg-goldbg px-3 py-2 text-gold">
                  {naoCabem.length} peça{naoCabem.length > 1 ? "s" : ""} não cabe{naoCabem.length > 1 ? "m" : ""} no prazo pedido. Se for importar assim, elas já nascem com a esteira terminando depois do prazo.
                </p>
              )}
            </div>
          )}

          {confirmado && res?.id && (
            <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-[13px] text-ok">
              Importado. <Link href={`/lancamentos/${res.id}`} className="underline">Abrir o lançamento</Link>
            </p>
          )}

          {!confirmado && (
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn" disabled={pendente || !arquivo} onClick={() => rodar(false)}>
                {pendente && <Loader2 size={15} className="animate-spin" />} Conferir
              </button>
              <button type="button" className="btn btn-primary" disabled={pendente || !arquivo || !p} onClick={() => rodar(true)}>
                {pendente && <Loader2 size={15} className="animate-spin" />} Importar de verdade
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
