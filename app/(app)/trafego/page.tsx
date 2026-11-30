import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { dataHoraSP, ddmm, somarDias } from "@/lib/datas";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";
import {
  brl, COR_CLASSE, COR_ROTULO, cpaMeta, CONTAGEM, dec, ehContagem, INICIO_TRAFEGO, semaforo, sextaAtual,
  type Config, type Cor, type FunilCampos, type PapelTrafego,
} from "@/lib/trafego";
import { comentar, salvarSemana } from "./actions";

export const metadata: Metadata = { title: "Tráfego" };
export const dynamic = "force-dynamic";

interface Conta extends FunilCampos { id: string; nome: string; gestor_id: string | null }
interface Frente extends FunilCampos { id: string; conta_id: string }
interface Semana {
  conta_id: string; frente_id: string | null; investimento: number | null; vendas: number | null; cpa_atual: number | null;
  roas: number | null; cpa_meta_usada: number | null; semaforo_manual: Cor | null;
}
interface Comentario { id: string; conta_id: string; texto: string; em: string; autor: { apelido: string | null; nome: string } | null }

const campo = "h-9 w-24 rounded-lg border border-line bg-panel px-2.5 text-right text-sm";
const PESO: Record<Cor, number> = { vermelho: 0, amarelo: 1, verde: 2 };

