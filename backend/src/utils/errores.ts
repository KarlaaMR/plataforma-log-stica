export class ErrorAplicacion extends Error {
  constructor(
    public readonly estadoHTTP: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorAplicacion";
  }
}
