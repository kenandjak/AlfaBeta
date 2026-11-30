import type { Nivel } from "../alunos/alunos.tipos.js";
import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import { formatarData, formatarDataHora, subtrairMeses } from "./datas.js";
import type {
  AlunoParaRelatorio,
  MudancaDeNivel,
  PontoDoGrafico,
  RegistroDoHistorico,
  RelatorioProgresso,
  RelatoriosRepository,
} from "./relatorios.tipos.js";

// Critério de aceite: o relatório cobre os últimos 3 meses.
export const MESES_DO_RELATORIO = 3;

const STATUS_NAO_ENCONTRADO = 404;
const STATUS_SEM_PERMISSAO = 403;

export interface PedidoDeRelatorio {
  alunoId: number;
  professorId: number;
  agora?: Date; // só para testes
}

function plural(quantidade: number, singular: string, pluralDaPalavra: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : pluralDaPalavra}`;
}

export class RelatoriosService {
  private readonly repositorio: RelatoriosRepository;

  constructor(repositorio: RelatoriosRepository) {
    this.repositorio = repositorio;
  }

  async gerarRelatorioDoAluno(pedido: PedidoDeRelatorio): Promise<RelatorioProgresso> {
    const agora = pedido.agora ?? new Date();

    const aluno = await this.repositorio.buscarAluno(pedido.alunoId);
    if (!aluno) {
      throw new ErroDeNegocio("Aluno não encontrado.", STATUS_NAO_ENCONTRADO);
    }
    if (aluno.professorId !== pedido.professorId) {
      throw new ErroDeNegocio("Este aluno não é acompanhado por este professor.", STATUS_SEM_PERMISSAO);
    }

    // Só dados DESTE aluno: tanto o histórico quanto o restante vêm filtrados por aluno.id.
    const [niveis, historico] = await Promise.all([
      this.repositorio.listarNiveis(),
      this.repositorio.listarHistoricoDoAluno(aluno.id),
    ]);

    return montarRelatorio(aluno, niveis, historico, agora);
  }
}

function montarRelatorio(
  aluno: AlunoParaRelatorio,
  niveis: Nivel[],
  historico: RegistroDoHistorico[],
  agora: Date,
): RelatorioProgresso {
  const inicio = subtrairMeses(agora, MESES_DO_RELATORIO);
  const porId = new Map(niveis.map((nivel) => [nivel.id, nivel]));
  const nivelDe = (id: number): Nivel => porId.get(id) ?? { id, nome: `Nível ${id}` };

  const ordenado = [...historico].sort((a, b) => a.alteradoEm.localeCompare(b.alteradoEm));
  const antesDoPeriodo = ordenado.filter((r) => new Date(r.alteradoEm) <= inicio);
  const noPeriodo = ordenado.filter((r) => new Date(r.alteradoEm) > inicio && new Date(r.alteradoEm) <= agora);

  // Nível em que o aluno estava no começo da janela e a data em que a linha começa.
  let nivelInicialId: number;
  let dataDoInicio = inicio;
  let rotuloDoInicio: PontoDoGrafico["rotulo"] = "Início do período";
  let mudancasDoPeriodo = noPeriodo;

  if (antesDoPeriodo.length > 0) {
    nivelInicialId = antesDoPeriodo[antesDoPeriodo.length - 1].nivelNovoId;
  } else if (noPeriodo.length > 0 && noPeriodo[0].nivelAnteriorId === null) {
    // Aluno novo: o primeiro registro dele é o ponto de partida, não uma "mudança".
    nivelInicialId = noPeriodo[0].nivelNovoId;
    dataDoInicio = new Date(noPeriodo[0].alteradoEm);
    rotuloDoInicio = "Primeiro registro";
    mudancasDoPeriodo = noPeriodo.slice(1);
  } else if (noPeriodo.length > 0) {
    nivelInicialId = noPeriodo[0].nivelAnteriorId!;
  } else {
    nivelInicialId = aluno.nivelAtualId; // sem nenhum histórico
  }

  const mudancas: MudancaDeNivel[] = mudancasDoPeriodo.map((registro) => {
    const de = nivelDe(registro.nivelAnteriorId ?? nivelInicialId);
    const para = nivelDe(registro.nivelNovoId);
    return {
      data: registro.alteradoEm,
      dataTexto: formatarData(registro.alteradoEm),
      de,
      para,
      tipo: para.id > de.id ? "Avanço" : "Retrocesso",
    };
  });

  const nivelInicial = nivelDe(nivelInicialId);
  const nivelAtual = mudancas.length > 0 ? mudancas[mudancas.length - 1].para : nivelInicial;

  const pontos: PontoDoGrafico[] = [
    { data: dataDoInicio.toISOString(), dataTexto: formatarData(dataDoInicio), nivel: nivelInicial, rotulo: rotuloDoInicio },
    ...mudancas.map((m): PontoDoGrafico => ({ data: m.data, dataTexto: m.dataTexto, nivel: m.para, rotulo: "Mudança de nível" })),
    { data: agora.toISOString(), dataTexto: formatarData(agora), nivel: nivelAtual, rotulo: "Hoje" },
  ];

  const inicioTexto = formatarData(inicio);
  const fimTexto = formatarData(agora);
  const variacao = nivelAtual.id - nivelInicial.id;

  return {
    aluno: { id: aluno.id, nome: aluno.nome },
    professor: { nome: aluno.professorNome },
    geradoEm: agora.toISOString(),
    geradoEmTexto: formatarDataHora(agora),
    periodo: { inicio: inicio.toISOString(), fim: agora.toISOString(), inicioTexto, fimTexto },
    niveis,
    nivelInicial,
    nivelAtual,
    variacao,
    mudancas,
    pontos,
    resumo: escreverResumo(aluno.nome, nivelInicial, nivelAtual, variacao, mudancas.length, inicioTexto, fimTexto),
    alternativaTextual: escreverAlternativaTextual(aluno.nome, niveis, pontos, inicioTexto, fimTexto),
  };
}

function escreverResumo(
  nome: string,
  nivelInicial: Nivel,
  nivelAtual: Nivel,
  variacao: number,
  quantidadeDeMudancas: number,
  inicioTexto: string,
  fimTexto: string,
): string {
  const periodo = `Entre ${inicioTexto} e ${fimTexto}`;
  if (quantidadeDeMudancas === 0) {
    return `${periodo}, ${nome} permaneceu no nível ${nivelAtual.nome}. Nenhuma mudança de nível foi registrada.`;
  }
  const mudou = plural(quantidadeDeMudancas, "mudança de nível registrada", "mudanças de nível registradas");
  if (variacao > 0) {
    return `${periodo}, ${nome} avançou ${plural(variacao, "nível", "níveis")}: de ${nivelInicial.nome} para ${nivelAtual.nome} (${mudou}).`;
  }
  if (variacao < 0) {
    return `${periodo}, ${nome} voltou ${plural(-variacao, "nível", "níveis")}: de ${nivelInicial.nome} para ${nivelAtual.nome} (${mudou}).`;
  }
  return `${periodo}, ${nome} teve ${mudou} e terminou o período no mesmo nível em que começou: ${nivelAtual.nome}.`;
}

// Texto que substitui o gráfico para quem não consegue vê-lo (leitor de tela, impressão em preto e branco).
function escreverAlternativaTextual(
  nome: string,
  niveis: Nivel[],
  pontos: PontoDoGrafico[],
  inicioTexto: string,
  fimTexto: string,
): string {
  const escala = niveis.map((n) => `${n.id} ${n.nome}`).join(", ");
  const itens = pontos.map((p) => {
    const posicao = p.rotulo === "Hoje" ? "Hoje" : p.rotulo === "Mudança de nível" ? "Mudou" : "Começo";
    return `${p.dataTexto}: ${p.nivel.nome} (${posicao})`;
  });
  return (
    `Gráfico de linha em degraus sobre a evolução de ${nome}. ` +
    `Eixo vertical: nível de alfabetização (${escala}). ` +
    `Eixo horizontal: tempo, de ${inicioTexto} a ${fimTexto}. ` +
    `Pontos do gráfico: ${itens.join("; ")}.`
  );
}
