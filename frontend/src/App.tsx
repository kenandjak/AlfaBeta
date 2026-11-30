import { Routes, Route } from 'react-router-dom'
import Capa from './Capa'
import Inicio from './Inicio'
import NivelAluno from './NivelAluno'
import RelatorioAluno from './RelatorioAluno'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Capa/>} />
      <Route path="/inicio" element={<Inicio/>} />
      <Route path="/professor/niveis" element={<NivelAluno/>} />
      <Route path="/professor/relatorio" element={<RelatorioAluno/>} />
    </Routes>
  )
}

export default App
