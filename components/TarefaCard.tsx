"use client";

import { Etiquetas } from "@/components/Etiqueta";
import { Check, ChevronDown, ExternalLink, Loader2, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { adicionarLink, avancarEtapa, concluirTarefa, definirResponsaveis, devolverEtapa, transferirTarefa, mudarPrazo, mudarPrazoEtapa, mudarTitulo, removerLink, salvarDescricao } from "@/app/(app)/hoje/actions";
import { Comentarios } from "@/components/Comentarios";
import { Esteira } from "@/components/Esteira";
import { AcoesTarefa } from "@/components/AcoesTarefa";
import { LinksCampo } from "@/components/LinksCampo";
import { descreverPrazo, type TomPrazo } from "@/lib/datas";
import { rotuloLink } from "@/lib/links";
import type { Opcao, TarefaLink, TarefaView } from "@/lib/tipos";
import { TituloTarefa } from "@/components/TituloTarefa";

const cores: Record<TomPrazo, string> = {
  atrasada: "bg-dangerbg text-danger",
  hoje: "bg-goldbg text-gold",
  breve: "bg-infobg text-info",
  neutro: "bg-panel2 text-tx2",
};
const trilho: Record<TomPrazo, string> = {
  atrasada: "bg-[var(--danger)]",
  hoje: "bg-[var(--gold)]",
  breve: "bg-[var(--info)]",
  neutro: "bg-[var(--line-strong)]",
};

export function TarefaCard({ t, hoje, links = [], admin = false, pessoas = [], abrirDetalhes = false, donoId, fecharHref }: { t: TarefaView; hoje: string; links?: TarefaLink[]; admin?: boolean; pessoas?: Opcao[]; abrirDetalhes?: boolean; donoId?: string; fecharHref?: string }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [feito, setFeito] = useState(false);
  const [devolvendo, setDevolvendo] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  const [detalhes, setDetalhes] = useState(abrirDetalhes);
  const [desc, setDesc] = useState(t.notas ?? "");
  const [salvo, setSalvo] = useState(true);
  const [novoPrazo, setNovoPrazo] = useState(t.prazo ?? "");
  const [dataEtapa, setDataEtapa] = useState(t.prazo_vez ?? t.prazo ?? "");
  const [novaHora, setNovaHora] = useState((t.horario ?? "").slice(0, 5));
  const [novoTitulo, setNovoTitulo] = useState(t.titulo);
  const [coIds, setCoIds] = useState<string[]>(t.co_responsavel_ids ?? []);
  const [coSalvo, setCoSalvo] = useState(true);
  const [paraId, setParaId] = useState("");
  const [manter, setManter] = useState(false);
  const prazo = descreverPrazo(t.prazo_vez ?? t.prazo, hoje);
  const esteira = t.etapa_atual !== null;

  function rodar(fn: () => Promise<{ erro?: string }>) {
    setErro("");
    iniciar(async () => {
      const r = await fn();
      if (r.erro) setErro(r.erro);
      else {
        setDevolvendo(false);
        setMotivo("");
      }
    });
  }

  // Concluir: o cartão some na hora (volta se der erro). Dentro da gaveta, fecha a gaveta quando o banco confirma.
  function concluir() {
    setErro("");
    if (!fecharHref) setFeito(true);
    iniciar(async () => {
      const r = await (esteira ? avancarEtapa(t.id) : concluirTarefa(t.id));
      if (r.erro) { setFeito(false); setErro(r.erro); return; }
      if (fecharHref) router.replace(fecharHref, { scroll: false });
    });
  }

  // Etapa que avança: o cartão some na hora; se a próxima etapa também é sua, ele volta com o estado novo quando a tela atualiza.
  useEffect(() => { setFeito(false); }, [t.etapa_atual, t.status]);

  if (feito) return null;

  return (
    <article className="panel relative overflow-hidden pl-5 pr-4 py-3.5">
      <span className={`absolute inset-y-0 left-0 w-1 ${trilho[prazo.tom]}`} aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="text-[15px] font-medium leading-snug"><TituloTarefa titulo={t.titulo} /></h3>
          {t.lancamentos && t.lancamentos.length > 0 && <p className="mt-1 flex flex-wrap gap-1"><Etiquetas itens={t.lancamentos} /></p>}
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-tx2">
            {t.cliente ? <span>{t.cliente}</span> : <span className="text-tx3">Interna</span>}
            {t.area && <span className="mono text-tx3">· {t.area}</span>}
            {donoId && t.responsavel_id && t.responsavel_id !== donoId && t.responsavel && <span className="chip bg-infobg text-info" title="Você participa; quem responde é outra pessoa">Responsável: {t.responsavel.split(" ")[0]}</span>}
            {t.co_responsaveis && <span className="chip bg-panel2 text-tx2" title="Também é responsável">com {t.co_responsaveis}</span>}
            {esteira && (
              <>
                <span className="text-tx3">·</span>
                <span className="chip bg-infobg text-info">{t.estado_atual}</span>
                {t.proxima_acao && <span>Sua ação: <b className="font-medium text-tx">{t.proxima_acao}</b></span>}
              </>
            )}
          </p>
          {esteira && (t.etapas_total ?? 0) > 1 && (
            <p className="mt-2 flex items-center gap-2 text-xs text-tx2">
              <Esteira atual={t.etapa_atual ?? 1} total={t.etapas_total ?? 1} nome={t.proxima_acao} />
              <span>Etapa {t.etapa_atual} de {t.etapas_total}</span>
            </p>
          )}
        </div>
        <span className={`chip ${cores[prazo.tom]}`}>{prazo.texto}{t.horario ? ` · ${t.horario.slice(0, 5)}` : ""}</span>
        <button type="button" className="btn btn-ghost !h-9 !w-9 !px-0" aria-expanded={detalhes} aria-label={detalhes ? "Fechar detalhes" : "Abrir detalhes"} title="Prazo, descrição e links" onClick={() => setDetalhes((v) => !v)}>
          <ChevronDown size={16} className={`transition-transform ${detalhes ? "rotate-180" : ""}`} />
        </button>
        <div className="flex items-center gap-2">
          {esteira && (
            <button type="button" className="btn btn-ghost" disabled={pendente} onClick={() => setDevolvendo((v) => !v)}>
              <Undo2 size={15} /> Devolver
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={pendente}
            onClick={concluir}
          >
            {pendente ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            {esteira ? "Concluir etapa" : "Concluir"}
          </button>
        </div>
      </div>

      {!detalhes && (t.notas || links.length > 0) && (
        <div className="mt-2.5 space-y-2">
          {t.notas && <p className="line-clamp-2 whitespace-pre-line text-[13px] text-tx2">{t.notas}</p>}
          {links.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {links.map((l) => (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="chip bg-infobg text-info hover:underline">
                    <ExternalLink size={12} aria-hidden="true" /> {rotuloLink(l.url, l.titulo)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {detalhes && (
        <div className="mt-3 space-y-4 border-t border-[var(--line)] pt-3">
          <div>
            <label htmlFor={`ti-${t.id}`} className="label mb-1.5 block">Título</label>
            <div className="flex flex-wrap items-center gap-2">
              <input id={`ti-${t.id}`} className="field !w-full sm:!w-auto sm:min-w-[320px] sm:flex-1" maxLength={200} value={novoTitulo} onChange={(e) => setNovoTitulo(e.target.value)} />
              <button type="button" className="btn" disabled={pendente || !novoTitulo.trim() || novoTitulo.trim() === t.titulo} onClick={() => rodar(() => mudarTitulo(t.id, novoTitulo))}>
                Salvar título
              </button>
            </div>
          </div>
          <div>
            <label htmlFor={`p-${t.id}`} className="label mb-1.5 block">Prazo</label>
            {esteira ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input id={`p-${t.id}`} type="date" className="field !w-auto" min={hoje} value={dataEtapa} onChange={(e) => setDataEtapa(e.target.value)} />
                  <button type="button" className="btn" disabled={pendente || !dataEtapa || dataEtapa === (t.prazo_vez ?? t.prazo ?? "")} onClick={() => rodar(() => mudarPrazoEtapa(t.id, dataEtapa))}>
                    Salvar data
                  </button>
                  <button type="button" className="btn btn-ghost" disabled={pendente} onClick={() => rodar(() => mudarPrazoEtapa(t.id, ""))}>
                    Voltar ao automático
                  </button>
                </div>
                <p className="text-[13px] text-tx2">Muda a data da etapa atual. As etapas seguintes contam a partir dela.</p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input id={`p-${t.id}`} type="date" className="field !w-auto" value={novoPrazo} onChange={(e) => setNovoPrazo(e.target.value)} />
                <input aria-label="Hora (opcional)" type="time" className="field !w-auto" value={novaHora} disabled={!novoPrazo} onChange={(e) => setNovaHora(e.target.value)} />
                <button type="button" className="btn" disabled={pendente || (novoPrazo === (t.prazo ?? "") && novaHora === (t.horario ?? "").slice(0, 5))} onClick={() => rodar(() => mudarPrazo(t.id, novoPrazo, novaHora))}>
                  Salvar prazo
                </button>
                {t.prazo && <button type="button" className="btn btn-ghost" disabled={pendente} onClick={() => { setNovoPrazo(""); setNovaHora(""); rodar(() => mudarPrazo(t.id, "")); }}>Tirar prazo</button>}
              </div>
            )}
          </div>
          {admin && !esteira && pessoas.length > 0 && (
            <div>
              <p className="label mb-1.5">Mais responsáveis</p>
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Mais responsáveis">
                {pessoas.filter((p) => p.id !== t.responsavel_id).map((p) => {
                  const on = coIds.includes(p.id);
                  return (
                    <button key={p.id} type="button" aria-pressed={on} onClick={() => { setCoIds((x) => (on ? x.filter((i) => i !== p.id) : [...x, p.id])); setCoSalvo(false); }}
                      className={`chip ${on ? "bg-infobg text-info" : "bg-panel2 text-tx2"}`}>
                      {p.nome.split(" ")[0]}
                    </button>
                  );
                })}
                <button type="button" className="btn" disabled={pendente || coSalvo} onClick={() => rodar(async () => { const r = await definirResponsaveis(t.id, coIds); if (!r.erro) setCoSalvo(true); return r; })}>
                  Salvar responsáveis
                </button>
              </div>
            </div>
          )}
          {admin && !esteira && pessoas.length > 0 && (
            <div>
              <p className="label mb-1.5">Transferir tarefa</p>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Passar para" className="field !h-9 !w-auto min-w-[170px]" value={paraId} onChange={(e) => setParaId(e.target.value)}>
                  <option value="">Para quem?</option>
                  {pessoas.filter((p) => p.id !== t.responsavel_id).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
                <label className="flex items-center gap-1.5 text-[13px] text-tx2">
                  <input type="checkbox" checked={manter} onChange={(e) => setManter(e.target.checked)} /> Manter {t.responsavel?.split(" ")[0] ?? "quem tem"} junto
                </label>
                <button type="button" className="btn" disabled={pendente || !paraId} onClick={() => rodar(() => transferirTarefa(t.id, paraId, manter))}>Transferir tarefa</button>
              </div>
            </div>
          )}
          <div>
            <label htmlFor={`d-${t.id}`} className="label mb-1.5 flex items-center justify-between">
              <span>Descrição</span>
              <span className="mono normal-case text-tx3">{desc.length}/600</span>
            </label>
            <textarea id={`d-${t.id}`} className="field" rows={3} maxLength={600} placeholder="O essencial. O resto fica no link." value={desc}
              onChange={(e) => { setDesc(e.target.value); setSalvo(false); }} />
            <div className="mt-2 flex items-center justify-end gap-3">
              {salvo ? <span className="text-xs text-tx3">Salvo</span> : <span className="text-xs text-tx2">Alterações não salvas</span>}
              <button type="button" className="btn" disabled={pendente || salvo} onClick={() => rodar(async () => { const r = await salvarDescricao(t.id, desc); if (!r.erro) setSalvo(true); return r; })}>
                Salvar descrição
              </button>
            </div>
          </div>
          <div>
            <p className="label mb-1.5">Links</p>
            <LinksCampo
              ocupado={pendente}
              itens={links.map((l) => ({ chave: l.id, titulo: l.titulo, url: l.url }))}
              onAdicionar={async (l) => { const r = await adicionarLink(t.id, l); if (r.erro) return r.erro; }}
              onRemover={(k) => rodar(() => removerLink(k))}
            />
          </div>
          <Comentarios tarefaId={t.id} />
        </div>
      )}

      {devolvendo && (
        <div className="mt-3 border-t border-[var(--line)] pt-3">
          <label htmlFor={`m-${t.id}`} className="label mb-1.5 block">Motivo da devolução</label>
          <textarea id={`m-${t.id}`} className="field" placeholder="O que precisa ser ajustado?" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setDevolvendo(false)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={pendente} onClick={() => rodar(() => devolverEtapa(t.id, motivo))}>
              Devolver peça
            </button>
          </div>
        </div>
      )}
      {erro && <p role="alert" className="mt-3 rounded-lg bg-dangerbg px-3 py-2 text-[13px] text-danger">{erro}</p>}
      {admin && detalhes && <div className="mt-3 border-t border-[var(--line)] pt-3"><AcoesTarefa id={t.id} admin titulo={t.titulo} aoExcluir={() => { if (fecharHref) router.replace(fecharHref, { scroll: false }); else setFeito(true); }} /></div>}
    </article>
  );
}
