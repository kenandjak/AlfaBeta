import type { Nivel } from "../src/modules/alunos/alunos.tipos.js";
import type {
  AlunoParaRelatorio,
  RegistroDoHistorico,
  RelatoriosRepository,
} from "../src/modules/relatorios/relatorios.tipos.js";

export const NIVEIS: Nivel[] = [
  { id: 1, nome: "Pré-silábico" },
  { id: 2, nome: "Silábico" },
  { id: 3, nome: "Silábico-alfabético" },
  { id: 4, nome: "Alfabético" },
];

// Repositório de mentira para testar o relatório sem banco de dados.
export class RepositorioRelatorioEmMemoria implements RelatoriosRepository {
  private alunos = new Map<number, AlunoParaRelatorio>();
  private historicos = new Map<number, RegistroDoHistorico[]>();

  adicionarAluno(aluno: AlunoParaRelatorio, historico: RegistroDoHistorico[]) {
    this.alunos.set(aluno.id, aluno);
    this.historicos.set(aluno.id, historico);
  }

  async listarNiveis(): Promise<Nivel[]> {
    return NIVEIS;
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaRelatorio | null> {
    return this.alunos.get(alunoId) ?? null;
  }

  async listarHistoricoDoAluno(alunoId: number): Promise<RegistroDoHistorico[]> {
    return this.historicos.get(alunoId) ?? [];
  }
}

export const AGORA = new Date("2026-11-30T15:00:00.000Z");

export function diasAtras(dias: number): string {
  return new Date(AGORA.getTime() - dias * 24 * 60 * 60 * 1000).toISOString();
}
