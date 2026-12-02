import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import type {
  Atividade,
  AtividadeParaAluno,
  AtividadesRepository,
  FiltroDeAtividades,
} from "./atividades.tipos.js";

// Mesmos limites dos CHECK das tabelas niveis_alfabetizacao e atividades.
const NIVEL_MINIMO = 1;
const NIVEL_MAXIMO = 4;
const DIFICULDADE_MINIMA = 1;
const DIFICULDADE_MAXIMA = 3;

// ---- US05: AJUSTE AUTOMÁTICO DE DIFICULDADE (regra em um único lugar) ----
// Olha o acerto da ÚLTIMA sessão do aluno em atividades do nível atual:
//   80% ou mais  -> dificuldade sobe 1
//   50% a 79%    -> mantém
//   menos de 50% -> desce 1
// O resultado fica sempre entre 1 e 3. Sem sessão neste nível, começa em 1.
export const ACERTO_PARA_SUBIR = 80;
export const ACERTO_PARA_MANTER = 50;

export type MotivoDoAjuste =
  | "sem_historico"
  | "acerto_alto"
  | "acerto_medio"
  | "acerto_baixo";

export function calcularNovaDificuldade(
  ultimoPercentual: number | null,
  dificuldadeAnterior: number | null,
): { dificuldade: number; motivo: MotivoDoAjuste } {
  if (ultimoPercentual === null || dificuldadeAnterior === null) {
    return { dificuldade: DIFICULDADE_MINIMA, motivo: "sem_historico" };
  }
  if (ultimoPercentual >= ACERTO_PARA_SUBIR) {
    return {
      dificuldade: Math.min(dificuldadeAnterior + 1, DIFICULDADE_MAXIMA),
      motivo: "acerto_alto",
    };
  }
  if (ultimoPercentual >= ACERTO_PARA_MANTER) {
    return { dificuldade: dificuldadeAnterior, motivo: "acerto_medio" };
  }
  return {
    dificuldade: Math.max(dificuldadeAnterior - 1, DIFICULDADE_MINIMA),
    motivo: "acerto_baixo",
  };
}

const STATUS_DADO_INVALIDO = 400;
const STATUS_SEM_PERMISSAO = 403;
const STATUS_NAO_ENCONTRADO = 404;

// ---- GAMIFICAÇÃO: estrelas por desempenho ----
// Toda atividade concluída rende ao menos 1 estrela: a criança é recompensada por terminar.
export const ESTRELAS_MAXIMAS = 3;
const ACERTO_PARA_3_ESTRELAS = 80;
const ACERTO_PARA_2_ESTRELAS = 50;

export interface RespostaDoAluno {
  questaoId: number;
  opcaoEscolhida: number; // posição, começando em 1
}

export interface PedidoDeSessao {
  alunoId: number;
  professorId: number;
  atividadeId: number;
  respostas: RespostaDoAluno[];
}

export interface ResultadoDaQuestao {
  questaoId: number;
  opcaoEscolhida: number;
  respostaCorreta: number;
  acertou: boolean;
}

export interface PedidoDeProximaAtividade {
  alunoId: number;
  professorId: number;
}

export interface ProximaAtividade {
  atividade: Atividade;
  dificuldadeAnterior: number | null;
  dificuldadeCalculada: number;
  ultimoPercentualAcerto: number | null;
  motivo: MotivoDoAjuste;
  mensagem: string;
}

export interface ResultadoDaSessao {
  sessaoId: number;
  atividadeId: number;
  totalQuestoes: number;
  acertos: number;
  percentualAcerto: number;
  estrelas: number;
  mensagem: string;
  realizadaEm: string;
  resultados: ResultadoDaQuestao[];
}

export function calcularEstrelas(percentualAcerto: number): number {
  if (percentualAcerto >= ACERTO_PARA_3_ESTRELAS) return 3;
  if (percentualAcerto >= ACERTO_PARA_2_ESTRELAS) return 2;
  return 1;
}

function mensagemDeIncentivo(estrelas: number): string {
  if (estrelas === 3)
    return "Muito bem! Você mandou muito bem nesta atividade!";
  if (estrelas === 2)
    return "Bom trabalho! Continue praticando que você chega lá!";
  return "Você terminou a atividade! Vamos tentar de novo para aprender mais?";
}

