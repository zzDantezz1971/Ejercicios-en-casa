/*
 * Acceso a la app: Kasa Fit es totalmente gratis. Todo está abierto para todos, sin suscripciones, sin códigos
 * y sin pagos dentro de la app (hasta diciembre de 2026 había una versión Prémium de pago).
 * La clase se mantiene para que el resto de la app pregunte siempre lo mismo (`access.premium`), que ahora es siempre sí.
 */
export class Access {
  /** Todo abierto: lo que antes era Prémium ahora es para todos. */
  get premium(): boolean {
    return true;
  }

  /** Al arrancar no hay nada que comprobar. */
  async init(): Promise<void> {
    /* todo gratis */
  }
}
