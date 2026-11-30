import { Routes, Route } from 'react-router-dom'
import Capa from './Capa'
import Inicio from './Inicio'
import NivelAluno from './NivelAluno'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Capa/>} />
      <Route path="/inicio" element={<Inicio/>} />
      <Route path="/professor/niveis" element={<NivelAluno/>} />
    </Routes>
  )
}

export default App
