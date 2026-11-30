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
  const inv = lerNumero(String(f.get("investimento") ?? ""));
  const vendas = lerNumero(String(f.get("vendas") ?? ""));

  const supabase = await supabaseServer();
  const { data: auth } = await usuarioAtual();
  if (!auth.user) return;

  const { data: existente } = await supabase.from("trafego_semanas").select("id")
    .eq("conta_id", conta).eq("semana", semana)
    .filter("frente_id", frente ? "eq" : "is", frente ?? "null").maybeSingle();

  if (existente) {
    await supabase.from("trafego_semanas").update({ investimento: inv, vendas, por_id: auth.user.id, em: new Date().toISOString() }).eq("id", existente.id);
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
      conta_id: conta, frente_id: frente, semana, investimento: inv, vendas,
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
