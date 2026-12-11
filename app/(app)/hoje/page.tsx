import type { Metadata } from "next";
import { FilaCard } from "@/components/FilaCard";
import { ItemChecklist, type ItemLanc } from "@/components/ItemChecklist";
import { filtroResponsavel } from "@/lib/responsavel";
import { NovaTarefa } from "@/components/NovaTarefa";
import { TarefaCard } from "@/components/TarefaCard";
import { TrocarPessoa } from "@/components/TrocarPessoa";
import { dataExtensa, hojeSP } from "@/lib/datas";
import { etiquetasDeTarefas } from "@/lib/lancfiltro";
import { soVisiveisNoDia, diaOculto } from "@/lib/visivel-no-dia";
import { pessoaAtual, supabaseServer, usuarioAtual } from "@/lib/supabase/server";
import type { Area, LancamentoOpcao, ModeloPeca, Opcao, PapelCliente, Pessoa, TarefaFila, TarefaLink, TarefaView } from "@/lib/tipos";

export const metadata: Metadata = { title: "Hoje" };
export const dynamic = "force-dynamic";

interface EtapaFila {
  id: string;
  ordem: number;
  nome: string;
  prazo_previsto: string | null;
  tarefa: {
    id: string;
    titulo: string;
    etapa_atual: number | null;
    status: string;
    arquivada_em: string | null;
    cliente: { nome: string } | null;
  };
}

