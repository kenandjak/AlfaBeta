import PDFDocument from "pdfkit";
import { CAMINHO_DA_LOGO, FONTE_NEGRITO, FONTE_REGULAR } from "../../shared/pdf/recursos.js";
import { formatarData } from "./datas.js";
import type { PontoDoGrafico, RelatorioProgresso } from "./relatorios.tipos.js";

type Cor = string; // "#rrggbb"

const LARGURA_A4 = 595.28;
const ALTURA_A4 = 841.89;

// Paleta da identidade visual do Kids Sabiá (cores tiradas da logo e das telas).
const VERDE_AGUA = "#01d0b2";
const LARANJA = "#fd9c34";
const AZUL = "#68befc";
const ROSA = "#fc8fe8";
const AMARELO = "#fdfa3b";
const PAINEL = "#aad5f8"; // azul-claro das telas
const PAINEL_SUAVE = "#eaf4fd";
const ROSA_SUAVE = "#fddcf7";
const AMARELO_SUAVE = "#fff8b0";

// As cores pastel ficam para fundos e formas. O texto usa tons escuros,
// para manter o contraste exigido (≥ 4,5:1; aqui ficam acima de 7:1).
const ROXO = "#4b4fa0";
const TEXTO = "#1f2a44";
const TEXTO_SECUNDARIO = "#4a556b";
const BRANCO = "#ffffff";
const LINHA_DE_GRADE = "#8fb4d6";

const MARGEM = 50;
const LARGURA_UTIL = LARGURA_A4 - 2 * MARGEM;
const LIMITE_DE_LINHAS_DA_TABELA = 6;
const FIM_DO_CONTEUDO = 806;

const FAIXA_DE_CORES = [VERDE_AGUA, LARANJA, AZUL, ROSA, AMARELO];
const COR_DO_NIVEL = [VERDE_AGUA, LARANJA, AZUL, ROSA];

type Forma = "circulo" | "quadrado" | "triangulo" | "losango";
const FORMAS: Forma[] = ["circulo", "quadrado", "triangulo", "losango"];

interface OpcoesDeTexto {
  tamanho?: number;
  negrito?: boolean;
  cor?: Cor;
  alinhamento?: "esquerda" | "centro" | "direita";
  larguraMaxima?: number; // se o texto passar disso, a fonte diminui até caber
}

type Doc = InstanceType<typeof PDFDocument>;

// Camada fina sobre o pdfkit. As coordenadas continuam sendo "y para baixo, a partir do topo",
// e y de texto é a linha de base (baseline), como no layout anterior.
class Pagina {
  constructor(readonly doc: Doc) {
    doc.registerFont("regular", FONTE_REGULAR);
    doc.registerFont("negrito", FONTE_NEGRITO);
  }

  private fonte(tamanho: number, negrito: boolean) {
    return this.doc.font(negrito ? "negrito" : "regular").fontSize(tamanho);
  }

  larguraDoTexto(texto: string, tamanho: number, negrito = false): number {
    return this.fonte(tamanho, negrito).widthOfString(texto);
  }

  // Quebra o texto em linhas que cabem em larguraMaxima.
  quebrarTexto(texto: string, larguraMaxima: number, tamanho: number, negrito = false): string[] {
    const linhas: string[] = [];
    let atual = "";
    for (const palavra of texto.split(/\s+/).filter(Boolean)) {
      const tentativa = atual ? `${atual} ${palavra}` : palavra;
      if (atual && this.larguraDoTexto(tentativa, tamanho, negrito) > larguraMaxima) {
        linhas.push(atual);
        atual = palavra;
      } else {
        atual = tentativa;
      }
    }
    if (atual) linhas.push(atual);
    return linhas;
  }

  texto(texto: string, x: number, y: number, opcoes: OpcoesDeTexto = {}) {
    const { negrito = false, cor = TEXTO, alinhamento = "esquerda", larguraMaxima } = opcoes;
    let tamanho = opcoes.tamanho ?? 11;
    let largura = this.larguraDoTexto(texto, tamanho, negrito);
    if (larguraMaxima && largura > larguraMaxima) {
      tamanho = Math.max(7, (tamanho * larguraMaxima) / largura);
      largura = this.larguraDoTexto(texto, tamanho, negrito);
    }
    const inicio = alinhamento === "centro" ? x - largura / 2 : alinhamento === "direita" ? x - largura : x;
    this.fonte(tamanho, negrito)
      .fillColor(cor)
      .text(texto, inicio, y, { lineBreak: false, baseline: "alphabetic" });
  }

