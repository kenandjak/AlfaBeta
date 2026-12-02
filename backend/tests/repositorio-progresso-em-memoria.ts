import type {
  AlunoParaProgresso,
  MudancaDeNivelRecente,
  ProgressoRepository,
  SessaoRecente,
} from "../src/modules/progresso/progresso.tipos.js";

// Repositório de mentira para testar o progresso sem banco de dados.
// Aplica o mesmo filtro "depois de" do SQL real.
export class RepositorioProgressoEmMemoria implements ProgressoRepository {
  private alunos = new Map<number, AlunoParaProgresso>();
  private sessoes = new Map<number, SessaoRecente[]>();
  private mudancas = new Map<number, MudancaDeNivelRecente[]>();

  adicionarAluno(aluno: AlunoParaProgresso, sessoes: SessaoRecente[] = [], mudancas: MudancaDeNivelRecente[] = []) {
    this.alunos.set(aluno.id, aluno);
    this.sessoes.set(aluno.id, sessoes);
    this.mudancas.set(aluno.id, mudancas);
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaProgresso | null> {
    return this.alunos.get(alunoId) ?? null;
  }

  async listarSessoesDesde(alunoId: number, desde: Date): Promise<SessaoRecente[]> {
    return (this.sessoes.get(alunoId) ?? []).filter((s) => new Date(s.realizadaEm) > desde);
  }

  async listarMudancasDeNivelDesde(alunoId: number, desde: Date): Promise<MudancaDeNivelRecente[]> {
    return (this.mudancas.get(alunoId) ?? []).filter((m) => new Date(m.alteradoEm) > desde);
  }
}
