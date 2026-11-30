import type { ErrorRequestHandler } from "express";
import { ErroDeNegocio } from "./erro-de-negocio.js";

function corpoJsonInvalido(erro: unknown): boolean {
  return erro instanceof SyntaxError && "status" in erro && erro.status === 400;
}

// O Express só reconhece um tratador de erros se ele tiver 4 parâmetros.
export const tratarErros: ErrorRequestHandler = (erro, _req, res, _next) => {
  if (erro instanceof ErroDeNegocio) {
    res.status(erro.statusHttp).json({ mensagem: erro.message });
    return;
  }

  if (corpoJsonInvalido(erro)) {
    res.status(400).json({ mensagem: "Os dados enviados não estão em um formato válido." });
    return;
  }

  console.error(erro);
  res.status(500).json({
    mensagem: "Não foi possível concluir a operação. Tente novamente em instantes.",
  });
};
