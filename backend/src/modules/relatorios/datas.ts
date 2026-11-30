const FUSO = "America/Sao_Paulo";

const formatadorDeData = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const formatadorDeDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatarData(data: Date | string): string {
  return formatadorDeData.format(new Date(data));
}

export function formatarDataHora(data: Date | string): string {
  return formatadorDeDataHora.format(new Date(data)).replace(",", " às");
}

// Subtrai meses de calendário; se o dia não existir no mês de destino
// (ex.: 31 de maio menos 3 meses), usa o último dia desse mês.
export function subtrairMeses(data: Date, meses: number): Date {
  const resultado = new Date(data);
  const dia = resultado.getUTCDate();
  resultado.setUTCDate(1);
  resultado.setUTCMonth(resultado.getUTCMonth() - meses);
  const ultimoDia = new Date(Date.UTC(resultado.getUTCFullYear(), resultado.getUTCMonth() + 1, 0)).getUTCDate();
  resultado.setUTCDate(Math.min(dia, ultimoDia));
  return resultado;
}
