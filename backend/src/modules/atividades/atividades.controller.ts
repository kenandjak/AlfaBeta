import { Router } from "express";
import { ErroDeNegocio } from "../../shared/errors/erro-de-negocio.js";
import { lerInteiroPositivo } from "../../shared/validacao/ler-inteiro-positivo.js";
import type { AtividadesService } from "./atividades.service.js";

// Parâmetro opcional da URL: ausente (ou vazio) vira undefined; presente precisa ser válido.
function lerOpcional(valor: unknown, nomeDoCampo: string): number | undefined {
  if (valor === undefined || valor === "") return undefined;
  return lerInteiroPositivo(valor, nomeDoCampo);
}

export function criarRotasDeAtividades(service: AtividadesService): Router {
  const rotas = Router();

  // GET /api/atividades?nivelId=2&dificuldade=1
  rotas.get("/atividades", async (req, res) => {
    res.json(
      await service.listarAtividades({
        nivelId: lerOpcional(req.query.nivelId, "o nível"),
        dificuldade: lerOpcional(req.query.dificuldade, "a dificuldade"),
      }),
    );
  });

  // Questões SEM o gabarito.
  rotas.get("/atividades/:atividadeId", async (req, res) => {
    res.json(
      await service.obterAtividade(
        lerInteiroPositivo(req.params.atividadeId, "a atividade"),
      ),
    );
  });

  // Corpo: { professorId, atividadeId, respostas: [{ questaoId, opcaoEscolhida }] }
  rotas.post("/alunos/:alunoId/sessoes", async (req, res) => {
    const corpo = req.body ?? {};
    if (!Array.isArray(corpo.respostas) || corpo.respostas.length === 0) {
      throw new ErroDeNegocio("Envie a resposta de cada questão.", 400);
    }
    const resultado = await service.registrarSessao({
      alunoId: lerInteiroPositivo(req.params.alunoId, "o aluno"),
      professorId: lerInteiroPositivo(corpo.professorId, "o professor"),
      atividadeId: lerInteiroPositivo(corpo.atividadeId, "a atividade"),
      respostas: corpo.respostas.map((resposta: any) => ({
        questaoId: lerInteiroPositivo(resposta?.questaoId, "a questão"),
        opcaoEscolhida: lerInteiroPositivo(
          resposta?.opcaoEscolhida,
          "a opção escolhida",
        ),
      })),
    });
    res.status(201).json(resultado);
  });

  // US05. GET /api/alunos/:alunoId/proxima-atividade?professorId=1
  rotas.get("/alunos/:alunoId/proxima-atividade", async (req, res) => {
    const sugestao = await service.sugerirProximaAtividade({
      alunoId: lerInteiroPositivo(req.params.alunoId, "o aluno"),
      professorId: lerInteiroPositivo(req.query.professorId, "o professor"),
    });
    res.set("Cache-Control", "no-store").json(sugestao);
  });

  return rotas;
}
