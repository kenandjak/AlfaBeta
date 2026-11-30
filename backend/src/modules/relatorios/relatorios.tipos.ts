import type { Nivel } from "../alunos/alunos.tipos.js";

export interface AlunoParaRelatorio {
  id: number;
  nome: string;
  professorId: number;
  professorNome: string;
  nivelAtualId: number;
}

// Uma linha do histórico de níveis do aluno. nivelAnteriorId é null no
// primeiro registro do aluno.
export interface RegistroDoHistorico {
  nivelAnteriorId: number | null;
  nivelNovoId: number;
  alteradoEm: string; // ISO 8601
}

// O Service conhece só este contrato; o PostgreSQL fica escondido atrás dele.
export interface RelatoriosRepository {
  listarNiveis(): Promise<Nivel[]>;
  buscarAluno(alunoId: number): Promise<AlunoParaRelatorio | null>;
  // Todo o histórico do aluno, do mais antigo para o mais novo.
  listarHistoricoDoAluno(alunoId: number): Promise<RegistroDoHistorico[]>;
}

export type RotuloDoPonto = "Início do período" | "Primeiro registro" | "Mudança de nível" | "Hoje";

export interface PontoDoGrafico {
  data: string; // ISO 8601
  dataTexto: string; // dd/mm/aaaa
  nivel: Nivel;
  rotulo: RotuloDoPonto;
}

export interface MudancaDeNivel {
  data: string;
  dataTexto: string;
  de: Nivel;
  para: Nivel;
  tipo: "Avanço" | "Retrocesso";
}

export interface RelatorioProgresso {
  aluno: { id: number; nome: string };
  professor: { nome: string };
  geradoEm: string;
  geradoEmTexto: string;
  periodo: { inicio: string; fim: string; inicioTexto: string; fimTexto: string };
  niveis: Nivel[];
  nivelInicial: Nivel;
  nivelAtual: Nivel;
  variacao: number; // diferença de níveis entre o início e o fim do período
  mudancas: MudancaDeNivel[];
  pontos: PontoDoGrafico[];
  resumo: string;
  alternativaTextual: string;
}
