export interface AlunoParaProgresso {
  id: number;
  nome: string;
  professorId: number;
}

// Resultado de uma sessão de atividade. percentualAcerto vai de 0 a 100.
export interface SessaoRecente {
  realizadaEm: string; // ISO 8601
  percentualAcerto: number;
}

// Uma linha do histórico de níveis. nivelAnteriorId é null no primeiro registro do aluno.
export interface MudancaDeNivelRecente {
  nivelAnteriorId: number | null;
  nivelNovoId: number;
  alteradoEm: string; // ISO 8601
}

// O Service conhece só este contrato; o PostgreSQL fica escondido atrás dele.
// O repositório devolve DADOS; quem decide o que é "progresso" é o Service.
export interface ProgressoRepository {
  buscarAluno(alunoId: number): Promise<AlunoParaProgresso | null>;
  // Sessões do aluno com realizada_em depois de "desde".
  listarSessoesDesde(alunoId: number, desde: Date): Promise<SessaoRecente[]>;
  // Mudanças de nível do aluno com alterado_em depois de "desde".
  listarMudancasDeNivelDesde(alunoId: number, desde: Date): Promise<MudancaDeNivelRecente[]>;
}

export type MotivoDeProgresso = "subiu_de_nivel" | "ganho_de_acerto";

export interface ProgressoDoAluno {
  alunoId: number;
  houveProgresso: boolean;
  motivos: MotivoDeProgresso[]; // vazio quando não houve progresso
  mudouDeNivel: boolean; // subiu de nível dentro da janela
  taxaUltimos7Dias: number | null; // média de acerto (0-100); null = nenhuma sessão na janela
  taxa7DiasAnteriores: number | null;
  ganhoPontos: number | null; // taxaUltimos7Dias - taxa7DiasAnteriores; null se faltar uma das janelas
  limiarGanhoPontos: number;
  janelaDias: number;
  resumo: string; // texto pronto para a tela
  calculadoEm: string; // ISO 8601
}
