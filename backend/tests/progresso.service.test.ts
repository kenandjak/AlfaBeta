import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ProgressoService } from "../src/modules/progresso/progresso.service.js";
import { ErroDeNegocio } from "../src/shared/errors/erro-de-negocio.js";
import { AGORA, diasAtras } from "./repositorio-relatorio-em-memoria.ts";
import { RepositorioProgressoEmMemoria } from "./repositorio-progresso-em-memoria.ts";

const ana = { id: 1, nome: "Ana", professorId: 1 };
const sessao = (dias: number, percentualAcerto: number) => ({
  realizadaEm: diasAtras(dias),
  percentualAcerto,
});

describe("ProgressoService.calcularProgresso", () => {
  let repositorio: RepositorioProgressoEmMemoria;
  let service: ProgressoService;

  beforeEach(() => {
    repositorio = new RepositorioProgressoEmMemoria();
    service = new ProgressoService(repositorio);
  });

  const calcular = (alunoId = 1, professorId = 1) =>
    service.calcularProgresso({ alunoId, professorId, agora: AGORA });

  it("responde 404 para aluno inexistente", async () => {
    await assert.rejects(
      calcular(99),
      (e: unknown) => e instanceof ErroDeNegocio && e.statusHttp === 404,
    );
  });

  it("responde 403 para professor que não acompanha o aluno", async () => {
    repositorio.adicionarAluno(ana);
    await assert.rejects(
      calcular(1, 2),
      (e: unknown) => e instanceof ErroDeNegocio && e.statusHttp === 403,
    );
  });

  it("sem sessões e sem mudança de nível: não há progresso e o motivo é explicado", async () => {
    repositorio.adicionarAluno(ana);
    const r = await calcular();
    assert.equal(r.houveProgresso, false);
    assert.deepEqual(r.motivos, []);
    assert.equal(r.taxaUltimos7Dias, null);
    assert.equal(r.ganhoPontos, null);
    assert.match(r.resumo, /não fez atividades nos últimos 7 dias/);
  });

  it("subir de nível nos últimos 7 dias é progresso, mesmo sem sessões", async () => {
    repositorio.adicionarAluno(
      ana,
      [],
      [{ nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: diasAtras(3) }],
    );
    const r = await calcular();
    assert.equal(r.houveProgresso, true);
    assert.equal(r.mudouDeNivel, true);
    assert.deepEqual(r.motivos, ["subiu_de_nivel"]);
    assert.match(r.resumo, /subiu de nível/);
  });

  it("subida de nível com mais de 7 dias não conta", async () => {
    repositorio.adicionarAluno(
      ana,
      [],
      [{ nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: diasAtras(8) }],
    );
    assert.equal((await calcular()).houveProgresso, false);
  });

  it("voltar de nível não é progresso", async () => {
    repositorio.adicionarAluno(
      ana,
      [],
      [{ nivelAnteriorId: 3, nivelNovoId: 2, alteradoEm: diasAtras(2) }],
    );
    const r = await calcular();
    assert.equal(r.mudouDeNivel, false);
    assert.equal(r.houveProgresso, false);
  });

  it("o primeiro registro do aluno (nível anterior nulo) não é uma subida", async () => {
    repositorio.adicionarAluno(
      ana,
      [],
      [{ nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: diasAtras(1) }],
    );
    assert.equal((await calcular()).houveProgresso, false);
  });

  it("ganho de acerto de 33 pontos (44,4% -> 77,8%) é progresso", async () => {
    repositorio.adicionarAluno(ana, [
      sessao(12, 33.33),
      sessao(10, 55.56),
      sessao(5, 66.67),
      sessao(2, 88.89),
    ]);
    const r = await calcular();
    assert.equal(r.taxa7DiasAnteriores, 44.45);
    assert.equal(r.taxaUltimos7Dias, 77.78);
    assert.equal(r.ganhoPontos, 33.33);
    assert.equal(r.houveProgresso, true);
    assert.deepEqual(r.motivos, ["ganho_de_acerto"]);
    assert.equal(r.mudouDeNivel, false);
  });

  it("ganho de exatamente 15 pontos conta como progresso", async () => {
    repositorio.adicionarAluno(ana, [sessao(10, 50), sessao(3, 65)]);
    const r = await calcular();
    assert.equal(r.ganhoPontos, 15);
    assert.equal(r.houveProgresso, true);
  });

  it("ganho de 14,99 pontos não conta", async () => {
    repositorio.adicionarAluno(ana, [sessao(10, 50), sessao(3, 64.99)]);
    const r = await calcular();
    assert.equal(r.ganhoPontos, 14.99);
    assert.equal(r.houveProgresso, false);
    assert.match(r.resumo, /14,99 pontos percentuais/);
  });

  it("queda de acerto não é progresso e mostra ganho negativo", async () => {
    repositorio.adicionarAluno(ana, [sessao(10, 50), sessao(3, 44.44)]);
    const r = await calcular();
    assert.equal(r.ganhoPontos, -5.56);
    assert.equal(r.houveProgresso, false);
  });

  it("sem sessões nos 7 dias anteriores não há comparação (ganho nulo)", async () => {
    repositorio.adicionarAluno(ana, [sessao(2, 100)]);
    const r = await calcular();
    assert.equal(r.ganhoPontos, null);
    assert.equal(r.houveProgresso, false);
    assert.match(r.resumo, /ainda não tem atividades nos 7 dias anteriores/);
  });

  it("sessões com mais de 14 dias ficam fora das duas janelas", async () => {
    repositorio.adicionarAluno(ana, [sessao(20, 0), sessao(3, 80)]);
    const r = await calcular();
    assert.equal(r.taxa7DiasAnteriores, null);
  });

  it("respeita a borda: exatamente 7 dias atrás pertence à janela ANTERIOR", async () => {
    repositorio.adicionarAluno(ana, [sessao(7, 40), sessao(6.99, 80)]);
    const r = await calcular();
    assert.equal(r.taxa7DiasAnteriores, 40);
    assert.equal(r.taxaUltimos7Dias, 80);
  });

  it("subida de nível e ganho de acerto juntos geram os dois motivos", async () => {
    repositorio.adicionarAluno(
      ana,
      [sessao(10, 40), sessao(2, 80)],
      [{ nivelAnteriorId: 2, nivelNovoId: 3, alteradoEm: diasAtras(1) }],
    );
    const r = await calcular();
    assert.deepEqual(r.motivos, ["subiu_de_nivel", "ganho_de_acerto"]);
    assert.match(
      r.resumo,
      /subiu de nível.* e aumentou a taxa de acerto em 40 pontos/,
    );
  });

  it("não mistura dados de outro aluno", async () => {
    repositorio.adicionarAluno(ana, [sessao(10, 40), sessao(2, 41)]);
    repositorio.adicionarAluno({ id: 2, nome: "Bruno", professorId: 1 }, [
      sessao(10, 10),
      sessao(2, 90),
    ]);
    assert.equal((await calcular(1)).houveProgresso, false);
    assert.equal((await calcular(2)).houveProgresso, true);
  });
});
