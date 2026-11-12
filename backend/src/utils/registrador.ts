function fechaHora(): string {
  return new Date().toISOString();
}

export function registrarInfo(mensaje: string): void {
  process.stdout.write(`${fechaHora()} INFO ${mensaje}\n`);
}

export function registrarError(mensaje: string, error?: unknown): void {
  const detalle = error instanceof Error ? ` ${error.message}` : "";
  process.stderr.write(`${fechaHora()} ERROR ${mensaje}${detalle}\n`);
}
