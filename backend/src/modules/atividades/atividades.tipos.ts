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
  buscarAtividadeCompleta(atividadeId: number): Promise<AtividadeCompleta | null>;
  buscarAluno(alunoId: number): Promise<AlunoParaSessao | null>;
  registrarSessao(sessao: NovaSessao): Promise<SessaoRegistrada>;
}
