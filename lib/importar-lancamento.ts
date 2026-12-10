// Monta, a partir da planilha .xlsx, o pacote que a função importar_lancamento (script 44) grava de uma vez.
// Aqui só se lê e se valida. Nada vai ao banco. Se houver qualquer problema, a lista de erros volta e nada é gravado.
import { lerData, normalizar } from "./csv";
import { ETAPAS, TIPOS_ENTREGAVEL, tituloEntregavel } from "./lancamentos";

export const PAPEIS_EQUIPE = ["copy", "aprovador", "design", "social", "site", "dev"] as const;
const CORES = ["azul", "verde", "roxo", "laranja", "rosa", "cinza"];
const MAX_CARDS = 100;
const MAX_TAREFAS = 300;

export interface Catalogos {
  pessoas: { id: string; nome: string; apelido: string | null }[];
  clientes: { id: string; nome: string }[];
  modelos: { id: string; nome: string }[];
}

export interface PacoteEntregavel {
  etapa: string; tipo: string; quantidade: number; rotulo: string; titulo: string;
  modelo_id: string; responsaveis: Record<string, string>; prazo: string | null; datas: string[] | null; notas: string | null;
}
export interface PacoteTarefa { titulo: string; responsavel_id: string; prazo: string | null; horario: string | null; notas: string | null }
export interface Pacote {
  lancamento: {
    cliente_id: string; nome: string; codigo: string; cor: string;
    data_inicio: string | null; data_abertura: string | null; data_fechamento: string | null;
    etapas: string[]; promocao: boolean; equipe: Record<string, string>;
  };
  entregaveis: PacoteEntregavel[];
  tarefas: PacoteTarefa[];
}
export interface Montagem {
  pacote: Pacote | null;
  erros: string[];
  ignoradas: { titulo: string; motivo: string }[]; // tarefas simples que não entram
  nomes: Record<string, string>; // id da pessoa -> nome, para a prévia
}

type Aba = { sheet: string; data: unknown[][] };

const txt = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return "";
  return String(v).replace(/\s+/g, " ").trim();
};
const txtLongo = (v: unknown): string => (v === null || v === undefined || v instanceof Date ? "" : String(v).replace(/\r\n?/g, "\n").trim());

