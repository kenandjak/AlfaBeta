import { Link } from 'react-router-dom'

function Inicio() {
  return (
    <>
      <p>Tela inicial</p>
      <Link to="/professor/niveis">Área do professor: nível de alfabetização</Link>
    </>
  )
}

export default Inicio
