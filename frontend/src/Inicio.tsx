import { Link } from "react-router-dom";
import logo from "./assets/logo.png";
import "./Inicio.css";

type Perfil = "professor" | "aluno";

const paineis = {
  professor: {
    titulo: "Painel do Professor",
    opcoes: [
      {
        para: "/professor/niveis",
        titulo: "Nível de alfabetização",
        descricao: "Registre ou atualize o nível de alfabetização de cada aluno.",
        cor: "verde",
      },
      {
        para: "/professor/relatorio",
        titulo: "Relatório de progresso",
        descricao: "Veja a evolução do aluno nos últimos 3 meses e baixe em PDF.",
        cor: "laranja",
      },
    ],
  },
  aluno: {
    titulo: "Painel do Aluno",
    opcoes: [
      {
        para: "/aluno/atividades",
        titulo: "Minhas atividades",
        descricao:
          "Atividades de 3 a 7 minutos, de acordo com o seu nível de alfabetização.",
        cor: "laranja",
      },
    ],
  },
} as const;

function Inicio({ perfil }: { perfil: Perfil }) {
  const painel = paineis[perfil];

  return (
    <div className="inicio">
      <main className="inicio__painel">
        <Link to="/perfil" className="inicio__trocar">
          ← Trocar de perfil
        </Link>

        <header className="inicio__topo">
          <img src={logo} className="inicio__logo" alt="Kids Sabiá" />
          <h1>{painel.titulo}</h1>
        </header>

        <hr className="inicio__linha" />

        <section aria-labelledby="inicio-opcoes">
          <h2 id="inicio-opcoes">Selecione uma opção:</h2>

          <ul className="inicio__opcoes">
            {painel.opcoes.map((opcao) => (
              <li key={opcao.para}>
                <Link
                  to={opcao.para}
                  className={`inicio__cartao inicio__cartao--${opcao.cor}`}
                >
                  <span className="inicio__titulo">{opcao.titulo}</span>
                  <span className="inicio__descricao">{opcao.descricao}</span>
                  <span className="inicio__acessar" aria-hidden="true">
                    Acessar
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <hr className="inicio__linha" />
      </main>
    </div>
  );
}

export default Inicio;
