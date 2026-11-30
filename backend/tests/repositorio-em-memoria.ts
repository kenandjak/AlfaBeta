import type {
  AlunoComNivelAtual,
  AlunoParaValidacao,
  AlunosRepository,
  Nivel,
  NovoRegistroDeNivel,
  Professor,
  RegistroDeNivel,
} from "../src/modules/alunos/alunos.tipos.js";

const NIVEIS: Nivel[] = [
  { id: 1, nome: "Pré-silábico" },
  { id: 2, nome: "Silábico" },
  { id: 3, nome: "Silábico-alfabético" },
  { id: 4, nome: "Alfabético" },
];

// Repositório de mentira para testar as regras sem banco de dados.
export class RepositorioEmMemoria implements AlunosRepository {
  readonly historico: RegistroDeNivel[] = [];
  private nivelAtualPorAluno = new Map<number, number>();
  private professorPorAluno = new Map<number, number>();

  adicionarAluno(alunoId: number, professorId: number, nivelAtualId: number) {
    this.professorPorAluno.set(alunoId, professorId);
    this.nivelAtualPorAluno.set(alunoId, nivelAtualId);
  }

  async listarNiveis(): Promise<Nivel[]> {
    return NIVEIS;
  }

  async listarProfessores(): Promise<Professor[]> {
    return [{ id: 1, nome: "Professora Teste" }];
  }

  async listarAlunosDoProfessor(professorId: number): Promise<AlunoComNivelAtual[]> {
    return [...this.professorPorAluno]
      .filter(([, dono]) => dono === professorId)
      .map(([alunoId]) => ({
        id: alunoId,
        nome: `Aluno ${alunoId}`,
        nivelAtual: NIVEIS[this.nivelAtualPorAluno.get(alunoId)! - 1],
      }));
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaValidacao | null> {
    const professorId = this.professorPorAluno.get(alunoId);
    const nivelAtualId = this.nivelAtualPorAluno.get(alunoId);
    if (professorId === undefined || nivelAtualId === undefined) return null;
    return { id: alunoId, professorId, nivelAtualId };
  }

  async registrarMudancaDeNivel(registro: NovoRegistroDeNivel): Promise<RegistroDeNivel> {
    this.nivelAtualPorAluno.set(registro.alunoId, registro.nivelNovoId);
    const salvo = { ...registro, id: this.historico.length + 1, alteradoEm: new Date().toISOString() };
    this.historico.push(salvo);
    return salvo;
  }
}
