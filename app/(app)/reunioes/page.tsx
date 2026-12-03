import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ddmm } from "@/lib/datas";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";
import { PAPEIS_CLIENTE } from "@/lib/tipos";
import { acrescentarItem, aprovarReuniao, descartarReuniao, removerItem, salvarItem } from "./actions";

export const metadata: Metadata = { title: "Reuniões" };
export const dynamic = "force-dynamic";

interface Item {
  id: string; reuniao_id: string; titulo: string; responsavel_id: string | null; responsavel_texto: string | null;
  prazo: string | null; destino: "equipe" | "cliente"; notas: string | null; status: string; ordem: number; co_responsaveis: string[] | null;
  modelo_id: string | null; quantidade: number; cliente: { nome: string } | null;
}
interface Reuniao {
  id: string; titulo: string; data: string; tipo: "interna" | "arco"; status: string; resumo: string | null;
  cliente: { nome: string } | null;
}

const campo = "h-9 rounded-lg border border-line bg-panel px-2.5 text-sm";

// "defina quem faz o papel: social, trafego" -> mostra o nome da função como aparece em Admin > Papéis
function textoDoErro(msg: string) {
  let t = msg;
  for (const p of PAPEIS_CLIENTE) t = t.replace(new RegExp(`\\b${p.codigo}\\b`, "g"), p.nome);
  return t.includes("defina quem faz") ? `${t}. Defina em Admin, Papéis, e aprove de novo. Nada foi criado.` : t;
}

