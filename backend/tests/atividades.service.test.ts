import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  AtividadesService,
  calcularEstrelas,
} from "../src/modules/atividades/atividades.service.js";
import { ErroDeNegocio } from "../src/shared/errors/erro-de-negocio.js";
import {
  atividadeExemplo,
  RepositorioAtividadesEmMemoria,
} from "./repositorio-atividades-em-memoria.js";

const status = (codigo: number) => (e: unknown) =>
  e instanceof ErroDeNegocio && e.statusHttp === codigo;

describe("AtividadesService", () => {
  let repositorio: RepositorioAtividadesEmMemoria;
  let service: AtividadesService;

  beforeEach(() => {
    repositorio = new RepositorioAtividadesEmMemoria();
    repositorio.adicionarAtividade(atividadeExemplo(1, 1, 1));
    repositorio.adicionarAtividade(atividadeExemplo(2, 1, 2));
    repositorio.adicionarAtividade(atividadeExemplo(3, 2, 1));
    repositorio.adicionarAtividade(atividadeExemplo(4, 1, 1), false); // inativa
    repositorio.adicionarAluno({ id: 1, professorId: 1, nivelAtualId: 1 });
    service = new AtividadesService(repositorio);
  });

  describe("listarAtividades", () => {
    it("lista só as ativas e filtra por nível e dificuldade", async () => {
      assert.deepEqual(
        (await service.listarAtividades({})).map((a) => a.id),
        [1, 2, 3],
      );
      assert.deepEqual(
        (await service.listarAtividades({ nivelId: 1 })).map((a) => a.id),
        [1, 2],
      );
      assert.deepEqual(
        (await service.listarAtividades({ nivelId: 1, dificuldade: 2 })).map(
          (a) => a.id,
        ),
        [2],
      );
    });

    it("recusa nível e dificuldade fora do intervalo com 400", () => {
      assert.throws(
        () => service.listarAtividades({ nivelId: 5 }),
        status(400),
      );
      assert.throws(
        () => service.listarAtividades({ dificuldade: 4 }),
        status(400),
      );
    });
  });

  describe("obterAtividade", () => {
    it("NÃO expõe o gabarito em nenhuma questão", async () => {
      const atividade = await service.obterAtividade(1);
      assert.equal(atividade.questoes.length, 3);
      assert.ok(!JSON.stringify(atividade).includes("respostaCorreta"));
      assert.deepEqual(Object.keys(atividade.questoes[0]).sort(), [
        "enunciado",
        "id",
        "opcoes",
        "ordem",
      ]);
    });

    it("404 para atividade inexistente ou inativa", async () => {
      await assert.rejects(service.obterAtividade(99), status(404));
      await assert.rejects(service.obterAtividade(4), status(404));
    });
  });

  describe("registrarSessao", () => {
    const pedido = (
      opcoes: number[],
      extra: Partial<{
        alunoId: number;
        professorId: number;
        atividadeId: number;
      }> = {},
    ) => ({
      alunoId: 1,
      professorId: 1,
      atividadeId: 1,
      respostas: opcoes.map((opcaoEscolhida, i) => ({
        questaoId: 11 + i,
        opcaoEscolhida,
      })),
      ...extra,
    });

    it("corrige no servidor: 3 acertos = 100% e 3 estrelas", async () => {
      const r = await service.registrarSessao(pedido([1, 2, 3]));
      assert.equal(r.acertos, 3);
      assert.equal(r.totalQuestoes, 3);
      assert.equal(r.percentualAcerto, 100);
      assert.equal(r.estrelas, 3);
      assert.ok(r.resultados.every((q) => q.acertou));
      assert.equal(repositorio.sessoesGravadas.length, 1);
      assert.deepEqual(
        {
          total: repositorio.sessoesGravadas[0].totalQuestoes,
          acertos: repositorio.sessoesGravadas[0].acertos,
        },
        { total: 3, acertos: 3 },
      );
    });

    it("2 de 3 (66,67%) = 2 estrelas e devolve o gabarito de cada questão", async () => {
      const r = await service.registrarSessao(pedido([1, 2, 1]));
      assert.equal(r.acertos, 2);
      assert.equal(r.percentualAcerto, 66.67);
      assert.equal(r.estrelas, 2);
      assert.deepEqual(
        r.resultados.map((q) => [
          q.opcaoEscolhida,
          q.respostaCorreta,
          q.acertou,
        ]),
        [
          [1, 1, true],
          [2, 2, true],
          [1, 3, false],
        ],
      );
    });

    it("0 acertos ainda rende 1 estrela", async () => {
      const r = await service.registrarSessao(pedido([2, 1, 1]));
      assert.equal(r.acertos, 0);
      assert.equal(r.estrelas, 1);
      assert.match(r.mensagem, /tentar de novo/);
    });

    it("aceita as respostas fora de ordem", async () => {
      const r = await service.registrarSessao({
        alunoId: 1,
        professorId: 1,
        atividadeId: 1,
        respostas: [
          { questaoId: 13, opcaoEscolhida: 3 },
          { questaoId: 11, opcaoEscolhida: 1 },
          { questaoId: 12, opcaoEscolhida: 2 },
        ],
      });
      assert.equal(r.acertos, 3);
      assert.deepEqual(
        r.resultados.map((q) => q.questaoId),
        [11, 12, 13],
      );
    });

    it("404 para aluno ou atividade inexistente; 403 para outro professor", async () => {
      await assert.rejects(
        service.registrarSessao(pedido([1, 2, 3], { alunoId: 99 })),
        status(404),
      );
      await assert.rejects(
        service.registrarSessao(pedido([1, 2, 3], { atividadeId: 99 })),
        status(404),
      );
      await assert.rejects(
        service.registrarSessao(pedido([1, 2, 3], { professorId: 2 })),
        status(403),
      );
    });

    it("400 quando falta questão, sobra questão, repete ou usa opção inexistente", async () => {
      await assert.rejects(
        service.registrarSessao(pedido([1, 2])),
        status(400),
      );
      await assert.rejects(
        service.registrarSessao({
          ...pedido([1, 2, 3]),
          respostas: [
            ...pedido([1, 2, 3]).respostas,
            { questaoId: 99, opcaoEscolhida: 1 },
          ],
        }),
        status(400),
      );
      await assert.rejects(
        service.registrarSessao({
          ...pedido([1, 2, 3]),
          respostas: [
            { questaoId: 11, opcaoEscolhida: 1 },
            { questaoId: 11, opcaoEscolhida: 1 },
            { questaoId: 12, opcaoEscolhida: 2 },
          ],
        }),
        status(400),
      );
      await assert.rejects(
        service.registrarSessao(pedido([1, 2, 4])),
        status(400),
      );
    });

    it("não grava sessão quando o pedido é inválido", async () => {
      await assert.rejects(service.registrarSessao(pedido([1, 2, 4])));
      assert.equal(repositorio.sessoesGravadas.length, 0);
    });
  });

  it("estrelas: limites 80% e 50%", () => {
    assert.deepEqual(
      [100, 80, 79.99, 50, 49.99, 0].map(calcularEstrelas),
      [3, 3, 2, 2, 1, 1],
    );
  });
});
