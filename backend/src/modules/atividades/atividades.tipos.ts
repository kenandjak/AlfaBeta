export interface Atividade {
  id: number;
  nivelId: number;
  titulo: string;
  descricao: string | null;
  dificuldade: number; // 1 (fácil) a 3 (difícil), dentro do nível
  duracaoMinutos: number; // 3 a 7 (critério de aceite da US04)
}

// Questão COMO O BANCO GUARDA: inclui o gabarito. Nunca sai da API assim.
export interface QuestaoCompleta {
  id: number;
  ordem: number;
  enunciado: string;
  opcoes: string[];
  respostaCorreta: number; // posição da opção correta, começando em 1
}

export interface AtividadeCompleta extends Atividade {
  questoes: QuestaoCompleta[];
}

// Questão COMO O ALUNO RECEBE: sem o gabarito.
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

// Última sessão do aluno em atividades do nível atual (base da US05).
export interface UltimaSessaoNoNivel {
  percentualAcerto: number; // 0 a 100
  dificuldade: number; // dificuldade da atividade que ele fez
  realizadaEm: string; // ISO 8601
}

export interface AtividadeCandidata {
  atividade: Atividade;
  ultimaVezFeita: string | null; // ISO 8601; null = o aluno nunca fez esta atividade
}

export interface NovaSessao {
  alunoId: number;
  atividadeId: number;
  totalQuestoes: number;
  acertos: number;
}

export interface SessaoRegistrada extends NovaSessao {
  id: number;
  realizadaEm: string; // ISO 8601
  percentualAcerto: number; // calculado pelo banco (coluna gerada)
}

// O Service conhece só este contrato; o PostgreSQL fica escondido atrás dele.
export interface AtividadesRepository {
  // Só atividades ativas.
  listarAtividades(filtro: FiltroDeAtividades): Promise<Atividade[]>;
  // null se não existir ou estiver inativa. Traz as questões com gabarito, em ordem.
  buscarAtividadeCompleta(
    atividadeId: number,
  ): Promise<AtividadeCompleta | null>;
  buscarAluno(alunoId: number): Promise<AlunoParaSessao | null>;
  registrarSessao(sessao: NovaSessao): Promise<SessaoRegistrada>;
  // US05: só sessões de atividades do nível informado. null = ainda não fez nenhuma neste nível.
  buscarUltimaSessaoNoNivel(
    alunoId: number,
    nivelId: number,
  ): Promise<UltimaSessaoNoNivel | null>;
  // US05: atividades ativas do nível com a dificuldade pedida, mais a última vez que ESTE aluno fez cada uma.
  listarCandidatas(
    alunoId: number,
    nivelId: number,
    dificuldade: number,
  ): Promise<AtividadeCandidata[]>;
}
