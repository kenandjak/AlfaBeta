import { Link } from 'react-router-dom'
import logo from './assets/logo.png'
import './App.css'

function Capa() {
  return (
    <div className="splash">
      <Link to="/inicio" className="seta">→</Link>
      <img src={logo} className="logo" alt="Kids Sabiá" />
      <p className="slogan">Seu ritmo, seu voo</p>
    </div>
  )
}

export default Capa