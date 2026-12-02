import type { RelatorioProgresso } from "./api/alfabetizacaoApi";

type Forma = "circulo" | "quadrado" | "triangulo" | "losango";
const FORMAS: Forma[] = ["circulo", "quadrado", "triangulo", "losango"];

function Marcador({
  indice,
  x,
  y,
  r,
}: {
  indice: number;
  x: number;
  y: number;
  r: number;
}) {
  const forma = FORMAS[indice % FORMAS.length];
  let desenho;
  if (forma === "circulo") {
    desenho = <circle cx={x} cy={y} r={r} />;
  } else if (forma === "quadrado") {
    desenho = <rect x={x - r} y={y - r} width={r * 2} height={r * 2} />;
  } else {
    const pontos =
      forma === "triangulo"
        ? `${x},${y - r - 1} ${x + r + 1},${y + r} ${x - r - 1},${y + r}`
        : `${x},${y - r - 1} ${x + r + 1},${y} ${x},${y + r + 1} ${x - r - 1},${y}`;
    desenho = <polygon points={pontos} />;
  }
  return (
    <g
      className={`grafico__marcador grafico__marcador--${indice % FORMAS.length}`}
    >
      {desenho}
    </g>
  );
}

const LARGURA = 600;
const ALTURA = 290;
const ESQUERDA = 44;
const DIREITA = LARGURA - 24;
const BASE_Y = 225;
const PASSO = 52;

function dataCurta(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
  });
}

function GraficoDeEvolucao({ relatorio }: { relatorio: RelatorioProgresso }) {
  const { niveis, pontos, periodo } = relatorio;
  const indiceDoNivel = (id: number) => niveis.findIndex((n) => n.id === id);
  const yDoNivel = (id: number) => BASE_Y - indiceDoNivel(id) * PASSO;
  const t0 = new Date(periodo.inicio).getTime();
  const t1 = new Date(periodo.fim).getTime();
  const xInicial = ESQUERDA + 16;
  const xFinal = DIREITA - 16;
  const xDoTempo = (iso: string) =>
    xInicial +
    ((new Date(iso).getTime() - t0) / (t1 - t0)) * (xFinal - xInicial);
  const fundo = BASE_Y + 22;
  const topo = BASE_Y - (niveis.length - 1) * PASSO - 28;

  const coordenadas = pontos.map((ponto) => ({
    ponto,
    x: xDoTempo(ponto.data),
    y: yDoNivel(ponto.nivel.id),
  }));
  const degraus = coordenadas
    .flatMap((c, i) =>
      i === 0
        ? [`${c.x},${c.y}`]
        : [`${c.x},${coordenadas[i - 1].y}`, `${c.x},${c.y}`],
    )
    .join(" ");

  const rotulosVisiveis = new Set<number>();
  let ultimoX = Infinity;
  for (let i = coordenadas.length - 1; i >= 0; i--) {
    if (ultimoX - coordenadas[i].x >= 40) {
      rotulosVisiveis.add(i);
      ultimoX = coordenadas[i].x;
    }
  }

  return (
    <div className="grafico">
      <svg
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        role="img"
        aria-labelledby="grafico-titulo grafico-descricao"
      >
        <title id="grafico-titulo">{`Evolução do nível de alfabetização de ${relatorio.aluno.nome}`}</title>
        <desc id="grafico-descricao">{relatorio.alternativaTextual}</desc>

        {niveis.map((nivel) => (
          <g key={nivel.id}>
            <line
              className="grafico__grade"
              x1={ESQUERDA}
              x2={DIREITA}
              y1={yDoNivel(nivel.id)}
              y2={yDoNivel(nivel.id)}
            />
            <text
              className="grafico__eixo"
              x={ESQUERDA - 12}
              y={yDoNivel(nivel.id) + 5}
              textAnchor="end"
            >
              {nivel.id}
            </text>
          </g>
        ))}
        <line
          className="grafico__linha-eixo"
          x1={ESQUERDA}
          x2={ESQUERDA}
          y1={topo}
          y2={fundo}
        />
        <line
          className="grafico__linha-eixo"
          x1={ESQUERDA}
          x2={DIREITA}
          y1={fundo}
          y2={fundo}
        />

        {[0, 1, 2].map((k) => {
          const x = xInicial + (k / 2) * (xFinal - xInicial);
          return (
            <text
              key={k}
              className="grafico__data"
              x={x}
              y={fundo + 20}
              textAnchor={k === 0 ? "start" : k === 2 ? "end" : "middle"}
            >
              {dataCurta(new Date(t0 + (k / 2) * (t1 - t0)).toISOString())}
            </text>
          );
        })}

        <polyline className="grafico__degraus" points={degraus} />

        {coordenadas.map(({ ponto, x, y }, i) => {
          const anterior = coordenadas[i - 1];
          if (ponto.rotulo === "Hoje" && anterior && x - anterior.x < 16)
            return null;
          return (
            <Marcador
              key={i}
              indice={indiceDoNivel(ponto.nivel.id)}
              x={x}
              y={y}
              r={8}
            />
          );
        })}

        {coordenadas.map(({ ponto, x, y }, i) =>
          rotulosVisiveis.has(i) ? (
            <text
              key={i}
              className="grafico__rotulo"
              x={x}
              y={y - 15}
              textAnchor="middle"
            >
              {ponto.dataTexto.slice(0, 5)}
            </text>
          ) : null,
        )}
      </svg>

      <ul className="grafico__legenda" aria-label="Legenda do gráfico">
        {niveis.map((nivel, i) => (
          <li key={nivel.id}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <Marcador indice={i} x={9} y={9} r={6} />
            </svg>
            <span>
              Nível {nivel.id}: {nivel.nome}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default GraficoDeEvolucao;
