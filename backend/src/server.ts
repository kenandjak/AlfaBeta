import { criarApp } from "./app.js";
import { AlunosRepositoryPostgres } from "./modules/alunos/alunos.repository.js";
import { AlunosService } from "./modules/alunos/alunos.service.js";
import { RelatoriosRepositoryPostgres } from "./modules/relatorios/relatorios.repository.js";
import { RelatoriosService } from "./modules/relatorios/relatorios.service.js";
import { ProgressoRepositoryPostgres } from "./modules/progresso/progresso.repository.js";
import { ProgressoService } from "./modules/progresso/progresso.service.js";
import { AtividadesRepositoryPostgres } from "./modules/atividades/atividades.repository.js";
import { AtividadesService } from "./modules/atividades/atividades.service.js";
import { pool } from "./shared/database/connection.js";

const PORT = process.env.PORT || 3000;

const alunosService = new AlunosService(new AlunosRepositoryPostgres(pool));
const relatoriosService = new RelatoriosService(
  new RelatoriosRepositoryPostgres(pool),
);
const progressoService = new ProgressoService(
  new ProgressoRepositoryPostgres(pool),
);
const atividadesService = new AtividadesService(
  new AtividadesRepositoryPostgres(pool),
);
const app = criarApp(
  alunosService,
  relatoriosService,
  progressoService,
  atividadesService,
);

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
