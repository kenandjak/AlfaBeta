import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  baixarRelatorioPdf,
  buscarAlunosDoProfessor,
  buscarProfessores,
  buscarProgresso,
  buscarRelatorio,
  type Aluno,
  type Professor,
  type ProgressoDoAluno,
  type RelatorioProgresso,
} from "./api/alfabetizacaoApi";
import logo from "./assets/logo.png";
import GraficoDeEvolucao from "./GraficoDeEvolucao";
import "./RelatorioAluno.css";

interface Aviso {
  tipo: "sucesso" | "erro" | "andamento";
  texto: string;
}

function textoDoErro(erro: unknown) {
  return erro instanceof Error
    ? erro.message
    : "Algo deu errado. Tente novamente.";
}

function descreverVariacao(variacao: number) {
  if (variacao === 0) return "Manteve o nível";
  const quantidade = Math.abs(variacao);
  const palavra = quantidade === 1 ? "nível" : "níveis";
  return variacao > 0
    ? `Avançou ${quantidade} ${palavra}`
    : `Voltou ${quantidade} ${palavra}`;
}

function RelatorioAluno() {
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [professorId, setProfessorId] = useState("");
  const [alunoId, setAlunoId] = useState("");
  const [relatorio, setRelatorio] = useState<RelatorioProgresso | null>(null);
  const [progresso, setProgresso] = useState<ProgressoDoAluno | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [gerando, setGerando] = useState(false);
  const [baixando, setBaixando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  useEffect(() => {
    buscarProfessores()
      .then(setProfessores)
      .catch((erro) => setAviso({ tipo: "erro", texto: textoDoErro(erro) }))
      .finally(() => setCarregando(false));
  }, []);

  function limparRelatorio() {
    setRelatorio(null);
    setProgresso(null);
    setAviso(null);
  }

  async function escolherProfessor(novoProfessorId: string) {
    setProfessorId(novoProfessorId);
    setAlunoId("");
    setAlunos([]);
    limparRelatorio();
    if (!novoProfessorId) return;
    try {
      setAlunos(await buscarAlunosDoProfessor(Number(novoProfessorId)));
    } catch (erro) {
      setAviso({ tipo: "erro", texto: textoDoErro(erro) });
    }
  }

  async function gerarRelatorio(evento: FormEvent) {
    evento.preventDefault();
    if (!alunoId) {
      setAviso({
        tipo: "erro",
        texto: "Escolha um aluno para gerar o relatório.",
      });
      return;
    }
    setGerando(true);
    setRelatorio(null);
    setProgresso(null);
    setAviso({
      tipo: "andamento",
      texto: "Gerando o relatório… isso leva poucos segundos.",
    });
    try {
      // O progresso é um complemento: se ele falhar, o relatório continua aparecendo.
      const [resultado, resultadoProgresso] = await Promise.all([
        buscarRelatorio(Number(alunoId), Number(professorId)),
        buscarProgresso(Number(alunoId), Number(professorId)).catch(() => null),
      ]);
      setRelatorio(resultado);
      setProgresso(resultadoProgresso);
      setAviso({
        tipo: "sucesso",
        texto: `Relatório de ${resultado.aluno.nome} pronto.`,
      });
    } catch (erro) {
      setAviso({
        tipo: "erro",
        texto: `Não foi possível gerar o relatório. ${textoDoErro(erro)}`,
      });
    } finally {
      setGerando(false);
    }
  }

  async function baixarPdf() {
    if (!relatorio) return;
    setBaixando(true);
    setAviso({ tipo: "andamento", texto: "Preparando o PDF…" });
    try {
      const { arquivo, nome } = await baixarRelatorioPdf(
        relatorio.aluno.id,
        Number(professorId),
      );
      const endereco = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = endereco;
      link.download = nome;
      link.click();
      URL.revokeObjectURL(endereco);
      setAviso({
        tipo: "sucesso",
        texto: `PDF pronto. O arquivo ${nome} foi baixado.`,
      });
    } catch (erro) {
      setAviso({
        tipo: "erro",
        texto: `Não foi possível baixar o PDF. ${textoDoErro(erro)}`,
      });
    } finally {
      setBaixando(false);
    }
  }

  return (
    <main className="relatorio">
      <header className="relatorio__topo">
        <Link to="/professor" className="relatorio__voltar" aria-label="Voltar">
          ←
        </Link>
        <img src={logo} className="relatorio__logo" alt="Kids Sabiá" />
      </header>

      <div className="relatorio__painel">
        <h1>Relatório de progresso</h1>
        <p className="relatorio__intro">
          Veja a evolução do aluno nos últimos 3 meses e baixe em PDF.
        </p>

        {carregando && (
          <p role="status">
            Carregando… o primeiro acesso pode demorar um pouco.
          </p>
        )}

        <form onSubmit={gerarRelatorio} noValidate>
          <div className="relatorio__campo">
            <label htmlFor="professor">Professor(a)</label>
            <select
              id="professor"
              value={professorId}
              onChange={(e) => escolherProfessor(e.target.value)}
            >
              <option value="">Selecione</option>
              {professores.map((professor) => (
                <option key={professor.id} value={professor.id}>
                  {professor.nome}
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
                limparRelatorio();
              }}
            >
              <option value="">Selecione</option>
              {alunos.map((aluno) => (
                <option key={aluno.id} value={aluno.id}>
                  {aluno.nome}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="relatorio__botao"
            disabled={gerando || baixando}
          >
            {gerando ? "Gerando…" : "Gerar relatório"}
          </button>
        </form>
      </div>

      {aviso && (
        <p
          className={`relatorio__aviso relatorio__aviso--${aviso.tipo}`}
          role={aviso.tipo === "erro" ? "alert" : "status"}
        >
          {aviso.texto}
        </p>
      )}

      {relatorio && (
        <section
          className="relatorio__resultado"
          aria-labelledby="relatorio-titulo"
        >
          <h2 id="relatorio-titulo">{relatorio.aluno.nome}</h2>
          <p>
            Período: {relatorio.periodo.inicioTexto} a{" "}
            {relatorio.periodo.fimTexto}
          </p>

          <dl className="relatorio__indicadores">
            <div>
              <dt>Nível no início</dt>
              <dd>{relatorio.nivelInicial.nome}</dd>
            </div>
            <div>
              <dt>Nível atual</dt>
              <dd>{relatorio.nivelAtual.nome}</dd>
            </div>
            <div>
              <dt>Variação</dt>
              <dd>{descreverVariacao(relatorio.variacao)}</dd>
            </div>
          </dl>

          <p className="relatorio__resumo">{relatorio.resumo}</p>

          {progresso && (
            <section
              className={`relatorio__progresso relatorio__progresso--${progresso.houveProgresso ? "sim" : "nao"}`}
              aria-labelledby="progresso-titulo"
            >
              <h3 id="progresso-titulo">
                {progresso.houveProgresso
                  ? "✔ Houve progresso"
                  : "– Sem progresso"}{" "}
                nos últimos {progresso.janelaDias} dias
              </h3>
              <p>{progresso.resumo}</p>
              <p className="relatorio__progresso-regra">
                Critério: o aluno subiu de nível ou a taxa de acerto aumentou
                pelo menos {progresso.limiarGanhoPontos} pontos percentuais em
                relação aos {progresso.janelaDias} dias anteriores.
              </p>
            </section>
          )}

          <GraficoDeEvolucao relatorio={relatorio} />

          <h3>Mudanças de nível no período</h3>
          {relatorio.mudancas.length === 0 ? (
            <p>Nenhuma mudança de nível registrada neste período.</p>
          ) : (
            <div className="relatorio__tabela-rolagem">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">De</th>
                    <th scope="col">Para</th>
                    <th scope="col">Tipo</th>
                  </tr>
                </thead>
                <tbody>
                  {relatorio.mudancas.map((m, i) => (
                    <tr key={i}>
                      <td>{m.dataTexto}</td>
                      <td>{m.de.nome}</td>
                      <td>{m.para.nome}</td>
                      <td>
                        <strong>{m.tipo}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <details className="relatorio__alternativa">
            <summary>Descrição do gráfico em texto</summary>
            <p>{relatorio.alternativaTextual}</p>
          </details>

          <button
            type="button"
            className="relatorio__botao"
            onClick={baixarPdf}
            disabled={baixando || gerando}
          >
            {baixando ? "Preparando o PDF…" : "Baixar PDF"}
          </button>
        </section>
      )}
    </main>
  );
}

export default RelatorioAluno;
