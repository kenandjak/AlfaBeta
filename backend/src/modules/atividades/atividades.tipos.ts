export interface Atividade {
  id: number;
  nivelId: number;
  titulo: string;
  descricao: string | null;
  dificuldade: number;
  duracaoMinutos: number;
}

export interface QuestaoCompleta {
  id: number;
  ordem: number;
  enunciado: string;
  opcoes: string[];
  respostaCorreta: number;
}

export interface AtividadeCompleta extends Atividade {
  questoes: QuestaoCompleta[];
}

export type QuestaoParaAluno = Omit<QuestaoCompleta, "respostaCorreta">;

export interface AtividadeParaAluno extends Atividade {
  questoes: QuestaoParaAluno[];
}

export interface FiltroDeAtividades {
  nivelId?: number;
  dificuldade?: number;
}

export interface AlunoParaSessao {
  id: number;
  professorId: number;
  nivelAtualId: number;
}

export interface UltimaSessaoNoNivel {
  percentualAcerto: number;
  dificuldade: number;
  realizadaEm: string;
}

export interface AtividadeCandidata {
  atividade: Atividade;
  ultimaVezFeita: string | null;
}

export interface NovaSessao {
  alunoId: number;
  atividadeId: number;
  totalQuestoes: number;
  acertos: number;
}

export interface SessaoRegistrada extends NovaSessao {
  id: number;
  realizadaEm: string;
  percentualAcerto: number;
}

export interface AtividadesRepository {
  listarAtividades(filtro: FiltroDeAtividades): Promise<Atividade[]>;
  buscarAtividadeCompleta(
    atividadeId: number,
  ): Promise<AtividadeCompleta | null>;
  buscarAluno(alunoId: number): Promise<AlunoParaSessao | null>;
  registrarSessao(sessao: NovaSessao): Promise<SessaoRegistrada>;
  buscarUltimaSessaoNoNivel(
    alunoId: number,
    nivelId: number,
  ): Promise<UltimaSessaoNoNivel | null>;
  listarCandidatas(
    alunoId: number,
    nivelId: number,
    dificuldade: number,
  ): Promise<AtividadeCandidata[]>;
}
