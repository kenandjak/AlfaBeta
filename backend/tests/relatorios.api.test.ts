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

const LIMITE_EM_MS = 5000; // critério de aceite: gerar em até 5 segundos

describe("API do relatório individual de progresso", () => {
  const repositorio = new RepositorioRelatorioEmMemoria();
  let servidor: Server;
  let urlBase: string;

  before(async () => {
    const agora = Date.now();
    const dias = (n: number) => new Date(agora - n * 86_400_000).toISOString();
    repositorio.adicionarAluno(
      {
        id: 1,
        nome: "Ana Beatriz",
        professorId: 1,
        professorNome: "Mariana Souza",
        nivelAtualId: 3,
      },
      [
        { nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: dias(120) },
        { nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: dias(60) },
        { nivelAnteriorId: 2, nivelNovoId: 3, alteradoEm: dias(3) },
      ],
    );
    servidor = criarApp(
      new AlunosService(new RepositorioEmMemoria()),
      new RelatoriosService(repositorio),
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

  it("devolve os dados do relatório em JSON", async () => {
    const resposta = await fetch(
      `${urlBase}/api/alunos/1/relatorio?professorId=1`,
    );
    assert.equal(resposta.status, 200);
    const corpo = (await resposta.json()) as {
      aluno: { nome: string };
      pontos: unknown[];
    };
    assert.equal(corpo.aluno.nome, "Ana Beatriz");
    assert.equal(corpo.pontos.length, 4);
  });

  it("exporta um PDF válido em até 5 segundos", async () => {
    const inicio = performance.now();
    const resposta = await fetch(
      `${urlBase}/api/alunos/1/relatorio.pdf?professorId=1`,
    );
    const arquivo = Buffer.from(await resposta.arrayBuffer());
    const duracao = performance.now() - inicio;

    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers.get("content-type"), "application/pdf");
    assert.match(
      resposta.headers.get("content-disposition") ?? "",
      /relatorio-progresso-ana-beatriz\.pdf/,
    );
    assert.equal(arquivo.subarray(0, 5).toString(), "%PDF-");
    assert.ok(arquivo.subarray(-6).toString().includes("%%EOF"));
    assert.ok(duracao < LIMITE_EM_MS, `demorou ${Math.round(duracao)} ms`);
  });

  it("recusa com 400 quando falta o professor", async () => {
    const resposta = await fetch(`${urlBase}/api/alunos/1/relatorio.pdf`);
    assert.equal(resposta.status, 400);
  });

  it("recusa com 403 professor que não acompanha o aluno", async () => {
    const resposta = await fetch(
      `${urlBase}/api/alunos/1/relatorio.pdf?professorId=2`,
    );
    assert.equal(resposta.status, 403);
  });

  it("recusa com 404 aluno inexistente", async () => {
    const resposta = await fetch(
      `${urlBase}/api/alunos/99/relatorio?professorId=1`,
    );
    assert.equal(resposta.status, 404);
    assert.ok(
      ((await resposta.json()) as { mensagem: string }).mensagem.length > 0,
    );
  });
});
