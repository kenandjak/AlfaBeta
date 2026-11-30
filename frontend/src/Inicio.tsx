import { Link } from 'react-router-dom'

function Inicio() {
  return (
    <>
      <p>Tela inicial</p>
      <Link to="/professor/niveis">Área do professor: nível de alfabetização</Link>
      <br />
      <Link to="/professor/relatorio">Área do professor: relatório de progresso</Link>
    </>
  )
}

export default Inicio