  linha(x1: number, y1: number, x2: number, y2: number, cor: Cor, largura = 1, tracejado = false) {
    this.doc.save().lineWidth(largura).strokeColor(cor);
    if (tracejado) this.doc.dash(4, { space: 3 });
    this.doc.moveTo(x1, y1).lineTo(x2, y2).stroke().restore();
  }

  linhaPoligonal(pontos: [number, number][], cor: Cor, largura = 1) {
    if (pontos.length < 2) return;
    this.doc.save().lineWidth(largura).strokeColor(cor).lineJoin("miter");
    this.doc.moveTo(pontos[0][0], pontos[0][1]);
    pontos.slice(1).forEach(([x, y]) => this.doc.lineTo(x, y));
    this.doc.stroke().restore();
  }

  private pintar(preenchimento?: Cor, borda?: Cor, larguraDaBorda = 1) {
    const d = this.doc;
    if (preenchimento && borda) d.lineWidth(larguraDaBorda).fillAndStroke(preenchimento, borda);
    else if (preenchimento) d.fill(preenchimento);
    else d.lineWidth(larguraDaBorda).stroke(borda ?? TEXTO);
    d.restore();
  }

  retangulo(x: number, y: number, l: number, a: number, preenchimento?: Cor, borda?: Cor, larguraDaBorda?: number) {
    this.doc.save().rect(x, y, l, a);
    this.pintar(preenchimento, borda, larguraDaBorda);
  }

  retanguloArredondado(x: number, y: number, l: number, a: number, raio: number, preenchimento: Cor) {
    this.doc.save().roundedRect(x, y, l, a, Math.min(raio, l / 2, a / 2));
    this.pintar(preenchimento);
  }

  circulo(x: number, y: number, raio: number, preenchimento: Cor, borda: Cor, larguraDaBorda: number) {
    this.doc.save().circle(x, y, raio);
    this.pintar(preenchimento, borda, larguraDaBorda);
  }

  poligono(pontos: [number, number][], preenchimento: Cor, borda: Cor, larguraDaBorda: number) {
    this.doc.save().polygon(...pontos);
    this.pintar(preenchimento, borda, larguraDaBorda);
  }
}

// Cada nível tem forma E cor próprias: a forma garante o entendimento sem depender de cor.
function desenharMarcador(p: Pagina, indiceDoNivel: number, x: number, y: number, raio: number) {
  const forma = FORMAS[indiceDoNivel % FORMAS.length];
  const cor = COR_DO_NIVEL[indiceDoNivel % COR_DO_NIVEL.length];
  if (forma === "circulo") {
    p.circulo(x, y, raio, cor, TEXTO, 1.5);
  } else if (forma === "quadrado") {
    p.retangulo(x - raio, y - raio, raio * 2, raio * 2, cor, TEXTO, 1.5);
  } else if (forma === "triangulo") {
    p.poligono([[x, y - raio - 1], [x + raio + 1, y + raio], [x - raio - 1, y + raio]], cor, TEXTO, 1.5);
  } else {
    p.poligono([[x, y - raio - 1], [x + raio + 1, y], [x, y + raio + 1], [x - raio - 1, y]], cor, TEXTO, 1.5);
  }
}

// Faixa de blocos coloridos, como as letras da logo.
function desenharFaixaColorida(p: Pagina, y: number, altura: number) {
  const espaco = 6;
  const largura = (LARGURA_UTIL - espaco * (FAIXA_DE_CORES.length - 1)) / FAIXA_DE_CORES.length;
  FAIXA_DE_CORES.forEach((cor, i) => {
    p.retanguloArredondado(MARGEM + i * (largura + espaco), y, largura, altura, altura / 2, cor);
  });
}

