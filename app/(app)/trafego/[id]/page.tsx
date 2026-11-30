import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { dataHoraSP, ddmm } from "@/lib/datas";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";
import { brl, COR_CLASSE, COR_ROTULO, dec, semaforo, type Cor } from "@/lib/trafego";
import { salvarFicha } from "../actions";

export const metadata: Metadata = { title: "Conta de tráfego" };
export const dynamic = "force-dynamic";

const ACESSOS: [string, string][] = [
  ["conta_anuncios", "Conta de anúncios"], ["business_manager", "Business Manager"], ["pixel", "Pixel"],
  ["pagina_facebook", "Página do Facebook"], ["instagram", "Instagram"], ["dominio", "Domínio verificado"],
  ["plataforma_vendas", "Plataforma de vendas"],
];
const RESP: [string, string][] = [["liberado", "Liberado"], ["pendente", "Pendente"], ["nao_se_aplica", "Não se aplica"]];
const campo = "field !h-auto";

export default async function PaginaConta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const eu = await pessoaAtual();
  if (!eu) redirect("/login");
  const supabase = await supabaseServer();
  const { data: papelRow } = await supabase.from("trafego_papeis").select("papel").eq("pessoa_id", eu.id).maybeSingle();
  if (!papelRow) redirect("/hoje");

  const [cR, fR, sR, comR, frR] = await Promise.all([
    supabase.from("trafego_contas").select("id,nome,gestor_id,funil,produto_principal").eq("id", id).maybeSingle(),
    supabase.from("trafego_fichas").select("*").eq("conta_id", id).maybeSingle(),
    supabase.from("trafego_semanas").select("semana,frente_id,investimento,vendas,cpa_atual,roas,cpa_meta_usada,semaforo_manual").eq("conta_id", id).order("semana", { ascending: false }),
    supabase.from("trafego_comentarios").select("id,semana,texto,em,autor:pessoas(apelido,nome)").eq("conta_id", id).order("semana", { ascending: false }).order("em"),
    supabase.from("trafego_frentes").select("id,funil").eq("conta_id", id),
  ]);
  const conta = cR.data as { id: string; nome: string; gestor_id: string | null; funil: string; produto_principal: string } | null;
  if (!conta) notFound();
  const ficha = (fR.data ?? {}) as Record<string, unknown>;
  const status = (ficha.acessos_status ?? {}) as Record<string, string>;
  const semanas = (sR.data ?? []) as unknown as { semana: string; frente_id: string | null; investimento: number | null; vendas: number | null; cpa_atual: number | null; roas: number | null; cpa_meta_usada: number | null; semaforo_manual: Cor | null }[];
  const coms = (comR.data ?? []) as unknown as { id: string; semana: string; texto: string; em: string; autor: { apelido: string | null; nome: string } | null }[];
  const frentes = (frR.data ?? []) as { id: string; funil: string }[];
  const papel = papelRow.papel as string;
  const pode = papel === "admin" || papel === "head" || (papel === "gestor" && conta.gestor_id === eu.id);
  const s = (k: string) => (typeof ficha[k] === "string" ? (ficha[k] as string) : "");

  const area = (k: string, rotulo: string, linhas = 3) => (
    <label className="block">
      <span className="label block">{rotulo}</span>
      <textarea name={k} rows={linhas} defaultValue={s(k)} disabled={!pode} className={campo} />
    </label>
  );

  return (
    <div className="mx-auto max-w-[900px]">
      <Link href="/trafego" className="label">← Tráfego</Link>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">{conta.nome}</h1>
      <p className="mt-1 text-sm text-tx2">{conta.produto_principal || conta.funil}</p>

      <form action={salvarFicha} className="panel mt-6 space-y-4 p-5">
        <input type="hidden" name="conta" value={conta.id} />
        <h2 className="text-lg font-semibold">Ficha</h2>
        {area("esteira", "Esteira")}
        <label className="block">
          <span className="label block">Pasta de criativos</span>
          <input name="pasta_criativos_url" defaultValue={s("pasta_criativos_url")} disabled={!pode} className="field" />
        </label>
        {area("cadencia_anuncios", "Cadência de anúncios", 2)}
        <div>
          <span className="label block">Acessos</span>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {ACESSOS.map(([k, nome]) => (
              <label key={k} className="flex items-center justify-between gap-3 text-sm">
                {nome}
                <select name={"ac_" + k} defaultValue={status[k] ?? ""} disabled={!pode} className="h-9 rounded-lg border border-line bg-panel px-2 text-sm">
                  <option value="">Sem resposta</option>
                  {RESP.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              </label>
            ))}
          </div>
        </div>
        {area("acessos_obs", "Observação sobre acessos", 2)}
        {area("historico", "Histórico")}
        {area("pontos_atencao", "Pontos de atenção")}
        {pode && <button type="submit" className="btn btn-primary">Salvar ficha</button>}
        {ficha.atualizado_em ? <p className="label">Atualizada em {dataHoraSP(String(ficha.atualizado_em))}</p> : null}
      </form>

      <section className="panel mt-6 p-5">
        <h2 className="text-lg font-semibold">Histórico semanal</h2>
        {semanas.length === 0 ? <p className="mt-3 text-sm text-muted">Nenhuma semana registrada.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="label text-left"><th className="py-1.5 pr-3">Sexta</th><th className="pr-3">Funil</th><th className="pr-3 text-right">Invest.</th><th className="pr-3 text-right">Vendas</th><th className="pr-3 text-right">CPA</th><th className="pr-3 text-right">Meta</th><th className="pr-3 text-right">ROAS</th><th>Semáforo</th></tr></thead>
              <tbody>
                {semanas.map((w, i) => {
                  const cor = w.semaforo_manual ?? semaforo(w.cpa_atual == null ? null : Number(w.cpa_atual), w.cpa_meta_usada == null ? null : Number(w.cpa_meta_usada));
                  const fr = frentes.find((x) => x.id === w.frente_id);
                  return (
                    <tr key={i} className="border-t border-line">
                      <td className="py-1.5 pr-3">{ddmm(w.semana)}</td>
                      <td className="pr-3 text-tx2">{fr ? fr.funil : "principal"}</td>
                      <td className="mono pr-3 text-right">{brl(w.investimento == null ? null : Number(w.investimento))}</td>
                      <td className="mono pr-3 text-right">{w.vendas ?? "–"}</td>
                      <td className="mono pr-3 text-right">{brl(w.cpa_atual == null ? null : Number(w.cpa_atual))}</td>
                      <td className="mono pr-3 text-right">{brl(w.cpa_meta_usada == null ? null : Number(w.cpa_meta_usada))}</td>
                      <td className="mono pr-3 text-right">{w.roas == null ? "–" : `${dec(Number(w.roas))}x`}</td>
                      <td>{cor ? <span className={`chip ${COR_CLASSE[cor]}`}>{COR_ROTULO[cor]}</span> : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel mt-6 p-5">
        <h2 className="text-lg font-semibold">Comentários</h2>
        {coms.length === 0 && <p className="mt-3 text-sm text-muted">Nenhum comentário.</p>}
        {coms.map((m) => (
          <p key={m.id} className="mt-3 whitespace-pre-line text-sm text-tx2">
            <span className="label !normal-case !tracking-normal">Semana de {ddmm(m.semana)} · {(m.autor?.apelido || m.autor?.nome || "").split(" ")[0]} · {dataHoraSP(m.em)}</span>
            <br />{m.texto}
          </p>
        ))}
      </section>
    </div>
  );
}
