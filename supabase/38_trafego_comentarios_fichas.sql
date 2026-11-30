-- Tráfego: importa os 64 comentários e as 12 fichas do painel antigo. Pode rodar mais de uma vez (não duplica).
-- Rode depois do 37. O horário original dos comentários e o autor ficam como no painel.

insert into gestao.trafego_comentarios (legado_id, conta_id, semana, autor_id, texto, em, editado_em)
select v.legado_id,
  (select c.id from gestao.trafego_contas c where c.legado_id = v.conta limit 1),
  v.semana::date,
  (select p.id from gestao.pessoas p where lower(p.apelido) = v.autor limit 1),
  v.texto, v.em::timestamptz, v.editado::timestamptz
from (values
  ($c$0hr1zsvymq2t8y3qlzrw$c$, $c$paula$c$, $c$2026-10-02$c$, $c$matheus$c$, $c$2026-10-07T19:05:33.499Z$c$, null, $c$Nova campanha dia 07/10/26 para a LP V2 com segmentação de sugestão e 3 criativos que já venderam.$c$),
  ($c$0p2i0imyet1lxy6crzzp$c$, $c$paula$c$, $c$2026-10-16$c$, $c$matheus$c$, $c$2026-10-20T21:17:35.349Z$c$, null, $c$Subido nova campanha de teste de criativos com 5 criativos novos CBO 1-5-1 40/dia$c$),
  ($c$0var200k5s67h6ybk71o$c$, $c$mbw$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-12T17:21:08.556Z$c$, null, $c$Custo alto devido a falta de criativos.$c$),
  ($c$1dqr8dpcf2bhs6s85rp0$c$, $c$benine$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-16T11:29:07.191Z$c$, null, $c$Melhor criativo: https://fb.me/adspreview/facebook/1ThUcIH2CWoioyl$c$),
  ($c$1quh7lwg8lzss8bzt03s$c$, $c$luana$c$, $c$2026-10-16$c$, $c$jony$c$, $c$2026-10-16T13:00:24.553Z$c$, null, $c$A queda veio do engajamento com os anúncios e do tráfego que chega à página. A taxa de cliques caiu 23% e a proporção de visitantes que iniciam o checkout caiu de 17% para 10%. Quem chega ao checkout continua comprando na mesma proporção. Além disso, a estrutura de escala, que vinha tendo os melhores resultados, perdeu orçamento e teve muitas alterações. A verba ficou espalhada em testes que trouxeram poucas compras.

Próximos passos:
Voltar a concentrar a verba na estrutura de escala e mexer menos no orçamento dela.
Fazer menos testes ao mesmo tempo.$c$),
  ($c$2ekkpdmvruid2u0agxra$c$, $c$karina$c$, $c$2026-10-02$c$, $c$jony$c$, $c$2026-10-02T22:12:45.314Z$c$, null, $c$Durante a semana fizemos uma série de testes de criativos para validar.

Tivemos um criativo que gerou 3 vendas, sendo:
01 - https://fb.me/adspreview/facebook/2m5R6eGnWga2Xvr / Custo por compra: R$42,29

Seguiremos com mais testes, para validação de mais criativos para formar uma outra campanha de escala mundial.$c$),
  ($c$2mngobk16o4kupdmfya0$c$, $c$paula$c$, $c$2026-11-06$c$, $c$matheus$c$, $c$2026-11-08T17:34:08.704Z$c$, $c$2026-11-08T17:37:24.143Z$c$, $c$Ajustes e Otimizações - Dia: 03.11 | Plataforma: Meta
Pausadas todas as campanhas de Low-Ticket. Subido uma nova campanha CBO 1-4-1 R$ 30/dia com criativos em vídeos para o consultório. Objetivo de Engajamento com mensagens no WhatsApp.$c$),
  ($c$3neqzpxmui2u3k6f1mjg$c$, $c$luana$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T11:16:37.184Z$c$, null, $c$Valor investido: R$ 909,09
Vendas: 17
Custo por Venda: R$ 53,48
Roas: 1,50
Valor de Resultados: R$ 1.367,66

A semana começou com o orçamento reduzido, vindo dos cortes de 27 a 29/10. Em 01/11 não houve venda, mas 02/11 foi o melhor dia: 4 vendas a R$ 16,80 e Roas de 5,05. De 03 a 05/11 a conta vendeu de 1 a 3 por dia, com Roas entre 1,10 e 2,81. Em 06 e 07/11 o investimento subiu e as vendas se mantiveram em 3 por dia, com custo perto de R$ 50. Em 08/11.
Melhor criativo: https://fb.me/adspreview/facebook/2jObEXqqDMEZcD9$c$),
  ($c$4b9qvoy9k7hy6yg7uki2$c$, $c$gabriela$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-10-30T12:54:37.496Z$c$, null, $c$Feedback da qualidade dos leads: Dia 19 a 26/10: 

85contatos 
24 conversas com seguimentos
05  primeiras sessões agendadas ( 3 atendimentos acessível/ 2 atendimento Gabri$c$),
  ($c$5c1ckzg2oh1jdug06o08$c$, $c$luis-scheid$c$, $c$2026-11-27$c$, $c$jony$c$, $c$2026-11-30T03:38:17.799Z$c$, null, $c$Valor investido: R$ 117,48
Vendas: 0
Custo por Venda: sem vendas no período
Roas: 0,00
Valor de Resultados: R$ 0,00

A campanha 23.11 [VENDAS] - BLACK FRIDAY entrou no ar em 23/11 e rodou normalmente até 25/11. A partir de 26/11 a conta rodou pouco por causa de um erro de pagamento no cartão, e a veiculação praticamente parou até a campanha ser pausada em 28/11. No período foram 13 visitas na página e 1 início de checkout, sem vendas.$c$),
  ($c$6bfh0finl51pj59vhnaa$c$, $c$benine$c$, $c$2026-11-20$c$, $c$jony$c$, $c$2026-11-23T10:43:24.798Z$c$, null, $c$Utilizamos uma variedade maior de estáticos de antes e depois.

O criativo que mais teve volume de vendas foi: https://fb.me/adspreview/facebook/25BJyTy4v41jvYc 

Utilizando o público de interesse o cuto ficou no valor de R$22,78.$c$),
  ($c$6to76gpd22vwvxl3k92u$c$, $c$luis-scheid$c$, $c$2026-10-16$c$, $c$jony$c$, $c$2026-10-16T12:45:08.281Z$c$, null, $c$O leilão não encareceu: o CPM continua em R$ 46.
Os criativos novos rendem pior. O CTR caiu para 1,52%, o menor em 8 semanas. O custo por clique subiu 68% (R$ 1,81 → R$ 3,04). Só 8 a 12% das pessoas assistem a 25% dos vídeos.

Alguns dos criativos Utilizados: https://fb.me/adspreview/facebook/26wpCFDdLXLQLcv
https://fb.me/adspreview/facebook/28AENgaUA8BsqU1

Melhores Criativos anteriormente: https://fb.me/adspreview/facebook/22URwUIwArcddUx
https://fb.me/adspreview/facebook/1WYZK6UD3m3xGX7 

Reativei criativos antigos para um reaproveitamento. Mas também avisaremos para o Luis voltar com o formato antigos para os criativos.$c$),
  ($c$7509nwd3z04pv79vrpii$c$, $c$mbw$c$, $c$2026-10-02$c$, $c$jony$c$, $c$2026-10-02T22:45:20.712Z$c$, null, $c$Os criativos disponíveis eram poucos, e estavam fadigando. Por isso o custo ficou um pouco elevado. Na quinta feira subimos as primeiras campanha do mês de junho com o intuito de segurar o volume de antes de fadigar.

Ainda estamos no aguardo de novos criativos.$c$),
  ($c$7a626cibivkeatae2gat$c$, $c$luana$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-09T13:36:13.522Z$c$, $c$2026-10-12T17:55:11.399Z$c$, $c$Essa foi a melhor semana da cliente, conseguimos validar a oferta e começar o processo de escala.

Nessa semana subimos a campanha de escala mundial e ela trouxe 15 vendas por um custo de R$22,77

No decorrer da semana a conta teve 28 vendas por um custo de R$38,29.

Os próximos passoS será validação de um volume maior de criativos para começar a escala horizontal.$c$),
  ($c$7erdvnokrz8adq9w1avc$c$, $c$thaimara$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-13T14:05:48.946Z$c$, null, $c$Durante a semana foi feito uma reeleitura da oferta e desenvolvido serie de decisões com o foco de melhoria.$c$),
  ($c$8zl2joepgojh9h1v4zu2$c$, $c$itamar$c$, $c$2026-11-06$c$, $c$matheus$c$, $c$2026-11-08T17:26:15.256Z$c$, null, $c$Ajustes e Otimizações - Dia: 06.11 | Plataforma: Meta
Execução: Novo criativo em um novo conjunto com raio de 10Km na mesma campanha existente.$c$),
  ($c$9uhefv4kc1qwpvlict1c$c$, $c$bianca$c$, $c$2026-10-16$c$, $c$jony$c$, $c$2026-10-16T13:10:51.495Z$c$, null, $c$Sexta (09/10)
31 vendas
CPA: R$39,02

Subidas duas campanhas de teste de criativos, com 10 conjuntos novos.
Redução de orçamento nas estruturas com custo acima do ideal.
Pausa na estrutura de teste da linha Bordas.

Sábado (10/10)
43 vendas
CPA: R$21,52

Otimização de orçamento: mais verba na estrutura de escala principal e menos nos testes mais fracos.
Pausa em um conjunto que não estava performando.

Domingo (11/10)
60 vendas
CPA: R$18,98

Aumento de orçamento nas estruturas de escala e no teste de criativos que estava performando melhor, aproveitando o dia com custo mais baixo.

Segunda (12/10)
45 vendas
CPA: R$22,50

Otimização de orçamento, dando prioridade aos conjuntos que estavam performando mais.
Pausa em 5 conjuntos com CPA acima do ideal.

Terça (13/10)
42 vendas
CPA: R$24,23

Otimização de orçamento: aumento nas estruturas de escala e redução nos testes com custo mais alto.

Quarta (14/10)
38 vendas
CPA: R$33,59

Subida uma campanha de teste de públicos.
Otimização de orçamento.
Reativação de um conjunto que já tinha performado bem e pausa em outro.

Obs.: foi o dia de custo por venda mais alto da semana, então segurei a verba nos testes e priorizei as estruturas que já vendem.

Quinta (15/10)
47 vendas
CPA: R$25,88

Subida uma nova leva de criativos, em duas campanhas de teste com 6 conjuntos.
Otimização de orçamento, com mais verba nas estruturas de escala.
Pausa em um conjunto que não performou.

Total da semana: 306 vendas, CPA de R$25,48 (na semana anterior foi R$29,50), com investimento 19% menor.$c$),
  ($c$9ztjo957eqwu6jwggwnu$c$, $c$yuri$c$, $c$2026-10-16$c$, $c$matheus$c$, $c$2026-10-20T14:22:38.531Z$c$, null, $c$Campanha pausada dia 19/10. Aguardando cliente adicionar forma de pagamento na conta de anúncios de backup para migrar as campanhas para lá.$c$),
  ($c$a6sgzg2abdlzpaof240a$c$, $c$gabriela$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T11:32:35.328Z$c$, null, $c$Resultado da semana (01/11 a 08/11):
Valor investido: R$ 518,18
Conversas iniciadas no WhatsApp: 65
Custo por conversa: R$ 7,28 (só nas campanhas de mensagem)
Vendas no site: 0 (campanha de vendas no ar desde 07/11).

Na comparação com a semana anterior (25 a 31/10), o número de conversas ficou estável (65 contra 63), com custo parecido (R$ 7,28 contra R$ 7,17).$c$),
  ($c$avoectmnp7tg81dwstea$c$, $c$marcio$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-12T16:59:05.506Z$c$, null, $c$Como os criativos estavam fadigando, por conta disso. A semana teve uma performance abaixo do esparado. 
Na sexta-feira (09.10), subimos novos criativos, mas a conta travou devido ao limite no cartão. No dia 12 (Hoje), reativamos os novos criativos.$c$),
  ($c$bw3k3a9z1opjs0qtziyv$c$, $c$luis-scheid$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-09T13:50:22.245Z$c$, null, $c$Nessa semana tivemos problemas de traqueamento com os produtos do Luis, por isso rodamos pouco.

Mas na quinta feira, subimos as campanhas de Tabuada e de Maneamento.$c$),
  ($c$c0gg1jdco9shd1h8axvr$c$, $c$luis-scheid$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T10:30:03.973Z$c$, null, $c$O cartão ainda está travando a conta. Quando voltar ajustaremos o gasto diário para R$50/dia.$c$),
  ($c$c1ssn8mrkefkdfb09qz0$c$, $c$thaimara$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T10:54:54.398Z$c$, null, $c$Custo do checkout está um pouco acima com R$36,33.  Acredito que se colocar uma faixa fixa no topo da página já vai ter um custo por finalizando melhor.

Faixa: "De R$97,00 por apenas R$47! Oferta por tempo limitado!﻿﻿﻿﻿"$c$),
  ($c$cd7edodxh46addays38j$c$, $c$bianca$c$, $c$2026-11-20$c$, $c$jony$c$, $c$2026-11-23T10:34:15.998Z$c$, null, $c$Valor investido: R$ 5.587,66
Vendas: 228
Custo por venda: R$ 24,51
Roas: 1,98
Valor de resultados: R$ 11.054,71

Comparando com a semana anterior, o investimento subiu de R$ 5.407,97 para R$ 5.587,66 e as vendas foram de 236 para 228. A conta ficou um pouco menos eficiente: o custo por venda subiu de R$ 22,92 para R$ 24,51 e o Roas caiu de 2,14 para 1,98. Parte dessa diferença vem das campanhas da Black, que entraram no ar em 21/11 e ainda estão em teste. Elas consumiram R$ 326,60 e trouxeram 1 venda. Sem elas, o custo por venda da semana teria sido de R$ 23,18 e o Roas de 2,09.

A semana começou forte. Em 16/11 foram 40 vendas a R$ 16,76 e Roas de 2,43, o melhor custo e o melhor Roas da semana. Em 17 e 18/11 a conta manteve o ritmo, com 36 e 34 vendas, custo entre R$ 20 e R$ 22 e Roas perto de 2. Em 19 e 20/11 as vendas caíram para 25 e 22 por dia, a cerca de R$ 29 cada. O Roas foi de 1,60 em 19/11 e subiu para 2,28 em 20/11, puxado por uma venda de R$ 519,72 em Bordas. Em 21/11, com a entrada da Black, o investimento subiu para R$ 912,67 e as vendas voltaram a 40, a R$ 22,82 e Roas de 1,67. Em 22/11 tivemos o maior investimento (R$ 1.173,53) e o maior faturamento da semana (R$ 2.299,98). Foram 31 vendas a R$ 37,86, o custo mais alto do período, com Roas de 1,96.

Por oferta:

Bordas

Valor investido: R$ 1.111,53
Vendas: 31
Custo por venda: R$ 35,86
Roas: 2,75
Valor de resultados: R$ 3.062,19

Bordas recuou em relação à semana anterior: as vendas foram de 49 para 31 e o custo por venda subiu de R$ 27,46 para R$ 35,86. A principal campanha de teste de bordas (03.06) fez 21 vendas a R$ 35,29 e Roas de 2,78, contra 37 vendas e Roas de 4,03 na semana anterior. Já a campanha 27.03 melhorou: 10 vendas a R$ 37,04 e Roas de 2,71 (era 1,32), com ajuda da venda de R$ 519,72 em 20/11. A 26.10 não rodou nesta semana.

Melhor criativo (Bordas): AD - Estático Bordas 4 (CBO 03.06), com 10 vendas a R$ 22,16 e Roas de 3,59. O Estático Bordas 1, melhor criativo da semana passada, fez 11 vendas, mas o custo quase dobrou (R$ 44,62) e o Roas caiu para 2,57, o que pode ser sinal de desgaste.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQKiD8txLGayDu2T6OO0wOSoqSDL-uIqi502w3RF1CKkHS_LUtDmiQYkpaKM3S9WN3cd_Rm-6nbwoJebU2A9AE6-fvTB_LskSGC4cSRwlHT6hXCFw7ihC5lW0OOTD2McM3DhvjZiNgi9FQPIBFjBE2KDcJD-eoZs3WzuPo4PvsyCEItQvK6Cv_xzRAsixtj3I2Sfw195sZB-9T7OhyY6jPDZiwmEAp2OOmxfrkxWhfbbWA&t=AQLtSaG7YmkLIErEino

E-book

Valor investido: R$ 4.149,53
Vendas: 196
Custo por venda: R$ 21,17
Roas: 1,91
Valor de resultados: R$ 7.908,64

O e-book cresceu: foram 196 vendas contra 187 na semana anterior. O custo por venda caiu de R$ 21,72 para R$ 21,17 e o Roas ficou estável (de 1,90 para 1,91). A [CBO 500 LEVA 2] Campeões segue como destaque, com 56 vendas a R$ 14,42 e Roas de 3,27. Na semana anterior foram 69 vendas e Roas de 3,50. A maior virada foi o teste de criativos de 11.05: a verba do Estático 27 subiu de R$ 30 para R$ 100 por dia e a campanha fez 41 vendas a R$ 15,79 e Roas de 2,29. Na semana anterior tinham sido 17 vendas e Roas de 1,48. O teste 12.11 (Ebook Anne) fez 9 vendas a R$ 36,56 e Roas de 1,16, ainda abaixo do resto da conta.

Melhor criativo (E-book): AD - Anúncio 134 (CBO 500 Leva 2), com 40 vendas a R$ 14,19 e Roas de 3,58, somando todos os conjuntos em que ele roda.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQJd2kAQOypKAd3hNucPCvpEzQv08Kwozm_oEFCTZ5yPbZwboflzssMfQyAhVhV_utZ2QXdM52jJaa_ysaIWvCqeJYyUrEj4tWiJro1-5mIDlFzO2bc5o993P1MP89PPYi_-ReROI9UgSSJXtOQ_TpH-x1YeXtQjlUh77Zd1SJ3_IRw4xbGbdYv_Oyvta9iWyCCnKqdInoCRfwvo1B85bZh3iK5XaHG8eQhRVwLw7wyxCA&t=AQL4tquE3N2kE8XcNIc

Também se destacou o AD - Estático 27 (teste 11.05), com 41 vendas a R$ 15,79 e Roas de 2,29.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQLuOwaGOl6I6vSGiSccTD5gWcfwAikj3f0vPNwBbCByc3hTDaY4VcdDrqz4ju14MU1pXKn--u4ZkKh5zKyUxn9b-0nE3SfnAMo50u-ill_7bbHVzPyTxCLfcp6_3EyXdw0xp8IaNmL48nSKMUC5ByWOldAz28ni3wJ7f27bfwdIKggwD6cJM4JvCctEp6TalenkAFDR-5TWPez7RdgwOLTcfDBDdPa5ANbcINnd_2UTcg&t=AQLLK7R_tVbvuCszLgA

Black

Valor investido: R$ 326,60
Vendas: 1
Custo por venda: R$ 326,60
Roas: 0,26
Valor de resultados: R$ 83,88


Segunda, 16/11: 40 vendas, a R$ 16,76 cada. ROAS de 2,43. A página de vendas recebeu 441 visitas, a R$ 1,52 cada.

Terça, 17/11: 36 vendas, a R$ 20,43 cada. ROAS de 1,98. Foram 467 visitas, a R$ 1,57 cada.

Quarta, 18/11: 34 vendas, a R$ 21,73 cada. ROAS de 2,09. Foram 478 visitas, a R$ 1,55 cada.

Quinta, 19/11: 25 vendas, a R$ 28,82 cada. ROAS de 1,60. Foram 412 visitas, a R$ 1,75 cada.

Sexta, 20/11: 22 vendas, a R$ 28,92 cada. ROAS de 2,28. Foram 387 visitas, a R$ 1,64 cada.

Sábado, 21/11: 40 vendas, a R$ 22,82 cada. ROAS de 1,67. Foram 549 visitas, a R$ 1,66 cada.

Domingo, 22/11: 31 vendas, a R$ 37,86 cada. ROAS de 1,96. Foram 615 visitas, a R$ 1,91 cada.

Total da semana: 228 vendas, a R$ 24,51 cada, com ROAS de 1,98. A página recebeu 3.349 visitas, a R$ 1,67 cada.$c$),
  ($c$d6swtb5cl2wdg3t2m2n5$c$, $c$karina$c$, $c$2026-11-20$c$, $c$jony$c$, $c$2026-11-23T10:56:54.181Z$c$, null, $c$Na campanha de LEads foi investido: R$418,74.
Leads: 74
Custo por Lead:  R$ 5,66

Atualmente o grupo está com 380 pessoas.$c$),
  ($c$ejtgyd5b6zangm1cuayr$c$, $c$bianca$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-16T12:38:48.628Z$c$, null, $c$Valor investido: R$ 5.407,97
Vendas: 236
Custo por venda: R$ 22,92
Roas: 2,14
Valor de resultados: R$ 11.583,52

Comparando com a semana anterior, o investimento caiu de R$ 7.420,06 para R$ 5.407,97 e as vendas foram de 292 para 236. Mesmo assim, a conta ficou mais eficiente: o custo por venda caiu de R$ 25,41 para R$ 22,92 e o Roas subiu de 1,90 para 2,14.

A semana começou mais lenta. Em 09 e 10/11 foram 26 vendas por dia, com custo entre R$ 27 e R$ 29 e Roas entre 1,45 e 1,59. A virada veio em 11/11, o dia com mais vendas: 43, a R$ 18,28 e Roas de 2,14. De 12 a 13/11 a conta manteve o ritmo, com 35 e 37 vendas, custo entre R$ 21 e R$ 24 e Roas acima de 2,2. Em 14/11 tivemos o melhor Roas da semana (3,38), com 41 vendas a R$ 18,55 e R$ 2.571,75 de faturamento. Em 15/11 o resultado caiu: 28 vendas a R$ 27,89 e Roas de 1,54.

Por oferta:

Bordas

Valor investido: R$ 1.345,77
Vendas: 49
Custo por venda: R$ 27,46
Roas: 2,87
Valor de resultados: R$ 3.855,66

A principal campanha de teste de bordas puxou o resultado de novo: 37 vendas a R$ 21,39 e Roas de 4,03, contra 3,80 na semana anterior. As outras duas campanhas de bordas (27.03 e 26.10) ficaram com custo acima de R$ 44 por venda.

Melhor criativo (Bordas): AD - Estático Bordas 1, com 23 vendas a R$ 22,68 e Roas de 4,37.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQL4wts6pGc7ci3o32CH_zLxQaiQP96DBCslTQ1TbcZCAcYT1B3GY0UE-odWLhaZ1Y3nKLiD-Omu1SUoYXtp-a8gYpfiehSJsMSgrUsRStYSFwdg_bf3o1xlxiutSy3l8wU3NcXn2Ky0MpN6yX815NrDyqmhceWLzJjattFy6tPCpkupiZzJhwPW2rBLbPeV3w974oH-9zSK3VZtt2m0piMA7nlDkkPvVd0j4Yl2YJZJwA&t=AQIkr6OVaFCJofwN5Z8

E-book

Valor investido: R$ 4.062,20
Vendas: 187
Custo por venda: R$ 21,72
Roas: 1,90
Valor de resultados: R$ 7.727,86

O destaque foi a campanha [CBO 500 LEVA 2] Campeões, com 69 vendas a R$ 12,67 e Roas de 3,50. A nova campanha de teste de criativos (12.11, Ebook Anne) fez 4 vendas a R$ 35,35 nos primeiros dias.

Melhor criativo (E-book): AD - Anúncio Feed 3 (CBO 500 Leva 2), com 12 vendas a R$ 12,35 e Roas de 2,90.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQIbm2_lFAHQRUpjffswVbmj6M8SlOd25BuA8nLvwDlYonYdKPnx4_MYmM0h8vtOCkJVGc4nMjzZhX-1pksM8cqyBfdwKZY6Ck71j52MaI6aQYdvbf5-_nANGd7xQB0_UjEHs1QMeS7s4JTJHD2qR1xnrCGIYQ6Pn9NNmOzDOeWbpKUrfcHtjWrg514e7kuvZUejW4SpSAtt3cIuEb89eatTwlmoTXNhiDqt6G9ZDgPwSA&t=AQJ8esw8pGNi4cvbxYw$c$),
  ($c$el3j8w80dwlh2fjkxa8g$c$, $c$lara-lustosa$c$, $c$2026-10-02$c$, $c$matheus$c$, $c$2026-10-07T11:03:04.935Z$c$, $c$2026-10-07T11:03:25.633Z$c$, $c$07/10/26 - Nova campanha [ENG] [MENSAGEM - VÍDEOS VALIDADOS] - 07/10/26 com 3 criativos em vídeo validados. Orçamento de R$ 20/dia. CBO 1-1-3$c$),
  ($c$f62joovj629z7gevlmi3$c$, $c$virginia$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-09T11:58:51.876Z$c$, $c$2026-10-09T12:00:46.606Z$c$, $c$Na semana focamos mais na aquisição de leads para o TJRS. Com o objetivo de levar o máximo de pessoas para o grupo.

Estamos priorizando as campanhas de captação que estão trazendo mais volume, consequentimente quando o criativo passa um valor acima de R$10 e não traz leads, pausamos ele.
Foram 106 leads - Por um custo de R$8,54

Existe uma margem de erro entre os leads apontados no gerenciador e os do grupo.

Atualmente estamos com 97 pessoas no grupo.$c$),
  ($c$h0sfi20axrbhinc27t7g$c$, $c$bianca$c$, $c$2026-11-27$c$, $c$jony$c$, $c$2026-11-30T03:16:01.502Z$c$, null, $c$BLACK
Valor investido: R$ 913,43
Vendas: 6
Custo por Venda: R$ 152,24
Roas: 2,37
Valor de Resultados: R$ 2.160,48

As campanhas de Black criadas em 21/11 rodaram de 23/11 a 26/11 e foram pausadas. Nesse período elas investiram R$ 363,59 e trouxeram 2 vendas, de R$ 40,15 e R$ 41,45. Esses valores são de produto de entrada, não da oferta Black (R$ 519,72). Em 26/11 entraram as novas campanhas 25.11 (Aberto Vídeo, Aberto Teste de Criativos e uma segunda cópia do Vídeo) e, em 27/11, a 27.11 Personalizado. Juntas, investiram R$ 549,84 e fizeram as 4 vendas da oferta Black, somando R$ 2.078,88 com Roas de 3,78. A 25.11 Vídeo — Cópia vendeu 2, e a 25.11 Teste de Criativos e a 27.11 Personalizado venderam 1 cada. A 25.11 Vídeo — Cópia — Cópia ainda não vendeu, com R$ 138,67 investidos.

Melhor criativo: 21.11 AD - InShot_20261118_160248481 (campanha 25.11 Vídeo — Cópia), com 1 venda a R$ 9,23 e Roas de 56,31, no ar desde 26/11.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQIBEBIuB52q8ubQ-mNEgRs5j6qt_IyVo8Qhs_BXwO_boS6rzo45ZXEb27h0b3TlZYmda7suvO8LaY_VuQGzrco9UpilOaD3xnkOnZA1zLmACSw78k7Z0e4CmBHO7b5NAT6XGsT70WXN6tk-fnEuGe5_hWy5U0gpcKwXqWQEFmeZmJGzOm4vZQnH5p5q5LKcOdXIYItxG31IODxomj0_V50J2qe8wlKq0otRwWq6df2TPQ&t=AQIAXPNjFRiFd81-NuM

BORDAS
Valor investido: R$ 1.316,93
Vendas: 31
Custo por Venda: R$ 42,48
Roas: 2,75
Valor de Resultados: R$ 3.619,18

A campanha de teste de criativos de 27/03 segue sendo a principal do Bordas, com R$ 451,88 investidos, 16 vendas a R$ 28,24 e Roas de 4,61. A CBO de 03/06 fez 10 vendas a R$ 42,66, com Roas de 1,70. A nova CBO de teste de criativos, criada em 23/11, investiu R$ 438,43 e trouxe 5 vendas a R$ 87,69, com Roas de 1,85.

Melhor criativo: AD - Video Bordas 15, com 14 vendas a R$ 26,81 e Roas de 5,22, no ar desde 27/03.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQJm4HkveuXVCNBkfnXFrUcJg3vVRds6BCLlqvJJw_PXpHlkMF4tP4vFwvQM00k7RTeTBrjXtd2ls1zGsVhKsf3fErj-xPT7W_vvA8HYkPqtsj4dAwK28GxzU6hqsMHcuvu62d9PZjNYQVtewARj-2Xx2JH7xfXYAsIVatOzxllgJIbnjK-ivNPvugyJ0l80FMAXyBIb_Q3qEUQtrrSxVbc5pAHXyNYyay4rAlfFwwDBVQ&t=AQJLLwx2efp4GKrdWQo

E-BOOK
Valor investido: R$ 3.761,45
Vendas: 147
Custo por Venda: R$ 25,59
Roas: 1,94
Valor de Resultados: R$ 7.287,48

O volume do E-book veio principalmente de três campanhas:

[CBO 500 LEVA 2] Campeões: 34 vendas a R$ 22,07, Roas de 2,54
14.10 Teste de Públicos: 33 vendas a R$ 21,23, Roas de 1,83
04.11 Escala Mundial: 28 vendas a R$ 18,96, Roas de 2,02

A campanha de teste de criativos de 11/05 fez 18 vendas a R$ 24,97, com o maior Roas do E-book (2,75), e rodou até 28/11; hoje está pausada. A nova 27.11 Escala Mundial — Cópia, que entrou em 26/11 à noite, já trouxe 7 vendas a R$ 18,50, com Roas de 2,08. Os pontos mais fracos foram:

[CBO 500] Campeões 25.06: 6 vendas a R$ 46,89, Roas de 0,76
06.10 Escala Mundial: 14 vendas a R$ 27,52, Roas de 1,42
Testes de 14/01 e 28/01: 3 vendas no total, com Roas de 0,47; os dois estão pausados

Melhor criativo: 14.10 AD - Criativo feed 3.MOV, com 33 vendas a R$ 21,23 e Roas de 1,83, no ar desde 14/10.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQIih0B-IQLGG7pz80vBwCaIh2bwrWGmurE4BJrJjey0kaSFmR_cGbDhjHw9yh58Ufms3p7B0FuyA35znE_HdFTiqY4uEP1nkbh91Fx_Rf0HL6yewnevc2Bj9g9PZ7m-gCgf6Ogng7LYFUkFuhPgZock2RdWNQKss_A9i7qBTgSQv3lCOpsIAudhHICetwMc2h6Wnr5BCFZ0fmuehz_-d-ioDybrs66s38O18ki_5Oev7g&t=AQLg0lDPHXvMw1K7Zzk$c$),
  ($c$hw7eu74x5xu6dyvztxjx$c$, $c$karina$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-16T11:20:08.367Z$c$, $c$2026-11-16T11:21:06.489Z$c$, $c$Durante a semana foram 39 leads para o grupo por um custo de R$12,74. atualmente são 325 pessoas dentro do grupo.$c$),
  ($c$hwibegfa69ovuacdrj1m$c$, $c$marcio$c$, $c$2026-11-20$c$, $c$jony$c$, $c$2026-11-23T10:48:24.428Z$c$, null, $c$A campanha começou apresentando bons resultados, porém, ao longo do tempo, a performance foi caindo.

À medida que os custos dos criativos aumentavam, fomos pausando-os e dando oportunidade para novos testes. No entanto, os novos criativos também não apresentaram o desempenho esperado.$c$),
  ($c$j0g03yq04gty5oryea88$c$, $c$thaimara$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-10-30T12:32:35.186Z$c$, null, $c$Voltamos com os anúncios da Thaimara no dia 28.10, com uma nova página e novos criativos. o custo por visualização de página está um pouco acima, mas no dia 29.10 a cliente liberou novos modelos de criativos que podem ajudar a melhorar essa métrica. Como consequencia, o custo por finalização está um pouco acima também. Mas parte desses resultados tem incluencia do teste de criativos estáticos, que não performou muito bem.$c$),
  ($c$j0ucqchfqblqk1e6phua$c$, $c$benine$c$, $c$2026-11-27$c$, $c$jony$c$, $c$2026-11-30T02:18:19.005Z$c$, null, $c$Na semana de 23 a 29/11 foram investidos R$ 444,63 na conta Benine - Low Ticket. Foram 5 vendas do Guia Tira Encardido, a R$ 88,93 cada, somando R$ 183,43, com Roas de 0,41. O custo por venda ainda ficou bem acima do valor do produto.

O destaque foi o vídeo Anúncio 40, da nova campanha de teste de público, com 2 vendas a R$ 49,21 cada. A campanha de teste criada em 26/11, com 3 estáticos, ainda não vendeu (R$ 95,62 investidos).

Durante a semana entraram duas campanhas novas de teste de público, uma com 4 vídeos e outra com 3 estáticos. As campanhas antigas de 17.11 e 20.11 foram pausadas, e os conjuntos sem resultado foram sendo desligados. Hoje à noite, a verba das duas campanhas ativas caiu para R$ 20 por dia cada.$c$),
  ($c$lgtrdfrk0uftdrn2grar$c$, $c$benine$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T10:45:31.063Z$c$, null, $c$Estamos melhorando o CPA aos poucos apos os teste de públicos e criativos.
Melhor criativo: https://fb.me/adspreview/facebook/2fPlG2zUhZmjYG8$c$),
  ($c$lv1lq7u60auvg1my3lsk$c$, $c$karina$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T10:37:44.924Z$c$, $c$2026-11-09T10:38:48.362Z$c$, $c$Após alguns dias com as campanhas de low ticket pausadas, foram disponibilizados três novos vídeos ao longo da semana, o que possibilitou a retomada das vendas.

Em relação às campanhas direcionadas ao grupo, a configuração está correta. No entanto, a plataforma não apresenta com precisão o volume de pessoas que efetivamente estão entrando no grupo, dificultando essa mensuração.
Melhor criativo: https://fb.me/adspreview/facebook/2GZ3ZYCW2JMuSGj$c$),
  ($c$mwcb7uaq7u64lj7ckkv6$c$, $c$virginia$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-11-03T11:43:50.554Z$c$, $c$2026-11-03T11:44:01.304Z$c$, $c$Subimos a campanha para aquisição de leads para o grupo de Black Friday da Virgínia no dia 27/10. Estamos com os seguintes dados no gerenciador:
Leads: 127
Custo p/ Lead: R$ 7,84

Quantidade de pessoas que realmente estão no grupo: 145 pessoas

Meta era 250 pessoas no grupo até o dia 02/11, por isso foi intensificado o investimento, para acelerar o processo de captação.$c$),
  ($c$mweagxe9eyvecaw6fuyk$c$, $c$thaimara$c$, $c$2026-11-27$c$, $c$jony$c$, $c$2026-11-30T02:25:21.969Z$c$, null, $c$Na semana, os criativos de imagem dos testes de 20/11 foram pausados, junto com as campanhas das páginas V5, V6 e V7. Em 26/11 entraram 4 campanhas novas com vídeos, duas para a V5 e duas para a V7, cada página com um público Advantage+ e um de interesse, a R$ 30 por dia cada. Também foi criado um público de compradores dos últimos 180 dias. Nos dias seguintes, os conjuntos sem resultado foram sendo pausados.

Melhor criativo: 26.11 - POST 369, da campanha V7 com Advantage+. Foram 3 vendas a R$ 37,12 e Roas de 1,09, com 87 visitas e 18 inícios de compra. É o único anúncio da semana que pagou o próprio custo. O mesmo post no público de interesse não vendeu e foi pausado.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQLxZZ-D-auPQv60pEMlAlrFJwjw-ir9pdJfwS0yDdekPzbp67tvzAet_1Dm9QFSJdJpVYAnBYcOQOboeTnFXgMC9hHFziQejqjCs-Pdrl4IV9XvyO3b0PIXf-AClhKvW0Zl5fqTjzLsSduZvcBtD5WIVIM-2ebbpUEjOIRoLDNNxZjYn64Tqd-CW1FvMq3Srg75I8y3Hy3o1C8zhbSBiN5vI7GJbXAf__K3To5MWrV5FQ&t=AQJd8UZuLO522OrZcLA$c$),
  ($c$nccj8xoqng6inahwvnw6$c$, $c$karina$c$, $c$2026-11-27$c$, $c$jony$c$, $c$2026-11-30T02:11:06.772Z$c$, null, $c$Na semana, a verba da campanha de vendas (16.11 [VENDAS] [PÁGINA R$97]) foi reduzida de R$ 50 para R$ 20 por dia, e o Anúncio 20 - Manejo de Crise foi pausado. Na captação, os estáticos com pior resultado foram pausados (GE 17, 27, 30 e 40). Também foi criada uma nova campanha de captação, 05.11 [LEADS] - GRUPO DE ESTUDO, com R$ 30 por dia e 6 estáticos novos. A conta chegou a ficar parada algumas horas por falta de pagamento, mas voltou no mesmo dia.

Resultados

Valor investido na conta: R$ 762,92

Captação (Grupo de Estudo)
Valor investido: R$ 577,06
Leads: 121
Custo por lead: R$ 4,77

Vendas (Página R$ 97)
Valor investido: R$ 185,86
Vendas: 3
Custo por Venda: R$ 61,95
Roas: 1,05
Valor de Resultados: R$ 194,27

Na captação, a 05.11 Cópia teve o melhor custo, com 64 leads a R$ 3,27. A 10.11 trouxe 40 leads a R$ 5,21. A nova campanha (05.11) ficou mais cara: 17 leads a R$ 9,37. Nas vendas, as 3 vendas da semana vieram na Black Friday.

Melhor criativo (captação): 05.11 [ESTÁTICO] - Estático GE 15, com 60 leads a R$ 3,07, praticamente metade dos leads da semana.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQIfcnBvezBG92GNAsqHmy_52CVbWZUmusrMWSZtiexjDEhri6uo1E_FQNRSUvmCFayyGUNwWEv4yLjUF9374xnxg4Arus0yh_dK0UsRmVc-v_VJLiIWJXBxFecpUn3M6Eo0WkrPjLoTknhLif5q_kBDovEPL1piMUBkRcC7GZhKdT_OCUWm6sPUIhIHDYM29kvbUZ6-V6Zi9Rur_Q9xW6lliAMTr2uGM3kCZ9g3FHehKQ&t=AQIGx5DiHLOS7hLNd5w

Melhor criativo (vendas): 16.11 - Anúncio 21 - Manejo de Crise, com 3 vendas a R$ 41,67 e Roas de 1,55.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQKhwY8wSUQwn6y-Xiku-8hiFhccL8UFtxcuoKwAOXWIfJBwXe4Pkpc-l-9OnBpEmGuqnbh7BfJg7UIRuUTIZ-asP2zJJJJ7YK4Q06ZxlMRHLX_hZ1WIRHG2-hBohejncOexFnu0-JdqfFI3QjFsQ3DGziP7rAZETBp7HjR7D5r9NqDMZUhfUj_n3oT4z4AxhqgG5ZRSJ2pukCRpvK2SKLL0DA1FWnMfniWlsNzG5nBP9g&t=AQIFX9ksBUlHrU0b9W0$c$),
  ($c$onip6qkuajmiu3zrzryv$c$, $c$yuri$c$, $c$2026-11-06$c$, $c$matheus$c$, $c$2026-11-08T17:37:32.614Z$c$, null, $c$Ajustes e Otimizações - Dia: 03.11 | Plataforma: Meta | Gestor: Matheus
Criada campanha CBO 1-5-1 de vídeos novos para o formulário instantâneo da Meta com envio dos leads para o CRM.$c$),
  ($c$oq80jhb6b7s6obeyrn8l$c$, $c$luana$c$, $c$2026-10-02$c$, $c$jony$c$, $c$2026-10-02T22:23:01.797Z$c$, null, $c$O CPM ainda continua caro (R$67,42)

Se fizermos um teste de abordagem de prova social. Mostrando um paciente que obteve/comprou os trabalhos de acompanhamento ou comprou algo.

O intuito é já colocar o depoimento dentro dos 3 primeiros segundos do vídeo.

Podemos até colocar a Luana como se tivesse fazer review do depoimento, nos 15 primeiros segundos.$c$),
  ($c$orlzp6xnxa9vd1n4juf0$c$, $c$gabriela$c$, $c$2026-10-16$c$, $c$jony$c$, $c$2026-10-16T15:09:17.806Z$c$, null, $c$Durante a semana foi discutido um novo formato do produto de Low Ticket, por isso as únicas campanhas ativas durante a semana foi dos atendimentos. Como o Low Ticket está pausado, peguei um pouco do orçamento disponibilizado do low ticket para aumentar o orçamento dos atendimentos.$c$),
  ($c$oz431o0fpvg7ljkgvr63$c$, $c$luana$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-16T11:34:37.964Z$c$, null, $c$Valor investido: R$ 1.413,07
Vendas: 40
Custo por Venda: R$ 35,33
Roas: 2,37
Valor de Resultados: R$ 3.343,60

A semana começou estável, com cerca de R$ 145 por dia. Em 09 e 10/11 foram 3 vendas por dia, a um custo perto de R$ 48 e Roas de 1,75. O dia 11/11 foi o mais fraco: 1 venda a R$ 110,78 e Roas de 0,77. Em 12/11 entraram os novos criativos e a conta virou: 7 vendas a R$ 22,72 e Roas de 3,77. A partir daí o investimento subiu e as vendas acompanharam. Em 13/11 foram 5 vendas com Roas de 2,02. Em 14/11 foram 9 vendas a R$ 27,48 e Roas de 2,77. O dia 15/11 teve o maior volume da semana: R$ 392 investidos, 12 vendas a R$ 32,69 e Roas de 2,63.

Melhor criativo: 12.11 [VIDEO] (copy_DF8B2651), com 10 vendas a R$ 23,66 e Roas de 3,65.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQJVyuTGVX4NG5rU4t3Jv02BuA3MpXf-2oCtmTWW0jtq8AmmKs59zLowWIFlnhbyImXethen-GUSlOqDycg4nSUvSfnjEuKN_5NfhS0mw9uh-ZQrPD4KAqi2nkHWAB7y6OD9pORVgkhocWNqBWLQoU8a_WsEZ7hyNZ-qz7IJQexusJOfCtY-sf44aaC_W-w4RITaULtc8ZT1nWIgw_TYfCrTzNuFcCt9eHQtHK3k0_hSgw&t=AQLAv9WC-136qFYyhbM$c$),
  ($c$pcfezgb9lr10hj6lky5f$c$, $c$gabriela$c$, $c$2026-10-02$c$, $c$jony$c$, $c$2026-10-02T18:13:44.704Z$c$, null, $c$O ajuste da oferta da Gabriela ficou pronta durante a semana e já estamos no processos de testes.

Tivemos 30 mensagens no decorrer da semana, por um custo de R$5,83.

Subimos 4 campanhas diferente com o objetivo de validar o oferta com o novo formato do Quiz.

O custo por checkout ainda está alto, no decorrer da semana tivemos 4 checkouts, por um custo de R$ 131,93 (Crítico).

Tivemos 76 visualizações de página, com o custo R$6,94 (Razoável).

Criativos: 10 testados.
Somente dois criativos ficaram com o CTR acima de 2.

01 - https://fb.me/adspreview/facebook/28sJjOwVqWv0Phm  - CTR 3,02%

02 - https://fb.me/adspreview/facebook/23gEVI46buePWDX - CTR 2,08%

Todos os criativos restantantes ficaram abaixo de 2/$c$),
  ($c$px5zd97amy31q3dcb2cn$c$, $c$karina$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-09T13:28:51.300Z$c$, $c$2026-10-09T13:31:00.731Z$c$, $c$Nessa semana ativamos 2 campanhas com criativos antigos, até então conseguimos 2 vendas por um custo de R$28,44 (Somente das campanhas com criativos antigos).

Subimos novos criativos para acelerar também processos de validação desses criativos.

Ao todo foram 10 vendas por um custo de  R$58,08.

A principal dificuldade é acelerar esse processo de validação de criativos devido a falta de volume de criativos disponibilizada pela cliente.$c$),
  ($c$q261oszqxye6potwntvs$c$, $c$bianca$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-11-02T13:21:11.223Z$c$, null, $c$Resultado da semana:
Valor investido: R$ 6.502,29
Vendas: 221
Custo por Venda: R$ 29,42
Roas: 1,67
Valor de Resultados: R$ 10.873,95

A semana começou fraca em 23/10, com Roas de 1,09. De 24 a 26/10 o custo por venda ficou entre R$ 22 e R$ 24, e 25/10 teve o maior número de vendas (42). O melhor Roas foi em 27/10 (2,44), com R$ 2.337,53 de faturamento. Em 28/10 o custo por venda subiu para R$ 50,60, o pior dia da semana.

Ajustes: em 27/10 subimos novos criativos para a oferta de bordas e ajustamos 20% dos orçamentos. Também desativamos os criativos com resultado negativo havia uma semana e pausamos a campanha de leads, que não registrava os leads corretamente. Em 28/10 pausamos os criativos acima do CPA ideal, subimos novos e reativamos campanhas que foram bem em maio e agosto.

Efeito: em 29/10 o custo por venda caiu para R$ 29,21 e as vendas subiram para 38, mostrando recuperação logo depois dos ajustes.

Próximos passos: acompanhar os novos criativos e as campanhas reativadas, buscar um custo por venda perto de R$ 22 a R$ 25 e checar a conta pela manhã, à tarde e à noite.$c$),
  ($c$qv659uurir5g0muhzion$c$, $c$paula$c$, $c$2026-10-09$c$, $c$matheus$c$, $c$2026-10-13T15:51:49.967Z$c$, null, $c$Nova campanha CBO 13.10  [VENDAS][PÁG V2 TESTE DE CRIATIVOS] - PROTOCOLO TCHAU PIOLHO com R$ 30/dia com dois conjuntos (estáticos e vídeos)$c$),
  ($c$r9uxqp2lpdwdleu2cc5r$c$, $c$benine$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-10-30T12:49:49.496Z$c$, $c$2026-11-03T11:52:51.318Z$c$, $c$Fizamos teste de disposição de criativos e no dia 29.10, subimos teste de público a pedido do cliente. Estamos analisando a principal causa de  termos poucas vendas, pois as métricas de visualização e checkout estão baratas.

Criativo que mais vendeu: https://fb.me/adspreview/facebook/2mHt0cGiGEuUJkM$c$),
  ($c$rjquurofn2e0bwjougjn$c$, $c$luana$c$, $c$2026-11-27$c$, $c$jony$c$, $c$2026-11-30T02:35:52.765Z$c$, null, $c$Valor investido: R$ 1.587,60
Vendas: 15
Custo por Venda: R$ 105,84
Roas: 0,81
Valor de Resultados: R$ 1.279,20

A semana começou fraca: em 23/11 foram R$ 252,07 investidos e 1 venda, com Roas de 0,34. Nesse mesmo dia entrou a nova campanha de vídeos (23.11). Em 24/11 a conta reagiu: 4 vendas a R$ 50,69 e Roas de 1,68. De 25 a 27/11 o ritmo caiu de novo, com 1 a 2 vendas por dia, custo acima de R$ 130 e Roas abaixo de 0,7. Em 25/11 entraram as duas campanhas de Teste de Criativo 1.0, que ainda não venderam. O dia 28/11 foi o melhor da semana: 5 vendas a R$ 43,73 e Roas de 1,97, o melhor custo e o melhor Roas do período. Em 29/11 foi 1 venda, com R$ 234,50 investidos e Roas de 0,36.

Melhor criativo: 15.10 AD010 [VIDEO] (copy_75FD5A65), com 5 vendas a R$ 31,54 e Roas de 2,69, no ar desde 15/10.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQKhRFGHCJMvhq3i5An92OEoUOZtGKTNW9Ihwf4NPPLGLMFfLO3VlZ2ScFyl6pmMAYFL7YTBEyhE2WDHIiGsRBBkwcopq0Gd6d7jCcX5jqTRJfeR_NGj-xgWjQeKFS2LtXsgGHSRJupEDI3FHzoujGRWWVpXPKdYRraUKz_fA1U9e6z1YtrNFMPDUPDD90xwPKmZCdXuqDfd_IahnjwulC_2Ybp9bd1grzzkl69XdjWXGg&t=AQL8Dl0TXvNeoup4jx0$c$),
  ($c$rx10vlzdiqtxekmuiyrt$c$, $c$luana$c$, $c$2026-11-20$c$, $c$jony$c$, $c$2026-11-23T11:04:13.360Z$c$, null, $c$Valor investido: R$ 1.724,84
Vendas: 24
Custo por Venda: R$ 71,87
Roas: 1,15
Valor de Resultados: R$ 1.991,41

A semana começou com o maior investimento do período: em 16/11 foram R$ 351,56, com 6 vendas a R$ 58,59 e Roas de 1,47. Em 17/11 o custo melhorou: 5 vendas a R$ 47,04 e Roas de 1,81. A partir de 18/11 a conta perdeu força. Em 18 e 19/11 foram 3 e 2 vendas, com custo acima de R$ 94 e Roas abaixo de 1. O dia 20/11 foi o mais fraco: R$ 207,21 investidos e nenhuma venda. Nesse mesmo dia entrou a nova campanha de vídeos (20.11). Em 21/11 foram 2 vendas a R$ 94,46 e Roas de 0,90. Em 22/11 a conta reagiu: 6 vendas a R$ 43,76 e Roas de 1,94, o melhor custo e o melhor Roas da semana.

Melhor criativo: 20.11 [VIDEO] (copy_6B2B59B3), com 3 vendas a R$ 43,12 e Roas de 1,97, no ar desde 20/11.
Prévia: https://business.facebook.com/ads/api/preview_iframe.php?d=AQKVfpbaaCgWnbh8W5IYxn6q5QSBYu37Ev5N1CW09OqFQepYjzbWeF-fSWkG0dQIf0d9BLAmU1mj4-ZW3MJeSqDmLdgyzTxHPDqyGeEEOoXZ01Brz0Zxrukh7ME-j8msZsuSVJOusfcBM1hSbywCpp0paZ5DjC6hjat6yt8HGw0EHSql24aLFA-HangvmfDB0t6eUvgN2PgDFPLSe3lwD18YRc7wPFk-BbCpm9zXP0ISCg&t=AQK7SZAgwX2A7HPD70A$c$),
  ($c$tb977zg9f51rqkdjzkv8$c$, $c$luis-scheid$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-10-30T12:43:14.117Z$c$, null, $c$A conta está pausada, mas de forma geral, os novos criativos que ele enviou não está performando igual aos anteriores, então peguei campanhas do mês de julho/agosto para tentar recuperar a performance, e conseguimos melhorar um pouco, mas o cartão travou por falta de limite.$c$),
  ($c$u16qlv4395u3gy6udktk$c$, $c$yuri$c$, $c$2026-10-23$c$, $c$matheus$c$, $c$2026-10-23T20:09:30.638Z$c$, null, $c$Campanha de Tráfego para LP V3 e de Vendas também publicadas na conta de anúncios de backup. De tráfego com R$ 20/dia e de vendas com R$ 40/dia. Ambas em CBO 1-5-1 com criativos novos.$c$),
  ($c$u6bqmxsn4kkhcotoyq5p$c$, $c$lara-lustosa$c$, $c$2026-11-06$c$, $c$matheus$c$, $c$2026-11-08T17:34:37.190Z$c$, null, $c$Ajustes e Otimizações - Dia: 06.11 | Plataforma: Meta 
Execução: Nova campanha de captação de black friday para o curso de automaquiagem.$c$),
  ($c$uyc4igyudpf28pw95tyq$c$, $c$benine$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-13T14:11:01.660Z$c$, null, $c$Apesar do CPA estar um pouco mais caro aue a semana anterior, de quinta para sexta começamos a validar um formato específico de criativos em estático. 
 Irei aguardar o fim de semana para apresenta-lo com mais dados.$c$),
  ($c$w9m2i3f0ro9tu9gn2ijs$c$, $c$karina$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-10-30T12:59:04.211Z$c$, null, $c$Campanhas Grupo de Estudo: No inicio da campanha o grupo tinha 146 pessoas, atualmente 187 pessoas. Não estamos conseguindo traquear os dados de leads no gerenciados devido a uma limitação de  leituras de eventos da meta.

O low ticket voltou no dia 29.10, devido a falta de criativos em vídeo.$c$),
  ($c$wkjnqh3tnpu9w6pbjomy$c$, $c$virginia$c$, $c$2026-11-13$c$, $c$jony$c$, $c$2026-11-16T11:52:49.336Z$c$, null, $c$Melhor Criativo: https://fb.me/adspreview/facebook/1Y5yZPBbRrF0NvH 

Na plataforma da Hotmart apontam: 16 vendas
Com 5 oportunidades de recuperação de  vendas$c$),
  ($c$wkjz2b7r1l01hm4zhpqf$c$, $c$paula$c$, $c$2026-10-09$c$, $c$matheus$c$, $c$2026-10-15T13:04:53.634Z$c$, null, $c$Ajustes de segmentação de direcionamento detalhado para "mães" e semelhantes nas duas campanhas e migração de R$ 10 de verba da campanha do dia 07 para a do dia 13.$c$),
  ($c$wul1y9qmec75fua37qdt$c$, $c$luis-scheid$c$, $c$2026-10-02$c$, $c$jony$c$, $c$2026-10-02T22:32:57.570Z$c$, null, $c$Poucos de criativos no decorrer da semana para não usar todos os criativos disponíveis de uma só vez.

Também conferimos o traqueamento da nova oferta do Luis.$c$),
  ($c$x6046tc56s234r841fcu$c$, $c$virginia$c$, $c$2026-11-20$c$, $c$jony$c$, $c$2026-11-23T11:20:03.397Z$c$, null, $c$Na hotmart aponta um total de 5 vendas$c$),
  ($c$xw4vh7dm89wi5ssf06oc$c$, $c$luana$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-11-03T11:22:57.511Z$c$, $c$2026-11-03T11:24:53.251Z$c$, $c$Resultado da semana:
Valor investido: R$ 1.507,67
Vendas: 32
Custo por Venda: R$ 47,11
Roas: 2,06
Valor de Resultados: R$ 2.732,50

A semana começou forte, com Roas acima de 3,6 em 23 e 25/10, e escalamos as campanhas em 25/10. Depois a performance caiu: 28/10 terminou sem vendas e 29/10 teve só 2.

Ajustes: em 27/10 os criativos que vinham performando muito bem pararam de performar. Desativamos esses criativos para dar espaço aos que não estavam gastando e subimos uma campanha nova com 5 criativos, para validar opções e levar as vencedoras para a escala e o bidcap. Entre 27 e 29/10 reduzimos os orçamentos aos poucos para conter o custo por venda.$c$),
  ($c$xxzi328uoep3rdgveyrl$c$, $c$thaimara$c$, $c$2026-10-02$c$, $c$jony$c$, $c$2026-10-02T22:51:43.297Z$c$, null, $c$A conta gastou pouco no decorrer da semana devido aos criativos que estavam sendo aguardados. Apesar de rodar pouco já conseguimos perceber a diferença entre o custo antes e o custo por visualização e finalização.

Seguiremos com fluxo de teste de criativos.$c$),
  ($c$xyqz3gbpx3b96h1ztlts$c$, $c$bianca$c$, $c$2026-11-06$c$, $c$jony$c$, $c$2026-11-09T11:06:56.300Z$c$, null, $c$Valor investido: R$ 7.420,06
Vendas: 292
Custo por venda: R$ 25,41
Roas: 1,90
Valor de resultados: R$ 14.087,69

Comparando com a semana de referência (23 a 29/10), as vendas subiram de 221 para 292, o custo por venda caiu de R$ 29,42 para R$ 25,41 e o Roas passou de 1,67 para 1,90.

A semana começou forte. Em 01/11 tivemos o maior número de vendas (55), com custo por venda de R$ 21,70 e Roas de 2,15. Em 02/11 foram 48 vendas a R$ 25,05. O pior dia foi 03/11, com custo por venda de R$ 38,14 e Roas de 1,09. De 04 a 06/11 o custo ficou entre R$ 30 e R$ 34. A recuperação veio no fim de semana. Em 07/11 tivemos o melhor Roas (3,42), com R$ 2.341,58 de faturamento e o menor custo por venda da semana (R$ 15,55). Em 08/11 foram 42 vendas a R$ 19,84 (Roas 2,33).

Por oferta: a oferta de bordas fez 55 vendas com Roas de 2,67, puxada pela principal campanha de teste de bordas (36 vendas a R$ 22,96, Roas 3,80). O e-book fez 237 vendas a R$ 24,33, com Roas de 1,68.

Ajustes:

01 e 02/11: redistribuímos o orçamento entre as campanhas campeãs do e-book e os testes de bordas.
03/11: desativamos 9 campanhas antigas de teste de criativos do e-book e os conjuntos sem resultado. A verba ficou concentrada nas campanhas campeãs.
04/11: subimos uma nova campanha de escala com os criativos campeões. Ao longo do dia, aumentamos o orçamento da principal campanha campeã.
05/11: reativamos a campanha de escala de agosto e anúncios que já tinham sido campeões em meses anteriores. Também rebalanceamos o orçamento entre as campanhas campeãs.
06/11: pausamos o teste reativado na véspera, que vendeu acima do CPA ideal, e desligamos conjuntos sem resultado. Também aumentamos 20% do orçamento da campanha de bordas que mais vendia. Depois das 14h de 06/11 não fizemos mais nenhuma alteração.

Efeito: com a conta estável a partir de 06/11, os dias 07 e 08/11 somaram 86 vendas com R$ 1.517 investidos. O custo por venda ficou em R$ 15,55 e R$ 19,84, abaixo da meta. Os piores dias (03 a 06/11) coincidiram com o período de mais ajustes de orçamento.$c$),
  ($c$yidzxaqi0vv9yhp40j15$c$, $c$mbw$c$, $c$2026-10-30$c$, $c$jony$c$, $c$2026-10-30T12:52:42.896Z$c$, null, $c$Após subirmos criativos estáticos a performance da aquisição de leads melhorou consideravelmente, estamos ajustando as otimizações para os criativos que estão fadigando.$c$),
  ($c$yjl1iocx5o56shiui7wd$c$, $c$bianca$c$, $c$2026-10-09$c$, $c$jony$c$, $c$2026-10-09T12:58:02.161Z$c$, $c$2026-10-09T12:58:39.230Z$c$, $c$Tivemos 283 vendas com o Ebook com o CPA R$27,09
E com Bordas tivemos  43 vendas, com o CPA de R$45.

Nessa semana testamos a escala mundial com o Ebook. Com esse teste conseguimos 23 vendas por um custo de R$23,77 (Subimos a campanha no dia 6).
As demais campanhas fiz otimizações com base no orçamento, disponibilizando mais orçamento para as campanhas que estão entregando mais resultado naquele determinado dia.

Na pasta de Ebook temos 18 criativos disponíveis. 
(Subimos 10 criativos no dia 09) 

Na pasta de Bordas só tem criativos estáticos.$c$),
  ($c$yy8y2ejzdq8eq7fgd01t$c$, $c$thaimara$c$, $c$2026-10-16$c$, $c$jony$c$, $c$2026-10-16T15:10:30.322Z$c$, null, $c$Pausamos a conta da Thaimara com o objetivo de fazer alguns ajustes de oferta, seguindo o conceito que foi apresentado na reunião com o Leandro e a Isa.$c$)
) as v(legado_id, conta, semana, autor, em, editado, texto)
where exists (select 1 from gestao.trafego_contas c where c.legado_id = v.conta)
on conflict (legado_id) do nothing;

insert into gestao.trafego_fichas (conta_id, esteira, acessos_status, pasta_criativos_url, cadencia_anuncios, atualizado_em, atualizado_por)
select (select c.id from gestao.trafego_contas c where c.legado_id = v.conta limit 1),
  v.esteira, v.status::jsonb, v.pasta, v.cadencia, v.em::timestamptz,
  (select p.id from gestao.pessoas p where lower(p.apelido) = v.por limit 1)
from (values
  ($c$benine$c$, $c$Low Ticket: https://rodrigobenine.com/?fbclid=fbclid$c$, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/folders/1KFlHOllhKuKP9ecnKUAj_50yHxOMaPQN$c$, null, $c$2026-10-20T14:56:49.013Z$c$, $c$jony$c$),
  ($c$bianca$c$, $c$EBOOK - https://drabiancaassis.com.br/guia/?fbclid=fbclid 
BORDAS - https://drabiancaassis.com.br/destravando-cicatrizacao-bordas/$c$, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/u/0/folders/1r_xpUCf0amc0o5zBtxNcBqvYKoY_yn44$c$, null, $c$2026-10-12T17:11:53.878Z$c$, $c$jony$c$),
  ($c$gabriela$c$, $c$Página: https://gabrielamarques.site/quiz-4-tipos/$c$, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/u/0/folders/1M7gwswgWbthVGbeGykdR0oMS7mp0F5zv$c$, null, $c$2026-10-09T13:48:47.024Z$c$, $c$jony$c$),
  ($c$karina$c$, null, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, null, null, $c$2026-10-09T13:29:39.448Z$c$, $c$jony$c$),
  ($c$lara-lustosa$c$, null, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"nao_se_aplica","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"nao_se_aplica"}$c$, null, null, $c$2026-10-07T11:01:37.401Z$c$, $c$matheus$c$),
  ($c$luana$c$, $c$https://luanamarys.com.br/$c$, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/u/0/folders/1C9HRpF7EPcUvU0QsrGOEKnUDG8mSzdnT$c$, null, $c$2026-10-09T13:45:15.063Z$c$, $c$jony$c$),
  ($c$luis-scheid$c$, $c$Tabuada - https://luisscheid.com/ 
Mapeamento - https://luisscheid.com/mapeamento $c$, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/u/0/folders/1zGmdy6sOzo-mEIBOXf47Q5M-UKj1t7PT$c$, null, $c$2026-10-09T13:55:53.907Z$c$, $c$jony$c$),
  ($c$marcio$c$, $c$DEU ENDO - https://marcioalex.com/deu-endo-v247/?fbclid=fbclid

$c$, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/u/0/folders/1fMvwfZNIbddeXJeIWm4cy-L5xYUYqnqy$c$, null, $c$2026-10-12T16:54:54.519Z$c$, $c$jony$c$),
  ($c$paula$c$, null, $c${}$c$, $c$https://drive.google.com/drive/u/0/folders/1dA94mhFPxvDVfyPdV13QKu9g89A6A1Gf$c$, null, $c$2026-10-06T18:38:44.434Z$c$, $c$jony$c$),
  ($c$renata$c$, null, $c${}$c$, $c$https://drive.google.com/drive/u/0/folders/1ZN-GhYPHOumur6nmYdFfKgKgnAueQs6z$c$, null, $c$2026-10-06T19:12:17.571Z$c$, $c$jony$c$),
  ($c$thaimara$c$, null, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/folders/1JOh_7F09Lg1i7ikayJydYLEyCiTIITCi$c$, null, $c$2026-10-28T18:12:39.431Z$c$, $c$jony$c$),
  ($c$virginia$c$, null, $c${"business_manager":"liberado","conta_anuncios":"liberado","dominio":"liberado","instagram":"liberado","pagina_facebook":"liberado","pixel":"liberado","plataforma_vendas":"liberado"}$c$, $c$https://drive.google.com/drive/u/0/folders/1LKxGk0Z9iGNLH2nEJagE-gQXgcV7pKcp$c$, $c$Solicitar anúncios do ENAC e mais uma leva do  TJRS fase 2.$c$, $c$2026-10-09T12:03:41.497Z$c$, $c$jony$c$)
) as v(conta, esteira, status, pasta, cadencia, em, por)
where exists (select 1 from gestao.trafego_contas c where c.legado_id = v.conta)
on conflict (conta_id) do nothing;

-- Conferência: esperado 64 comentários (0 sem autor) e 12 fichas
select (select count(*) from gestao.trafego_comentarios) as comentarios,
       (select count(*) from gestao.trafego_comentarios where autor_id is null) as sem_autor,
       (select count(*) from gestao.trafego_fichas) as fichas;
