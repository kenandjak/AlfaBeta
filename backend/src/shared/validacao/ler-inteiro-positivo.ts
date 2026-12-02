import { ErroDeNegocio } from "../errors/erro-de-negocio.js";

export function lerInteiroPositivo(
  valor: unknown,
  nomeDoCampo: string,
): number {
  const numero =
    typeof valor === "string" && valor.trim() !== "" ? Number(valor) : valor;
  if (typeof numero !== "number" || !Number.isInteger(numero) || numero <= 0) {
    throw new ErroDeNegocio(
      `Informe um valor válido para ${nomeDoCampo}.`,
      400,
    );
  }
  return numero;
}