function iso(a: number, m: number, d: number) {
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function lerDataCelula(v: unknown): string | null | "invalida" {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date) return iso(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  const r = lerData(String(v));
  return r ?? "invalida";
}

function lerHoraCelula(v: unknown): string | null | "invalida" {
  if (v === null || v === undefined || v === "") return null;
  const hm = (h: number, m: number) => (h >= 0 && h < 24 && m >= 0 && m < 60 ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : "invalida");
  if (v instanceof Date) return hm(v.getUTCHours(), v.getUTCMinutes());
  if (typeof v === "number" && v >= 0 && v < 1) { const min = Math.round(v * 1440); return hm(Math.floor(min / 60), min % 60); }
  const r = /^(\d{1,2})\s*(?::|h)\s*(\d{2})$/i.exec(String(v).trim());
  return r ? hm(+r[1], +r[2]) : "invalida";
}

export function somaDiasUteis(dia: string, n: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  let falta = n;
  while (falta > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const w = d.getUTCDay();
    if (w !== 0 && w !== 6) falta--;
  }
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

function indices(cab: unknown[]): Map<string, number> {
  const m = new Map<string, number>();
  cab.forEach((c, i) => { const k = normalizar(txt(c)); if (k && !m.has(k)) m.set(k, i); });
  return m;
}

function acharAba(abas: Aba[], ...nomes: string[]): Aba | undefined {
  return abas.find((a) => nomes.includes(normalizar(a.sheet)));
}

const linhaVazia = (l: unknown[]) => l.every((c) => c === null || c === undefined || String(c).trim() === "");

export function montarImportacao(abas: Aba[], cat: Catalogos): Montagem {
  const erros: string[] = [];
  const ignoradas: { titulo: string; motivo: string }[] = [];
  const nomes: Record<string, string> = {};
  const falha = (): Montagem => ({ pacote: null, erros, ignoradas, nomes });

  // Pessoa: nome inteiro, apelido ou primeiro nome (só se for único). Nunca por prefixo.
  const achaPessoa = (valor: string): { id: string } | "ambigua" | null => {
    const n = normalizar(valor);
    if (!n) return null;
    const exato = cat.pessoas.filter((p) => normalizar(p.nome) === n || (p.apelido && normalizar(p.apelido) === n));
    if (exato.length === 1) return exato[0];
    if (exato.length > 1) return "ambigua";
    const prim = cat.pessoas.filter((p) => normalizar(p.nome).split(" ")[0] === n);
    if (prim.length === 1) return prim[0];
    return prim.length > 1 ? "ambigua" : null;
  };
  const pessoa = (valor: string, onde: string): string | null => {
    const r = achaPessoa(valor);
    if (r === null) { erros.push(`${onde}: não achei a pessoa "${valor}" no cadastro.`); return null; }
    if (r === "ambigua") { erros.push(`${onde}: "${valor}" combina com mais de uma pessoa. Escreva o nome completo.`); return null; }
    const p = cat.pessoas.find((x) => x.id === r.id)!;
    nomes[p.id] = p.apelido || p.nome;
    return p.id;
  };

  // ---------- Aba 1: Lançamento ----------
  const aLanc = acharAba(abas, "lancamento");
  if (!aLanc) { erros.push('Falta a aba "Lançamento".'); return falha(); }
  const iL = indices(aLanc.data[0] ?? []);
  const linhaL = aLanc.data.slice(1).find((l) => !linhaVazia(l));
  if (!linhaL) { erros.push('A aba "Lançamento" precisa de uma linha com os dados.'); return falha(); }
  const cL = (nome: string) => linhaL[iL.get(normalizar(nome)) ?? -1];
  const eL = (m: string) => erros.push(`Lançamento: ${m}`);

  const clienteNome = txt(cL("Cliente"));
  const cliente = cat.clientes.find((c) => normalizar(c.nome) === normalizar(clienteNome));
  if (!clienteNome) eL("falta o cliente."); else if (!cliente) eL(`o cliente "${clienteNome}" não está cadastrado.`);
  const nome = txt(cL("Nome"));
  if (!nome) eL("falta o nome.");
  const codigo = txt(cL("Código"));
  if (!codigo) eL("falta o código."); else if (codigo.length > 14) eL("use no máximo 14 caracteres no código.");
  const cor = normalizar(txt(cL("Cor"))) || "azul";
  if (!CORES.includes(cor)) eL(`cor "${txt(cL("Cor"))}" inválida. Use: ${CORES.join(", ")}.`);

  const datas: Record<string, string | null> = {};
  for (const [k, rot] of [["inicio", "Início"], ["abertura", "Abertura do carrinho"], ["fechamento", "Fechamento"]] as const) {
    const r = lerDataCelula(cL(rot));
    if (r === "invalida") { eL(`${rot} não é uma data válida (use dd/mm/aaaa).`); datas[k] = null; } else datas[k] = r;
  }
  if (datas.abertura && datas.fechamento && datas.fechamento < datas.abertura) eL("o fechamento não pode ser antes da abertura do carrinho.");

  const etapasTxt = txt(cL("Etapas ligadas"));
  const etapas: string[] = [];
  for (const parte of etapasTxt.split(/[,;+]|\s+e\s+/).map((x) => normalizar(x)).filter(Boolean)) {
    const e = ETAPAS.find((x) => normalizar(x.nome) === parte || x.id.replace(/_/g, " ") === parte);
    if (!e) eL(`etapa "${parte}" desconhecida. Use: ${ETAPAS.map((x) => x.nome.toLowerCase()).join(", ")}.`);
    else if (!etapas.includes(e.id)) etapas.push(e.id);
  }
  if (!etapasTxt) eL("falta ligar as etapas.");
  const promo = ["sim", "s", "true", "1"].includes(normalizar(txt(cL("Promoção explícita"))));

  const equipe: Record<string, string> = {};
  for (const papel of PAPEIS_EQUIPE) {
    const v = txt(cL(papel[0].toUpperCase() + papel.slice(1)));
    if (!v) continue;
    const id = pessoa(v, `Lançamento, coluna ${papel[0].toUpperCase() + papel.slice(1)}`);
    if (id) equipe[papel] = id;
  }

  // ---------- Aba 2: Entregáveis ----------
  const entregaveis: PacoteEntregavel[] = [];
  const aEnt = acharAba(abas, "entregaveis");
  if (!aEnt) erros.push('Falta a aba "Entregáveis".');
  else {
    const iE = indices(aEnt.data[0] ?? []);
    aEnt.data.slice(1).forEach((l, k) => {
      if (linhaVazia(l)) return;
      const n = k + 2;
      const c = (nome: string) => l[iE.get(normalizar(nome)) ?? -1];
      const onde = `Entregáveis, linha ${n}`;
      const antes = erros.length;
      const etapaTxt = normalizar(txt(c("Etapa")));
      const etapa = ETAPAS.find((x) => normalizar(x.nome) === etapaTxt || x.id.replace(/_/g, " ") === etapaTxt);
      if (!etapa) erros.push(`${onde}: etapa "${txt(c("Etapa"))}" desconhecida.`);
      else if (!etapas.includes(etapa.id)) erros.push(`${onde}: a etapa "${etapa.nome}" não está em "Etapas ligadas" da aba Lançamento.`);
      const tipoTxt = normalizar(txt(c("Tipo")));
      const tipo = TIPOS_ENTREGAVEL.find((t) => normalizar(t.nome) === tipoTxt || t.id.replace(/_/g, " ") === tipoTxt);
      if (!tipo) erros.push(`${onde}: tipo "${txt(c("Tipo"))}" desconhecido. Use: ${TIPOS_ENTREGAVEL.map((t) => t.nome).join(", ")}.`);
      const qtd = Number(txt(c("Quantidade")).replace(",", "."));
      if (!Number.isInteger(qtd) || qtd < 1 || qtd > 500) erros.push(`${onde}: quantidade precisa ser um número inteiro de 1 a 500.`);
      // "Tipo de peça" é opcional: sem ele vale o padrão do tipo do entregável (ex.: Páginas e ManyChat usam "Site com copy, sem revisão")
      const pecaTxt = txt(c("Tipo de peça"));
      const nomePeca = pecaTxt || tipo?.modelo || "";
      const modelo = nomePeca ? cat.modelos.find((m) => normalizar(m.nome) === normalizar(nomePeca)) : undefined;
      if (tipo && !modelo) erros.push(`${onde}: o tipo de peça "${nomePeca}" não existe ou está inativo.`);

      const resp: Record<string, string> = {};
      for (const papel of PAPEIS_EQUIPE) {
        const v = txt(c(papel[0].toUpperCase() + papel.slice(1)));
        if (!v) continue;
        const id = pessoa(v, `${onde}, coluna ${papel[0].toUpperCase() + papel.slice(1)}`);
        if (!id) continue;
        // Na esteira de Anúncio quem publica é o tráfego, não o social: o nome que estiver em Social vale para o tráfego.
        if (papel === "social" && tipo?.id === "anuncios") resp.trafego = id; else resp[papel] = id;
      }
      const prazo = lerDataCelula(c("Prazo final"));
      if (prazo === "invalida") erros.push(`${onde}: prazo final inválido (use dd/mm/aaaa).`);
      // "Datas das etapas": uma data por etapa da peça, em ordem, separadas por ponto e vírgula (ex.: 18/12; 07/01; 11/01)
      let datas: string[] | null = null;
      const datasTxt = txtLongo(c("Datas das etapas"));
      if (datasTxt) {
        const lidas = datasTxt.split(/[;|\n>]+/).map((x) => x.trim()).filter(Boolean).map((x) => lerData(x));
        if (lidas.length === 0 || lidas.some((d) => !d)) erros.push(`${onde}: "Datas das etapas" inválidas (use dd/mm/aaaa separadas por ponto e vírgula).`);
        else if (lidas.some((d, i) => i > 0 && d! < lidas[i - 1]!)) erros.push(`${onde}: "Datas das etapas" estão fora de ordem.`);
        else datas = lidas as string[];
      }
      const notas = txtLongo(c("Observações"));
      if (notas.length > 2000) erros.push(`${onde}: observações com mais de 2000 caracteres.`);
      const titulo = (txt(c("Título")) || (tipo && etapa && Number.isInteger(qtd) ? tituloEntregavel(qtd, tipo.id, etapa.id) : "")).slice(0, 200);
      if (!titulo) erros.push(`${onde}: sem título.`);

      if (erros.length === antes && etapa && tipo && modelo) {
        entregaveis.push({
          etapa: etapa.id, tipo: tipo.id, quantidade: qtd, rotulo: txt(c("Rótulo")).slice(0, 80), titulo,
          modelo_id: modelo.id, responsaveis: resp, prazo: datas ? datas[datas.length - 1] : (prazo as string | null), datas, notas: notas || null,
        });
      }
    });
    if (entregaveis.length > MAX_CARDS) erros.push(`Use no máximo ${MAX_CARDS} entregáveis por planilha.`);
  }

  // ---------- Aba 3: Tarefas simples (opcional) ----------
  const tarefas: PacoteTarefa[] = [];
  const aTar = acharAba(abas, "tarefas simples", "tarefas");
  if (aTar) {
    const iT = indices(aTar.data[0] ?? []);
    const bruto: { n: number; titulo: string; resp: string; prazo: string | null; horario: string | null; notas: string | null }[] = [];
    aTar.data.slice(1).forEach((l, k) => {
      if (linhaVazia(l)) return;
      const n = k + 2;
      const c = (nome: string) => l[iT.get(normalizar(nome)) ?? -1];
      const onde = `Tarefas simples, linha ${n}`;
      const titulo = txt(c("Título"));
      if (!titulo) { erros.push(`${onde}: falta o título.`); return; }
      if (titulo.length > 200) { erros.push(`${onde}: título com mais de 200 caracteres.`); return; }
      const respTxt = txt(c("Responsável"));
      if (!respTxt) { erros.push(`${onde}: falta o responsável.`); return; }
      const prazo = lerDataCelula(c("Prazo"));
      if (prazo === "invalida") { erros.push(`${onde}: prazo inválido (use dd/mm/aaaa).`); return; }
      const horario = lerHoraCelula(c("Horário"));
      if (horario === "invalida") { erros.push(`${onde}: horário inválido (use hh:mm).`); return; }
      if (horario && !prazo) { erros.push(`${onde}: horário sem prazo.`); return; }
      const notas = txtLongo(c("Observações"));
      if (notas.length > 2000) { erros.push(`${onde}: observações com mais de 2000 caracteres.`); return; }
      bruto.push({ n, titulo, resp: respTxt, prazo: prazo as string | null, horario: horario as string | null, notas: notas || null });
    });
    if (bruto.length > MAX_TAREFAS) erros.push(`Use no máximo ${MAX_TAREFAS} tarefas simples por planilha.`);

    // Títulos iguais ganham a data no fim, senão a Ponte e a checagem de duplicadas juntam tudo em uma
    const contagem = new Map<string, number>();
    for (const t of bruto) contagem.set(normalizar(t.titulo), (contagem.get(normalizar(t.titulo)) ?? 0) + 1);

    // Tarefas que o checklist automático do lançamento já cobre (mesma ação, mesma data, mesma pessoa)
    const dev = equipe.dev;
    const aposFechar = datas.fechamento ? somaDiasUteis(datas.fechamento, 1) : null;
    const EQUIV: { re: RegExp; dia: string | null; item: string }[] = [
      { re: /trocar (o )?nome.*grupo/, dia: datas.abertura, item: 'Trocar o nome do grupo' },
      { re: /desligar.*gatilho.*manychat/, dia: aposFechar, item: 'Desligar o gatilho do ManyChat' },
      { re: /link da bio/, dia: aposFechar, item: 'Trocar o link da bio' },
    ];

    for (const t of bruto) {
      const r = achaPessoa(t.resp);
      if (r === null) { ignoradas.push({ titulo: t.titulo, motivo: `"${t.resp}" não está no cadastro` }); continue; }
      if (r === "ambigua") { erros.push(`Tarefas simples, linha ${t.n}: "${t.resp}" combina com mais de uma pessoa.`); continue; }
      const p = cat.pessoas.find((x) => x.id === r.id)!;
      nomes[p.id] = p.apelido || p.nome;
      const eq = EQUIV.find((e) => e.dia && t.prazo === e.dia && dev && p.id === dev && e.re.test(normalizar(t.titulo)));
      if (eq) { ignoradas.push({ titulo: t.titulo, motivo: `o checklist do lançamento já tem "${eq.item}" nessa data, com a mesma pessoa` }); continue; }
      const repetido = (contagem.get(normalizar(t.titulo)) ?? 0) > 1 && t.prazo;
      tarefas.push({ titulo: (repetido ? `${t.titulo} (${ddmm(t.prazo!)})` : t.titulo).slice(0, 200), responsavel_id: p.id, prazo: t.prazo, horario: t.horario, notas: t.notas });
    }
  }

  if (erros.length > 0 || !cliente) return falha();
  return {
    pacote: {
      lancamento: {
        cliente_id: cliente.id, nome, codigo, cor, data_inicio: datas.inicio, data_abertura: datas.abertura,
        data_fechamento: datas.fechamento, etapas, promocao: promo, equipe,
      },
      entregaveis, tarefas,
    },
    erros, ignoradas, nomes,
  };
}