function explicarAjuste(
  motivo: MotivoDoAjuste,
  anterior: number | null,
  nova: number,
): string {
  if (motivo === "sem_historico")
    return "Esta é a primeira atividade do nível, então começamos pelas mais fáceis.";
  if (motivo === "acerto_alto") {
    return nova > (anterior ?? nova)
      ? "Você foi muito bem! Esta atividade é um pouco mais difícil."
      : "Você foi muito bem! Esta já é a dificuldade mais alta do nível.";
  }
  if (motivo === "acerto_medio")
    return "Vamos praticar mais uma na mesma dificuldade.";
  return nova < (anterior ?? nova)
    ? "Vamos com calma: esta atividade é um pouco mais fácil."
    : "Vamos praticar mais uma na dificuldade mais fácil.";
}

function inteiroNoIntervalo(
  valor: number | undefined,
  minimo: number,
  maximo: number,
): boolean {
  return (
    valor === undefined ||
    (Number.isInteger(valor) && valor >= minimo && valor <= maximo)
  );
}

export class AtividadesService {
  private readonly repositorio: AtividadesRepository;

  constructor(repositorio: AtividadesRepository) {
    this.repositorio = repositorio;
  }

  listarAtividades(filtro: FiltroDeAtividades): Promise<Atividade[]> {
    if (!inteiroNoIntervalo(filtro.nivelId, NIVEL_MINIMO, NIVEL_MAXIMO)) {
      throw new ErroDeNegocio(
        "Escolha um dos quatro níveis de alfabetização.",
        STATUS_DADO_INVALIDO,
      );
    }
    if (
      !inteiroNoIntervalo(
        filtro.dificuldade,
        DIFICULDADE_MINIMA,
        DIFICULDADE_MAXIMA,
      )
    ) {
      throw new ErroDeNegocio(
        "A dificuldade deve ser 1, 2 ou 3.",
        STATUS_DADO_INVALIDO,
      );
    }
    return this.repositorio.listarAtividades(filtro);
  }

  // Devolve a atividade SEM o gabarito: quem monta o objeto escolhe os campos um a um,
  // então um campo novo na questão nunca vaza por acidente.
  async obterAtividade(atividadeId: number): Promise<AtividadeParaAluno> {
    const atividade =
      await this.repositorio.buscarAtividadeCompleta(atividadeId);
    if (!atividade) {
      throw new ErroDeNegocio(
        "Atividade não encontrada.",
        STATUS_NAO_ENCONTRADO,
      );
    }
    return {
      id: atividade.id,
      nivelId: atividade.nivelId,
      titulo: atividade.titulo,
      descricao: atividade.descricao,
      dificuldade: atividade.dificuldade,
      duracaoMinutos: atividade.duracaoMinutos,
      questoes: atividade.questoes.map((q) => ({
        id: q.id,
        ordem: q.ordem,
        enunciado: q.enunciado,
        opcoes: q.opcoes,
      })),
    };
  }

