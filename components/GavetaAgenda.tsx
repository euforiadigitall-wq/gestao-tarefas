"use client";

import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { carregarTarefaGaveta } from "@/app/(app)/agenda/actions";
import { GavetaTarefa } from "@/components/GavetaTarefa";
import { TarefaCard } from "@/components/TarefaCard";
import type { Opcao, TarefaLink, TarefaView } from "@/lib/tipos";

type Dados = { t: TarefaView | null; links: TarefaLink[] };

const Abrir = createContext<(href: string) => void>(() => {});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Abre a tarefa por cima da agenda sem recarregar a página inteira: só a tarefa é buscada.
// O endereço continua mudando (?tarefa=...), então voltar, recarregar e compartilhar o link funcionam.
export function GavetaAgenda({ base, hoje, admin, pessoas, inicial, children }: {
  base: string; hoje: string; admin: boolean; pessoas: Opcao[]; inicial: Dados | null; children: React.ReactNode;
}) {
  const sp = useSearchParams();
  const pedido = sp.get("tarefa");
  const id = pedido && UUID.test(pedido) ? pedido : null;
  const [dados, setDados] = useState<Dados | null>(inicial);

  useEffect(() => {
    if (!id) { setDados(null); return; }
    if (dados?.t?.id === id) return;
    let vivo = true;
    setDados(null);
    carregarTarefaGaveta(id).then((r) => { if (vivo) setDados(r); }).catch(() => { if (vivo) setDados({ t: null, links: [] }); });
    return () => { vivo = false; };
    // dados fica fora de propósito: só reage à troca de tarefa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const abrir = (href: string) => window.history.pushState(null, "", href);
  const fechar = () => window.history.pushState(null, "", base);

  return (
    <Abrir.Provider value={abrir}>
      {children}
      {id && (
        <GavetaTarefa fecharHref={base} aoFechar={fechar}>
          {!dados ? (
            <p className="flex items-center gap-2 text-sm text-tx2"><Loader2 size={15} className="animate-spin" /> Abrindo a tarefa</p>
          ) : dados.t ? (
            <TarefaCard key={dados.t.id} t={dados.t} hoje={hoje} admin={admin} pessoas={pessoas} links={dados.links} abrirDetalhes fecharHref={base} />
          ) : (
            <p role="status" className="text-sm text-tx2">Não achei essa tarefa. Ela pode ter sido arquivada ou você não tem acesso.</p>
          )}
        </GavetaTarefa>
      )}
    </Abrir.Provider>
  );
}

// Link de tarefa: clique normal abre a gaveta na hora; ctrl, cmd ou botão do meio abrem como link comum.
export function AbrirTarefa({ href, className, rotulo, children }: { href: string; className?: string; rotulo?: string; children?: React.ReactNode }) {
  const abrir = useContext(Abrir);
  return (
    <a
      href={href}
      draggable={false}
      aria-label={rotulo}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        abrir(href);
      }}
    >
      {children}
    </a>
  );
}
