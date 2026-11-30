import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ErroDeNegocio } from "../src/shared/errors/erro-de-negocio.js";
import { RelatoriosService } from "../src/modules/relatorios/relatorios.service.js";
import { AGORA, diasAtras, RepositorioRelatorioEmMemoria } from "./repositorio-relatorio-em-memoria.js";

function aluno(id: number, nome: string, professorId: number, nivelAtualId: number) {
  return { id, nome, professorId, professorNome: `Professor ${professorId}`, nivelAtualId };
}

describe("RelatoriosService.gerarRelatorioDoAluno", () => {
  let repositorio: RepositorioRelatorioEmMemoria;
  let service: RelatoriosService;

  beforeEach(() => {
    repositorio = new RepositorioRelatorioEmMemoria();
    service = new RelatoriosService(repositorio);
  });

  const gerar = (alunoId: number, professorId: number) =>
    service.gerarRelatorioDoAluno({ alunoId, professorId, agora: AGORA });

  it("cobre os últimos 3 meses", async () => {
    repositorio.adicionarAluno(aluno(1, "Ana", 1, 1), []);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.periodo.inicioTexto, "30/08/2026");
    assert.equal(relatorio.periodo.fimTexto, "30/11/2026");
  });

  it("mostra uma subida de nível dentro do período", async () => {
    repositorio.adicionarAluno(aluno(1, "Ana", 1, 2), [
      { nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: diasAtras(200) },
      { nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: diasAtras(3) },
    ]);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.nivelInicial.id, 1);
    assert.equal(relatorio.nivelAtual.id, 2);
    assert.equal(relatorio.variacao, 1);
    assert.equal(relatorio.mudancas.length, 1);
    assert.equal(relatorio.mudancas[0].tipo, "Avanço");
    assert.deepEqual(relatorio.pontos.map((p) => p.nivel.id), [1, 2, 2]);
    assert.match(relatorio.resumo, /avançou 1 nível: de Pré-silábico para Silábico/);
  });

  it("usa o último registro ANTES da janela como nível inicial e ignora mudanças antigas", async () => {
    repositorio.adicionarAluno(aluno(1, "Carla", 1, 3), [
      { nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: diasAtras(400) },
      { nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: diasAtras(300) },
      { nivelAnteriorId: 2, nivelNovoId: 3, alteradoEm: diasAtras(45) },
    ]);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.nivelInicial.id, 2);
    assert.equal(relatorio.mudancas.length, 1);
    assert.equal(relatorio.pontos[0].rotulo, "Início do período");
  });

  it("sem mudanças, mantém o nível e diz isso no resumo", async () => {
    repositorio.adicionarAluno(aluno(1, "Davi", 1, 2), [
      { nivelAnteriorId: null, nivelNovoId: 2, alteradoEm: diasAtras(300) },
    ]);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.mudancas.length, 0);
    assert.equal(relatorio.variacao, 0);
    assert.match(relatorio.resumo, /permaneceu no nível Silábico/);
    assert.equal(relatorio.pontos.length, 2);
  });

  it("aluno novo: o primeiro registro é o ponto de partida, não uma mudança", async () => {
    repositorio.adicionarAluno(aluno(1, "Eduarda", 1, 1), [
      { nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: diasAtras(2) },
    ]);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.mudancas.length, 0);
    assert.equal(relatorio.pontos[0].rotulo, "Primeiro registro");
  });

  it("aluno sem nenhum histórico usa o nível atual", async () => {
    repositorio.adicionarAluno(aluno(1, "Novo", 1, 3), []);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.nivelInicial.id, 3);
    assert.equal(relatorio.nivelAtual.id, 3);
  });

  it("descreve um retrocesso sem usar cor", async () => {
    repositorio.adicionarAluno(aluno(1, "Bia", 1, 1), [
      { nivelAnteriorId: null, nivelNovoId: 2, alteradoEm: diasAtras(200) },
      { nivelAnteriorId: 2, nivelNovoId: 1, alteradoEm: diasAtras(10) },
    ]);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.mudancas[0].tipo, "Retrocesso");
    assert.match(relatorio.resumo, /voltou 1 nível/);
  });

  it("traz alternativa textual com os níveis e as datas do gráfico", async () => {
    repositorio.adicionarAluno(aluno(1, "Ana", 1, 2), [
      { nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: diasAtras(200) },
      { nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: diasAtras(3) },
    ]);
    const { alternativaTextual } = await gerar(1, 1);
    assert.match(alternativaTextual, /1 Pré-silábico, 2 Silábico, 3 Silábico-alfabético, 4 Alfabético/);
    assert.match(alternativaTextual, /27\/11\/2026: Silábico \(Mudou\)/);
  });

  it("não mistura dados de outros alunos", async () => {
    repositorio.adicionarAluno(aluno(1, "Ana", 1, 2), [
      { nivelAnteriorId: null, nivelNovoId: 1, alteradoEm: diasAtras(200) },
      { nivelAnteriorId: 1, nivelNovoId: 2, alteradoEm: diasAtras(3) },
    ]);
    repositorio.adicionarAluno(aluno(2, "Bruno", 1, 4), [
      { nivelAnteriorId: null, nivelNovoId: 4, alteradoEm: diasAtras(100) },
    ]);
    const relatorio = await gerar(1, 1);
    assert.equal(relatorio.aluno.nome, "Ana");
    assert.ok(!JSON.stringify(relatorio).includes("Bruno"));
    assert.ok(relatorio.pontos.every((p) => p.nivel.id <= 2));
  });

  it("recusa com 404 aluno inexistente", async () => {
    await assert.rejects(gerar(99, 1), (erro: ErroDeNegocio) => erro.statusHttp === 404);
  });

  it("recusa com 403 professor que não acompanha o aluno", async () => {
    repositorio.adicionarAluno(aluno(1, "Ana", 1, 2), []);
    await assert.rejects(gerar(1, 2), (erro: ErroDeNegocio) => erro.statusHttp === 403);
  });
});
