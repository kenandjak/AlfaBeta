import type { Pool } from "pg";
import type { Nivel } from "../alunos/alunos.tipos.js";
import type { AlunoParaRelatorio, RegistroDoHistorico, RelatoriosRepository } from "./relatorios.tipos.js";

export class RelatoriosRepositoryPostgres implements RelatoriosRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async listarNiveis(): Promise<Nivel[]> {
    const resultado = await this.pool.query<Nivel>("SELECT id, nome FROM niveis_alfabetizacao ORDER BY id");
    return resultado.rows;
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaRelatorio | null> {
    const resultado = await this.pool.query(
      `SELECT a.id, a.nome, a.professor_id, p.nome AS professor_nome, a.nivel_atual_id
         FROM alunos a
         JOIN professores p ON p.id = a.professor_id
        WHERE a.id = $1`,
      [alunoId],
    );
    const linha = resultado.rows[0];
    if (!linha) return null;
    return {
      id: linha.id,
      nome: linha.nome,
      professorId: linha.professor_id,
      professorNome: linha.professor_nome,
      nivelAtualId: linha.nivel_atual_id,
    };
  }

  // Usa o índice idx_historico_nivel_aluno. O histórico de um aluno é pequeno
  // (uma linha por mudança de nível), então buscamos tudo e o Service recorta
  // a janela de 3 meses — precisamos do último registro ANTES da janela para
  // saber em que nível o aluno começou o período.
  async listarHistoricoDoAluno(alunoId: number): Promise<RegistroDoHistorico[]> {
    const resultado = await this.pool.query(
      `SELECT nivel_anterior_id, nivel_novo_id, alterado_em
         FROM historico_nivel
        WHERE aluno_id = $1
        ORDER BY alterado_em ASC, id ASC`,
      [alunoId],
    );
    return resultado.rows.map((linha) => ({
      nivelAnteriorId: linha.nivel_anterior_id,
      nivelNovoId: linha.nivel_novo_id,
      alteradoEm: linha.alterado_em.toISOString(),
    }));
  }
}