export default async function PaginaTrafego({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const eu = await pessoaAtual();
  if (!eu) redirect("/login");
  const supabase = await supabaseServer();

  const { data: papelRow } = await supabase.from("trafego_papeis").select("papel").eq("pessoa_id", eu.id).maybeSingle();
  if (!papelRow) redirect("/hoje");
  const papel = papelRow.papel as PapelTrafego;

  const atual = sextaAtual();
  const pedida = (await searchParams).semana ?? "";
  const semana = /^\d{4}-\d{2}-\d{2}$/.test(pedida) && pedida >= INICIO_TRAFEGO && pedida <= atual ? pedida : atual;

  const [contasR, frentesR, semanasR, cfgR, comR] = await Promise.all([
    supabase.from("trafego_contas").select("id,nome,gestor_id,funil,produto_principal,preco_produto,cpa_meta,cpa_meta_fixa").eq("ativa", true).order("nome"),
    supabase.from("trafego_frentes").select("id,conta_id,funil,produto_principal,preco_produto,cpa_meta,cpa_meta_fixa").eq("ativa", true).order("criado_em"),
    supabase.from("trafego_semanas").select("conta_id,frente_id,investimento,vendas,cpa_atual,roas,cpa_meta_usada,semaforo_manual").eq("semana", semana),
    supabase.from("trafego_config").select("funil,cpa_meta_pct"),
    supabase.from("trafego_comentarios").select("id,conta_id,texto,em,autor:pessoas(apelido,nome)").eq("semana", semana).order("em"),
  ]);
  const erro = contasR.error || semanasR.error;
  const contas = (contasR.data ?? []) as unknown as Conta[];
  const frentes = (frentesR.data ?? []) as unknown as Frente[];
  const semanas = (semanasR.data ?? []) as unknown as Semana[];
  const config = (cfgR.data ?? []) as unknown as Config[];
  const coms = (comR.data ?? []) as unknown as Comentario[];

  const num = (v: unknown) => (v == null ? null : Number(v));
  const podeSemana = semana === atual || papel === "admin";

  const linhas = contas.flatMap((c) => {
    const funis: { fid: string | null; f: FunilCampos }[] = [
      { fid: null, f: c },
      ...frentes.filter((x) => x.conta_id === c.id).map((x) => ({ fid: x.id, f: x as FunilCampos })),
    ];
    return funis.map(({ fid, f }) => {
      const sn = semanas.find((s) => s.conta_id === c.id && (s.frente_id ?? null) === fid) ?? null;
      const meta = num(sn?.cpa_meta_usada) ?? cpaMeta({ ...f, preco_produto: num(f.preco_produto), cpa_meta: num(f.cpa_meta) }, config);
      const cpa = num(sn?.cpa_atual);
      let calc = semaforo(cpa, meta);
      if (!calc && sn && num(sn.vendas) === 0 && num(sn.investimento) != null && meta != null && Number(sn.investimento) > meta) calc = "vermelho";
      const cor = (sn?.semaforo_manual as Cor | null) ?? calc;
      const pode = podeSemana && (papel === "admin" || papel === "head" || (papel === "gestor" && c.gestor_id === eu.id));
      return { c, f, fid, sn, meta, cpa, cor, pode };
    });
  }).sort((a, b) => (a.cor ? PESO[a.cor] : 3) - (b.cor ? PESO[b.cor] : 3) || a.c.nome.localeCompare(b.c.nome));

  const anterior = somarDias(semana, -7);
  const proxima = somarDias(semana, 7);

  return (
    <div className="mx-auto max-w-[1100px]">
      <p className="label">Semáforo semanal por conta. O CPA é investimento dividido pelas vendas.</p>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">Tráfego</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {anterior >= INICIO_TRAFEGO
          ? <Link href={`/trafego?semana=${anterior}`} className="btn btn-ghost">← Semana anterior</Link>
          : <span className="btn btn-ghost opacity-40">← Semana anterior</span>}
        <span className="text-sm font-medium">Sexta, {ddmm(semana)}{semana === atual ? " (atual)" : ""}</span>
        {proxima <= atual
          ? <Link href={`/trafego?semana=${proxima}`} className="btn btn-ghost">Próxima semana →</Link>
          : <span className="btn btn-ghost opacity-40">Próxima semana →</span>}
        <Link href="/trafego/pauta" className="btn">Pauta de segunda</Link>
        {!podeSemana && <span className="label">Só leitura: semana passada</span>}
      </div>

      {erro && (
        <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">
          Não consegui carregar o Tráfego. Confira se os scripts 36, 37 e 38 foram rodados no Supabase.
        </p>
      )}
      {!erro && linhas.length === 0 && <p className="mt-6 text-sm text-muted">Nenhuma conta ativa.</p>}

      <div className="mt-6 space-y-3">
        {linhas.map(({ c, f, fid, sn, meta, cpa, cor, pode }) => {
          const cont = CONTAGEM[f.funil];
          const rotuloVendas = cont ? cont.plural : "Vendas";
          const meus = coms.filter((x) => x.conta_id === c.id);
          return (
            <section key={c.id + (fid ?? "")} className="panel p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold"><Link href={`/trafego/${c.id}`} className="hover:underline">{c.nome}</Link>{fid ? <span className="ml-2 text-sm font-normal text-tx2">{f.funil}</span> : null}</h2>
                  <p className="label !normal-case !tracking-normal">{f.produto_principal || f.funil}{ehContagem(f) ? "" : f.preco_produto != null ? ` · ${brl(num(f.preco_produto))}` : ""}</p>
                </div>
                {cor
                  ? <span className={`chip ${COR_CLASSE[cor]}`}>{COR_ROTULO[cor]}</span>
                  : <span className="chip bg-panel2 text-tx3">Sem número</span>}
              </div>

              <form action={salvarSemana} className="mt-3 flex flex-wrap items-end gap-3">
                <input type="hidden" name="conta" value={c.id} />
                <input type="hidden" name="frente" value={fid ?? ""} />
                <input type="hidden" name="semana" value={semana} />
                <label className="block">
                  <span className="label block !text-[10px]">Investimento</span>
                  <input name="investimento" inputMode="decimal" defaultValue={sn?.investimento != null ? String(sn.investimento).replace(".", ",") : ""} disabled={!pode} className={campo} />
                </label>
                <label className="block">
                  <span className="label block !text-[10px]">{rotuloVendas}</span>
                  <input name="vendas" inputMode="decimal" defaultValue={sn?.vendas != null ? String(sn.vendas).replace(".", ",") : ""} disabled={!pode} className={campo} />
                </label>
                <div className="block">
                  <span className="label block !text-[10px]">CPA</span>
                  <span className="mono flex h-9 items-center text-sm">{brl(cpa)}</span>
                </div>
                <div className="block">
                  <span className="label block !text-[10px]">Meta</span>
                  <span className="mono flex h-9 items-center text-sm">{brl(meta)}</span>
                </div>
                {!ehContagem(f) && (
                  <div className="block">
                    <span className="label block !text-[10px]">ROAS</span>
                    <span className="mono flex h-9 items-center text-sm">{sn?.roas != null ? `${dec(num(sn.roas))}x` : "–"}</span>
                  </div>
                )}
                {pode && <button type="submit" className="btn btn-primary">Salvar</button>}
              </form>

              {!fid && (
                <div className="mt-3 border-t border-line pt-3">
                  {meus.map((m) => (
                    <p key={m.id} className="mb-2 whitespace-pre-line text-sm text-tx2">
                      <span className="label !normal-case !tracking-normal">{(m.autor?.apelido || m.autor?.nome || "").split(" ")[0]} · {dataHoraSP(m.em)}</span>
                      <br />{m.texto}
                    </p>
                  ))}
                  {pode && (
                    <form action={comentar} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="conta" value={c.id} />
                      <input type="hidden" name="semana" value={semana} />
                      <textarea name="texto" rows={2} maxLength={4000} placeholder="Comentário da semana (vira a pauta de segunda)" className="field min-w-[260px] flex-1" aria-label={`Comentário de ${c.nome}`} />
                      <button type="submit" className="btn">Comentar</button>
                    </form>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
