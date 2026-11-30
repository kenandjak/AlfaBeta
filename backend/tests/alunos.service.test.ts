import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { AlunosService } from "../src/modules/alunos/alunos.service.js";
import { ErroDeNegocio } from "../src/shared/errors/erro-de-negocio.js";
import { RepositorioEmMemoria } from "./repositorio-em-memoria.js";

const PROFESSOR = 1;
const ALUNO = 10;

async function esperarErro(promessa: Promise<unknown>, statusEsperado: number) {
  await assert.rejects(promessa, (erro) => {
    assert.ok(erro instanceof ErroDeNegocio);
    assert.equal(erro.statusHttp, statusEsperado);
    return true;
  });
}

describe("AlunosService.registrarNivelManual", () => {
  let repositorio: RepositorioEmMemoria;
  let service: AlunosService;

  beforeEach(() => {
    repositorio = new RepositorioEmMemoria();
    service = new AlunosService(repositorio);
  });

  for (const nivelId of [1, 2, 3, 4]) {
    it(`registra o nível ${nivelId}`, async () => {
      const nivelInicial = nivelId === 4 ? 1 : 4;
      repositorio.adicionarAluno(ALUNO, PROFESSOR, nivelInicial);

      const registro = await service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId });

      assert.equal(registro.nivelNovoId, nivelId);
      assert.equal(registro.nivelAnteriorId, nivelInicial);
      assert.equal(registro.alunoId, ALUNO);
    });
  }

  it("marca a origem do registro como manual", async () => {
    repositorio.adicionarAluno(ALUNO, PROFESSOR, 1);
    const registro = await service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId: 2 });
    assert.equal(registro.origem, "manual");
    assert.equal(registro.professorId, PROFESSOR);
  });

  it("atualiza o nível e mantém o histórico das mudanças anteriores", async () => {
    repositorio.adicionarAluno(ALUNO, PROFESSOR, 1);
    await service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId: 2 });
    await service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId: 3 });

    assert.deepEqual(
      repositorio.historico.map((r) => [r.nivelAnteriorId, r.nivelNovoId]),
      [[1, 2], [2, 3]],
    );
  });

  for (const nivelInvalido of [0, 5, -1, 1.5, Number.NaN]) {
    it(`recusa o nível inválido ${nivelInvalido} sem gravar nada`, async () => {
      repositorio.adicionarAluno(ALUNO, PROFESSOR, 1);
      await esperarErro(
        service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId: nivelInvalido }),
        400,
      );
      assert.equal(repositorio.historico.length, 0);
    });
  }

  it("recusa aluno que não existe", async () => {
    await esperarErro(service.registrarNivelManual({ alunoId: 999, professorId: PROFESSOR, nivelId: 2 }), 404);
  });

  it("recusa professor que não acompanha o aluno", async () => {
    repositorio.adicionarAluno(ALUNO, 2, 1);
    await esperarErro(service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId: 2 }), 403);
    assert.equal(repositorio.historico.length, 0);
  });

  it("recusa escolher o mesmo nível que o aluno já tem", async () => {
    repositorio.adicionarAluno(ALUNO, PROFESSOR, 2);
    await esperarErro(service.registrarNivelManual({ alunoId: ALUNO, professorId: PROFESSOR, nivelId: 2 }), 409);
    assert.equal(repositorio.historico.length, 0);
  });
});
