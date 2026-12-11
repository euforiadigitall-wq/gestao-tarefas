"use server";

import { revalidatePath } from "next/cache";
import { normalizarUrl, rotuloLink } from "@/lib/links";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";
import type { Area, LancamentoOpcao, ModeloPeca, Opcao, PapelCliente } from "@/lib/tipos";

export type Resultado = { erro?: string };
export type NovoLink = { titulo: string; url: string };

const MAX_DESCRICAO = 600;

function revalidarTudo() {
  for (const p of ["/hoje", "/agenda", "/quadro"]) revalidatePath(p);
}

function prepararLinks(links: NovoLink[] | undefined): { ok: { titulo: string; url: string }[] } | { erro: string } {
  const lista = links ?? [];
  if (lista.length > 20) return { erro: "Use no máximo 20 links por tarefa." };
  const ok: { titulo: string; url: string }[] = [];
  for (const l of lista) {
    const url = normalizarUrl(l.url);
    if (!url) return { erro: "Um dos links não é um endereço válido." };
    ok.push({ titulo: (l.titulo.trim() || rotuloLink(url)).slice(0, 80), url });
  }
  return { ok };
}

function traduzir(msg: string | undefined): string {
  if (!msg) return "Não foi possível concluir. Tente de novo.";
  if (msg.includes("so o responsavel")) return "Só quem é responsável pela tarefa, ou um admin, pode concluir.";
  if (msg.includes("row-level security")) return "Você não tem permissão para isso.";
  if (msg.includes("ja concluida")) return "Essa tarefa já foi concluída.";
  if (msg.includes("defina quem faz")) return "Falta definir quem faz uma função desse tipo. Peça a uma admin em Admin, Papéis.";
  if (msg.includes("acesso a esse cliente")) return "Você não tem acesso a esse cliente.";
  if (msg.includes("escolha a area")) return "Escolha a área do cliente (Tráfego, Lançamentos ou Projeto).";
  if (msg.includes("uma pessoa por etapa")) return "Tarefa com esteira tem uma pessoa por etapa.";
  if (msg.includes("apenas admin")) return "Só admin usa bloco, entregável e mais de um responsável.";
  if (msg.includes("data no passado")) return "Escolha hoje ou uma data futura.";
  if (msg.includes("muda o prazo")) return "Só quem é responsável pela peça, ou um admin, muda a data.";
  if (msg.includes("primeira")) return "Essa já é a primeira etapa, não dá para devolver.";
  return "Não foi possível concluir. Atualize a página e tente de novo.";
}

export async function concluirTarefa(id: string): Promise<Resultado> {
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("concluir_tarefa", { p_tarefa: id });
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/hoje");
  return {};
}

export async function salvarDescricao(id: string, texto: string): Promise<Resultado> {
  const t = texto.trim();
  if (t.length > MAX_DESCRICAO) return { erro: `Use no máximo ${MAX_DESCRICAO} caracteres. Ponha o resto em um link.` };
  const supabase = await supabaseServer();
  const { error } = await supabase.from("tarefas").update({ notas: t || null }).eq("id", id);
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/hoje");
  return {};
}

// Muda o dia da tarefa simples (ou tira o prazo). Quem pode é o banco que decide: responsáveis e admin.
export async function mudarPrazo(id: string, prazo: string, horario = ""): Promise<Resultado> {
  if (prazo && !/^\d{4}-\d{2}-\d{2}$/.test(prazo)) return { erro: "Prazo inválido." };
  if (horario && !/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)) return { erro: "Hora inválida." };
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("tarefas")
    .update({ prazo: prazo || null, horario: prazo && horario ? horario : null })
    .eq("id", id)
    .is("etapa_atual", null)
    .neq("status", "concluida")
    .select("id");
  if (error) return { erro: traduzir(error.message) };
  if (!data || data.length === 0) return { erro: "Não foi possível mudar o prazo. Só quem é responsável, ou um admin, muda, e a tarefa não pode estar concluída nem ter esteira." };
  revalidarTudo();
  return {};
}

// Peça com esteira: muda a data da etapa atual (as seguintes contam a partir dela). Data vazia volta ao automático.
export async function mudarPrazoEtapa(id: string, data: string): Promise<Resultado> {
  if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) return { erro: "Data inválida." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("mudar_prazo_etapa", { p_tarefa: id, p_data: data || null });
  if (error) return { erro: traduzir(error.message) };
  revalidarTudo();
  return {};
}

export async function mudarTitulo(id: string, titulo: string): Promise<Resultado> {
  const limpo = titulo.replace(/\s+/g, " ").trim();
  if (!limpo) return { erro: "O título não pode ficar vazio." };
  if (limpo.length > 200) return { erro: "Título longo demais. Use até 200 caracteres." };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from("tarefas").update({ titulo: limpo }).eq("id", id).neq("status", "concluida").select("id");
  if (error) return { erro: traduzir(error.message) };
  if (!data || data.length === 0) return { erro: "Não foi possível mudar o título. Só quem é responsável, ou um admin, muda, e a tarefa não pode estar concluída." };
  revalidarTudo();
  return {};
}

