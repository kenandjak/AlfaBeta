// Erro previsto pelas regras do sistema (ex.: aluno não encontrado).
// Carrega o status HTTP que a API deve devolver.
export class ErroDeNegocio extends Error {
  readonly statusHttp: number;

  constructor(mensagem: string, statusHttp: number) {
    super(mensagem);
    this.name = "ErroDeNegocio";
    this.statusHttp = statusHttp;
  }
}
