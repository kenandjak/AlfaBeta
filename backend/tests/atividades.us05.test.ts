import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { AtividadesService, calcularNovaDificuldade } from "../src/modules/atividades/atividades.service.js";
import { ErroDeNegocio } from "../src/shared/errors/erro-de-negocio.js";
import { atividadeExemplo, RepositorioAtividadesEmMemoria } from "./repositorio-atividades-em-memoria.js";

const status = (codigo: number) => (e: unknown) => e instanceof ErroDeNegocio && e.statusHttp === codigo;

describe("calcularNovaDificuldade (regra pura da US05)", () => {
  it("sem sessão começa em 1", () => {
    assert.deepEqual(calcularNovaDificuldade(null, null), { dificuldade: 1, motivo: "sem_historico" });
  });

  it("80% ou mais sobe 1", () => {
    assert.deepEqual(calcularNovaDificuldade(80, 1), { dificuldade: 2, motivo: "acerto_alto" });
    assert.deepEqual(calcularNovaDificuldade(100, 2), { dificuldade: 3, motivo: "acerto_alto" });
  });

  it("de 50% a 79,99% mantém", () => {
    assert.equal(calcularNovaDificuldade(79.99, 2).dificuldade, 2);
    assert.equal(calcularNovaDificuldade(50, 2).dificuldade, 2);
    assert.equal(calcularNovaDificuldade(50, 2).motivo, "acerto_medio");
  });

  it("abaixo de 50% desce 1", () => {
    assert.deepEqual(calcularNovaDificuldade(49.99, 3), { dificuldade: 2, motivo: "acerto_baixo" });
    assert.equal(calcularNovaDificuldade(0, 2).dificuldade, 1);
  });

  it("nunca sai do intervalo de 1 a 3", () => {
    assert.equal(calcularNovaDificuldade(100, 3).dificuldade, 3);
    assert.equal(calcularNovaDificuldade(0, 1).dificuldade, 1);
  });
});