// Admin: quem mais é responsável por uma tarefa simples (além do principal).
export async function definirResponsaveis(id: string, pessoas: string[]): Promise<Resultado> {
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("definir_responsaveis", { p_tarefa: id, p_pessoas: pessoas });
  if (error) return { erro: traduzir(error.message) };
  revalidarTudo();
  return {};
}

// Admin: passa a tarefa simples para outra pessoa (troca o responsável principal).
export async function transferirTarefa(id: string, paraId: string, manterAntigo = false): Promise<Resultado> {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID.test(id) || !UUID.test(paraId)) return { erro: "Escolha a pessoa que vai receber a tarefa." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("transferir_tarefa", { p_tarefa: id, p_para: paraId, p_manter_antigo: manterAntigo });
  if (error) return { erro: traduzir(error.message) };
  revalidarTudo();
  return {};
}

export async function adicionarLink(tarefaId: string, link: NovoLink): Promise<Resultado> {
  const p = prepararLinks([link]);
  if ("erro" in p) return p;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { erro: "Sua sessão expirou. Entre de novo." };
  const { count } = await supabase.from("links").select("id", { count: "exact", head: true }).eq("tarefa_id", tarefaId);
  if ((count ?? 0) >= 20) return { erro: "Use no máximo 20 links por tarefa." };
  const { error } = await supabase.from("links").insert({ ...p.ok[0], tarefa_id: tarefaId, criado_por: auth.user.id });
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/hoje");
  return {};
}

export async function removerLink(id: string): Promise<Resultado> {
  const supabase = await supabaseServer();
  const { error } = await supabase.from("links").delete().eq("id", id);
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/hoje");
  return {};
}

export async function avancarEtapa(id: string): Promise<Resultado> {
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("avancar_etapa", { p_tarefa: id });
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/hoje");
  return {};
}

export async function devolverEtapa(id: string, motivo: string): Promise<Resultado> {
  const texto = motivo.trim();
  if (texto.length < 3) return { erro: "Conte o motivo da devolução, para quem recebe saber o que ajustar." };
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("devolver_etapa", { p_tarefa: id, p_motivo: texto.slice(0, 1000) });
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/hoje");
  return {};
}

export async function criarTarefa(dados: {
  titulo: string;
  prazo: string;
  horario?: string;
  clienteId: string;
  areaId: string;
  responsavelId: string;
  responsaveisExtras?: string[];
  descricao?: string;
  links?: NovoLink[];
  lancamentoIds?: string[];
}): Promise<Resultado> {
  const titulo = dados.titulo.trim();
  if (!titulo) return { erro: "Escreva o que precisa ser feito." };
  if (titulo.length > 200) return { erro: "Use no máximo 200 caracteres no título." };
  if (dados.clienteId && !dados.areaId) return { erro: "Escolha a área do cliente (Tráfego, Lançamentos ou Projeto)." };
  if (dados.prazo && !/^\d{4}-\d{2}-\d{2}$/.test(dados.prazo)) return { erro: "Prazo inválido." };
  if (dados.horario && !/^([01]\d|2[0-3]):[0-5]\d$/.test(dados.horario)) return { erro: "Horário inválido." };
  if (dados.horario && !dados.prazo) return { erro: "Escolha o dia para usar um horário." };
  const descricao = (dados.descricao ?? "").trim();
  if (descricao.length > MAX_DESCRICAO) return { erro: `A descrição passou de ${MAX_DESCRICAO} caracteres. Deixe só o essencial e ponha o resto em um link.` };
  const links = prepararLinks(dados.links);
  if ("erro" in links) return links;

  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { data: criada, error } = await supabase.from("tarefas").insert({
    titulo,
    notas: descricao || null,
    prazo: dados.prazo || null,
    horario: dados.horario || null,
    cliente_id: dados.clienteId || null,
    area_id: dados.clienteId ? dados.areaId : null,
    // Membro so cria para si; o banco confere de novo.
    responsavel_id: dados.responsavelId || auth.user.id,
    criado_por: auth.user.id,
    status: "a_fazer",
  }).select("id").single();
  if (error) return { erro: traduzir(error.message) };
  if (criada && (dados.responsaveisExtras ?? []).length > 0) {
    const { error: e4 } = await supabase.rpc("definir_responsaveis", { p_tarefa: criada.id, p_pessoas: dados.responsaveisExtras });
    if (e4) { revalidarTudo(); return { erro: "A tarefa foi criada, mas os outros responsáveis não foram salvos. Abra Detalhes e escolha de novo." }; }
  }
  if (criada && (dados.lancamentoIds ?? []).length > 0) {
    const { error: e3 } = await supabase.from("tarefa_lancamentos").insert(dados.lancamentoIds!.map((l) => ({ tarefa_id: criada.id, lancamento_id: l })));
    if (e3) { revalidarTudo(); return { erro: "A tarefa foi criada, mas a etiqueta do lançamento não foi salva. Peça a uma admin para ajustar." }; }
  }
  if (criada && links.ok.length > 0) {
    const { error: e2 } = await supabase.from("links").insert(links.ok.map((l) => ({ ...l, tarefa_id: criada.id, criado_por: auth.user!.id })));
    if (e2) { revalidarTudo(); return { erro: "A tarefa foi criada, mas os links não foram salvos. Abra Detalhes e adicione de novo." }; }
  }
  revalidarTudo();
  return {};
}