export function gerarPdfDoRelatorio(relatorio: RelatorioProgresso): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    const doc = new PDFDocument({
      size: [LARGURA_A4, ALTURA_A4],
      margin: 0,
      info: { Title: `Relatório de progresso - ${relatorio.aluno.nome}`, Producer: "Kids Sabia" },
      displayTitle: true,
    });
    const partes: Buffer[] = [];
    doc.on("data", (parte: Buffer) => partes.push(parte));
    doc.on("end", () => resolver(Buffer.concat(partes)));
    doc.on("error", rejeitar);

    try {
      const p = new Pagina(doc);
      desenharCabecalho(p);
      desenharIdentificacao(p, relatorio);
      desenharIndicadores(p, relatorio);
      desenharGrafico(p, relatorio);
      const fimDaTabela = desenharTabelaDeMudancas(p, relatorio, 548);
      desenharAlternativaTextual(p, relatorio, fimDaTabela + 24);
      desenharRodape(p, relatorio);
      doc.end();
    } catch (erro) {
      rejeitar(erro);
    }
  });
}

function desenharCabecalho(p: Pagina) {
  // Arquivo real da logo (backend/assets/logo.png), proporção 2:1.
  p.doc.image(CAMINHO_DA_LOGO, MARGEM - 8, 8, { width: 124 });
  p.texto("Relatório de progresso", LARGURA_A4 - MARGEM, 36, {
    tamanho: 20,
    negrito: true,
    cor: ROXO,
    alinhamento: "direita",
  });
  p.texto("de alfabetização", LARGURA_A4 - MARGEM, 54, {
    tamanho: 12,
    cor: TEXTO_SECUNDARIO,
    alinhamento: "direita",
  });
  desenharFaixaColorida(p, 76, 8);
}

function desenharIdentificacao(p: Pagina, r: RelatorioProgresso) {
  const linhas: [string, string][] = [
    ["Aluno(a): ", r.aluno.nome],
    ["Professor(a): ", r.professor.nome],
    ["Período: ", `${r.periodo.inicioTexto} a ${r.periodo.fimTexto} (últimos 3 meses)`],
  ];
  linhas.forEach(([rotulo, valor], indice) => {
    const y = 108 + indice * 16;
    p.texto(rotulo, MARGEM, y, { tamanho: 11, negrito: true, cor: TEXTO });
    p.texto(valor, MARGEM + p.larguraDoTexto(rotulo, 11, true), y, { tamanho: 11, cor: TEXTO });
  });
}

function descreverVariacao(variacao: number): string {
  if (variacao === 0) return "Manteve o nível";
  const quantidade = Math.abs(variacao);
  const palavra = quantidade === 1 ? "nível" : "níveis";
  return variacao > 0 ? `Avançou ${quantidade} ${palavra}` : `Voltou ${quantidade} ${palavra}`;
}

function desenharIndicadores(p: Pagina, r: RelatorioProgresso) {
  const indicadores: [string, string, Cor][] = [
    ["Nível no início do período", r.nivelInicial.nome, PAINEL],
    ["Nível atual", r.nivelAtual.nome, ROSA_SUAVE],
    ["Variação no período", descreverVariacao(r.variacao), AMARELO_SUAVE],
  ];
  const espaco = 10;
  const largura = (LARGURA_UTIL - 2 * espaco) / 3;
  indicadores.forEach(([rotulo, valor, fundo], i) => {
    const x = MARGEM + i * (largura + espaco);
    p.retanguloArredondado(x, 148, largura, 48, 14, fundo);
    p.texto(rotulo, x + 12, 165, { tamanho: 9, cor: TEXTO_SECUNDARIO, larguraMaxima: largura - 24 });
    p.texto(valor, x + 12, 185, { tamanho: 12.5, negrito: true, cor: ROXO, larguraMaxima: largura - 24 });
  });

  const linhas = p.quebrarTexto(r.resumo, LARGURA_UTIL, 11);
  linhas.slice(0, 3).forEach((linha, i) => p.texto(linha, MARGEM, 218 + i * 15, { tamanho: 11, cor: TEXTO }));
}

