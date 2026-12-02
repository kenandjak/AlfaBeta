export interface AlunoParaProgresso {
  id: number;
  nome: string;
  professorId: number;
}

export interface SessaoRecente {
  realizadaEm: string;
  percentualAcerto: number;
}

export interface MudancaDeNivelRecente {
  nivelAnteriorId: number | null;
  nivelNovoId: number;
  alteradoEm: string;
}

export interface ProgressoRepository {
  buscarAluno(alunoId: number): Promise<AlunoParaProgresso | null>;
  listarSessoesDesde(alunoId: number, desde: Date): Promise<SessaoRecente[]>;
  listarMudancasDeNivelDesde(
    alunoId: number,
    desde: Date,
  ): Promise<MudancaDeNivelRecente[]>;
}

export type MotivoDeProgresso = "subiu_de_nivel" | "ganho_de_acerto";

export interface ProgressoDoAluno {
  alunoId: number;
  houveProgresso: boolean;
  motivos: MotivoDeProgresso[];
  mudouDeNivel: boolean;
  taxaUltimos7Dias: number | null;
  taxa7DiasAnteriores: number | null;
  ganhoPontos: number | null;
  limiarGanhoPontos: number;
  janelaDias: number;
  resumo: string;
  calculadoEm: string;
}