export async function criarTarefaEsteira(dados: {
  titulo: string;
  modeloId: string;
  clienteId: string;
  areaId: string;
  bloco: string;
  responsaveis: Record<string, string>;
  descricao?: string;
  links?: NovoLink[];
  lancamentoIds?: string[];
}): Promise<Resultado> {
  const titulo = dados.titulo.trim();
  if (!titulo) return { erro: "Escreva o nome da peça." };
  if (titulo.length > 200) return { erro: "Use no máximo 200 caracteres no título." };
  if (!dados.modeloId) return { erro: "Escolha o tipo de peça." };
  if (dados.clienteId && !dados.areaId) return { erro: "Escolha a área do cliente (Tráfego, Lançamentos ou Projeto)." };
  const descricao = (dados.descricao ?? "").trim();
  if (descricao.length > MAX_DESCRICAO) return { erro: `A descrição passou de ${MAX_DESCRICAO} caracteres. Deixe só o essencial e ponha o resto em um link.` };
  const links = prepararLinks(dados.links);
  if ("erro" in links) return links;

  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { erro: "Sua sessão expirou. Entre de novo." };

  const { data: id, error } = await supabase.rpc("criar_tarefa_de_modelo", {
    p_titulo: titulo,
    p_cliente: dados.clienteId || null,
    p_modelo: dados.modeloId,
    p_area: dados.clienteId ? dados.areaId : null,
    p_bloco: dados.bloco.trim().slice(0, 120) || null,
    p_responsaveis: Object.fromEntries(Object.entries(dados.responsaveis).filter(([, v]) => v)),
    p_notas: descricao || null,
  });
  if (error) return { erro: traduzir(error.message) };
  if (id && (dados.lancamentoIds ?? []).length > 0) {
    const { error: e3 } = await supabase.from("tarefa_lancamentos").insert(dados.lancamentoIds!.map((l) => ({ tarefa_id: id as string, lancamento_id: l })));
    if (e3) { revalidarTudo(); return { erro: "A peça foi criada, mas a etiqueta do lançamento não foi salva. Peça a uma admin para ajustar." }; }
  }
  if (id && links.ok.length > 0) {
    const { error: e2 } = await supabase.from("links").insert(links.ok.map((l) => ({ ...l, tarefa_id: id as string, criado_por: auth.user!.id })));
    if (e2) { revalidarTudo(); return { erro: "A peça foi criada, mas os links não foram salvos. Abra Detalhes e adicione de novo." }; }
  }
  revalidarTudo();
  return {};
}

export interface OpcoesNovaTarefa {
  erro?: string;
  clientes?: Opcao[];
  areas?: Area[];
  papeisCliente?: PapelCliente[];
  padroes?: { papel: string; pessoa_id: string }[];
  lancamentos?: LancamentoOpcao[];
  modelos?: ModeloPeca[];
}

// As listas do formulário "Nova tarefa" só são buscadas quando alguém abre o formulário, não a cada visita à tela Hoje.
export async function opcoesNovaTarefa(): Promise<OpcoesNovaTarefa> {
  const supabase = await supabaseServer();
  const eu = await pessoaAtual();
  const [c, a, m, pd, pc, l] = await Promise.all([
    supabase.from("clientes").select("id,nome").eq("ativo", true).order("nome"),
    supabase.from("areas").select("id,codigo,nome").eq("ativo", true).order("nome"),
    supabase.from("modelos_peca").select("id,nome,etapas:modelos_etapa(ordem,nome,estado,papel)").eq("ativo", true).order("nome"),
    supabase.from("papel_padrao").select("papel,pessoa_id"),
    supabase.from("cliente_papeis").select("cliente_id,papel,pessoa_id"),
    eu?.papel === "admin"
      ? supabase.from("lancamentos").select("id,codigo,cor,nome").neq("status", "encerrado").order("codigo")
      : Promise.resolve({ data: [] as unknown[], error: null }),
  ]);
  if (c.error || a.error || m.error) return { erro: "Não consegui abrir o formulário. Atualize a página e tente de novo." };
  return {
    clientes: (c.data ?? []) as Opcao[],
    areas: (a.data ?? []) as Area[],
    papeisCliente: (pc.data ?? []) as PapelCliente[],
    padroes: (pd.data ?? []) as { papel: string; pessoa_id: string }[],
    lancamentos: ((l.data ?? []) as LancamentoOpcao[]).filter((x) => x.codigo),
    modelos: ((m.data ?? []) as unknown as ModeloPeca[]).map((x) => ({ ...x, etapas: [...x.etapas].sort((p, q) => p.ordem - q.ordem) })),
  };
}
