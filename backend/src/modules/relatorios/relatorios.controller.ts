import { Router } from "express";
import { lerInteiroPositivo } from "../../shared/validacao/ler-inteiro-positivo.js";
import { gerarPdfDoRelatorio } from "./relatorios.pdf.js";
import type { RelatoriosService } from "./relatorios.service.js";

// "Ana Beatriz" -> "ana-beatriz" (sem acentos, seguro para nome de arquivo).
function nomeDeArquivoSeguro(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "aluno";
}

export function criarRotasDeRelatorios(service: RelatoriosService): Router {
  const rotas = Router();

  function lerPedido(alunoId: unknown, professorId: unknown) {
    return {
      alunoId: lerInteiroPositivo(alunoId, "o aluno"),
      professorId: lerInteiroPositivo(professorId, "o professor"),
    };
  }

  // Dados do relatório (usados na tela de pré-visualização).
  rotas.get("/alunos/:alunoId/relatorio", async (req, res) => {
    const relatorio = await service.gerarRelatorioDoAluno(lerPedido(req.params.alunoId, req.query.professorId));
    res.set("Cache-Control", "no-store").json(relatorio);
  });

  // O mesmo relatório, pronto para baixar em PDF.
  rotas.get("/alunos/:alunoId/relatorio.pdf", async (req, res) => {
    const relatorio = await service.gerarRelatorioDoAluno(lerPedido(req.params.alunoId, req.query.professorId));
    const pdf = await gerarPdfDoRelatorio(relatorio);
    const arquivo = `relatorio-progresso-${nomeDeArquivoSeguro(relatorio.aluno.nome)}.pdf`;
    res
      .set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${arquivo}"`,
        "Content-Length": String(pdf.length),
        "Cache-Control": "no-store",
      })
      .send(pdf);
  });

  return rotas;
}