describe("AtividadesService.sugerirProximaAtividade", () => {
  let repositorio: RepositorioAtividadesEmMemoria;
  let service: AtividadesService;
  const pedido = (alunoId = 1, professorId = 1) => ({ alunoId, professorId });

  beforeEach(() => {
    repositorio = new RepositorioAtividadesEmMemoria();
    // nível 1: ids 1 (dif 1), 2 (dif 2), 3 (dif 3), 4 (dif 1, outra); nível 2: id 5 (dif 1)
    repositorio.adicionarAtividade(atividadeExemplo(1, 1, 1));
    repositorio.adicionarAtividade(atividadeExemplo(2, 1, 2));
    repositorio.adicionarAtividade(atividadeExemplo(3, 1, 3));
    repositorio.adicionarAtividade(atividadeExemplo(4, 1, 1));
    repositorio.adicionarAtividade(atividadeExemplo(5, 2, 1));
    repositorio.adicionarAluno({ id: 1, professorId: 1, nivelAtualId: 1 });
    service = new AtividadesService(repositorio);
  });

  it("404 para aluno inexistente e 403 para outro professor", async () => {
    await assert.rejects(service.sugerirProximaAtividade(pedido(99)), status(404));
    await assert.rejects(service.sugerirProximaAtividade(pedido(1, 2)), status(403));
  });

  it("aluno sem sessões recebe a de dificuldade 1 do nível atual", async () => {
    const r = await service.sugerirProximaAtividade(pedido());
    assert.equal(r.atividade.id, 1);
    assert.equal(r.dificuldadeCalculada, 1);
    assert.equal(r.dificuldadeAnterior, null);
    assert.equal(r.motivo, "sem_historico");
  });

  it("acerto alto na última sessão sobe a dificuldade", async () => {
    repositorio.adicionarSessao(1, 1, 3, 3, "2026-11-01T10:00:00.000Z");
    const r = await service.sugerirProximaAtividade(pedido());
    assert.equal(r.atividade.id, 2);
    assert.equal(r.dificuldadeCalculada, 2);
    assert.equal(r.ultimoPercentualAcerto, 100);
    assert.match(r.mensagem, /mais difícil/);
  });

  it("acerto médio mantém; acerto baixo desce", async () => {
    repositorio.adicionarSessao(1, 2, 2, 3, "2026-11-01T10:00:00.000Z"); // 66,67% na dif 2
    assert.equal((await service.sugerirProximaAtividade(pedido())).dificuldadeCalculada, 2);
    repositorio.adicionarSessao(1, 2, 1, 3, "2026-11-02T10:00:00.000Z"); // 33,33% na dif 2
    const r = await service.sugerirProximaAtividade(pedido());
    assert.equal(r.dificuldadeCalculada, 1);
    assert.equal(r.motivo, "acerto_baixo");
  });

  it("usa a ÚLTIMA sessão, não a média nem a melhor", async () => {
    repositorio.adicionarSessao(1, 1, 3, 3, "2026-11-01T10:00:00.000Z"); // 100%
    repositorio.adicionarSessao(1, 1, 0, 3, "2026-11-02T10:00:00.000Z"); // 0% (mais recente)
    assert.equal((await service.sugerirProximaAtividade(pedido())).motivo, "acerto_baixo");
  });

  it("no limite: 100% na dificuldade 3 continua em 3, com mensagem própria", async () => {
    repositorio.adicionarSessao(1, 3, 3, 3, "2026-11-01T10:00:00.000Z");
    const r = await service.sugerirProximaAtividade(pedido());
    assert.equal(r.dificuldadeCalculada, 3);
    assert.match(r.mensagem, /mais alta/);
  });

  it("ignora sessões de outro nível: quem mudou de nível recomeça em 1", async () => {
    repositorio.adicionarSessao(1, 3, 3, 3, "2026-11-01T10:00:00.000Z"); // 100% na dif 3 do nível 1
    repositorio.adicionarAluno({ id: 1, professorId: 1, nivelAtualId: 2 }); // agora no nível 2
    const r = await service.sugerirProximaAtividade(pedido());
    assert.equal(r.atividade.id, 5);
    assert.equal(r.motivo, "sem_historico");
  });

  it("entre atividades da mesma dificuldade, prefere a que o aluno nunca fez", async () => {
    repositorio.adicionarSessao(1, 1, 2, 3, "2026-11-01T10:00:00.000Z"); // fez a 1 (66,67% -> mantém dif 1)
    assert.equal((await service.sugerirProximaAtividade(pedido())).atividade.id, 4);
  });

  it("se já fez todas, repete a feita há mais tempo", async () => {
    repositorio.adicionarSessao(1, 4, 2, 3, "2026-11-01T10:00:00.000Z");
    repositorio.adicionarSessao(1, 1, 2, 3, "2026-11-02T10:00:00.000Z"); // última: 66,67% na dif 1
    assert.equal((await service.sugerirProximaAtividade(pedido())).atividade.id, 4);
  });

  it("404 com mensagem clara quando não há atividade na dificuldade calculada", async () => {
    repositorio.adicionarSessao(1, 3, 3, 3, "2026-11-01T10:00:00.000Z");
    const semDificuldade3 = new RepositorioAtividadesEmMemoria();
    semDificuldade3.adicionarAtividade(atividadeExemplo(1, 1, 1));
    semDificuldade3.adicionarAluno({ id: 1, professorId: 1, nivelAtualId: 1 });
    semDificuldade3.adicionarSessao(1, 1, 3, 3, "2026-11-01T10:00:00.000Z"); // sobe para 2, que não existe
    await assert.rejects(
      new AtividadesService(semDificuldade3).sugerirProximaAtividade(pedido()),
      (e: unknown) => e instanceof ErroDeNegocio && e.statusHttp === 404 && /dificuldade/.test(e.message),
    );
  });

  it("depois de registrar uma sessão, a sugestão já reflete o resultado", async () => {
    await service.registrarSessao({
      alunoId: 1,
      professorId: 1,
      atividadeId: 1,
      respostas: [
        { questaoId: 11, opcaoEscolhida: 1 },
        { questaoId: 12, opcaoEscolhida: 2 },
        { questaoId: 13, opcaoEscolhida: 3 },
      ],
    });
    assert.equal((await service.sugerirProximaAtividade(pedido())).dificuldadeCalculada, 2);
  });
});
