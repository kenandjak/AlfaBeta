import { Routes, Route } from "react-router-dom";
import Capa from "./Capa";
import SelecaoPerfil from "./SelecaoPerfil";
import Inicio from "./Inicio";
import NivelAluno from "./NivelAluno";
import RelatorioAluno from "./RelatorioAluno";
import AtividadesAluno from "./AtividadesAluno";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Capa />} />
      <Route path="/perfil" element={<SelecaoPerfil />} />

      <Route path="/professor" element={<Inicio perfil="professor" />} />
      <Route path="/professor/niveis" element={<NivelAluno />} />
      <Route path="/professor/relatorio" element={<RelatorioAluno />} />

      <Route path="/aluno" element={<Inicio perfil="aluno" />} />
      <Route path="/aluno/atividades" element={<AtividadesAluno />} />
    </Routes>
  );
}

export default App;
