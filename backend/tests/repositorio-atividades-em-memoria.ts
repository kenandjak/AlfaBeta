import type {
  AlunoParaSessao,
  AtividadeCompleta,
  AtividadesRepository,
  FiltroDeAtividades,
  NovaSessao,
  SessaoRegistrada,
} from "../src/modules/atividades/atividades.tipos.js";

// Repositório de mentira para testar atividades sem banco de dados.
export class RepositorioAtividadesEmMemoria implements AtividadesRepository {
  private atividades: (AtividadeCompleta & { ativa: boolean })[] = [];
  private alunos = new Map<number, AlunoParaSessao>();
  readonly sessoesGravadas: SessaoRegistrada[] = [];

  adicionarAtividade(atividade: AtividadeCompleta, ativa = true) {
    this.atividades.push({ ...atividade, ativa });
  }

  adicionarAluno(aluno: AlunoParaSessao) {
    this.alunos.set(aluno.id, aluno);
  }

  async listarAtividades(filtro: FiltroDeAtividades) {
    return this.atividades
      .filter((a) => a.ativa)
      .filter((a) => filtro.nivelId === undefined || a.nivelId === filtro.nivelId)
      .filter((a) => filtro.dificuldade === undefined || a.dificuldade === filtro.dificuldade)
      .map(({ questoes: _q, ativa: _a, ...atividade }) => atividade);
  }

  async buscarAtividadeCompleta(atividadeId: number) {
    const achada = this.atividades.find((a) => a.id === atividadeId && a.ativa);
    if (!achada) return null;
    const { ativa: _a, ...atividade } = achada;
    return atividade;
  }

  async buscarAluno(alunoId: number) {
    return this.alunos.get(alunoId) ?? null;
  }

  // Imita a coluna gerada percentual_acerto do banco.
  async registrarSessao(sessao: NovaSessao): Promise<SessaoRegistrada> {
    const registrada = {
      ...sessao,
      id: this.sessoesGravadas.length + 1,
      realizadaEm: new Date("2026-11-30T15:00:00.000Z").toISOString(),
      percentualAcerto: Math.round((sessao.acertos * 10000) / sessao.totalQuestoes) / 100,
    };
    this.sessoesGravadas.push(registrada);
    return registrada;
  }
}

// Atividade de exemplo: 3 questões, gabarito = opção 1, 2 e 3.
export function atividadeExemplo(id = 1, nivelId = 1, dificuldade = 1): AtividadeCompleta {
  return {
    id,
    nivelId,
    titulo: `Atividade ${id}`,
    descricao: null,
    dificuldade,
    duracaoMinutos: 5,
    questoes: [
      { id: id * 10 + 1, ordem: 1, enunciado: "Q1", opcoes: ["A", "B", "C"], respostaCorreta: 1 },
      { id: id * 10 + 2, ordem: 2, enunciado: "Q2", opcoes: ["A", "B", "C"], respostaCorreta: 2 },
      { id: id * 10 + 3, ordem: 3, enunciado: "Q3", opcoes: ["A", "B", "C"], respostaCorreta: 3 },
    ],
  };
}
