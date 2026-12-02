import type { Pool } from "pg";
import type {
  AlunoParaProgresso,
  MudancaDeNivelRecente,
  ProgressoRepository,
  SessaoRecente,
} from "./progresso.tipos.js";

export class ProgressoRepositoryPostgres implements ProgressoRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaProgresso | null> {
    const resultado = await this.pool.query(
      "SELECT id, nome, professor_id FROM alunos WHERE id = $1",
      [alunoId],
    );
    const linha = resultado.rows[0];
    if (!linha) return null;
    return { id: linha.id, nome: linha.nome, professorId: linha.professor_id };
  }

  // Usa o índice idx_sessoes_aluno_data. O pg devolve colunas numeric como TEXTO
  // ("66.67"), por isso a conversão com Number().
  async listarSessoesDesde(alunoId: number, desde: Date): Promise<SessaoRecente[]> {
    const resultado = await this.pool.query(
      `SELECT realizada_em, percentual_acerto
         FROM sessoes_atividade
        WHERE aluno_id = $1 AND realizada_em > $2
        ORDER BY realizada_em ASC`,
      [alunoId, desde],
    );
    return resultado.rows.map((linha) => ({
      realizadaEm: linha.realizada_em.toISOString(),
      percentualAcerto: Number(linha.percentual_acerto),
    }));
  }

  // Usa o índice idx_historico_nivel_aluno.
  async listarMudancasDeNivelDesde(alunoId: number, desde: Date): Promise<MudancaDeNivelRecente[]> {
    const resultado = await this.pool.query(
      `SELECT nivel_anterior_id, nivel_novo_id, alterado_em
         FROM historico_nivel
        WHERE aluno_id = $1 AND alterado_em > $2
        ORDER BY alterado_em ASC, id ASC`,
      [alunoId, desde],
    );
    return resultado.rows.map((linha) => ({
      nivelAnteriorId: linha.nivel_anterior_id,
      nivelNovoId: linha.nivel_novo_id,
      alteradoEm: linha.alterado_em.toISOString(),
    }));
  }
}
