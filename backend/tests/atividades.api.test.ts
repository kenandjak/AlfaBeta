import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { criarApp } from "../src/app.js";
import { AlunosService } from "../src/modules/alunos/alunos.service.js";
import { AtividadesService } from "../src/modules/atividades/atividades.service.js";
import { ProgressoService } from "../src/modules/progresso/progresso.service.js";
import { RelatoriosService } from "../src/modules/relatorios/relatorios.service.js";
import { RepositorioEmMemoria } from "./repositorio-em-memoria.js";
import {
  atividadeExemplo,
  RepositorioAtividadesEmMemoria,
} from "./repositorio-atividades-em-memoria.js";
import { RepositorioProgressoEmMemoria } from "./repositorio-progresso-em-memoria.js";
import { RepositorioRelatorioEmMemoria } from "./repositorio-relatorio-em-memoria.js";

describe("API de atividades gamificadas", () => {
  const repositorio = new RepositorioAtividadesEmMemoria();
  let servidor: Server;
  let urlBase: string;

  before(async () => {
    repositorio.adicionarAtividade(atividadeExemplo(1, 1, 1));
    repositorio.adicionarAtividade(atividadeExemplo(2, 2, 1));
    repositorio.adicionarAluno({ id: 1, professorId: 1, nivelAtualId: 1 });
    servidor = criarApp(
      new AlunosService(new RepositorioEmMemoria()),
      new RelatoriosService(new RepositorioRelatorioEmMemoria()),
      new ProgressoService(new RepositorioProgressoEmMemoria()),
      new AtividadesService(repositorio),
    ).listen(0);
    await new Promise((pronto) => servidor.once("listening", pronto));
    const endereco = servidor.address();
    assert.ok(endereco && typeof endereco === "object");
    urlBase = `http://localhost:${endereco.port}`;
  });

  after(() => {
    servidor.close();
  });

  const enviar = (corpo: unknown, alunoId = 1) =>
    fetch(`${urlBase}/api/alunos/${alunoId}/sessoes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });

  const respostas = (...opcoes: number[]) =>
    opcoes.map((opcaoEscolhida, i) => ({ questaoId: 11 + i, opcaoEscolhida }));

  it("lista atividades e filtra por nível", async () => {
    const todas = (await (await fetch(`${urlBase}/api/atividades`)).json()) as {
      id: number;
    }[];
    assert.equal(todas.length, 2);
    const doNivel2 = (await (
      await fetch(`${urlBase}/api/atividades?nivelId=2`)
    ).json()) as { id: number }[];
    assert.deepEqual(
      doNivel2.map((a) => a.id),
      [2],
    );
  });

  it("recusa filtro inválido com 400", async () => {
    assert.equal(
      (await fetch(`${urlBase}/api/atividades?nivelId=9`)).status,
      400,
    );
    assert.equal(
      (await fetch(`${urlBase}/api/atividades?nivelId=abc`)).status,
      400,
    );
  });

  it("detalha a atividade sem gabarito", async () => {
    const resposta = await fetch(`${urlBase}/api/atividades/1`);
    assert.equal(resposta.status, 200);
    assert.ok(!(await resposta.text()).includes("respostaCorreta"));
  });

  it("404 para atividade inexistente", async () => {
    assert.equal((await fetch(`${urlBase}/api/atividades/99`)).status, 404);
  });

  it("registra a sessão, corrige e devolve estrelas (201)", async () => {
    const resposta = await enviar({
      professorId: 1,
      atividadeId: 1,
      respostas: respostas(1, 2, 3),
    });
    assert.equal(resposta.status, 201);
    const corpo = (await resposta.json()) as {
      acertos: number;
      estrelas: number;
      resultados: unknown[];
    };
    assert.equal(corpo.acertos, 3);
    assert.equal(corpo.estrelas, 3);
    assert.equal(corpo.resultados.length, 3);
  });

  it("recusa com 400 corpo sem respostas ou com opção inválida", async () => {
    assert.equal(
      (await enviar({ professorId: 1, atividadeId: 1 })).status,
      400,
    );
    assert.equal(
      (await enviar({ professorId: 1, atividadeId: 1, respostas: [] })).status,
      400,
    );
    assert.equal(
      (
        await enviar({
          professorId: 1,
          atividadeId: 1,
          respostas: respostas(0, 2, 3),
        })
      ).status,
      400,
    );
    assert.equal(
      (await enviar({ atividadeId: 1, respostas: respostas(1, 2, 3) })).status,
      400,
    );
  });

  it("403 para outro professor e 404 para aluno inexistente", async () => {
    assert.equal(
      (
        await enviar({
          professorId: 2,
          atividadeId: 1,
          respostas: respostas(1, 2, 3),
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await enviar(
          { professorId: 1, atividadeId: 1, respostas: respostas(1, 2, 3) },
          99,
        )
      ).status,
      404,
    );
  });
});

describe("API da próxima atividade (US05)", () => {
  const repositorio = new RepositorioAtividadesEmMemoria();
  let servidor: Server;
  let urlBase: string;

  before(async () => {
    repositorio.adicionarAtividade(atividadeExemplo(1, 1, 1));
    repositorio.adicionarAtividade(atividadeExemplo(2, 1, 2));
    repositorio.adicionarAluno({ id: 1, professorId: 1, nivelAtualId: 1 });
    servidor = criarApp(
      new AlunosService(new RepositorioEmMemoria()),
      new RelatoriosService(new RepositorioRelatorioEmMemoria()),
      new ProgressoService(new RepositorioProgressoEmMemoria()),
      new AtividadesService(repositorio),
    ).listen(0);
    await new Promise((pronto) => servidor.once("listening", pronto));
    const endereco = servidor.address();
    assert.ok(endereco && typeof endereco === "object");
    urlBase = `http://localhost:${endereco.port}`;
  });

  after(() => {
    servidor.close();
  });

  it("sugere a atividade de dificuldade 1 para quem ainda não fez nenhuma", async () => {
    const resposta = await fetch(
      `${urlBase}/api/alunos/1/proxima-atividade?professorId=1`,
    );
    assert.equal(resposta.status, 200);
    const corpo = (await resposta.json()) as {
      atividade: { id: number };
      dificuldadeCalculada: number;
      motivo: string;
    };
    assert.equal(corpo.atividade.id, 1);
    assert.equal(corpo.dificuldadeCalculada, 1);
    assert.equal(corpo.motivo, "sem_historico");
  });

  it("400 sem professor, 403 para outro professor e 404 para aluno inexistente", async () => {
    assert.equal(
      (await fetch(`${urlBase}/api/alunos/1/proxima-atividade`)).status,
      400,
    );
    assert.equal(
      (await fetch(`${urlBase}/api/alunos/1/proxima-atividade?professorId=2`))
        .status,
      403,
    );
    assert.equal(
      (await fetch(`${urlBase}/api/alunos/99/proxima-atividade?professorId=1`))
        .status,
      404,
    );
  });
});
