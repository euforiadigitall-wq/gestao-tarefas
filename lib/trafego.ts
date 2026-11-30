import { hojeSP, somarDias } from "@/lib/datas";

export type PapelTrafego = "admin" | "head" | "gestor";
export type Cor = "verde" | "amarelo" | "vermelho";

export const INICIO_TRAFEGO = "2026-10-02";
export const META_PADRAO = 0.45;

export const CONTAGEM: Record<string, { un: string; plural: string }> = {
  conversa: { un: "conversa", plural: "Conversas" },
  leads: { un: "lead", plural: "Leads" },
  trial: { un: "trial", plural: "Trials" },
};

export interface Config { funil: string; cpa_meta_pct: number | null }
export interface FunilCampos {
  funil: string; produto_principal: string; preco_produto: number | null; cpa_meta: number | null; cpa_meta_fixa: boolean;
}

// Sexta-feira da semana atual, em São Paulo (mesma regra do banco: trafego_sexta_atual)
export function sextaAtual(): string {
  const [y, m, d] = hojeSP().split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return somarDias(hojeSP(), -((dow - 5 + 7) % 7));
}

export const ehContagem = (f: FunilCampos) => !!CONTAGEM[f.funil];

// Nos funis de conversa, lead e trial a meta é sempre um valor fixo por unidade
export function cpaMeta(f: FunilCampos, config: Config[]): number | null {
  if (f.cpa_meta_fixa || ehContagem(f)) return f.cpa_meta;
  if (f.preco_produto == null) return null;
  const k = config.find((c) => c.funil === f.funil);
  const pc = k && k.cpa_meta_pct != null ? Number(k.cpa_meta_pct) : META_PADRAO;
  return Math.round(Number(f.preco_produto) * pc * 100) / 100;
}

export function semaforo(cpa: number | null, meta: number | null): Cor | null {
  if (cpa == null || meta == null || meta === 0) return null;
  if (cpa <= meta * 0.9) return "verde";
  if (cpa <= meta) return "amarelo";
  return "vermelho";
}

export const brl = (v: number | null | undefined) =>
  v == null ? "–" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dec = (v: number | null | undefined, d = 2) =>
  v == null ? "–" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

// Aceita "1.234,56", "1234,56" e "1234.56"
export function lerNumero(s: string): number | null {
  let t = s.trim().replace(/[R$\s]/gi, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const v = Number(t);
  return Number.isFinite(v) && v >= 0 ? v : null;
}

export const COR_ROTULO: Record<Cor, string> = { verde: "Verde", amarelo: "Amarelo", vermelho: "Vermelho" };
export const COR_CLASSE: Record<Cor, string> = {
  verde: "bg-okbg text-ok",
  amarelo: "bg-goldbg text-gold",
  vermelho: "bg-dangerbg text-danger",
};

export const FUNIS: Record<string, string> = {
  low_ticket: "Low ticket", vsl: "VSL", perpetuo: "Perpétuo", lancamento_pago: "Lançamento pago",
  conversa: "Conversa", leads: "Leads", trial: "Start trial",
};

// Variação contra a semana anterior. Para CPA, subir é pior; para ROAS, subir é melhor.
export function variacao(atual: number | null, antes: number | null, subirEhPior: boolean): { texto: string; pior: boolean | null } | null {
  if (atual == null || antes == null || antes === 0) return null;
  const d = (atual - antes) / antes;
  if (Math.abs(d) < 0.005) return { texto: "=", pior: null };
  return { texto: `${d > 0 ? "▲" : "▼"} ${Math.round(Math.abs(d) * 100)}%`, pior: subirEhPior ? d > 0 : d < 0 };
}
