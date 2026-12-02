import { Router } from "express";
import { lerInteiroPositivo } from "../../shared/validacao/ler-inteiro-positivo.js";
import type { ProgressoService } from "./progresso.service.js";

export function criarRotasDeProgresso(service: ProgressoService): Router {
  const rotas = Router();

  // GET /api/alunos/:alunoId/progresso?professorId=1
  rotas.get("/alunos/:alunoId/progresso", async (req, res) => {
    const progresso = await service.calcularProgresso({
      alunoId: lerInteiroPositivo(req.params.alunoId, "o aluno"),
      professorId: lerInteiroPositivo(req.query.professorId, "o professor"),
    });
    res.set("Cache-Control", "no-store").json(progresso);
  });

  return rotas;
}
