import { Routes, Route, Navigate } from "react-router-dom";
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

      {/* Rota antiga: o painel do professor agora fica em /professor. */}
      <Route path="/inicio" element={<Navigate to="/professor" replace />} />
    </Routes>
  );
}

export default App;
