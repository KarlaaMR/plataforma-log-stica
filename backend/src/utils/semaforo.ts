export type SemaforoUrgencia = "critico" | "proximo" | "normal" | "vencido";

export function obtenerSemaforo(diasRestantes: number): SemaforoUrgencia {
  if (diasRestantes < 0) {
    return "vencido";
  }

  if (diasRestantes <= 2) {
    return "critico";
  }

  if (diasRestantes <= 7) {
    return "proximo";
  }

  return "normal";
}
