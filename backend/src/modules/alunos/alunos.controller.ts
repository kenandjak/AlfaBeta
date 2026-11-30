import { Router } from "express";
import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import type { AlunosService } from "./alunos.service.js";

function lerInteiroPositivo(valor: unknown, nomeDoCampo: string): number {
  const numero = typeof valor === "string" && valor.trim() !== "" ? Number(valor) : valor;
  if (typeof numero !== "number" || !Number.isInteger(numero) || numero <= 0) {
    throw new ErroDeNegocio(`Informe um valor válido para ${nomeDoCampo}.`, 400);
  }
  return numero;
}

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
