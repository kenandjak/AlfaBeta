import { Router } from "express";
import { lerInteiroPositivo } from "../../shared/validacao/ler-inteiro-positivo.js";
import type { AlunosService } from "./alunos.service.js";

export function criarRotasDeAlunos(service: AlunosService): Router {
  const rotas = Router();

  rotas.get("/niveis", async (_req, res) => {
    res.json(await service.listarNiveis());
  });

  rotas.get("/professores", async (_req, res) => {
    res.json(await service.listarProfessores());
  });

  rotas.get("/professores/:professorId/alunos", async (req, res) => {
    const professorId = lerInteiroPositivo(req.params.professorId, "o professor");
    res.json(await service.listarAlunosDoProfessor(professorId));
  });

  rotas.post("/alunos/:alunoId/niveis", async (req, res) => {
    const corpo = req.body ?? {};
    const registro = await service.registrarNivelManual({
      alunoId: lerInteiroPositivo(req.params.alunoId, "o aluno"),
      professorId: lerInteiroPositivo(corpo.professorId, "o professor"),
      nivelId: lerInteiroPositivo(corpo.nivelId, "o nível"),
    });
    res.status(201).json(registro);
  });

  return rotas;
}
