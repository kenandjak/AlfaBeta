import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { criarApp } from "../src/app.js";
import { AlunosService } from "../src/modules/alunos/alunos.service.js";
import { AtividadesService } from "../src/modules/atividades/atividades.service.js";
import { ProgressoService } from "../src/modules/progresso/progresso.service.js";
import { RelatoriosService } from "../src/modules/relatorios/relatorios.service.js";
import { RepositorioEmMemoria } from "./repositorio-em-memoria.js";
import { RepositorioAtividadesEmMemoria } from "./repositorio-atividades-em-memoria.js";
import { RepositorioProgressoEmMemoria } from "./repositorio-progresso-em-memoria.js";
import { RepositorioRelatorioEmMemoria } from "./repositorio-relatorio-em-memoria.js";

// Sobe a API de verdade (Express), mas com o repositório em memória.
describe("API de níveis de alfabetização", () => {
  const repositorio = new RepositorioEmMemoria();
  let servidor: Server;
  let urlBase: string;

  before(async () => {
    repositorio.adicionarAluno(10, 1, 1);
    servidor = criarApp(
      new AlunosService(repositorio),
      new RelatoriosService(new RepositorioRelatorioEmMemoria()),
      new ProgressoService(new RepositorioProgressoEmMemoria()),
      new AtividadesService(new RepositorioAtividadesEmMemoria()),
    ).listen(0);
    await new Promise((pronto) => servidor.once("listening", pronto));
    const endereco = servidor.address();
    assert.ok(endereco && typeof endereco === "object");
    urlBase = `http://localhost:${endereco.port}`;
  });

  after(() => {
    servidor.close();
  });

  function enviarNivel(corpo: string) {
    return fetch(`${urlBase}/api/alunos/10/niveis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: corpo,
    });
  }

  it("lista os quatro níveis", async () => {
    const resposta = await fetch(`${urlBase}/api/niveis`);
    assert.equal(resposta.status, 200);
    assert.equal(((await resposta.json()) as unknown[]).length, 4);
  });

  it("registra um nível válido e responde 201", async () => {
    const resposta = await enviarNivel(
      JSON.stringify({ professorId: 1, nivelId: 2 }),
    );
    assert.equal(resposta.status, 201);
    const corpo = (await resposta.json()) as {
      origem: string;
      nivelNovoId: number;
    };
    assert.equal(corpo.origem, "manual");
    assert.equal(corpo.nivelNovoId, 2);
  });

  const requisicoesInvalidas: [string, string][] = [
    ["sem nível", JSON.stringify({ professorId: 1 })],
    ["nível fora do intervalo", JSON.stringify({ professorId: 1, nivelId: 7 })],
    [
      "nível que não é número",
      JSON.stringify({ professorId: 1, nivelId: "abc" }),
    ],
    ["sem professor", JSON.stringify({ nivelId: 3 })],
    ["JSON quebrado", "{nivelId:"],
  ];

  for (const [descricao, corpo] of requisicoesInvalidas) {
    it(`recusa com 400 a requisição ${descricao}`, async () => {
      const resposta = await enviarNivel(corpo);
      assert.equal(resposta.status, 400);
      const erro = (await resposta.json()) as { mensagem: string };
      assert.ok(erro.mensagem.length > 0);
    });
  }

  it("responde 404 para aluno que não existe", async () => {
    const resposta = await fetch(`${urlBase}/api/alunos/999/niveis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ professorId: 1, nivelId: 2 }),
    });
    assert.equal(resposta.status, 404);
  });
});
