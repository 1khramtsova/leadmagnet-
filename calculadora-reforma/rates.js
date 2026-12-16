/* ---------------------------------------------------------------
   Calculadora da Reforma 2027 — rates.js

   Every rate, threshold and date the calculator uses lives HERE and only
   here. calc.js, app.js and index.html read these values; none of them
   carries a tax number of its own (tests/calculadora-reforma/calc.test.js
   has a lint for that).

   Each entry: { value, source, checked, status, note }
     status "lei"       read in the official text (planalto.gov.br)
            "oficial"   official page (Senado, Receita, Mercado Livre)
            "contador"  standard figure, wording/number to be confirmed by
                        the accountant before launch
            "premissa"  OUR assumption; the page says so and lets the
                        seller change or switch it
            "projeto"   bill, NOT law

   [CONTADOR #n] marks point at the sign-off list in
   research/calculadora-reforma/outline.md («Подпись бухгалтера до запуска»).
   Launch gate lifted by Karolina on 16/12/2026 (the formulas were reviewed):
   the page no longer prints a pending mark while meta.accountant is empty.
   --------------------------------------------------------------- */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.REFORMA_RATES = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* Date every value below was last checked against its source. Before the
     launch: re-check all of them and change this one date. */
  var CHECKED = "2026-12-16";

  function r(value, status, source, note) {
    return { value: value, status: status, source: source, checked: CHECKED, note: note || "" };
  }

  var SOURCES = {
    lc214: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm",
    lc227: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm",
    senado: "https://www12.senado.leg.br/noticias/materias/2026/12/09/senado-fixa-em-10-5-a-aliquota-de-referencia-da-cbs-novo-tributo-para-2027",
    receitaSimples: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/simples-nacional-2027-entenda-os-novos-prazos-e-faca-sua-escolha-com-consciencia-e-tranquilidade",
    receitaIpi: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/receita-federal-abre-consulta-publica-sobre-produtos-da-zona-franca-de-manaus-e-aliquotas-do-ipi-a-partir-de-2027",
    sefazPr: "http://boletim.fazenda.pr.gov.br/boletins/item/2026/28",
    mlSimples: "https://vendedores.mercadolivre.com.br/aprender/nota/reforma-tributaria-simples-nacional-principais-duvidas",
    mlLucroReal: "https://vendedores.mercadolivre.com.br/aprender/nota/lucro-real-and-reforma-tributaria",
    mlNfe: "https://vendedores.mercadolivre.com.br/aprender/nota/guia-da-reforma-tributaria-novos-campos-no-emissor-de-nf-e",
    cide: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15588.htm"
  };

  /* Simples Nacional bands. upTo = top of the band (RBT12, R$), rate = nominal
     rate, deduct = «valor a deduzir», cbsIbsShare = share of the DAS that is
     CBS + IBS in 2027–2028 (only on the 2027–2028 tables). */
  function band(upTo, rate, deduct, cbsIbsShare, icmsShare) {
    var b = { upTo: upTo, rate: rate, deduct: deduct };
    if (typeof cbsIbsShare === "number") b.cbsIbsShare = cbsIbsShare;
    /* share of the DAS that is ICMS (0 in the 6th band: ICMS is paid outside the DAS) */
    if (typeof icmsShare === "number") b.icmsShare = icmsShare;
    return b;
  }

  return {
    meta: {
      checkedOn: CHECKED,
      /* [CONTADOR #13] Optional signature. Fill all three if an accountant signs:
         { name: "Fulano de Tal", crc: "CRC-SP 000000/O-0", date: "2027-01-05" }
         and the disclaimer adds «Fórmulas revisadas por…». While any is null
         the sentence is simply absent (the PENDENTE mark was removed 16/12/2026). */
      accountant: { name: null, crc: null, date: null }
    },

    sources: SOURCES,

    dates: {
      /* PIS and Cofins end, CBS is charged for real */
      start: r("2027-01-01", "lei", "LC 214/2025 art. 542 e art. 544, III"),
      /* [CONTADOR #3] number and date of the Senate resolution */
      senateVote: r("2026-12-09", "oficial", "Senado Federal, PRS 76/2026, aprovado em 9/12/2026 (Agência Senado) — " + SOURCES.senado,
        "Página conferida pela sessão principal em 14/12/2026. Número e data da promulgação: ainda não confirmados no Diário Oficial."),
      testRatesUntil: r("2028-12-31", "lei", "LC 214/2025 arts. 344 e 347 (alíquotas de 2027 e 2028)"),
      icmsPhaseOutFrom: r(2029, "lei", "LC 87/1996 art. 31-A, incluído pela LC 214/2025 art. 501"),
      icmsPhaseOutTo: r(2032, "lei", "LC 87/1996 art. 31-A, incluído pela LC 214/2025 art. 501"),
      icmsEnd: r(2033, "lei", "LC 214/2025 art. 544, V; EC 132/2023"),
      /* next window to opt in or out of «IBS/CBS fora do DAS», for Jul–Dec 2027 */
      hybridNextWindow: r("2027-03", "lei", "LC 123/2006 art. 18 §10 (redação LC 227/2026); Mercado Livre «Simples Nacional – Principais Dúvidas»"),
      hybridWindowFollowing: r("2027-09", "lei", "LC 123/2006 art. 18 §10 (redação LC 227/2026)"),
      /* [CONTADOR #14] */
      ipiConsultationEnd: r("2026-12-09", "oficial", "Receita Federal, consulta pública 1 a 9/12/2026 — " + SOURCES.receitaIpi,
        "Lista de produtos que mantêm IPI: preliminar em 14/12/2026."),
      cideLaw: r("2026-12-15", "lei", "Lei 15.588, de 15/12/2026, publicada no DOU de 16/12/2026 — " + SOURCES.cide,
        "Lida no texto do Planalto em 16/12/2026."),
      cideStart: r("2027-04", "lei", "Lei 15.588/2026, art. 40, I: primeiro dia do quarto mês seguinte ao da publicação — " + SOURCES.cide,
        "Publicada em dezembro de 2026, produz efeitos a partir de 1º/4/2027.")
    },

    /* [CONTADOR #3] standard rate for ordinary goods: CBS 10,4% + IBS 0,1% */
    cbs: {
      reference: r(0.105, "oficial", "Senado Federal, PRS 76/2026, 9/12/2026 — " + SOURCES.senado,
        "Alíquota de referência da CBS para 2027."),
      reduction2027_2028: r(0.001, "lei", "LC 214/2025 art. 347 (redução de 0,1 ponto percentual em 2027 e 2028)")
    },
    ibs: {
      rate2027_2028: r(0.001, "lei", "LC 214/2025 art. 344 (0,05% estadual + 0,05% municipal)")
    },

    /* [CONTADOR #6] «hoje» */
    pisCofins: {
      presumido: r(0.0365, "contador", "PIS 0,65% + Cofins 3,00%, regime cumulativo (Lei 9.718/1998), sem crédito",
        "Base sem ICMS. Redação a confirmar pelo contador."),
      real: r(0.0925, "contador", "PIS 1,65% + Cofins 7,60%, regime não cumulativo (Leis 10.637/2002 e 10.833/2003)",
        "Base sem ICMS; crédito sobre compras para revenda (sem ICMS) e frete de venda. Crédito sobre comissão do marketplace hoje = 0 (posição da Receita, contestada)."),
      /* [CONTADOR #9] */
      importacao: r(0.1175, "contador", "PIS-Importação 2,10% + Cofins-Importação 9,65% (Lei 10.865/2004)",
        "Alíquota geral; há exceções por NCM. Base usada aqui: valor aduaneiro.")
    },

    /* [CONTADOR #4, #5] which reading of the ICMS base is the default */
    icmsBase: {
      defaultReading: r("dentro", "premissa", "Sefaz-PR, Boletim Informativo 028/2026 (8/10/2026): preço = (líquido + IBS + CBS) ÷ (1 − ICMS) — " + SOURCES.sefazPr,
        "Leitura dos estados (PR; SP, MG, PE, DF e ES noticiados). A lei não diz; há liminar em sentido contrário. Interruptor no bloco «o que ainda não dá pra calcular».")
    },

    /* [CONTADOR #7] credits in 2027 */
    credits: {
      simplesSupplier: r(0.015, "premissa", "LC 214/2025 art. 47 §9º, II: crédito limitado ao IBS/CBS pago dentro do DAS do fornecedor",
        "O percentual real vem em cada nota. 1,5% ≈ 15,5% de um DAS efetivo de 9,7%."),
      mlLocalTaxInside: r(0.05, "premissa", "Premissa nossa: 5% de imposto municipal (ISS) por dentro das faturas do Mercado Livre",
        "O Mercado Livre não publicou como vai destacar IBS/CBS nas faturas de 2027.")
    },

    /* [CONTADOR #1] Simples tables. 2026 = LC 123/2006, Anexos I e II, redação
       da LC 155/2016. 2027–2028 = LC 214/2025, Anexos XVIII e XIX (lidos no
       texto do Planalto em 14/12/2026). */
    simples: {
      limit: r(4800000, "lei", "LC 123/2006, Anexo I: última faixa até R$ 4.800.000,00 (LC 214/2025, Anexo XVIII)"),
      /* [CONTADOR #1] above the sublimit ICMS leaves the DAS */
      sublimit: r(3600000, "contador", "LC 123/2006 art. 13-A: acima de R$ 3.600.000,00 o ICMS e o ISS são recolhidos fora do DAS",
        "A 6ª faixa não tem ICMS na partilha. A calculadora mostra só o DAS e avisa."),
      anexoI: {
        y2026: r([
          band(180000, 0.04, 0),
          band(360000, 0.073, 5940),
          band(720000, 0.095, 13860),
          band(1800000, 0.107, 22500),
          band(3600000, 0.143, 87300),
          band(4800000, 0.19, 378000)
        ], "contador", "LC 123/2006, Anexo I (redação LC 155/2016), vigente em 2026"),
        y2027: r([
          band(180000, 0.04, 0, 0.155, 0.34),
          band(360000, 0.073, 5940, 0.155, 0.34),
          band(720000, 0.095, 13860, 0.155, 0.335),
          band(1800000, 0.107, 22500, 0.155, 0.335),
          band(3600000, 0.143, 87300, 0.155, 0.335),
          band(4800000, 0.189, 378000, 0.3402, 0)
        ], "lei", "LC 123/2006, Anexo I, redação LC 214/2025, Anexo XVIII (vigência 1º/1/2027 a 31/12/2028) — " + SOURCES.lc214,
          "Partilha: CBS 15,33% + IBS 0,17% = 15,50% do DAS nas faixas 1 a 5; ICMS 34,00% nas faixas 1 e 2 e 33,50% nas faixas 3 a 5 (conferido no texto da lei em 16/12/2026); 6ª faixa CBS 34,02%, sem ICMS/IBS. 6ª faixa: 18,90% (era 19,00%).")
      },
      anexoII: {
        y2026: r([
          band(180000, 0.045, 0),
          band(360000, 0.078, 5940),
          band(720000, 0.10, 13860),
          band(1800000, 0.112, 22500),
          band(3600000, 0.147, 85500),
          band(4800000, 0.30, 720000)
        ], "contador", "LC 123/2006, Anexo II (redação LC 155/2016), vigente em 2026"),
        y2027: r([
          band(180000, 0.045, 0, 0.14, 0.32),
          band(360000, 0.078, 5940, 0.14, 0.32),
          band(720000, 0.10, 13860, 0.14, 0.32),
          band(1800000, 0.112, 22500, 0.14, 0.32),
          band(3600000, 0.147, 85500, 0.14, 0.32),
          band(4800000, 0.299, 720000, 0.2522, 0)
        ], "lei", "LC 123/2006, Anexo II, redação LC 214/2025, Anexo XIX (vigência 1º/1/2027 a 31/12/2028) — " + SOURCES.lc214,
          "Partilha: CBS 13,85% + IBS 0,15% = 14,00% do DAS nas faixas 1 a 5; ICMS 32,00% nas faixas 1 a 5 (conferido no texto da lei em 16/12/2026); 6ª faixa CBS 25,22%. 6ª faixa: 29,90% (era 30,00%). Ainda carrega IPI de 7,5% na partilha.")
      }
    },

    /* [CONTADOR #2] MEI, fixed monthly amounts in R$ (commerce) */
    mei: {
      icmsToday: r(1.0, "contador", "LC 123/2006 art. 18-A §3º, V: R$ 1,00 de ICMS (comércio) dentro do DAS-MEI hoje"),
      icms2027: r(1.0, "lei", "LC 123/2006, Anexo VII, incluído pela LC 214/2025, Anexo XXIII (2027–2028)"),
      cbs2027: r(0.994, "lei", "LC 123/2006, Anexo VII, incluído pela LC 214/2025, Anexo XXIII (2027–2028)"),
      ibs2027: r(0.006, "lei", "LC 123/2006, Anexo VII, incluído pela LC 214/2025, Anexo XXIII (2027–2028)",
        "O total do DAS-MEI de 2027 também muda com o salário mínimo de 2027 (INSS); isso não é a reforma e não entra na conta.")
    },

    /* [CONTADOR #9] IPI */
    ipi: {
      zeroExceptZfmList: r(true, "lei", "EC 132/2023 (ADCT art. 126, III, «a»); LC 214/2025 art. 454",
        "IPI zera em 1º/1/2027, menos para produtos com produção incentivada na Zona Franca de Manaus. Lista preliminar em 14/12/2026.")
    },

    /* CIDE-Digital: law since 15/12/2026 (Lei 15.588/2026). The platform owes
       it; whether and how much reaches the seller's fee is unknown, so it stays
       in the «o que ainda não dá pra calcular» block, as a switch that is off
       by default (decision of Karolina, 14/12/2026). [CONTADOR #14] */
    cideDigital: {
      rate: r(0.05, "lei", "Lei 15.588/2026, art. 9º (alíquota de 5%) e art. 7º, § 1º, IV (na intermediação, só a remuneração da plataforma entra na base) — " + SOURCES.cide,
        "5% sobre a remuneração da plataforma (não sobre o valor da venda). O Executivo pode reduzir a alíquota (art. 9º, § 1º)."),
      passThrough: r(1, "premissa", "Premissa de pior caso: o Mercado Livre repassa 100% ao seller",
        "O Mercado Livre disse que subiria tarifas; não publicou número.")
    },

    /* ICMS phase-out, share of the 2028 rate cut each year */
    icmsPhaseOut: r([
      { year: 2029, cut: 0.1 },
      { year: 2030, cut: 0.2 },
      { year: 2031, cut: 0.3 },
      { year: 2032, cut: 0.4 }
    ], "lei", "LC 87/1996 art. 31-A, incluído pela LC 214/2025 art. 501")
  };
});
