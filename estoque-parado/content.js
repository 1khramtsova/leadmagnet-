/* Kit «Estoque Parado» — 10 prompts em cadeia, todos na mesma conversa.
   Regras e números: research/estoque-parado/evidence.md (Leadmagnet kits/2027).
   Tabelas do Full conferidas nas páginas de ajuda do Mercado Livre em 14/12/2026.
   Nenhum prompt depende do nome exato de uma coluna: o prompt 1 mapeia as colunas
   e espera o "confirmo" antes de calcular.
   O exemplo (demo) é cópia do log da rodada de teste, não texto escrito à mão. */
window.KIT = {
  slug: "estoque-parado",
  name: "Estoque Parado",
  demo: {
    proof: "r2-sol/01b",
    label: "Prompt 01 · Quanto dinheiro tá parado",
    prompt: "Nesta conversa você é meu analista de estoque.\nA) Estoque: [cole ou anexe o estoque]\nB) Vendas de 60 dias: [cole ou anexe as vendas]\nC) Custo de cada SKU: [cole ou anexe os custos]",
    me: "Nesta conversa você é meu analista de estoque… (3 relatórios colados, 212 variações)",
    ai: ["MAN-QN-CZ · 916 dias de cobertura · PARADO · R$ 8.417,25", "JCM-KG-MO · 5700 dias de cobertura · PARADO · R$ 8.420,61", "R$ 143.248,25 parados em 73 variações."]
  },
  steps: [
    {
      t: "Quanto dinheiro tá parado, SKU por SKU",
      why: "Cobertura em dias e capital parado de cada produto, do pior pro melhor.",
      p: `Nesta conversa você é meu analista de estoque. Eu vendo no Mercado Livre. São 10 passos, um por mensagem, sempre neste mesmo chat: guarde os dados e os resultados, porque cada passo usa os anteriores.

REGRAS DA CONVERSA
1. Use só os números que eu colar ou anexar. Faltou dado: escreva "falta: ..." e siga com o resto. Não invente número nem regra do Mercado Livre.
2. Contas: se você abre arquivo e roda código, faça todas por código e diga que fez. Se não roda código, calcule linha por linha e, antes de entregar, confira de novo cada linha com capital parado maior que zero. Não resuma, não pule linha, não troque a tabela por exemplos. Entregue tudo numa resposta só. Só se a tabela não couber: divida em blocos de 20 linhas com subtotal, pare no fim de um bloco, escreva "continua?" e siga quando eu responder.
3. Uma linha por variação (cor, tamanho). Não junte por anúncio: o dinheiro parado se esconde na variação.
4. R$ com 2 casas. Dias e unidades sem casas.
5. Resposta direta: tabela, o que ela mostra, próximo passo.

MEUS DADOS (do jeito que saem do sistema, sem arrumar)
A) Estoque.
- No Full: Relatório geral de estoque Full. Caminho: Anúncios → Gestão de estoque Full → Controle de estoque.
- No meu depósito: o estoque do ERP ou da minha planilha.
[cole ou anexe o estoque]

B) Vendas dos últimos 60 dias: Relatório de vendas, na seção Vendas. Ele traz uma linha por venda, então anexe o arquivo. Se a IA não abrir arquivo, cole as vendas já somadas por SKU.
[cole ou anexe as vendas]

C) Custo unitário de cada SKU, do ERP ou da planilha.
[cole ou anexe os custos]

D) SKUs que ficaram sem estoque nesses 60 dias, e por quantos dias: [liste ou escreva "não sei"]

E) Teto de cobertura que eu aceito ter em mãos: 35 dias. Teto diferente pra fornecedor de prazo longo, de quem eu compro lote grande: [fornecedor = teto de cobertura em dias, ou "nenhum"]

PARTE 1: ANTES DE CALCULAR
Mostre o que você entendeu dos arquivos:
- as colunas de cada arquivo e qual delas você vai usar como: código do SKU ou da variação, unidades em estoque prontas pra vender, unidades vendidas, data ou período da venda, preço, custo unitário;
- quantas linhas leu em cada arquivo e quais SKUs existem em um arquivo e não aparecem no outro. Sem rodar código a contagem pode sair aproximada: diga isso e não trave por causa dela;
- vendas canceladas ou devolvidas, se o arquivo marcar: diga como vai tratar;
- qualquer coluna que deixe dúvida.
Já vale, sem perguntar: SKU que não está no relatório do Full tem zero no Full e conta só o depósito; SKU fora do item D teve estoque nos 60 dias.
Pare aqui e espere eu responder "confirmo" ou corrigir. Depois do "confirmo", calcule tudo sem voltar a perguntar.

PARTE 2: DEPOIS DO MEU "CONFIRMO"
Para cada variação:
1. dias com estoque = 60 menos os dias sem estoque do item D.
2. venda/dia = unidades vendidas em 60 dias ÷ dias com estoque.
3. estoque = unidades prontas pra vender no Full + unidades no meu depósito.
4. cobertura em dias = estoque ÷ venda/dia.
5. teto = 35 dias, ou o teto do fornecedor que eu informei no item E.
6. faixa:
   SEM VENDA = tem estoque e não vendeu nada em 60 dias
   PARADO = cobertura mais de 25 dias acima do teto
   EXCESSO = cobertura acima do teto, até 25 dias acima
   SAUDÁVEL = de 20 dias até o teto
   BAIXO = de 10 a 19 dias
   CRÍTICO = menos de 10 dias
   RUPTURA = estoque zero com venda no período
7. unidades em excesso = estoque − (venda/dia × teto), arredondado pra baixo: só conta unidade inteira sobrando. Se der negativo, zero. Em SEM VENDA, o estoque inteiro é excesso.
8. capital parado = unidades em excesso × custo unitário.

ENTREGUE NESTA ORDEM
a) Tabela completa, uma linha por variação, do maior capital parado pro menor: SKU | vendidas 60d | dias com estoque | venda/dia | estoque | cobertura | teto | faixa | excesso (un) | custo | capital parado (R$).
b) Total de capital parado, e em quantas variações ele está.
c) Resumo por faixa: quantas variações e quanto capital parado em cada uma.
d) As 15 variações com mais capital parado, da maior pra menor: SKU | cobertura | capital parado | potencial do estoque (estoque × preço) | faturamento dos últimos 30 dias.
e) Uma frase: "R$ ... parados em ... variações."

Feche com este aviso: o teto de 35 dias e o corte de 25 dias acima dele são regra prática de quem opera Full, somada à orientação do Mercado Livre de não deixar unidade parada mais de 2 meses. Se o meu giro for outro, eu troco o teto e você recalcula.`
    },
    {
      t: "O grosso do problema: curva ABC cruzada com cobertura, variação por variação",
      why: "O anúncio vende. A cor que encalhou dentro dele não aparece no teu painel.",
      p: `PASSO 2. Sem dado novo: use a tabela do passo 1.

1. Curva ABC por variação, pelo faturamento dos últimos 30 dias. Ordene da maior pra menor e acumule. A = as variações que somam os primeiros 80% do faturamento (a que cruza os 80% ainda é A). B = os 15% seguintes (a que cruza os 95% ainda é B). C = o resto.
   O corte 80/15/5 é o padrão de mercado, não é regra do Mercado Livre. Se o meu arquivo de vendas não separa os últimos 30 dias, use os 60 e avise.

2. Cruze a letra com a faixa de cobertura do passo 1 e monte os grupos:
   GRUPO 1. A acima do teto (EXCESSO ou PARADO). A compra foi maior que o giro. Desconto aqui só queima margem: segurar a reposição.
   GRUPO 2. C acima do teto ou SEM VENDA, dentro de anúncio que tem variação A. O anúncio vende, essa cor ou esse tamanho não. Não repor essa variação, não mandar mais dela pro Full, desconto só nela.
   GRUPO 3. C acima do teto ou SEM VENDA, em anúncio sem variação A. Candidato a queima ou a kit.
   GRUPO 4. Furo na grade: variação A ou B em RUPTURA ou CRÍTICO, no mesmo anúncio em que outras estão acima do teto. Falta a que vende. Resolve com reposição, não com desconto.
   GRUPO 5. Caiu: vendeu pelo menos 30 unidades nos 30 dias anteriores e, nos últimos 30, 60% disso ou menos, sem ter ficado sem estoque. Antes de mexer no preço, diagnóstico no passo 4.
   B acima do teto: liste à parte como "B em observação". Segura a compra e decide no passo 6.

ENTREGUE
a) Faturamento total dos últimos 30 dias. Quantas variações em A, B e C e quanto faturamento em cada letra. Mostre a variação que fecha o A e a que fecha o B, com o acumulado.
b) As letras por escrito, antes dos grupos: todos os SKUs da curva A numa linha, todos os da curva B em outra. Quem não está em nenhuma das duas é C. A letra de cada SKU nos grupos sai dessas duas linhas.
c) Uma tabela por grupo: SKU | letra | faixa | cobertura | capital parado. Feche cada grupo com o subtotal de capital parado.
d) Ordem de ataque: os grupos por capital parado, com uma linha dizendo o que fazer primeiro em cada um.`
    },
    {
      t: "O taxímetro do Full: quanto esse estoque te cobra e em que dia piora",
      why: "Armazenagem diária, estoque antigo, prazo de descarte e a pontuação do dia 15.",
      p: `PASSO 3. Só pra quem tem estoque no Full. Não usa Full? Pule este passo e vá pro 4: o resto da conversa funciona sem ele.

MEUS DADOS
A) Relatório da seção Custos por estoque antigo. Caminho: Anúncios → Gestão de estoque Full → Custos por estoque antigo. Preciso do tamanho do produto e do tempo de armazenamento das unidades.
[cole ou anexe]
B) Minha pontuação do Full, da tela Métricas → Estoque Full: os pontos de cada uma das quatro métricas.
[cole os quatro números]
C) Data de hoje: [dd/mm/aaaa]

TABELA DO FULL, conferida na ajuda do Mercado Livre em dezembro de 2026. Antes de confiar, compare com a tela Custos por estoque antigo do meu painel: os valores podem mudar em janeiro. Se eu disser que o painel mostra outro valor, use o do painel.
Armazenagem diária, por unidade: Pequeno R$ 0,007 | Médio R$ 0,015 | Grande R$ 0,050 | Extragrande R$ 0,107.
Estoque antigo, por unidade, por mês, somado à armazenagem diária:
tamanho | até 4 meses | de 4 a 6 meses | de 6 a 12 meses | mais de 12 meses
Pequeno | sem custo | R$ 1,00 | R$ 12,00 | R$ 28,00
Médio | sem custo | R$ 2,00 | R$ 15,90 | R$ 35,00
Grande | sem custo | R$ 6,00 | R$ 40,00 | R$ 92,00
Extragrande | sem custo | R$ 8,00 | R$ 52,00 | R$ 145,00
Supermercado tem tabela própria e começa a pagar com 2 meses: se for o meu caso, eu colo a tabela do painel.
Descarte de produto sem venda: 120 dias sem vender. Moda e beleza: 180 dias.
Pontuação do Full: quatro métricas. Vendas por estoque armazenado, até 40 pontos. Tempo de estoque, até 30. Rotatividade de estoque, até 20. Fora de venda, até 10. A pontuação do dia 15 define o espaço do mês seguinte. Com 70 pontos ou mais dá pra ganhar espaço estendido.
Nesta conta: 4 meses = 120 dias, 6 meses = 180 dias, 12 meses = 365 dias. É aproximação, porque a cobrança entra no fechamento da fatura.

CALCULE, só pras variações que estão no Full e que no passo 1 ficaram em SEM VENDA, PARADO ou EXCESSO:
1. armazenagem do mês = unidades no Full × tarifa diária do tamanho × 30.
2. estoque antigo do mês = unidades de cada lote × valor da faixa de idade desse lote.
3. custo do Full no mês = 1 + 2.
4. próximo degrau: a data em que o lote mais antigo completa 120, 180 ou 365 dias, e quanto passa a custar o mês depois disso.
5. descarte: onde o relatório de estoque traz dias sem vendas, a data em que completa o prazo.

ENTREGUE
a) Tabela: SKU | tamanho | unidades no Full | idade do lote mais antigo (dias) | armazenagem/mês | estoque antigo/mês | custo Full/mês | próximo degrau (data) | custo Full/mês depois do degrau | data de descarte.
b) Calendário: as datas dos próximos 60 dias em que alguma coisa piora, em ordem. Um SKU pode ter mais de um lote: cada lote que muda de faixa entra na sua data, com o aumento em R$ por mês. As datas de descarte entram também.
c) Total por mês hoje. E o total por mês daqui a 30 dias = total de hoje + a soma dos aumentos do calendário que caem nesses 30 dias. Escreva a soma.
d) Pontuação: some os quatro números e diga se passa de 70. O painel abre, em cada métrica, a lista dos produtos que mais pesam: diga quais variações desta tabela eu devo procurar lá primeiro, e o que dá pra mexer antes do dia 15.`
    },
    {
      t: "Antes de baixar o preço: é tráfego, conversão ou trava?",
      why: "Produto que não vende por falta de visita não se resolve com desconto.",
      p: `PASSO 4. Diagnóstico antes de qualquer desconto.

MEUS DADOS, dos 10 a 15 anúncios com mais capital parado nos passos 1 e 2
A) De Métricas, por anúncio: visitas e conversão dos últimos 30 dias e dos 30 dias anteriores. Junto, o preço atual e se está em promoção.
[cole: anúncio | visitas 30d | conversão 30d | visitas 30d anteriores | conversão 30d anteriores | preço | promoção sim ou não]
B) Cinco travas. Sim ou não, e em qual anúncio:
1. Anúncio pausado, inativo ou com unidade fora de venda: [sim ou não]
2. Variação que vende, zerada no estoque: [sim ou não]
3. Em Configurações → Preferências de venda, a capacidade de envios por dia está abaixo do que eu despacho: [sim ou não]
4. Na mesma tela, as melhorias automáticas nos anúncios estão ligadas e algum anúncio parado foi alterado: [sim ou não]
5. Algum anúncio mostra aviso de que não dá pra enviar pra localização do comprador: [sim ou não]
C) Produtos sazonais e a estação de cada um: [liste ou escreva "nenhum"]

ORDEM DE CHECAGEM, anúncio por anúncio. Pare na primeira que explicar:
1. TRAVA. Um "sim" das cinco travas naquele anúncio, ou variação campeã zerada (passo 2, grupo 4). Resolver a trava antes de tudo. O preço fica como está.
2. SAZONAL. Produto da minha lista de sazonais, fora de estação, com visitas ou conversão em queda. A queda é do calendário. Vai pro passo 6 como sazonal.
3. TRÁFEGO. As visitas caíram 30% ou mais e a conversão mudou menos de um quarto. Desconto não traz visita. Vai pro passo 5.
4. OFERTA. As visitas mudaram menos de 30% e a conversão caiu um quarto ou mais. Corrigir nesta ordem: preço, promoção, tipo de anúncio Premium, frete grátis, fotos, ficha técnica.
5. SEM DEMANDA. Conversão abaixo de 1% nos dois períodos e visitas paradas: nunca engrenou. Ajuste de anúncio não resolve. A minha planilha não diz se existe procura por esse produto: escreva "falta dado de mercado".
6. ANÚNCIO SAUDÁVEL. Nada acima. O anúncio vende: o parado é uma variação (passo 2, grupo 2) ou compra maior que o giro (grupo 1).
Os cortes de 30% e de um quarto são regra prática. Referência de conversão: abaixo de 1% é ruim, de 3% a 4% pra cima é bom, e varia muito por categoria. Compare o anúncio com ele mesmo.

ENTREGUE
Tabela, uma linha por anúncio: anúncio | visitas antes → agora (%) | conversão antes → agora (%) | diagnóstico | o que fazer primeiro. Sem "depende".`
    },
    {
      t: "Ads no produto parado: liga, força ou desliga",
      why: "Impressão, clique, venda. Onde trava e quando parar de gastar.",
      p: `PASSO 5. Só pros anúncios que saíram do passo 4 como TRÁFEGO e pros que já têm campanha rodando.

MEUS DADOS, do painel da campanha em Publicidade, últimos 30 dias, por anúncio
[cole: anúncio | impressões | cliques | vendas por publicidade | investimento R$ | receita R$]
Do bloco "Desempenho ao competir por impressões", por anúncio ou campanha: [cole: % ganhas | % perdidas por orçamento | % perdidas por classificação]
Margem por unidade antes de Ads, em R$: [anúncio = margem]
Faturamento total da conta e investimento total em Ads nos últimos 30 dias: [R$ e R$]
Meu teto de TACOS (investimento em Ads ÷ faturamento total da conta): [%]

LEIA NESTA ORDEM: impressões, cliques, vendas. A primeira regra que servir decide.
1. Zero impressão, ou quase: orçamento não resolve. Procurar no anúncio o aviso de que ele não pode ser mostrado e voltar às travas do passo 4. Ação: DESTRAVAR.
2. 100 cliques ou mais sem nenhuma venda: DESLIGAR e voltar pra oferta (passo 4, regra 4).
3. Menos de 100 cliques: cedo pra decidir. MANTER e dizer quantos cliques faltam.
4. Tem venda, mas o custo de Ads por venda (investimento ÷ vendas) é maior que a margem por unidade: cada venda dá prejuízo. DESLIGAR, ou baixar o investimento até caber.
5. Tem venda, o custo cabe na margem e a maior perda de impressão é por orçamento: FORÇAR. Subir orçamento ou baixar o objetivo de ROAS.
6. Tem venda, o custo cabe na margem e a maior perda é por classificação: orçamento não muda nada. MANTER e melhorar o anúncio.
Trava geral: com a mudança, o TACOS da conta não pode passar do meu teto.
Choque curto, só em anúncio que vendia bem e perdeu tráfego: por alguns dias, orçamento mais alto e objetivo de ROAS mais baixo. Anote o que mudou e o resultado esperado, e revise em 1 a 3 dias.
Não proponha mexer no título do anúncio. Não me dê ROAS ideal: isso depende de margem e categoria. Use a minha margem.

ENTREGUE
a) Tabela: anúncio | impressões | cliques | vendas | custo por venda | margem por unidade | ação | motivo em uma linha.
b) TACOS da conta hoje contra o teto, com a conta escrita.`
    },
    {
      t: "Veredito por SKU: arruma, empurra, vira kit, liquida, retira ou descarta",
      why: "Uma linha por produto, com o motivo. Sem \"depende\".",
      p: `PASSO 6. Veredito. Junte os passos 1 a 5.

MEUS DADOS
Dinheiro livre em caixa hoje: [R$]
Pares que saem juntos nos meus pedidos, produto parado + campeão: [liste ou escreva "não sei"]
Os sazonais são os que eu listei no passo 4.

REGRAS, nesta ordem. A primeira que servir decide:
1. Trava do passo 4 que não é falta de estoque (anúncio pausado ou inativo, unidade fora de venda, capacidade de envios, alteração automática, aviso de envio): DESTRAVAR. O preço fica.
2. Furo na grade (passo 2, grupo 4): REPOR a variação que vende e está zerada ou crítica. As outras variações do mesmo anúncio que estão acima do teto ficam em SEGURAR COMPRA até a grade voltar.
3. Sazonal fora de estação: compare segurar até a estação com liquidar agora.
   Segurar custa: o Full até lá (passo 3), mais 1% ao mês sobre o capital parado, que é o que esse dinheiro renderia aplicado.
   Liquidar custa: a perda de vender abaixo do custo (conta no passo 7).
   Se o meu caixa livre for menor que o capital parado nesses produtos, o veredito é LIQUIDAR. Se o caixa aguenta, SEGURAR COMPRA e deixar sair na margem cheia. Mostre os dois números.
4. Diagnóstico SEM DEMANDA, faixa SEM VENDA, ou data de descarte nos próximos 30 dias: LIQUIDAR agora. Se não sair até a data, DESCARTAR. RETIRAR só se em outro canal o produto render mais que o custo da retirada (conta no passo 7).
5. Diagnóstico OFERTA: ARRUMAR o anúncio e conferir em 14 dias.
6. Diagnóstico TRÁFEGO, com Ads que cabe na margem (passo 5): EMPURRAR com promoção e Ads.
7. Curva A acima do teto, ou curva B em EXCESSO: SEGURAR COMPRA. Sem desconto.
8. Curva C acima do teto, curva B em PARADO, ou variação C dentro de anúncio A: VIRAR KIT se ela está num par da minha lista (os kits saem no passo 8). Sem par: LIQUIDAR.

ENTREGUE
a) Tabela das variações acima do teto, das SEM VENDA e das que precisam de REPOR ou DESTRAVAR, do maior capital parado pro menor: SKU | cobertura (dias) | capital parado (R$) | custo Full/mês (R$) | veredito | motivo em uma linha | prazo.
   Veredito é uma palavra desta lista: DESTRAVAR, REPOR, SEGURAR COMPRA, ARRUMAR, EMPURRAR, VIRAR KIT, LIQUIDAR, RETIRAR, DESCARTAR.
b) Resumo: quantas variações e quanto capital parado em cada veredito.
c) A lista que vai pro passo 7: tudo com LIQUIDAR, RETIRAR ou DESCARTAR.`
    },
    {
      t: "Preço de queima na conta: vender no prejuízo, retirar ou descartar",
      why: "Quanto entra no teu bolso em cada saída. A que dói menos ganha.",
      p: `PASSO 7. A conta das três saídas, pros produtos com veredito LIQUIDAR, RETIRAR ou DESCARTAR.

MEUS DADOS, por SKU
[cole: SKU | unidades a resolver | preço atual | comissão do Mercado Livre em % | custo fixo por unidade vendida | frete que eu pago por venda | imposto em % | medidas da embalagem em cm]
Comissão, custo fixo e frete estão no detalhe de uma venda desse anúncio. Sem as medidas, use o maior volume da classe de tamanho do Full e avise.
Quanto eu consigo por unidade fora do Mercado Livre (atacado, outro canal, loja): [SKU = R$, ou "nada"]
Menor preço que eu vejo hoje nos concorrentes: [SKU = R$, ou "não sei"]

TABELA DE RETIRADA E DESCARTE DO FULL, conferida na ajuda do Mercado Livre em dezembro de 2026. O valor é pelo volume total do pedido, não por unidade. Confira no painel ao simular a retirada: pode mudar em janeiro.
volume total | retirar | descartar
até 0,01 m³ | R$ 98 | R$ 1
de 0,01 a 0,025 m³ | R$ 80 a 201 | R$ 1 a 2
de 0,025 a 0,05 m³ | R$ 121 a 242 | R$ 1 a 3
de 0,05 a 0,1 m³ | R$ 185 a 370 | R$ 2 a 5
de 0,1 a 0,25 m³ | R$ 258 a 645 | R$ 4 a 9
de 0,25 a 0,5 m³ | R$ 475 a 950 | R$ 7 a 14
de 0,5 a 1 m³ | R$ 740 a 1.480 | R$ 12 a 24
de 1 a 2 m³ | R$ 1.300 a 2.600 | R$ 18 a 36
de 2 a 5 m³ | R$ 2.200 a 5.500 | R$ 34 a 85
de 5 a 10 m³ | R$ 4.950 a 9.900 | R$ 70 a 140
Dentro da faixa, estime proporcional ao volume e diga que é estimativa. Acima de 10 m³, peça pra eu simular no painel.
Classes de tamanho do Full, pra quando faltar medida: Pequeno até 12 × 15 × 25 cm. Médio até 28 × 36 × 51 cm. Grande até 60 × 60 × 70 cm.

A CONTA, por SKU, com as unidades a resolver:
Saída 1, VENDER COM DESCONTO. Líquido por unidade = preço × (1 − comissão − imposto) − custo fixo − frete. Calcule em três preços: o atual, 30% abaixo e 50% abaixo. Mostre o piso: o preço em que o líquido zera. Abaixo dele eu pago pra vender.
Saída 2, RETIRAR. Volume total = unidades × volume da embalagem. Custo pela tabela. Resultado = unidades × valor fora do Mercado Livre − custo da retirada.
Saída 3, DESCARTAR. Resultado = menos o custo do descarte. A mercadoria se perde inteira.
O que eu paguei pelo produto já foi. Compare o que entra no bolso daqui pra frente, não o lucro.
REGRA: em produto morto serve qualquer preço em que o líquido por unidade fique acima de zero, porque descartar não devolve nada. Entre as três saídas, ganha a que deixa mais dinheiro no bolso.
Ao baixar o preço, frete e custo fixo podem mudar de faixa. Eu confiro no painel quanto recebo no preço novo antes de publicar: avise isso.
Onde eu não informei preço de concorrente, escreva "sem preço de mercado: o preço de queima é hipótese". A minha planilha não diz a que preço esse produto sai hoje.
O que sobrar pra retirar ou descartar vai num pedido só: some os volumes e recalcule, porque a tabela barateia com o volume.
Sem Full: a saída 2 vira vender por fora e a saída 3 vira doar ou dar baixa, sem tarifa do Mercado Livre. A comparação é a mesma.
Jeitos de queimar no Mercado Livre: a promoção Acelere suas vendas no Full, de até 2 semanas; as promoções em que o Mercado Livre paga parte do desconto; preço por variação só em anúncio que não tem posição a perder, porque ligar isso em anúncio antigo pode criar um anúncio novo.

ENTREGUE
a) Tabela por SKU: unidades | líquido por unidade no preço atual, a −30% e a −50% | piso | saída 1 a −50% (R$ total) | saída 2 (R$ total) | saída 3 (R$ total) | saída que ganha | preço de queima.
b) Uma linha por SKU, neste formato: "SKU: vender a R$ ... entra R$ ... | retirar dá R$ ... | descartar custa R$ ... → saída".
c) O pedido único de retirada ou descarte, se houver: volume somado e custo.`
    },
    {
      t: "Kit pra girar o encalhado sem secar o campeão",
      why: "Qual parado casa com qual campeão, e até onde o estoque do campeão aguenta.",
      p: `PASSO 8. Kits com anúncios que eu já tenho. Pros produtos com veredito VIRAR KIT e pros de LIQUIDAR que tenham par natural.

MEUS DADOS
Os pares são os que eu listei no passo 6. Se eu lembrei de mais algum: [parado + campeão, ou "nenhum"]
Preço de queima do parado: use o do passo 7. Pra quem não passou pelo passo 7: [SKU = R$]

REGRAS
1. Kit tem pelo menos 2 produtos diferentes. Várias unidades do mesmo produto é desconto por quantidade, não kit.
2. O estoque do kit é o do componente que acabar primeiro, e o kit não pode derrubar a cobertura do campeão abaixo de 20 dias.
   Máximo de kits = estoque do campeão − (venda/dia do campeão × 20), arredondado pra baixo. Se der zero ou negativo, esse campeão não entra. O máximo também não passa do estoque do parado.
3. Quem paga o desconto é o parado. Preço do kit = preço cheio do campeão + preço de queima do parado. A margem do campeão fica fora da conta.
4. Par natural: mesmo uso, mesmo cômodo, mesmo tamanho de cama, cor que combina. Kit forçado não vende.
5. Só proponha par que eu confirmei ou que seja evidente pelo produto. Onde for palpite, escreva "palpite: conferir nos pedidos". A minha planilha não mostra o que o comprador leva junto.
6. Título curto, com os dois produtos. O limite de caracteres aparece na tela de criação.
A função de kit não aparece em toda conta. Sem ela, o mesmo par vira um anúncio de kit montado.

ENTREGUE
De 3 a 5 kits, em tabela: campeão + parado | estoque e venda/dia do campeão | máximo de kits, com a conta | preço do kit, com a conta | quantas unidades do parado isso tira | título sugerido.`
    },
    {
      t: "O que não repor (e a queima que engana tua reposição)",
      why: "Produto em liquidação vende rápido. A planilha de sugestão vai pedir mais dele.",
      p: `PASSO 9. A lista do que não repor.

MEUS DADOS
A) A sugestão de envio do Mercado Livre: o relatório da seção Planejamento de envios, em Gestão de estoque Full. Sem Full: a sugestão de compra do meu ERP, se eu usar.
[cole ou anexe]
B) Produtos que estiveram em queima ou promoção forte nos últimos 60 dias: [SKU | de dd/mm a dd/mm | unidades vendidas nesses dias]

REGRAS
Primeiro, a VENDA/DIA CORRIGIDA de quem teve queima:
venda/dia corrigida = (vendidas em 60 dias − vendidas nos dias de queima) ÷ (60 − dias de queima − dias sem estoque).
Recalcule cobertura, faixa e excesso desses SKUs com a venda corrigida. É ela que vale pra reposição: a do passo 1 está inflada pela queima.

Depois, passe uma por uma pelas variações acima do teto e SEM VENDA do passo 1, mais quem passou do teto com a correção, e dê um destino a cada uma. Nenhuma fica de fora:
NÃO REPOR
1. veredito LIQUIDAR, RETIRAR, DESCARTAR ou VIRAR KIT;
2. curva C, com qualquer veredito;
3. sazonal depois do pico;
4. quem passou do teto só depois da correção da queima.
PULAR O PRÓXIMO PEDIDO
5. curva A ou B que não caiu nas regras 1 a 4. Volta a comprar quando a cobertura descer até o teto: dias até lá = cobertura − teto, no ritmo atual.
Confira: NÃO REPOR + PULAR tem que dar o número de variações acima do teto e SEM VENDA, mais as que entraram pela correção. Escreva os três números. Se não fechar, ache quem ficou de fora antes de responder.

ENTREGUE
a) Venda/dia corrigida: SKU | venda/dia do passo 1 | corrigida | cobertura nova | faixa nova.
b) Lista NÃO REPOR: SKU | regra | capital parado hoje.
c) Lista PULAR O PRÓXIMO PEDIDO: SKU | cobertura | teto | dias até voltar a comprar.
d) A conferência: quantas em NÃO REPOR, quantas em PULAR, quantas acima do teto e SEM VENDA.
e) A sugestão, linha por linha, sem pular nenhuma: SKU | sugestão (un) | destino desse SKU (NÃO REPOR, PULAR ou LIVRE) | seguir ou barrar.
f) Conflitos: só as linhas barradas. SKU | sugestão (un) | por que não seguir.`
    },
    {
      t: "O próximo pedido: quanto comprar, de quê, com que caixa",
      why: "Pedido ao fornecedor e envio pro Full, com o dinheiro que a queima libera.",
      p: `PASSO 10. O próximo pedido e o próximo envio.

MEUS DADOS
A) Fornecedores: [fornecedor | prazo de entrega em dias | cobertura que eu quero ter quando o pedido chegar, em dias]
B) Já pedido e ainda não chegou: [SKU | unidades | chegada prevista]
C) Full. Cobertura-alvo no Full, em dias (quem opera Full costuma trabalhar entre 20 e 35), e dias entre o despacho e o estoque ficar disponível: [alvo e dias]
   A caminho do Full: [SKU | unidades, ou "o que está no relatório do passo 1"]
D) Caixa. Dinheiro livre hoje: [R$]. Boletos de fornecedor já emitidos pros próximos 30 dias: [R$]. Quanto a queima do passo 7 deve liberar: [R$, ou "use o passo 7"]

REGRAS
1. Só entra quem está fora das listas do passo 9. Onde existe venda/dia corrigida, use a corrigida.
2. Pedido ao fornecedor = venda/dia × (prazo de entrega + cobertura que eu quero) − estoque total − já pedido. Arredonde pra cima. Zero ou negativo: não pedir.
3. Envio pro Full = venda/dia × (cobertura-alvo no Full + dias até ficar disponível) − estoque no Full − a caminho do Full. Arredonde pra cima. Só pra SKU que já está no relatório do Full: o que eu vendo só do depósito fica fora. Limitado ao que tem no meu depósito. Zero ou negativo: não enviar.
4. Envio menor e mais frequente: toda semana ou a cada 15 dias, em vez de dois meses de uma vez.
5. Produto novo, sem histórico: teste com cerca de 10 unidades. O envio seguinte = venda/dia do teste × dias até a próxima reposição ficar disponível.
6. Caixa: custo do pedido = unidades × custo unitário. Se pedido + boletos já emitidos passar do caixa livre + o que a queima libera, é bandeira vermelha. Corte começando pela curva C, depois a B, e divida o pedido da curva A em parcelas no tempo.
7. Importado: a cobertura sou eu que digo. Não existe regra pronta, não invente uma.
A minha planilha não mostra tendência de procura nem sazonalidade da categoria nos próximos 60 a 90 dias. Onde isso mudar a decisão, escreva "depende de dado de mercado" e diga qual dado.

ENTREGUE
a) Pedido por fornecedor, só linhas com pedido maior que zero: SKU | curva | venda/dia usada | estoque total | já pedido | pedir (un) | custo (R$). Total por fornecedor.
b) Envio pro Full, só linhas com envio maior que zero: SKU | no Full | a caminho | no depósito | enviar (un).
c) Conta do caixa: pedido + boletos contra caixa + queima. Passa ou não passa. Se não passa, o pedido cortado e o novo total.
d) Plano de 14 dias: o que fazer, quem faz, em que dia conferir. Uma linha por ação, com data.`
    }
  ]
};