function desenharGrafico(p: Pagina, r: RelatorioProgresso) {
  p.texto("Evolução dos níveis de alfabetização", MARGEM, 272, { tamanho: 13, negrito: true, cor: ROXO });

  // Painel suave atrás do gráfico e da legenda.
  p.retanguloArredondado(MARGEM, 282, LARGURA_UTIL, 244, 16, PAINEL_SUAVE);

  const niveis = r.niveis;
  const passo = 42;
  const baseY = 442; // y do primeiro nível; os seguintes sobem
  const topoY = baseY - (niveis.length - 1) * passo - 24;
  const fundoY = baseY + 12;
  const esquerda = 212; // a Poppins é mais larga que a Helvetica: mais espaço para os nomes dos níveis
  const direita = LARGURA_A4 - MARGEM - 16;
  const xInicial = esquerda + 12;
  const xFinal = direita - 12;
  const yDoNivel = (nivelId: number) => baseY - niveis.findIndex((n) => n.id === nivelId) * passo;

  niveis.forEach((nivel) => {
    const y = yDoNivel(nivel.id);
    p.linha(esquerda, y, direita, y, LINHA_DE_GRADE, 0.7, true);
    p.texto(`${nivel.id} · ${nivel.nome}`, esquerda - 8, y + 3.5, {
      tamanho: 9.5,
      negrito: true,
      cor: TEXTO,
      alinhamento: "direita",
      larguraMaxima: esquerda - 8 - (MARGEM + 14),
    });
  });
  p.linha(esquerda, topoY, esquerda, fundoY, TEXTO_SECUNDARIO, 1);
  p.linha(esquerda, fundoY, direita, fundoY, TEXTO_SECUNDARIO, 1);

  // Eixo do tempo: 4 datas igualmente espaçadas, do início ao fim do período.
  const t0 = new Date(r.periodo.inicio).getTime();
  const t1 = new Date(r.periodo.fim).getTime();
  const xDoTempo = (iso: string) => xInicial + ((new Date(iso).getTime() - t0) / (t1 - t0)) * (xFinal - xInicial);
  for (let k = 0; k <= 3; k++) {
    const x = xInicial + (k / 3) * (xFinal - xInicial);
    p.linha(x, fundoY, x, fundoY + 4, TEXTO_SECUNDARIO, 1);
    const data = formatarData(new Date(t0 + (k / 3) * (t1 - t0)));
    p.texto(data, x, fundoY + 16, { tamanho: 8.5, cor: TEXTO, alinhamento: "centro" });
  }

  // Linha em degraus: o nível se mantém até a data da mudança.
  const coordenadas = r.pontos.map((ponto) => ({ ponto, x: xDoTempo(ponto.data), y: yDoNivel(ponto.nivel.id) }));
  const caminho: [number, number][] = [];
  coordenadas.forEach((c, i) => {
    if (i > 0) caminho.push([c.x, coordenadas[i - 1].y]);
    caminho.push([c.x, c.y]);
  });
  p.linhaPoligonal(caminho, ROXO, 2.5);

  coordenadas.forEach(({ ponto, x, y }, i) => {
    // O ponto "Hoje" não é desenhado quando cairia em cima do anterior (mesmo nível, poucos dias).
    const anterior = coordenadas[i - 1];
    if (ponto.rotulo === "Hoje" && anterior && x - anterior.x < 14) return;
    desenharMarcador(p, niveis.findIndex((n) => n.id === ponto.nivel.id), x, y, 6);
  });

  rotularPontos(p, coordenadas);
  desenharLegenda(p, r, fundoY + 40);
}

// Escreve a data acima de cada ponto, pulando as que ficariam coladas na seguinte.
function rotularPontos(p: Pagina, coordenadas: { ponto: PontoDoGrafico; x: number; y: number }[]) {
  let ultimoX = Infinity;
  for (let i = coordenadas.length - 1; i >= 0; i--) {
    const { ponto, x, y } = coordenadas[i];
    if (ultimoX - x < 38) continue;
    p.texto(ponto.dataTexto.slice(0, 5), x, y - 12, { tamanho: 8.5, negrito: true, cor: TEXTO, alinhamento: "centro" });
    ultimoX = x;
  }
}

function desenharLegenda(p: Pagina, r: RelatorioProgresso, y: number) {
  p.texto("Legenda (forma e cor do ponto = nível):", MARGEM + 14, y, { tamanho: 9, negrito: true, cor: TEXTO });
  r.niveis.forEach((nivel, i) => {
    const x = MARGEM + 14 + (i % 2) * 240;
    const yLinha = y + 15 + Math.floor(i / 2) * 17;
    desenharMarcador(p, i, x + 6, yLinha - 3, 4.5);
    p.texto(`Nível ${nivel.id}: ${nivel.nome}`, x + 18, yLinha, { tamanho: 9, cor: TEXTO, larguraMaxima: 210 });
  });
}

