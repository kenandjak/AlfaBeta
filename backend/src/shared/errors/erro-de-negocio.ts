export class ErroDeNegocio extends Error {
  readonly statusHttp: number;

  constructor(mensagem: string, statusHttp: number) {
    super(mensagem);
    this.name = "ErroDeNegocio";
    this.statusHttp = statusHttp;
  }
}
