import type { Pool } from "pg";
import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import type {
  AlunoComNivelAtual,
  AlunoParaValidacao,
  AlunosRepository,
  Nivel,
  NovoRegistroDeNivel,
  Professor,
  RegistroDeNivel,
} from "./alunos.tipos.js";

export class AlunosRepositoryPostgres implements AlunosRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async listarNiveis(): Promise<Nivel[]> {
    const resultado = await this.pool.query<Nivel>(
      "SELECT id, nome FROM niveis_alfabetizacao ORDER BY id",
    );
    return resultado.rows;
  }

  async listarProfessores(): Promise<Professor[]> {
    const resultado = await this.pool.query<Professor>(
      "SELECT id, nome FROM professores ORDER BY nome",
    );
    return resultado.rows;
  }

  async listarAlunosDoProfessor(professorId: number): Promise<AlunoComNivelAtual[]> {
    const resultado = await this.pool.query(
      `SELECT a.id, a.nome, n.id AS nivel_id, n.nome AS nivel_nome
         FROM alunos a
         JOIN niveis_alfabetizacao n ON n.id = a.nivel_atual_id
        WHERE a.professor_id = $1
        ORDER BY a.nome`,
      [professorId],
    );
    return resultado.rows.map((linha) => ({
      id: linha.id,
      nome: linha.nome,
      nivelAtual: { id: linha.nivel_id, nome: linha.nivel_nome },
    }));
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaValidacao | null> {
    const resultado = await this.pool.query(
      "SELECT id, professor_id, nivel_atual_id FROM alunos WHERE id = $1",
      [alunoId],
    );
    const linha = resultado.rows[0];
    if (!linha) return null;
    return {
      id: linha.id,
      professorId: linha.professor_id,
      nivelAtualId: linha.nivel_atual_id,
    };
  }

  // Atualiza o nível atual e grava o histórico na mesma transação:
  // ou os dois acontecem, ou nenhum.
  async registrarMudancaDeNivel(registro: NovoRegistroDeNivel): Promise<RegistroDeNivel> {
    const conexao = await this.pool.connect();
    try {
      await conexao.query("BEGIN");

      // O "AND nivel_atual_id = anterior" evita sobrescrever uma mudança feita
      // por outra pessoa entre a leitura do aluno e esta gravação.
      const atualizacao = await conexao.query(
        "UPDATE alunos SET nivel_atual_id = $1 WHERE id = $2 AND nivel_atual_id = $3",
        [registro.nivelNovoId, registro.alunoId, registro.nivelAnteriorId],
      );
      if (atualizacao.rowCount === 0) {
        throw new ErroDeNegocio(
          "O nível deste aluno acabou de ser alterado. Atualize a página e tente de novo.",
          409,
        );
      }

      const historico = await conexao.query(
        `INSERT INTO historico_nivel
           (aluno_id, nivel_anterior_id, nivel_novo_id, origem, professor_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, alterado_em`,
        [
          registro.alunoId,
          registro.nivelAnteriorId,
          registro.nivelNovoId,
          registro.origem,
          registro.professorId,
        ],
      );

      await conexao.query("COMMIT");
      const linha = historico.rows[0];
      return { ...registro, id: linha.id, alteradoEm: linha.alterado_em.toISOString() };
    } catch (erro) {
      await conexao.query("ROLLBACK");
      throw erro;
    } finally {
      conexao.release();
    }
  }
}
