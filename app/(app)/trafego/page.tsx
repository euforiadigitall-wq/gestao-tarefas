import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Acordeao } from "@/components/trafego/Acordeao";
import { FiltrosTrafego } from "@/components/trafego/FiltrosTrafego";
import { COLUNAS, LinhaNumeros, type DadosLinha } from "@/components/trafego/LinhaNumeros";
import { dataHoraSP, dias, ddmm, diaSP, hojeSP, somarDias } from "@/lib/datas";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";
import {
  brl, CONTAGEM, COR_ROTULO, cpaMeta, dec, ehContagem, FUNIS, INICIO_TRAFEGO, semaforo, sextaAtual, variacao,
  type Config, type Cor, type FunilCampos, type PapelTrafego,
} from "@/lib/trafego";
import { comentar } from "./actions";

export const metadata: Metadata = { title: "Tráfego" };
export const dynamic = "force-dynamic";

interface Conta extends FunilCampos { id: string; nome: string; gestor_id: string | null }
interface Frente extends FunilCampos { id: string; conta_id: string }
interface Semana {
  conta_id: string; frente_id: string | null; investimento: number | null; vendas: number | null; cpa_atual: number | null;
  roas: number | null; cpa_meta_usada: number | null; criativos_ativos: number | null; semaforo_manual: Cor | null;
}
interface Comentario { id: string; conta_id: string; texto: string; em: string; autor: { apelido: string | null; nome: string } | null }
type Pessoa = { id: string; apelido: string | null; nome: string };

const PESO: Record<Cor, number> = { vermelho: 0, amarelo: 1, verde: 2 };
const num = (v: unknown) => (v == null ? null : Number(v));
const virgula = (v: unknown) => (v == null ? "" : String(v).replace(".", ","));
const primeiro = (p?: Pessoa | null) => (p ? (p.apelido || p.nome).split(" ")[0] : "Sem gestor");

