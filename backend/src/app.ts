import express from "express";
import cors from "cors";
import { criarRotasDeAlunos } from "./modules/alunos/alunos.controller.js";
import type { AlunosService } from "./modules/alunos/alunos.service.js";
import { tratarErros } from "./shared/errors/tratar-erros.js";

// disponivel em http://localhost:3000/api/health
export function criarApp(alunosService: AlunosService) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "OK",
      message: "API de Alfabetização funcionando!",
    });
  });

  app.use("/api", criarRotasDeAlunos(alunosService));
  app.use(tratarErros);

  return app;
}
