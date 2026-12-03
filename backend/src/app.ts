import express from "express";
import cors from "cors";
import { criarRotasDeAlunos } from "./modules/alunos/alunos.controller.js";
import type { AlunosService } from "./modules/alunos/alunos.service.js";
import { criarRotasDeRelatorios } from "./modules/relatorios/relatorios.controller.js";
import type { RelatoriosService } from "./modules/relatorios/relatorios.service.js";
import { criarRotasDeAtividades } from "./modules/atividades/atividades.controller.js";
import type { AtividadesService } from "./modules/atividades/atividades.service.js";
import { criarRotasDeProgresso } from "./modules/progresso/progresso.controller.js";
import type { ProgressoService } from "./modules/progresso/progresso.service.js";
import { tratarErros } from "./shared/errors/tratar-erros.js";

export function criarApp(
  alunosService: AlunosService,
  relatoriosService: RelatoriosService,
  progressoService: ProgressoService,
  atividadesService: AtividadesService,
) {
  const app = express();

  const origensPermitidas = (process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map((origem) => origem.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  app.use(
    cors({
      origin: origensPermitidas.length > 0 ? origensPermitidas : "*",
      exposedHeaders: ["Content-Disposition"],
    }),
  );
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "OK",
      message: "API de Alfabetização funcionando!",
    });
  });

  app.use("/api", criarRotasDeAlunos(alunosService));
  app.use("/api", criarRotasDeRelatorios(relatoriosService));
  app.use("/api", criarRotasDeProgresso(progressoService));
  app.use("/api", criarRotasDeAtividades(atividadesService));
  app.use(tratarErros);

  return app;
}
