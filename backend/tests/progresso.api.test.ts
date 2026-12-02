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

describe("API de progresso do aluno", () => {
  const repositorio = new RepositorioProgressoEmMemoria();
  let servidor: Server;
  let urlBase: string;

  before(async () => {
    const agora = Date.now();
    const dias = (n: number) => new Date(agora - n * 86_400_000).toISOString();
    repositorio.adicionarAluno(
      { id: 1, nome: "Ana Beatriz", professorId: 1 },
      [],
      [{ nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: dias(2) }],
    );
    servidor = criarApp(
      new AlunosService(new RepositorioEmMemoria()),
      new RelatoriosService(new RepositorioRelatorioEmMemoria()),
      new ProgressoService(repositorio),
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

  it("devolve o progresso em JSON", async () => {
    const resposta = await fetch(
      `${urlBase}/api/alunos/1/progresso?professorId=1`,
    );
    assert.equal(resposta.status, 200);
    const corpo = (await resposta.json()) as {
      houveProgresso: boolean;
      motivos: string[];
      limiarGanhoPontos: number;
    };
    assert.equal(corpo.houveProgresso, true);
    assert.deepEqual(corpo.motivos, ["subiu_de_nivel"]);
    assert.equal(corpo.limiarGanhoPontos, 15);
  });

  it("recusa com 400 quando falta o professor", async () => {
    assert.equal(
      (await fetch(`${urlBase}/api/alunos/1/progresso`)).status,
      400,
    );
  });

  it("recusa com 403 professor que não acompanha o aluno", async () => {
    assert.equal(
      (await fetch(`${urlBase}/api/alunos/1/progresso?professorId=2`)).status,
      403,
    );
  });

  it("recusa com 404 aluno inexistente", async () => {
    const resposta = await fetch(
      `${urlBase}/api/alunos/99/progresso?professorId=1`,
    );
    assert.equal(resposta.status, 404);
    assert.ok(
      ((await resposta.json()) as { mensagem: string }).mensagem.length > 0,
    );
  });
});
