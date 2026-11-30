export interface Nivel {
  id: number;
  nome: string;
}

export interface Professor {
  id: number;
  nome: string;
}

export interface AlunoComNivelAtual {
  id: number;
  nome: string;
  nivelAtual: Nivel;
}

export interface AlunoParaValidacao {
  id: number;
  professorId: number;
  nivelAtualId: number;
}

export interface NovoRegistroDeNivel {
  alunoId: number;
  professorId: number;
  nivelAnteriorId: number;
  nivelNovoId: number;
  origem: "manual";
}

export interface RegistroDeNivel extends NovoRegistroDeNivel {
  id: number;
  alteradoEm: string;
}

// O Service conhece só este contrato; o PostgreSQL fica escondido atrás dele.
export interface AlunosRepository {
  listarNiveis(): Promise<Nivel[]>;
  listarProfessores(): Promise<Professor[]>;
  listarAlunosDoProfessor(professorId: number): Promise<AlunoComNivelAtual[]>;
  buscarAluno(alunoId: number): Promise<AlunoParaValidacao | null>;
  registrarMudancaDeNivel(registro: NovoRegistroDeNivel): Promise<RegistroDeNivel>;
}
