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
  if (estrelas === 3) return "Muito bem! Você mandou muito bem nesta atividade!";
  if (estrelas === 2) return "Bom trabalho! Continue praticando que você chega lá!";
  return "Você terminou a atividade! Vamos tentar de novo para aprender mais?";
}

function inteiroNoIntervalo(valor: number | undefined, minimo: number, maximo: number): boolean {
  return valor === undefined || (Number.isInteger(valor) && valor >= minimo && valor <= maximo);
}

export class AtividadesService {
  private readonly repositorio: AtividadesRepository;

  constructor(repositorio: AtividadesRepository) {
    this.repositorio = repositorio;
  }

  listarAtividades(filtro: FiltroDeAtividades): Promise<Atividade[]> {
    if (!inteiroNoIntervalo(filtro.nivelId, NIVEL_MINIMO, NIVEL_MAXIMO)) {
      throw new ErroDeNegocio("Escolha um dos quatro níveis de alfabetização.", STATUS_DADO_INVALIDO);
    }
    if (!inteiroNoIntervalo(filtro.dificuldade, DIFICULDADE_MINIMA, DIFICULDADE_MAXIMA)) {
      throw new ErroDeNegocio("A dificuldade deve ser 1, 2 ou 3.", STATUS_DADO_INVALIDO);
    }
    return this.repositorio.listarAtividades(filtro);
  }

  // Devolve a atividade SEM o gabarito: quem monta o objeto escolhe os campos um a um,
  // então um campo novo na questão nunca vaza por acidente.
  async obterAtividade(atividadeId: number): Promise<AtividadeParaAluno> {
    const atividade = await this.repositorio.buscarAtividadeCompleta(atividadeId);
    if (!atividade) {
      throw new ErroDeNegocio("Atividade não encontrada.", STATUS_NAO_ENCONTRADO);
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
      throw new ErroDeNegocio("Este aluno não é acompanhado por este professor.", STATUS_SEM_PERMISSAO);
    }

    const atividade = await this.repositorio.buscarAtividadeCompleta(pedido.atividadeId);
    if (!atividade) {
      throw new ErroDeNegocio("Atividade não encontrada.", STATUS_NAO_ENCONTRADO);
    }

    const porQuestao = new Map<number, number>();
    for (const resposta of pedido.respostas) {
      if (porQuestao.has(resposta.questaoId)) {
        throw new ErroDeNegocio("Há mais de uma resposta para a mesma questão.", STATUS_DADO_INVALIDO);
      }
      porQuestao.set(resposta.questaoId, resposta.opcaoEscolhida);
    }

    const idsDaAtividade = new Set(atividade.questoes.map((q) => q.id));
    const estranha = [...porQuestao.keys()].some((id) => !idsDaAtividade.has(id));
    if (estranha || porQuestao.size !== atividade.questoes.length) {
      throw new ErroDeNegocio("Responda todas as questões desta atividade, uma vez cada.", STATUS_DADO_INVALIDO);
    }

    const resultados: ResultadoDaQuestao[] = atividade.questoes.map((questao) => {
      const escolhida = porQuestao.get(questao.id)!;
      if (escolhida < 1 || escolhida > questao.opcoes.length) {
        throw new ErroDeNegocio("Uma das opções escolhidas não existe.", STATUS_DADO_INVALIDO);
      }
      return {
        questaoId: questao.id,
        opcaoEscolhida: escolhida,
        respostaCorreta: questao.respostaCorreta,
        acertou: escolhida === questao.respostaCorreta,
      };
    });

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
}
