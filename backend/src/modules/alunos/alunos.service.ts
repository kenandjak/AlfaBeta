import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import type { AlunosRepository, RegistroDeNivel } from "./alunos.tipos.js";

const NIVEL_MINIMO = 1;
const NIVEL_MAXIMO = 4;
const ORIGEM_MANUAL = "manual";

const STATUS_DADO_INVALIDO = 400;
const STATUS_SEM_PERMISSAO = 403;
const STATUS_NAO_ENCONTRADO = 404;
const STATUS_CONFLITO = 409;

export interface PedidoDeNivelManual {
  alunoId: number;
  professorId: number;
  nivelId: number;
}

function nivelEhValido(nivelId: number): boolean {
  return (
    Number.isInteger(nivelId) &&
    nivelId >= NIVEL_MINIMO &&
    nivelId <= NIVEL_MAXIMO
  );
}

export class AlunosService {
  private readonly repositorio: AlunosRepository;

  constructor(repositorio: AlunosRepository) {
    this.repositorio = repositorio;
  }

  listarNiveis() {
    return this.repositorio.listarNiveis();
  }

  listarProfessores() {
    return this.repositorio.listarProfessores();
  }

  listarAlunosDoProfessor(professorId: number) {
    return this.repositorio.listarAlunosDoProfessor(professorId);
  }

  async registrarNivelManual(
    pedido: PedidoDeNivelManual,
  ): Promise<RegistroDeNivel> {
    if (!nivelEhValido(pedido.nivelId)) {
      throw new ErroDeNegocio(
        "Escolha um dos quatro níveis de alfabetização.",
        STATUS_DADO_INVALIDO,
      );
    }

    const aluno = await this.repositorio.buscarAluno(pedido.alunoId);
    if (!aluno) {
      throw new ErroDeNegocio("Aluno não encontrado.", STATUS_NAO_ENCONTRADO);
    }
    if (aluno.professorId !== pedido.professorId) {
      throw new ErroDeNegocio(
        "Este aluno não é acompanhado por este professor.",
        STATUS_SEM_PERMISSAO,
      );
    }
    if (aluno.nivelAtualId === pedido.nivelId) {
      throw new ErroDeNegocio(
        "O aluno já está neste nível. Escolha outro nível para atualizar.",
        STATUS_CONFLITO,
      );
    }

    return this.repositorio.registrarMudancaDeNivel({
      alunoId: aluno.id,
      professorId: pedido.professorId,
      nivelAnteriorId: aluno.nivelAtualId,
      nivelNovoId: pedido.nivelId,
      origem: ORIGEM_MANUAL,
    });
  }
}