  // O servidor corrige: o cliente manda só "qual opção escolhi em cada questão".
  async registrarSessao(pedido: PedidoDeSessao): Promise<ResultadoDaSessao> {
    const aluno = await this.repositorio.buscarAluno(pedido.alunoId);
    if (!aluno) {
      throw new ErroDeNegocio("Aluno não encontrado.", STATUS_NAO_ENCONTRADO);
    }
    if (aluno.professorId !== pedido.professorId) {
      throw new ErroDeNegocio(
        "Este aluno não é acompanhado por este professor.",
        STATUS_SEM_PERMISSAO,
      );
    }

    const atividade = await this.repositorio.buscarAtividadeCompleta(
      pedido.atividadeId,
    );
    if (!atividade) {
      throw new ErroDeNegocio(
        "Atividade não encontrada.",
        STATUS_NAO_ENCONTRADO,
      );
    }

    const porQuestao = new Map<number, number>();
    for (const resposta of pedido.respostas) {
      if (porQuestao.has(resposta.questaoId)) {
        throw new ErroDeNegocio(
          "Há mais de uma resposta para a mesma questão.",
          STATUS_DADO_INVALIDO,
        );
      }
      porQuestao.set(resposta.questaoId, resposta.opcaoEscolhida);
    }

    const idsDaAtividade = new Set(atividade.questoes.map((q) => q.id));
    const estranha = [...porQuestao.keys()].some(
      (id) => !idsDaAtividade.has(id),
    );
    if (estranha || porQuestao.size !== atividade.questoes.length) {
      throw new ErroDeNegocio(
        "Responda todas as questões desta atividade, uma vez cada.",
        STATUS_DADO_INVALIDO,
      );
    }

    const resultados: ResultadoDaQuestao[] = atividade.questoes.map(
      (questao) => {
        const escolhida = porQuestao.get(questao.id)!;
        if (escolhida < 1 || escolhida > questao.opcoes.length) {
          throw new ErroDeNegocio(
            "Uma das opções escolhidas não existe.",
            STATUS_DADO_INVALIDO,
          );
        }
        return {
          questaoId: questao.id,
          opcaoEscolhida: escolhida,
          respostaCorreta: questao.respostaCorreta,
          acertou: escolhida === questao.respostaCorreta,
        };
      },
    );

    const acertos = resultados.filter((r) => r.acertou).length;
    const sessao = await this.repositorio.registrarSessao({
      alunoId: aluno.id,
      atividadeId: atividade.id,
      totalQuestoes: resultados.length,
      acertos,
    });

    const estrelas = calcularEstrelas(sessao.percentualAcerto);
    return {
      sessaoId: sessao.id,
      atividadeId: atividade.id,
      totalQuestoes: sessao.totalQuestoes,
      acertos: sessao.acertos,
      percentualAcerto: sessao.percentualAcerto,
      estrelas,
      mensagem: mensagemDeIncentivo(estrelas),
      realizadaEm: sessao.realizadaEm,
      resultados,
    };
  }

  // US05: escolhe a próxima atividade do nível atual com a dificuldade ajustada.
  // Entre atividades da mesma dificuldade, prefere as que o aluno nunca fez e depois a que ele
  // fez há mais tempo; em empate, a de menor id.
  async sugerirProximaAtividade(
    pedido: PedidoDeProximaAtividade,
  ): Promise<ProximaAtividade> {
    const aluno = await this.repositorio.buscarAluno(pedido.alunoId);
    if (!aluno) {
      throw new ErroDeNegocio("Aluno não encontrado.", STATUS_NAO_ENCONTRADO);
    }
    if (aluno.professorId !== pedido.professorId) {
      throw new ErroDeNegocio(
        "Este aluno não é acompanhado por este professor.",
        STATUS_SEM_PERMISSAO,
      );
    }

    // Só conta a última sessão do NÍVEL ATUAL: se o aluno acabou de mudar de nível,
    // a dificuldade do nível antigo não significa nada no novo e ele recomeça em 1.
    const ultima = await this.repositorio.buscarUltimaSessaoNoNivel(
      aluno.id,
      aluno.nivelAtualId,
    );
    const { dificuldade, motivo } = calcularNovaDificuldade(
      ultima?.percentualAcerto ?? null,
      ultima?.dificuldade ?? null,
    );

    const candidatas = await this.repositorio.listarCandidatas(
      aluno.id,
      aluno.nivelAtualId,
      dificuldade,
    );
    if (candidatas.length === 0) {
      throw new ErroDeNegocio(
        "Ainda não há atividade cadastrada para este nível nessa dificuldade.",
        STATUS_NAO_ENCONTRADO,
      );
    }

    const escolhida = [...candidatas].sort((a, b) => {
      const quandoA = a.ultimaVezFeita
        ? new Date(a.ultimaVezFeita).getTime()
        : -Infinity;
      const quandoB = b.ultimaVezFeita
        ? new Date(b.ultimaVezFeita).getTime()
        : -Infinity;
      if (quandoA !== quandoB) return quandoA < quandoB ? -1 : 1;
      return a.atividade.id - b.atividade.id;
    })[0];

    return {
      atividade: escolhida.atividade,
      dificuldadeAnterior: ultima?.dificuldade ?? null,
      dificuldadeCalculada: dificuldade,
      ultimoPercentualAcerto: ultima?.percentualAcerto ?? null,
      motivo,
      mensagem: explicarAjuste(
        motivo,
        ultima?.dificuldade ?? null,
        dificuldade,
      ),
    };
  }
}
