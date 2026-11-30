import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { dataHoraSP, ddmm, somarDias } from "@/lib/datas";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";
import { brl, COR_CLASSE, COR_ROTULO, INICIO_TRAFEGO, semaforo, sextaAtual, type Cor } from "@/lib/trafego";

export const metadata: Metadata = { title: "Pauta de segunda" };
export const dynamic = "force-dynamic";
const PESO: Record<Cor, number> = { vermelho: 0, amarelo: 1, verde: 2 };

export default async function PautaSegunda({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const eu = await pessoaAtual();
  if (!eu) redirect("/login");
  const supabase = await supabaseServer();
  const { data: papelRow } = await supabase.from("trafego_papeis").select("papel").eq("pessoa_id", eu.id).maybeSingle();
  if (!papelRow) redirect("/hoje");

  // A pauta de segunda usa a última sexta fechada; por padrão, a sexta atual
  const atual = sextaAtual();
  const p = (await searchParams).semana ?? "";
  const semana = /^\d{4}-\d{2}-\d{2}$/.test(p) && p >= INICIO_TRAFEGO && p <= atual ? p : atual;
  const [cR, sR, comR] = await Promise.all([
    supabase.from("trafego_contas").select("id,nome").eq("ativa", true).order("nome"),
    supabase.from("trafego_semanas").select("conta_id,frente_id,cpa_atual,cpa_meta_usada,semaforo_manual").eq("semana", semana),
    supabase.from("trafego_comentarios").select("id,conta_id,texto,em,autor:pessoas(apelido,nome)").eq("semana", semana).order("em"),
  ]);
  const contas = (cR.data ?? []) as { id: string; nome: string }[];
  const sems = (sR.data ?? []) as unknown as { conta_id: string; cpa_atual: number | null; cpa_meta_usada: number | null; semaforo_manual: Cor | null }[];
  const coms = (comR.data ?? []) as unknown as { id: string; conta_id: string; texto: string; em: string; autor: { apelido: string | null; nome: string } | null }[];

  // A conta assume a cor do pior funil
  const itens = contas.map((c) => {
    const cores = sems.filter((s) => s.conta_id === c.id)
      .map((s) => s.semaforo_manual ?? semaforo(s.cpa_atual == null ? null : Number(s.cpa_atual), s.cpa_meta_usada == null ? null : Number(s.cpa_meta_usada)))
      .filter((x): x is Cor => !!x);
    const cor = cores.sort((a, b) => PESO[a] - PESO[b])[0] ?? null;
    return { c, cor, coms: coms.filter((m) => m.conta_id === c.id) };
  }).filter((i) => i.cor || i.coms.length)
    .sort((a, b) => (a.cor ? PESO[a.cor] : 3) - (b.cor ? PESO[b.cor] : 3) || a.c.nome.localeCompare(b.c.nome));

  const ant = somarDias(semana, -7), prox = somarDias(semana, 7);
  return (
    <div className="mx-auto max-w-[900px]">
      <Link href="/trafego" className="label">← Tráfego</Link>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">Pauta de segunda</h1>
      <p className="mt-1 text-sm text-tx2">Contas da semana de sexta, {ddmm(semana)}, do pior semáforo para o melhor, com os comentários.</p>
      <div className="mt-4 flex gap-3">
        {ant >= INICIO_TRAFEGO ? <Link href={`/trafego/pauta?semana=${ant}`} className="btn btn-ghost">← Semana anterior</Link> : null}
        {prox <= atual ? <Link href={`/trafego/pauta?semana=${prox}`} className="btn btn-ghost">Próxima semana →</Link> : null}
      </div>
      {itens.length === 0 && <p className="mt-6 text-sm text-muted">Nada registrado nesta semana.</p>}
      <div className="mt-6 space-y-3">
        {itens.map(({ c, cor, coms: cm }) => (
          <section key={c.id} className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/trafego/${c.id}`} className="text-base font-semibold hover:underline">{c.nome}</Link>
              {cor ? <span className={`chip ${COR_CLASSE[cor]}`}>{COR_ROTULO[cor]}</span> : <span className="chip bg-panel2 text-tx3">Sem número</span>}
            </div>
            {cm.length === 0 && <p className="mt-2 text-sm text-muted">Sem comentário.</p>}
            {cm.map((m) => (
              <p key={m.id} className="mt-2 whitespace-pre-line text-sm text-tx2">
                <span className="label !normal-case !tracking-normal">{(m.autor?.apelido || m.autor?.nome || "").split(" ")[0]} · {dataHoraSP(m.em)}</span><br />{m.texto}
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
