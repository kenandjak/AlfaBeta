import { Routes, Route } from 'react-router-dom'
import Capa from './Capa'
import Inicio from './Inicio'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Capa/>} />
      <Route path="/inicio" element={<Inicio/>} />
    </Routes>
  )
}

export default App