export default async function PaginaTrafego({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const eu = await pessoaAtual();
  if (!eu) redirect("/login");
  const supabase = await supabaseServer();

  const { data: papelRow } = await supabase.from("trafego_papeis").select("papel").eq("pessoa_id", eu.id).maybeSingle();
  if (!papelRow) redirect("/hoje");
  const papel = papelRow.papel as PapelTrafego;

  const q = await searchParams;
  const atual = sextaAtual();
  const semana = q.semana && /^\d{4}-\d{2}-\d{2}$/.test(q.semana) && q.semana >= INICIO_TRAFEGO && q.semana <= atual ? q.semana : atual;
  const anterior = somarDias(semana, -7);
  const proxima = somarDias(semana, 7);

  const [contasR, frentesR, semanasR, antR, todasR, cfgR, comR, pesR] = await Promise.all([
    supabase.from("trafego_contas").select("id,nome,gestor_id,funil,produto_principal,preco_produto,cpa_meta,cpa_meta_fixa").eq("ativa", true).order("nome"),
    supabase.from("trafego_frentes").select("id,conta_id,funil,produto_principal,preco_produto,cpa_meta,cpa_meta_fixa").eq("ativa", true).order("criado_em"),
    supabase.from("trafego_semanas").select("conta_id,frente_id,investimento,vendas,cpa_atual,roas,cpa_meta_usada,criativos_ativos,semaforo_manual").eq("semana", semana),
    anterior >= INICIO_TRAFEGO
      ? supabase.from("trafego_semanas").select("conta_id,frente_id,cpa_atual,roas").eq("semana", anterior)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("trafego_semanas").select("conta_id,em").order("em", { ascending: false }),
    supabase.from("trafego_config").select("funil,cpa_meta_pct"),
    supabase.from("trafego_comentarios").select("id,conta_id,texto,em,autor:pessoas(apelido,nome)").eq("semana", semana).order("em"),
    supabase.from("pessoas").select("id,apelido,nome"),
  ]);
  const erro = contasR.error || semanasR.error;
  const contas = (contasR.data ?? []) as unknown as Conta[];
  const frentes = (frentesR.data ?? []) as unknown as Frente[];
  const semanas = (semanasR.data ?? []) as unknown as Semana[];
  const anteriores = (antR.data ?? []) as unknown as { conta_id: string; frente_id: string | null; cpa_atual: number | null; roas: number | null }[];
  const config = (cfgR.data ?? []) as unknown as Config[];
  const coms = (comR.data ?? []) as unknown as Comentario[];
  const pessoas = (pesR.data ?? []) as unknown as Pessoa[];
  const nomeDe = new Map(pessoas.map((p) => [p.id, p]));
  const ultima = new Map<string, string>();
  for (const r of (todasR.data ?? []) as unknown as { conta_id: string; em: string }[]) if (!ultima.has(r.conta_id)) ultima.set(r.conta_id, r.em);
  const hoje = hojeSP();
  const podeSemana = semana === atual || papel === "admin";

  // Uma linha por funil; a conta assume a cor do pior funil
  const itens = contas.map((c) => {
    const funis: { fid: string | null; f: FunilCampos }[] = [
      { fid: null, f: c },
      ...frentes.filter((x) => x.conta_id === c.id).map((x) => ({ fid: x.id, f: x as FunilCampos })),
    ];
    const pode = podeSemana && (papel === "admin" || papel === "head" || (papel === "gestor" && c.gestor_id === eu.id));
    const linhas = funis.map(({ fid, f }) => {
      const campos: FunilCampos = { ...f, preco_produto: num(f.preco_produto), cpa_meta: num(f.cpa_meta) };
      const sn = semanas.find((s) => s.conta_id === c.id && (s.frente_id ?? null) === fid) ?? null;
      const ant = anteriores.find((s) => s.conta_id === c.id && (s.frente_id ?? null) === fid) ?? null;
      const meta = num(sn?.cpa_meta_usada) ?? cpaMeta(campos, config);
      const cpa = num(sn?.cpa_atual);
      let calc = semaforo(cpa, meta);
      if (!calc && sn && num(sn.vendas) === 0 && num(sn.investimento) != null && meta != null && Number(sn.investimento) > meta) calc = "vermelho";
      const manual = (sn?.semaforo_manual as Cor | null) ?? null;
      const cor = manual ?? calc;
      const cont = CONTAGEM[f.funil];
      const d: DadosLinha = {
        contaId: c.id, frenteId: fid, semana, rotulo: fid ? (f.produto_principal || FUNIS[f.funil] || "Segundo funil") : c.nome,
        sub: fid ? null : (f.produto_principal || null), funil: FUNIS[f.funil] ?? (f.funil || "–"),
        preco: brl(campos.preco_produto), meta: brl(meta),
        investimento: virgula(sn?.investimento), vendas: virgula(sn?.vendas), criativos: virgula(sn?.criativos_ativos),
        cpa: brl(cpa), cpaVar: variacao(cpa, num(ant?.cpa_atual), true),
        roas: num(sn?.roas) == null ? "–" : dec(num(sn?.roas)), roasVar: variacao(num(sn?.roas), num(ant?.roas), false),
        contagem: ehContagem(campos),
        semNumeroRotulo: cpa == null && sn && num(sn.vendas) === 0 && num(sn.investimento) != null ? (cont ? `Sem ${cont.un}` : "Sem venda") : null,
        cor, corRotulo: cor ? COR_ROTULO[cor] : "Sem dado", manual: manual ?? "",
        autoRotulo: calc ? `Auto: ${COR_ROTULO[calc]}` : "Auto: sem dado",
        ultima: "", velha: false, pode, principal: !fid,
      };
      return { d, cor, semNumero: !sn || num(sn.investimento) == null, funil: f.funil };
    });
    const cores = linhas.map((l) => l.cor).filter((x): x is Cor => !!x).sort((a, b) => PESO[a] - PESO[b]);
    const em = ultima.get(c.id) ?? null;
    const nDias = em ? dias(hoje, diaSP(em)) : null;
    linhas[0].d.ultima = em ? ddmm(diaSP(em)) + (nDias != null && nDias > 7 ? ` · há ${nDias} dias` : "") : "Nunca";
    linhas[0].d.velha = nDias == null || nDias > 7;
    return { c, linhas, cor: cores[0] ?? null, semNumero: linhas.some((l) => l.semNumero), em, pode };
  });

  // Filtros e ordem
  const ordem = q.ordem === "conta" || q.ordem === "atualizacao" ? q.ordem : "semaforo";
  const filtradas = itens.filter((i) =>
    (!q.gestor || (q.gestor === "sem" ? !i.c.gestor_id : i.c.gestor_id === q.gestor)) &&
    (!q.conta || i.c.id === q.conta) &&
    (!q.funil || i.linhas.some((l) => l.funil === q.funil)) &&
    (!q.cor || (q.cor === "sem" ? !i.cor : i.cor === q.cor)) &&
    (q.pend !== "1" || i.semNumero),
  ).sort((a, b) => {
    if (ordem === "semaforo") { const d = (a.cor ? PESO[a.cor] : 3) - (b.cor ? PESO[b.cor] : 3); if (d) return d; }
    if (ordem === "atualizacao") { const d = (a.em ?? "").localeCompare(b.em ?? ""); if (d) return d; }
    return a.c.nome.localeCompare(b.c.nome, "pt-BR");
  });

  const grupos = new Map<string, typeof filtradas>();
  for (const i of filtradas) { const k = i.c.gestor_id ?? ""; grupos.set(k, [...(grupos.get(k) ?? []), i]); }
  const ordenados = [...grupos.entries()].sort(([a], [b]) => a === "" ? 1 : b === "" ? -1 : primeiro(nomeDe.get(a)).localeCompare(primeiro(nomeDe.get(b)), "pt-BR"));

  const gestores = [...new Set(contas.map((c) => c.gestor_id).filter((x): x is string => !!x))]
    .map((id) => ({ id, nome: primeiro(nomeDe.get(id)) })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const funisUsados = [...new Set([...contas.map((c) => c.funil), ...frentes.map((f) => f.funil)].filter(Boolean))].map((id) => ({ id, nome: FUNIS[id] ?? id }));

  // Faixa de pendências da semana atual
  let faixa: string | null = null;
  if (semana === atual) {
    const minhas = itens.filter((i) => i.c.gestor_id === eu.id);
    const pend = (l: typeof itens) => l.filter((i) => i.semNumero);
    if (minhas.length) {
      const n = pend(minhas).length;
      faixa = n ? `${n === 1 ? "Falta 1 conta sua" : `Faltam ${n} contas suas`} sem número desta semana. Prazo: sexta, ${ddmm(atual)}, às 16h.` : "Todas as suas contas estão com os números desta semana.";
    } else if (papel === "admin" || papel === "head") {
      const todas = pend(itens);
      if (!todas.length) faixa = "Todas as contas estão com os números desta semana.";
      else {
        const por = new Map<string, number>();
        for (const i of todas) { const k = primeiro(nomeDe.get(i.c.gestor_id ?? "")); por.set(k, (por.get(k) ?? 0) + 1); }
        faixa = `${todas.length === 1 ? "Falta 1 conta" : `Faltam ${todas.length} contas`} sem número desta semana: ${[...por.entries()].map(([k, n]) => `${k} ${n}`).join(", ")}. Prazo: sexta, ${ddmm(atual)}, às 16h.`;
      }
    }
  }
  const cab = "label !text-[10px]";

  return (
    <div className="mx-auto max-w-[1300px]">
      <p className="label">Semáforo semanal por conta. O CPA é o investimento dividido pelas vendas.</p>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">Tráfego</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {anterior >= INICIO_TRAFEGO ? <Link href={`/trafego?semana=${anterior}`} className="btn btn-ghost">← Semana anterior</Link> : <span className="btn btn-ghost opacity-40">← Semana anterior</span>}
        <span className="text-sm font-medium">Sexta, {ddmm(semana)}{semana === atual ? " (atual)" : ""}</span>
        {proxima <= atual ? <Link href={`/trafego?semana=${proxima}`} className="btn btn-ghost">Próxima semana →</Link> : <span className="btn btn-ghost opacity-40">Próxima semana →</span>}
        <Link href="/trafego/pauta" className="btn">Pauta de segunda</Link>
        {!podeSemana && <span className="label">Só leitura: semana passada</span>}
      </div>

      {faixa && <p className="mt-4 rounded-lg border border-line bg-panel px-4 py-2.5 text-sm">{faixa}</p>}

      <div className="mt-4"><FiltrosTrafego gestores={gestores} contas={contas.map((c) => ({ id: c.id, nome: c.nome }))} funis={funisUsados} /></div>

      {erro && <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">Não consegui carregar o Tráfego. Confira se os scripts 36, 37 e 38 foram rodados no Supabase.</p>}
      {!erro && filtradas.length === 0 && <p className="mt-6 text-sm text-muted">Nenhuma conta com esses filtros.</p>}

      <div className="mt-5 overflow-x-auto">
        <div className="min-w-[1180px]">
          {filtradas.length > 0 && (
            <div className={`${COLUNAS} px-3 pb-1.5`}>
              <span className={cab}>Conta</span><span className={cab}>Funil</span><span className={`${cab} text-right`}>Preço</span><span className={`${cab} text-right`}>Meta</span>
              <span className={`${cab} text-right`}>Investimento</span><span className={`${cab} text-right`}>Vendas</span><span className={`${cab} text-right`}>CPA</span>
              <span className={`${cab} text-right`}>ROAS</span><span className={`${cab} text-right`}>Criativos</span><span className={cab}>Semáforo</span><span className={cab}>Atualizado</span>
            </div>
          )}
          {ordenados.map(([gid, lista]) => {
            const vermelhas = lista.filter((i) => i.cor === "vermelho").length;
            return (
              <section key={gid || "sem"} className="mb-5">
                <h2 className="mb-1.5 flex flex-wrap items-baseline gap-3 px-1 text-base font-semibold">
                  {gid ? primeiro(nomeDe.get(gid)) : "Sem gestor"}
                  <span className="label !normal-case !tracking-normal">{lista.length} {lista.length === 1 ? "conta" : "contas"}</span>
                  {vermelhas > 0 && <span className="chip bg-dangerbg text-danger">{vermelhas} em vermelho</span>}
                </h2>
                <div className="panel overflow-hidden">
                  {lista.map((i) => {
                    const extras = i.linhas.length - 1;
                    const meus = coms.filter((m) => m.conta_id === i.c.id);
                    const rotulo = [extras ? `${extras} ${extras === 1 ? "funil" : "funis"}` : "", meus.length ? `${meus.length} ${meus.length === 1 ? "comentário" : "comentários"}` : "", !extras && !meus.length ? "Comentar" : ""].filter(Boolean).join(" · ");
                    return (
                      <Acordeao key={i.c.id} rotulo={rotulo} cabecalho={<LinhaNumeros d={i.linhas[0].d} />}>
                        {i.linhas.slice(1).map((l) => <LinhaNumeros key={l.d.frenteId} d={l.d} />)}
                        <div className="px-3 pt-2">
                          {meus.map((m) => (
                            <p key={m.id} className="mb-2 whitespace-pre-line text-sm text-tx2">
                              <span className="label !normal-case !tracking-normal">{primeiro(m.autor as Pessoa | null)} · {dataHoraSP(m.em)}</span><br />{m.texto}
                            </p>
                          ))}
                          {i.pode && (
                            <form action={comentar} className="flex flex-wrap items-end gap-2">
                              <input type="hidden" name="conta" value={i.c.id} />
                              <input type="hidden" name="semana" value={semana} />
                              <textarea name="texto" rows={2} maxLength={4000} placeholder="Comentário da semana (vira a pauta de segunda)" className="field min-w-[260px] flex-1" aria-label={`Comentário de ${i.c.nome}`} />
                              <button type="submit" className="btn">Comentar</button>
                            </form>
                          )}
                          <Link href={`/trafego/${i.c.id}`} className="mt-2 inline-block text-xs text-tx2 underline">Abrir ficha e histórico de {i.c.nome}</Link>
                        </div>
                      </Acordeao>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
