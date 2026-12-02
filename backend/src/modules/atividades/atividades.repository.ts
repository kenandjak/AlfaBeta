import type { Pool } from "pg";
import type {
  AlunoParaSessao,
  Atividade,
  AtividadeCompleta,
  AtividadeCandidata,
  AtividadesRepository,
  FiltroDeAtividades,
  NovaSessao,
  SessaoRegistrada,
  UltimaSessaoNoNivel,
} from "./atividades.tipos.js";

function paraAtividade(linha: any): Atividade {
  return {
    id: linha.id,
    nivelId: linha.nivel_id,
    titulo: linha.titulo,
    descricao: linha.descricao,
    dificuldade: linha.dificuldade,
    duracaoMinutos: linha.duracao_minutos,
  };
}

export class AtividadesRepositoryPostgres implements AtividadesRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  // Usa o índice parcial idx_atividades_nivel_dificuldade (WHERE ativa).
  // Filtro ausente = null, e "$1::smallint IS NULL" ignora a condição.
  async listarAtividades(filtro: FiltroDeAtividades): Promise<Atividade[]> {
    const resultado = await this.pool.query(
      `SELECT id, nivel_id, titulo, descricao, dificuldade, duracao_minutos
         FROM atividades
        WHERE ativa
          AND ($1::smallint IS NULL OR nivel_id = $1)
          AND ($2::smallint IS NULL OR dificuldade = $2)
        ORDER BY nivel_id, dificuldade, id`,
      [filtro.nivelId ?? null, filtro.dificuldade ?? null],
    );
    return resultado.rows.map(paraAtividade);
  }

  async buscarAtividadeCompleta(
    atividadeId: number,
  ): Promise<AtividadeCompleta | null> {
    const atividade = await this.pool.query(
      `SELECT id, nivel_id, titulo, descricao, dificuldade, duracao_minutos
         FROM atividades
        WHERE id = $1 AND ativa`,
      [atividadeId],
    );
    if (atividade.rows.length === 0) return null;

    const questoes = await this.pool.query(
      `SELECT id, ordem, enunciado, opcoes, resposta_correta
         FROM questoes
        WHERE atividade_id = $1
        ORDER BY ordem`,
      [atividadeId],
    );
    return {
      ...paraAtividade(atividade.rows[0]),
      questoes: questoes.rows.map((linha) => ({
        id: linha.id,
        ordem: linha.ordem,
        enunciado: linha.enunciado,
        opcoes: linha.opcoes, // text[] do PostgreSQL já chega como array de strings
        respostaCorreta: linha.resposta_correta,
      })),
    };
  }

  async buscarAluno(alunoId: number): Promise<AlunoParaSessao | null> {
    const resultado = await this.pool.query(
      "SELECT id, professor_id, nivel_atual_id FROM alunos WHERE id = $1",
      [alunoId],
    );
    const linha = resultado.rows[0];
    return linha
      ? {
          id: linha.id,
          professorId: linha.professor_id,
          nivelAtualId: linha.nivel_atual_id,
        }
      : null;
  }

  // percentual_acerto é coluna gerada: não é enviado, só lido de volta.
  // numeric vem como texto no pg, por isso o Number().
  async registrarSessao(sessao: NovaSessao): Promise<SessaoRegistrada> {
    const resultado = await this.pool.query(
      `INSERT INTO sessoes_atividade (aluno_id, atividade_id, total_questoes, acertos)
       VALUES ($1, $2, $3, $4)
       RETURNING id, realizada_em, percentual_acerto`,
      [
        sessao.alunoId,
        sessao.atividadeId,
        sessao.totalQuestoes,
        sessao.acertos,
      ],
    );
    const linha = resultado.rows[0];
    return {
      ...sessao,
      id: linha.id,
      realizadaEm: linha.realizada_em.toISOString(),
      percentualAcerto: Number(linha.percentual_acerto),
    };
  }

  // Usa idx_sessoes_aluno_data. O JOIN com atividades restringe ao nível atual do aluno.
  async buscarUltimaSessaoNoNivel(
    alunoId: number,
    nivelId: number,
  ): Promise<UltimaSessaoNoNivel | null> {
    const resultado = await this.pool.query(
      `SELECT s.percentual_acerto, a.dificuldade, s.realizada_em
         FROM sessoes_atividade s
         JOIN atividades a ON a.id = s.atividade_id
        WHERE s.aluno_id = $1 AND a.nivel_id = $2
        ORDER BY s.realizada_em DESC, s.id DESC
        LIMIT 1`,
      [alunoId, nivelId],
    );
    const linha = resultado.rows[0];
    if (!linha) return null;
    return {
      percentualAcerto: Number(linha.percentual_acerto),
      dificuldade: linha.dificuldade,
      realizadaEm: linha.realizada_em.toISOString(),
    };
  }

  async listarCandidatas(
    alunoId: number,
    nivelId: number,
    dificuldade: number,
  ): Promise<AtividadeCandidata[]> {
    const resultado = await this.pool.query(
      `SELECT a.id, a.nivel_id, a.titulo, a.descricao, a.dificuldade, a.duracao_minutos,
              (SELECT max(s.realizada_em)
                 FROM sessoes_atividade s
                WHERE s.aluno_id = $1 AND s.atividade_id = a.id) AS ultima_vez
         FROM atividades a
        WHERE a.ativa AND a.nivel_id = $2 AND a.dificuldade = $3
        ORDER BY a.id`,
      [alunoId, nivelId, dificuldade],
    );
    return resultado.rows.map((linha) => ({
      atividade: paraAtividade(linha),
      ultimaVezFeita: linha.ultima_vez ? linha.ultima_vez.toISOString() : null,
    }));
  }
}