export default async function PaginaReunioes({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const eu = await pessoaAtual();
  if (!eu) redirect("/login");
  if (eu.papel !== "admin") redirect("/hoje");
  const supabase = await supabaseServer();

  const [reuRes, itRes, pesRes, modRes] = await Promise.all([
    supabase.from("reunioes").select("id,titulo,data,tipo,status,resumo,cliente:clientes(nome)").eq("status", "pendente").order("data", { ascending: false }).limit(30),
    supabase.from("reuniao_itens").select("id,reuniao_id,titulo,responsavel_id,responsavel_texto,prazo,destino,notas,status,ordem,co_responsaveis,modelo_id,quantidade,cliente:clientes(nome)").eq("status", "proposta").order("ordem"),
    supabase.from("pessoas").select("id,nome").eq("ativo", true).order("nome"),
    supabase.from("modelos_peca").select("id,nome").eq("ativo", true).order("nome"),
  ]);
  const reunioes = (reuRes.data ?? []) as unknown as Reuniao[];
  const itens = (itRes.data ?? []) as unknown as Item[];
  const modelos = (modRes.data ?? []) as { id: string; nome: string }[];
  const pessoas = (pesRes.data ?? []) as { id: string; nome: string }[];

  const seletor = (nome: string, valor: string | null) => (
    <select name={nome} defaultValue={valor ?? ""} className={campo} aria-label="Responsável">
      <option value="">Sem responsável</option>
      {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome.split(" ")[0]}</option>)}
    </select>
  );

  return (
    <div className="mx-auto max-w-[1000px]">
      <p className="label">Tarefas das reuniões esperando aprovação. Nas reuniões do Arco, os itens da cliente são aprovados no Portal Arco e só os da equipe passam por aqui</p>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">Reuniões</h1>

      {erro && (
        <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">
          Não aprovei: {textoDoErro(erro)}
        </p>
      )}
      {itRes.error && (
        <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">
          Não consegui carregar os itens. Confira se os scripts 42 e 43 foram rodados no Supabase.
        </p>
      )}
      {reuRes.error && (
        <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">
          Não consegui carregar as reuniões. Confira se o script 29 foi rodado no Supabase.
        </p>
      )}
      {!reuRes.error && reunioes.length === 0 && (
        <p className="mt-6 text-sm text-muted">Nenhuma reunião esperando aprovação.</p>
      )}

      <div className="mt-6 space-y-8">
        {reunioes.map((r) => {
          const meus = itens.filter((i) => i.reuniao_id === r.id);
          const semResp = meus.some((i) => i.destino === "equipe" && !i.responsavel_id && !i.modelo_id);
          return (
            <section key={r.id} className="rounded-xl border border-line bg-panel p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{r.titulo}</h2>
                <span className="label">{ddmm(r.data)}{r.tipo === "arco" ? " · Arco" : ""}{r.cliente ? ` · ${r.cliente.nome}` : ""}</span>
              </div>
              {r.resumo && <p className="mt-2 text-sm text-muted">{r.resumo}</p>}

              <div className="mt-4 space-y-3">
                {meus.length === 0 && <p className="text-sm text-muted">Nenhum item. Acrescente abaixo ou descarte a reunião.</p>}
                {meus.map((i) => (
                  <form key={i.id} action={salvarItem} className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
                    <input type="hidden" name="id" value={i.id} />
                    <input name="titulo" defaultValue={i.titulo} maxLength={300} className={`${campo} w-full`} aria-label="Tarefa" />
                    {seletor("responsavel", i.responsavel_id)}
                    <input type="date" name="prazo" defaultValue={i.prazo ?? ""} className={campo} aria-label="Prazo" />
                    <select name="destino" defaultValue={i.destino} className={campo} aria-label="Para">
                      <option value="equipe">Equipe</option>
                      <option value="cliente">Cliente (Portal)</option>
                    </select>
                    {i.destino === "equipe" && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-span-4">
                        <span className="text-xs text-muted">Peça com esteira:</span>
                        <select name="modelo" defaultValue={i.modelo_id ?? ""} className={campo} aria-label="Tipo de peça">
                          <option value="">Tarefa simples</option>
                          {modelos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                        </select>
                        <label className="flex items-center gap-1.5 text-xs">
                          Quantas
                          <input type="number" name="quantidade" min={1} max={100} defaultValue={i.quantidade} className={`${campo} w-20`} />
                        </label>
                        {i.modelo_id && <span className="text-xs text-muted">Nasce um card por peça. O responsável assume a primeira etapa; as outras seguem Admin, Papéis.</span>}
                        {i.cliente && <span className="text-xs text-muted">Cliente: {i.cliente.nome}</span>}
                      </div>
                    )}
                    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:col-span-4">
                      <legend className="sr-only">Mais responsáveis</legend>
                      <span className="text-xs text-muted">Também com:</span>
                      {pessoas.filter((p) => p.id !== i.responsavel_id).map((p) => (
                        <label key={p.id} className="flex items-center gap-1.5 text-xs">
                          <input type="checkbox" name="co" value={p.id} defaultChecked={(i.co_responsaveis ?? []).includes(p.id)} />
                          {p.nome.split(" ")[0]}
                        </label>
                      ))}
                    </fieldset>
                    <div className="flex gap-2 sm:col-span-4">
                      <button className="btn btn-ghost !h-8" type="submit">Salvar</button>
                      <button className="btn !h-8 !text-danger" formAction={removerItem} type="submit">Remover</button>
                      {!i.responsavel_id && !i.modelo_id && i.destino === "equipe" && (
                        <span className="self-center text-xs text-danger">
                          {i.responsavel_texto ? `Não achei "${i.responsavel_texto}" na equipe.` : "Escolha quem faz."}
                        </span>
                      )}
                    </div>
                  </form>
                ))}
              </div>

              <form action={acrescentarItem} className="mt-5 grid gap-2 border-t border-line pt-4 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center">
                <input type="hidden" name="reuniao" value={r.id} />
                <input name="titulo" placeholder="Acrescentar tarefa" maxLength={300} className={`${campo} w-full`} aria-label="Nova tarefa" />
                {seletor("responsavel", null)}
                <input type="date" name="prazo" className={campo} aria-label="Prazo" />
                <select name="destino" className={campo} aria-label="Para">
                  <option value="equipe">Equipe</option>
                  <option value="cliente">Cliente (Portal)</option>
                </select>
                <button className="btn btn-ghost !h-9" type="submit">Acrescentar</button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <form action={aprovarReuniao}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className="btn btn-primary" type="submit" disabled={semResp}>Aprovar e criar as tarefas da equipe</button>
                </form>
                <form action={descartarReuniao}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className="btn btn-ghost !text-danger" type="submit">Descartar reunião</button>
                </form>
                {semResp && <span className="text-xs text-danger">Todo item da equipe precisa de responsável, a não ser que seja peça com esteira. Salve depois de escolher.</span>}
              </div>
              <p className="mt-3 text-xs text-muted">Salve cada linha editada antes de aprovar. Com mais de uma pessoa marcada, nasce uma tarefa só e qualquer uma conclui por todas. Itens para o cliente ficam guardados para o Portal Arco.</p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
