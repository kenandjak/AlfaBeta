import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  buscarAlunosDoProfessor,
  buscarAtividade,
  buscarAtividades,
  buscarProximaAtividade,
  buscarProfessores,
  enviarRespostas,
  type Aluno,
  type Atividade,
  type AtividadeComQuestoes,
  type Professor,
  type ProximaAtividade,
  type RespostaDaQuestao,
  type ResultadoDaSessao,
} from "./api/alfabetizacaoApi";
import logo from "./assets/logo.png";
import "./RelatorioAluno.css";
import "./AtividadesAluno.css";

const NOMES_DIFICULDADE = ["", "Fácil", "Médio", "Difícil"];

function textoDoErro(erro: unknown) {
  return erro instanceof Error
    ? erro.message
    : "Algo deu errado. Tente novamente.";
}

function AtividadesAluno() {
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [professorId, setProfessorId] = useState("");
  const [alunoId, setAlunoId] = useState("");
  const [atividades, setAtividades] = useState<Atividade[] | null>(null);
  const [atividade, setAtividade] = useState<AtividadeComQuestoes | null>(null);
  const [sugestao, setSugestao] = useState<ProximaAtividade | null>(null);
  const [avisoDeAjuste, setAvisoDeAjuste] = useState<string | null>(null);
  const [indice, setIndice] = useState(0);
  const [respostas, setRespostas] = useState<RespostaDaQuestao[]>([]);
  const [resultado, setResultado] = useState<ResultadoDaSessao | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    buscarProfessores()
      .then(setProfessores)
      .catch((e) => setErro(textoDoErro(e)));
  }, []);

  // A sugestão (US05) é opcional: se faltar atividade na dificuldade calculada (404),
  // a lista continua funcionando normalmente.
  async function carregarSugestao(idDoAluno: number, idDoProfessor: number) {
    try {
      setSugestao(await buscarProximaAtividade(idDoAluno, idDoProfessor));
    } catch {
      setSugestao(null);
    }
  }

  function limparAtividade() {
    setAtividade(null);
    setResultado(null);
    setRespostas([]);
    setIndice(0);
    setAvisoDeAjuste(null);
  }

  // Volta para a lista do MESMO aluno e atualiza a sugestão com o resultado que acabou de sair.
  function voltarParaEscolha() {
    limparAtividade();
    if (alunoId && professorId)
      void carregarSugestao(Number(alunoId), Number(professorId));
  }

  async function escolherProfessor(novoId: string) {
    setProfessorId(novoId);
    setAlunoId("");
    setAlunos([]);
    setAtividades(null);
    setSugestao(null);
    limparAtividade();
    setErro(null);
    if (!novoId) return;
    try {
      setAlunos(await buscarAlunosDoProfessor(Number(novoId)));
    } catch (e) {
      setErro(textoDoErro(e));
    }
  }

  async function verAtividades() {
    const escolhido = alunos.find((a) => a.id === Number(alunoId));
    if (!escolhido) {
      setErro("Escolha um aluno para ver as atividades.");
      return;
    }
    setErro(null);
    setOcupado(true);
    try {
      setAtividades(await buscarAtividades(escolhido.nivelAtual.id));
      await carregarSugestao(escolhido.id, Number(professorId));
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setOcupado(false);
    }
  }

  async function comecar(atividadeId: number, aviso: string | null = null) {
    setErro(null);
    setOcupado(true);
    try {
      setAtividade(await buscarAtividade(atividadeId));
      setAvisoDeAjuste(aviso);
      setIndice(0);
      setRespostas([]);
      setResultado(null);
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setOcupado(false);
    }
  }

  async function enviar(todas: RespostaDaQuestao[]) {
    if (!atividade) return;
    setOcupado(true);
    setErro(null);
    try {
      setResultado(
        await enviarRespostas(
          Number(alunoId),
          Number(professorId),
          atividade.id,
          todas,
        ),
      );
    } catch (e) {
      // As respostas ficam guardadas: a criança não perde o que fez e pode tentar enviar de novo.
      setErro(`Não foi possível enviar as respostas. ${textoDoErro(e)}`);
    } finally {
      setOcupado(false);
    }
  }

  // Pede ao servidor a próxima atividade (já com a dificuldade ajustada) e começa.
  async function comecarSugerida(atual: ProximaAtividade | null = null) {
    setErro(null);
    setOcupado(true);
    try {
      const proxima =
        atual ??
        (await buscarProximaAtividade(Number(alunoId), Number(professorId)));
      await comecar(proxima.atividade.id, proxima.mensagem);
    } catch (e) {
      setErro(textoDoErro(e));
      setOcupado(false);
    }
  }

  function responder(opcaoEscolhida: number) {
    if (!atividade) return;
    const novas = [
      ...respostas,
      { questaoId: atividade.questoes[indice].id, opcaoEscolhida },
    ];
    setRespostas(novas);
    if (indice + 1 < atividade.questoes.length) {
      setIndice(indice + 1);
    } else {
      void enviar(novas);
    }
  }

  const aluno = alunos.find((a) => a.id === Number(alunoId));
  const questao = atividade && !resultado ? atividade.questoes[indice] : null;
  const aguardandoEnvio =
    atividade && !resultado && respostas.length === atividade.questoes.length;

  return (
    <main className="relatorio">
      <header className="relatorio__topo">
        <Link to="/aluno" className="relatorio__voltar" aria-label="Voltar">
          ←
        </Link>
        <img src={logo} className="relatorio__logo" alt="Kids Sabiá" />
      </header>

      <div className="relatorio__painel">
        <h1>Atividades do aluno</h1>

        {!atividade && (
          <>
            <p className="relatorio__intro">
              Escolha o aluno para ver as atividades do nível dele.
            </p>
            <div className="relatorio__campo">
              <label htmlFor="professor">Professor(a)</label>
              <select
                id="professor"
                value={professorId}
                onChange={(e) => escolherProfessor(e.target.value)}
              >
                <option value="">Selecione</option>
                {professores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="relatorio__campo">
              <label htmlFor="aluno">Aluno(a)</label>
              <select
                id="aluno"
                value={alunoId}
                disabled={!professorId}
                onChange={(e) => {
                  setAlunoId(e.target.value);
                  setAtividades(null);
                  setSugestao(null);
                }}
              >
                <option value="">Selecione</option>
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="relatorio__botao"
              onClick={verAtividades}
              disabled={ocupado}
            >
              {ocupado ? "Carregando…" : "Ver atividades"}
            </button>
          </>
        )}

        {questao && atividade && !aguardandoEnvio && (
          <section className="atividade" aria-labelledby="atividade-titulo">
            <h2 id="atividade-titulo">{atividade.titulo}</h2>
            {avisoDeAjuste && (
              <p className="atividade__ajuste">{avisoDeAjuste}</p>
            )}
            <p className="atividade__progresso" role="status">
              Questão {indice + 1} de {atividade.questoes.length}
            </p>
            <p className="atividade__enunciado">{questao.enunciado}</p>
            <ul className="atividade__opcoes">
              {questao.opcoes.map((texto, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className="atividade__opcao"
                    onClick={() => responder(i + 1)}
                    disabled={ocupado}
                  >
                    {texto}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {aguardandoEnvio && (
          <section className="atividade" aria-live="polite">
            <p>
              {ocupado
                ? "Enviando as respostas…"
                : "As respostas ainda não foram enviadas."}
            </p>
            {!ocupado && (
              <button
                type="button"
                className="relatorio__botao"
                onClick={() => enviar(respostas)}
              >
                Tentar enviar de novo
              </button>
            )}
          </section>
        )}

        {resultado && atividade && (
          <section className="atividade" aria-labelledby="resultado-titulo">
            <h2 id="resultado-titulo">
              {aluno?.nome ? `${aluno.nome}, ` : ""}atividade concluída!
            </h2>
            <p
              className="atividade__estrelas"
              aria-label={`${resultado.estrelas} de 3 estrelas`}
            >
              {"★".repeat(resultado.estrelas)}
              <span aria-hidden="true">
                {"☆".repeat(3 - resultado.estrelas)}
              </span>
            </p>
            <p>
              <strong>{resultado.estrelas} de 3 estrelas</strong> ·{" "}
              {resultado.acertos} de {resultado.totalQuestoes} acertos
            </p>
            <p>{resultado.mensagem}</p>
            <ol className="atividade__gabarito">
              {resultado.resultados.map((r) => {
                const q = atividade.questoes.find((x) => x.id === r.questaoId);
                return (
                  <li key={r.questaoId}>
                    <strong>{r.acertou ? "Acertou" : "Errou"}</strong> —{" "}
                    {q?.enunciado}
                    {!r.acertou && q && (
                      <>
                        {" "}
                        Resposta certa:{" "}
                        <strong>{q.opcoes[r.respostaCorreta - 1]}</strong>.
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
            <button
              type="button"
              className="relatorio__botao"
              onClick={() => comecarSugerida()}
              disabled={ocupado}
            >
              Próxima atividade
            </button>
            <button
              type="button"
              className="relatorio__botao"
              onClick={voltarParaEscolha}
              disabled={ocupado}
            >
              Escolher outra atividade
            </button>
          </section>
        )}
      </div>

      {erro && (
        <p className="relatorio__aviso relatorio__aviso--erro" role="alert">
          {erro}
        </p>
      )}

      {!atividade && atividades && (
        <section
          className="relatorio__resultado"
          aria-labelledby="lista-titulo"
        >
          <h2 id="lista-titulo">
            Atividades do nível {aluno?.nivelAtual.nome}
          </h2>
          {sugestao && (
            <div className="atividade__sugestao">
              <p className="atividade__sugestao-titulo">
                Sugerida para você: {sugestao.atividade.titulo}
              </p>
              <p>{sugestao.mensagem}</p>
              <button
                type="button"
                className="relatorio__botao"
                onClick={() => comecarSugerida(sugestao)}
                disabled={ocupado}
              >
                Começar a atividade sugerida
              </button>
            </div>
          )}
          {atividades.length === 0 ? (
            <p>Ainda não há atividades para este nível.</p>
          ) : (
            <ul className="atividade__lista">
              {atividades.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="atividade__cartao"
                    onClick={() => comecar(a.id)}
                    disabled={ocupado}
                  >
                    <span className="atividade__cartao-titulo">
                      {a.titulo}
                      {sugestao?.atividade.id === a.id && (
                        <span className="atividade__selo"> ★ Sugerida</span>
                      )}
                    </span>
                    <span>
                      {NOMES_DIFICULDADE[a.dificuldade]} · cerca de{" "}
                      {a.duracaoMinutos} min
                    </span>
                    {a.descricao && <span>{a.descricao}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}

export default AtividadesAluno;
