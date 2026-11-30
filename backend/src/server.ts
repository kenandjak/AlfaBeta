import { criarApp } from "./app.js";
import { AlunosRepositoryPostgres } from "./modules/alunos/alunos.repository.js";
import { AlunosService } from "./modules/alunos/alunos.service.js";
import { pool } from "./shared/database/connection.js";

const PORT = process.env.PORT || 3000;

const alunosService = new AlunosService(new AlunosRepositoryPostgres(pool));
const app = criarApp(alunosService);

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