// Devolve o y logo abaixo da tabela.
function desenharTabelaDeMudancas(p: Pagina, r: RelatorioProgresso, topo: number): number {
  p.texto("Mudanças de nível no período", MARGEM, topo, { tamanho: 13, negrito: true, cor: ROXO });

  if (r.mudancas.length === 0) {
    p.texto("Nenhuma mudança de nível registrada neste período.", MARGEM, topo + 20, { tamanho: 11, cor: TEXTO });
    return topo + 20;
  }

  const colunas = { data: MARGEM + 12, de: MARGEM + 96, para: MARGEM + 258, tipo: MARGEM + 410 };
  const yCabecalho = topo + 10;
  p.retanguloArredondado(MARGEM, yCabecalho, LARGURA_UTIL, 22, 11, ROXO);
  const baseCabecalho = yCabecalho + 15;
  p.texto("Data", colunas.data, baseCabecalho, { tamanho: 10, negrito: true, cor: BRANCO });
  p.texto("Nível anterior", colunas.de, baseCabecalho, { tamanho: 10, negrito: true, cor: BRANCO });
  p.texto("Novo nível", colunas.para, baseCabecalho, { tamanho: 10, negrito: true, cor: BRANCO });
  p.texto("Tipo", colunas.tipo, baseCabecalho, { tamanho: 10, negrito: true, cor: BRANCO });

  // Mostra as mudanças mais recentes se houver mais do que cabem na página.
  const visiveis = r.mudancas.slice(-LIMITE_DE_LINHAS_DA_TABELA);
  let y = yCabecalho + 26;
  visiveis.forEach((m, i) => {
    if (i % 2 === 0) p.retanguloArredondado(MARGEM, y, LARGURA_UTIL, 17, 8, PAINEL_SUAVE);
    const base = y + 12;
    p.texto(m.dataTexto, colunas.data, base, { tamanho: 10, cor: TEXTO });
    p.texto(m.de.nome, colunas.de, base, { tamanho: 10, cor: TEXTO, larguraMaxima: colunas.para - colunas.de - 8 });
    p.texto(m.para.nome, colunas.para, base, { tamanho: 10, cor: TEXTO, larguraMaxima: colunas.tipo - colunas.para - 8 });
    p.texto(m.tipo, colunas.tipo, base, { tamanho: 10, negrito: true, cor: TEXTO });
    y += 18;
  });

  const omitidas = r.mudancas.length - visiveis.length;
  if (omitidas > 0) {
    p.texto(
      `Mostrando as ${visiveis.length} mudanças mais recentes (${omitidas} mais antiga${omitidas > 1 ? "s" : ""} não exibida${omitidas > 1 ? "s" : ""}).`,
      MARGEM,
      y + 10,
      { tamanho: 9, cor: TEXTO_SECUNDARIO },
    );
    y += 14;
  }
  return y;
}

function desenharAlternativaTextual(p: Pagina, r: RelatorioProgresso, topo: number) {
  p.texto("Descrição do gráfico em texto", MARGEM, topo, { tamanho: 11, negrito: true, cor: ROXO });
  const entrelinha = 11.5;
  const maximoDeLinhas = Math.max(1, Math.floor((FIM_DO_CONTEUDO - (topo + 15)) / entrelinha));
  let linhas = p.quebrarTexto(r.alternativaTextual, LARGURA_UTIL, 9);
  if (linhas.length > maximoDeLinhas) {
    linhas = linhas.slice(0, maximoDeLinhas);
    linhas[maximoDeLinhas - 1] += " ...";
  }
  linhas.forEach((linha, i) => p.texto(linha, MARGEM, topo + 15 + i * entrelinha, { tamanho: 9, cor: TEXTO }));
}

function desenharRodape(p: Pagina, r: RelatorioProgresso) {
  desenharFaixaColorida(p, 814, 5);
  p.texto(`Gerado em ${r.geradoEmTexto} · Dados exclusivos de ${r.aluno.nome}`, MARGEM, 834, {
    tamanho: 8.5,
    cor: TEXTO_SECUNDARIO,
  });
}
