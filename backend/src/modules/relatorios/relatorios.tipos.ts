import type { Nivel } from "../alunos/alunos.tipos.js";

export interface AlunoParaRelatorio {
  id: number;
  nome: string;
  professorId: number;
  professorNome: string;
  nivelAtualId: number;
}

export interface RegistroDoHistorico {
  nivelAnteriorId: number | null;
  nivelNovoId: number;
  alteradoEm: string;
}

export interface RelatoriosRepository {
  listarNiveis(): Promise<Nivel[]>;
  buscarAluno(alunoId: number): Promise<AlunoParaRelatorio | null>;
  listarHistoricoDoAluno(alunoId: number): Promise<RegistroDoHistorico[]>;
}

export type RotuloDoPonto =
  | "Início do período"
  | "Primeiro registro"
  | "Mudança de nível"
  | "Hoje";

export interface PontoDoGrafico {
  data: string;
  dataTexto: string;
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
  periodo: {
    inicio: string;
    fim: string;
    inicioTexto: string;
    fimTexto: string;
  };
  niveis: Nivel[];
  nivelInicial: Nivel;
  nivelAtual: Nivel;
  variacao: number;
  mudancas: MudancaDeNivel[];
  pontos: PontoDoGrafico[];
  resumo: string;
  alternativaTextual: string;
}
