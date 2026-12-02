import { Link } from "react-router-dom";
import logo from "./assets/logo.png";
import "./App.css";

function Capa() {
  return (
    <div className="splash">
      <img src={logo} className="logo" alt="Kids Sabiá" />

      <p className="slogan">Seu ritmo, seu voo</p>

      <Link to="/perfil" className="botao-entrar">
        Entrar
      </Link>
    </div>
  );
}

export default Capa;