function Secao({ titulo, n, tom, children }: { titulo: string; n: number; tom?: "danger"; children: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="mb-3 flex items-center gap-2.5">
        <span className={`label ${tom === "danger" ? "!text-danger" : ""}`}>{titulo}</span>
        <span className="mono rounded-md bg-panel2 px-1.5 text-[11px] text-tx2">{n}</span>
        <span className="h-px flex-1 bg-[var(--line)]" />
      </h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function Numero({ rotulo, valor, tom }: { rotulo: string; valor: number; tom?: string }) {
  return (
    <div className="panel px-5 py-4">
      <p className="label">{rotulo}</p>
      <p className={`mono mt-1.5 text-[34px] font-medium leading-none ${tom ?? ""}`}>{String(valor).padStart(2, "0")}</p>
    </div>
  );
}

export default async function Hoje({ searchParams }: { searchParams: Promise<{ pessoa?: string }> }) {
  const supabase = await supabaseServer();
  const { data: auth } = await usuarioAtual();
  const meuId = auth.user!.id;

  const [eu, { data: pessoasLista }] = await Promise.all([
    pessoaAtual(),
    supabase.from("pessoas").select("id,nome").eq("ativo", true).order("nome"),
  ]);
  const admin = eu?.papel === "admin";
  const souSocia = !!eu?.socia;
  const pessoas = (pessoasLista ?? []) as Opcao[];

  const { pessoa: pedida } = await searchParams;
  const alvo = admin && pedida && pessoas.some((p) => p.id === pedida) ? pedida : meuId;
  const nomeAlvo = pessoas.find((p) => p.id === alvo)?.nome.split(" ")[0] ?? "";

  const [tarefasRes, filaRes, clientesRes, areasRes, modelosRes, padroesRes, papeisRes, lancRes, itensRes, ocultarItens] = await Promise.all([
    supabase
      .from("v_tarefas")
      .select("id,titulo,cliente_id,cliente,area,responsavel_id,status,etapa_atual,estado_atual,proxima_acao,prazo,prazo_vez,atrasada,bloco,notas,lancamentos,etapas_total,horario,co_responsavel_ids,co_responsaveis")
      .or(filtroResponsavel(alvo))
      .neq("status", "concluida")
      .is("arquivada_em", null)
      .order("prazo_vez", { ascending: true, nullsFirst: false })
      .limit(300),
    supabase
      .from("tarefa_etapas")
      .select("id,ordem,nome,prazo_previsto,tarefa:tarefas!inner(id,titulo,etapa_atual,status,arquivada_em,cliente:clientes(nome))")
      .eq("responsavel_id", alvo)
      .is("concluida_em", null)
      .limit(300),
    supabase.from("clientes").select("id,nome").eq("ativo", true).order("nome"),
    supabase.from("areas").select("id,codigo,nome").eq("ativo", true).order("nome"),
    supabase.from("modelos_peca").select("id,nome,etapas:modelos_etapa(ordem,nome,estado,papel)").eq("ativo", true).order("nome"),
    supabase.from("papel_padrao").select("papel,pessoa_id"),
    supabase.from("cliente_papeis").select("cliente_id,papel,pessoa_id"),
    admin
      ? supabase.from("lancamentos").select("id,codigo,cor,nome").neq("status", "encerrado").order("codigo")
      : Promise.resolve({ data: [] as unknown[] }),
    supabase
      .from("lancamento_checklist")
      .select("id,lancamento_id,texto,critico,prazo,feito,pessoa_id,pessoa:pessoas(nome),lancamento:lancamentos!inner(codigo,cor,status)")
      .eq("pessoa_id", alvo)
      .eq("feito", false)
      .neq("lancamento.status", "encerrado")
      .order("prazo", { ascending: true, nullsFirst: false })
      .limit(100),
    diaOculto(supabase, alvo, souSocia),
  ]);
  const lancsOpcoes = ((lancRes.data ?? []) as LancamentoOpcao[]).filter((l) => l.codigo);
  const itensLanc = ocultarItens ? [] : ((itensRes.data ?? []) as unknown as (Omit<ItemLanc, "pessoa"> & { pessoa: { nome: string } | null; lancamento: { codigo: string; cor: string } })[]);

  const [tarefas, filaVisivel] = await Promise.all([
    soVisiveisNoDia(supabase, (tarefasRes.data ?? []) as unknown as TarefaView[], (t) => t.id, souSocia),
    soVisiveisNoDia(supabase, (filaRes.data ?? []) as unknown as EtapaFila[], (e) => e.tarefa.id, souSocia),
  ]);
  const [{ data: linksData }, tagsFila] = await Promise.all([
    tarefas.length
      ? supabase.from("links").select("id,tarefa_id,titulo,url").in("tarefa_id", tarefas.map((t) => t.id)).order("criado_em")
      : Promise.resolve({ data: [] as TarefaLink[] }),
    etiquetasDeTarefas(supabase, filaVisivel.map((e) => e.tarefa.id)),
  ]);
  const linksPorTarefa = new Map<string, TarefaLink[]>();
  for (const l of (linksData ?? []) as TarefaLink[]) linksPorTarefa.set(l.tarefa_id, [...(linksPorTarefa.get(l.tarefa_id) ?? []), l]);
  const hoje = hojeSP();
  const atrasadas = tarefas.filter((t) => t.atrasada);
  // Hoje mostra o que vence hoje ou não tem prazo. O que tem prazo futuro fica recolhido em "Próximos dias".
  const dia = (t: TarefaView) => t.prazo_vez ?? t.prazo;
  const abertas = tarefas.filter((t) => !t.atrasada);
  const naVez = abertas.filter((t) => !dia(t) || (dia(t) as string) <= hoje);
  const proximas = abertas.filter((t) => dia(t) && (dia(t) as string) > hoje);

  const fila: TarefaFila[] = filaVisivel
    .filter((e) => e.tarefa.status !== "concluida" && !e.tarefa.arquivada_em && e.tarefa.etapa_atual !== null && e.ordem > e.tarefa.etapa_atual)
    .map((e) => ({ id: e.id, tarefa_id: e.tarefa.id, titulo: e.tarefa.titulo, cliente: e.tarefa.cliente?.nome ?? null, acao: e.nome, prazo: e.prazo_previsto, lancamentos: tagsFila.get(e.tarefa.id) ?? null }))
    .sort((a, b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"));

  const falhou = tarefasRes.error || filaRes.error;

  return (
    <div className="mx-auto max-w-[920px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">{dataExtensa(hoje)}</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">
            {alvo === meuId ? "Hoje" : `Hoje, ${nomeAlvo}`}
          </h1>
        </div>
        {admin && pessoas.length > 1 && <TrocarPessoa pessoas={pessoas} atual={alvo} meuId={meuId} />}
      </div>

      <div className="mt-6">
        <NovaTarefa
          admin={admin}
          socia={!!eu?.socia}
          meuId={meuId}
          clientes={(clientesRes.data ?? []) as Opcao[]}
          areas={(areasRes.data ?? []) as Area[]}
          pessoas={pessoas}
          papeisCliente={(papeisRes.data ?? []) as PapelCliente[]}
          padroes={(padroesRes.data ?? []) as { papel: string; pessoa_id: string }[]}
          lancamentos={lancsOpcoes}
          modelos={((modelosRes.data ?? []) as ModeloPeca[]).map((m) => ({ ...m, etapas: [...m.etapas].sort((a, b) => a.ordem - b.ordem) }))}
        />
      </div>

      {falhou && (
        <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">
          Não consegui carregar as tarefas agora. Atualize a página; se continuar, avise a Iza.
        </p>
      )}

      <div className="mt-7 grid grid-cols-3 gap-3">
        <Numero rotulo="Atrasadas" valor={atrasadas.length} tom={atrasadas.length ? "text-danger" : "text-tx3"} />
        <Numero rotulo="Na sua vez" valor={naVez.length} />
        <Numero rotulo="Na fila" valor={fila.length} tom="text-tx3" />
      </div>

      {atrasadas.length > 0 && (
        <Secao titulo="Atrasadas" n={atrasadas.length} tom="danger">
          {atrasadas.map((t) => <TarefaCard key={t.id} t={t} hoje={hoje} admin={admin} pessoas={pessoas} donoId={alvo} links={linksPorTarefa.get(t.id) ?? []} />)}
        </Secao>
      )}

      <Secao titulo="Na sua vez" n={naVez.length}>
        {naVez.length === 0 ? (
          <div className="panel px-6 py-10 text-center">
            <p className="text-[15px] font-medium">Nada na sua vez agora</p>
            <p className="mt-1 text-sm text-tx2">Quando uma tarefa ou uma etapa chegar para {alvo === meuId ? "você" : nomeAlvo}, ela aparece aqui.</p>
          </div>
        ) : (
          naVez.map((t) => <TarefaCard key={t.id} t={t} hoje={hoje} admin={admin} pessoas={pessoas} donoId={alvo} links={linksPorTarefa.get(t.id) ?? []} />)
        )}
      </Secao>

      {proximas.length > 0 && (
        <details className="mt-7 group">
          <summary className="cursor-pointer select-none text-sm text-tx2 hover:text-tx">
            <span className="label">Próximos dias</span> <span className="mono ml-1 text-tx3">{String(proximas.length).padStart(2, "0")}</span>
            <span className="ml-2 text-xs text-tx3">prazo depois de hoje. Clique para ver</span>
          </summary>
          <div className="mt-3 space-y-2.5">
            {proximas.map((t) => <TarefaCard key={t.id} t={t} hoje={hoje} admin={admin} pessoas={pessoas} donoId={alvo} links={linksPorTarefa.get(t.id) ?? []} />)}
          </div>
        </details>
      )}

      {itensLanc.length > 0 && (
        <Secao titulo="Do lançamento" n={itensLanc.length}>
          <div className="panel px-5 py-1">
            <ul>
              {itensLanc.map((i) => (
                <ItemChecklist key={i.id} hoje={hoje} podeMarcar admin={admin}
                  item={{ id: i.id, lancamento_id: i.lancamento_id, texto: i.texto, critico: i.critico, prazo: i.prazo, feito: i.feito, pessoa_id: i.pessoa_id, pessoa: i.pessoa?.nome ?? null }}
                  etiqueta={{ codigo: i.lancamento.codigo, cor: i.lancamento.cor }} />
              ))}
            </ul>
          </div>
        </Secao>
      )}

      {fila.length > 0 && (
        <Secao titulo="Na fila, ainda não é sua" n={fila.length}>
          {fila.map((f) => <FilaCard key={f.id} f={f} />)}
        </Secao>
      )}
    </div>
  );
}
