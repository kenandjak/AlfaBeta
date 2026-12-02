import { Link } from "react-router-dom";
import logo from "./assets/logo.png";
import imagemProfessor from "./assets/professora.png";
import imagemAluno from "./assets/aluno.png";
import "./SelecaoPerfil.css";

// Opções de acesso disponíveis
const perfis = [
  {
    para: "/professor",
    titulo: "Sou Professor",
    descricao:
      "Acesse sua área para gerenciar atividades, acompanhar seus alunos e visualizar o progresso da aprendizagem.",
    acesso: "Entrar como Professor",
    cor: "verde",
    imagem: imagemProfessor,
    alt: "Ilustração de uma professora",
  },
  {
    para: "/aluno",
    titulo: "Sou Aluno",
    descricao:
      "Entre para realizar suas atividades, aprender coisas novas e acompanhar sua evolução.",
    acesso: "Entrar como Aluno",
    cor: "laranja",
    imagem: imagemAluno,
    alt: "Ilustração de um menino estudante",
  },
];

function SelecaoPerfil() {
  return (
    <div className="perfil">
      <main className="perfil__painel">

        {/* Cabeçalho da página */}
        <header className="perfil__topo">
          <img
            src={logo}
            className="perfil__logo"
            alt="Kids Sabiá"
          />

          <h1>Olá! Como deseja acessar o KidsSábia?</h1>
        </header>

        {/* Opções de acesso */}
        <ul className="perfil__opcoes">

          {perfis.map((perfil) => (
            <li key={perfil.para}>

              <Link
                to={perfil.para}
                className={`perfil__cartao perfil__cartao--${perfil.cor}`}
              >

                {/* Imagem do perfil */}
                <img
                  src={perfil.imagem}
                  className="perfil__imagem"
                  alt={perfil.alt}
                />

                <span className="perfil__titulo">
                  {perfil.titulo}
                </span>

                <span className="perfil__descricao">
                  {perfil.descricao}
                </span>

                <span className="perfil__acessar">
                  {perfil.acesso}
                </span>

              </Link>

            </li>
          ))}

        </ul>
      </main>
    </div>
  );
}

export default SelecaoPerfil;
