"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer, usuarioAtual } from "@/lib/supabase/server";
import { cpaMeta, ehContagem, lerNumero, type Config, type FunilCampos } from "@/lib/trafego";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

// Quem pode escrever é decidido pelo banco (RLS). Aqui só valida a entrada e devolve o recado.
export async function salvarSemana(f: FormData): Promise<void> {
  const conta = String(f.get("conta") ?? "");
  const frenteRaw = String(f.get("frente") ?? "");
  const semana = String(f.get("semana") ?? "");
  if (!ID.test(conta) || !DATA.test(semana) || (frenteRaw && !ID.test(frenteRaw))) return;
  const frente = frenteRaw || null;

  // Só grava o que veio no formulário (a mesma ação serve para números, criativos e semáforo manual)
  const patch: Record<string, unknown> = {};
  if (f.has("investimento")) patch.investimento = lerNumero(String(f.get("investimento") ?? ""));
  if (f.has("vendas")) patch.vendas = lerNumero(String(f.get("vendas") ?? ""));
  if (f.has("criativos")) {
    const n = lerNumero(String(f.get("criativos") ?? ""));
    patch.criativos_ativos = n == null ? null : Math.round(n);
  }
  if (f.has("semaforo")) {
    const v = String(f.get("semaforo") ?? "");
    patch.semaforo_manual = ["verde", "amarelo", "vermelho"].includes(v) ? v : null;
  }
  if (!Object.keys(patch).length) return;

  const supabase = await supabaseServer();
  const { data: auth } = await usuarioAtual();
  if (!auth.user) return;

  const { data: existente } = await supabase.from("trafego_semanas").select("id")
    .eq("conta_id", conta).eq("semana", semana)
    .filter("frente_id", frente ? "eq" : "is", frente ?? "null").maybeSingle();

  if (existente) {
    await supabase.from("trafego_semanas").update({ ...patch, por_id: auth.user.id, em: new Date().toISOString() }).eq("id", existente.id);
  } else {
    // Primeira digitação da semana: grava a meta e o preço que valem agora (as semanas antigas não mudam)
    const [{ data: c }, { data: fr }, { data: cfg }] = await Promise.all([
      supabase.from("trafego_contas").select("funil,produto_principal,preco_produto,cpa_meta,cpa_meta_fixa").eq("id", conta).maybeSingle(),
      frente ? supabase.from("trafego_frentes").select("funil,produto_principal,preco_produto,cpa_meta,cpa_meta_fixa").eq("id", frente).maybeSingle() : Promise.resolve({ data: null }),
      supabase.from("trafego_config").select("funil,cpa_meta_pct"),
    ]);
    const base = (fr ?? c) as FunilCampos | null;
    if (!base) return;
    const campos: FunilCampos = { ...base, preco_produto: base.preco_produto == null ? null : Number(base.preco_produto), cpa_meta: base.cpa_meta == null ? null : Number(base.cpa_meta) };
    await supabase.from("trafego_semanas").insert({
      conta_id: conta, frente_id: frente, semana, ...patch,
      cpa_meta_usada: cpaMeta(campos, (cfg ?? []) as Config[]),
      preco_usado: ehContagem(campos) ? null : campos.preco_produto,
      por_id: auth.user.id,
    });
  }
  revalidatePath("/trafego");
}

export async function comentar(f: FormData): Promise<void> {
  const conta = String(f.get("conta") ?? "");
  const semana = String(f.get("semana") ?? "");
  const texto = String(f.get("texto") ?? "").trim().slice(0, 4000);
  if (!ID.test(conta) || !DATA.test(semana) || !texto) return;
  const supabase = await supabaseServer();
  const { data: auth } = await usuarioAtual();
  if (!auth.user) return;
  await supabase.from("trafego_comentarios").insert({ conta_id: conta, semana, texto, autor_id: auth.user.id });
  revalidatePath("/trafego");
}

const ACESSOS = ["conta_anuncios", "business_manager", "pixel", "pagina_facebook", "instagram", "dominio", "plataforma_vendas"];
const RESP = ["liberado", "pendente", "nao_se_aplica"];
const texto = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max) || null;

export async function salvarFicha(f: FormData): Promise<void> {
  const conta = String(f.get("conta") ?? "");
  if (!ID.test(conta)) return;
  const supabase = await supabaseServer();
  const { data: auth } = await usuarioAtual();
  if (!auth.user) return;
  const status: Record<string, string> = {};
  for (const k of ACESSOS) { const v = String(f.get("ac_" + k) ?? ""); if (RESP.includes(v)) status[k] = v; }
  await supabase.from("trafego_fichas").upsert({
    conta_id: conta,
    esteira: texto(f, "esteira", 4000),
    acessos_obs: texto(f, "acessos_obs", 2000),
    acessos_status: status,
    pasta_criativos_url: texto(f, "pasta_criativos_url", 500),
    cadencia_anuncios: texto(f, "cadencia_anuncios", 2000),
    historico: texto(f, "historico", 6000),
    pontos_atencao: texto(f, "pontos_atencao", 4000),
    atualizado_em: new Date().toISOString(),
    atualizado_por: auth.user.id,
  }, { onConflict: "conta_id" });
  revalidatePath(`/trafego/${conta}`);
}
