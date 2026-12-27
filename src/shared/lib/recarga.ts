/** Opciones de recarga de las listas (stores de citas, riesgo, bandeja). */
export interface OpcionesRecarga {
  /**
   * Refresco que el usuario no pidió (llegó una alerta, US-05): con datos ya a
   * la vista, no muestra "Actualizando…" ni avisa si falla; se conservan los que
   * hay. Sin datos, o con otra carga en curso, se comporta como una normal.
   */
  silenciosa?: boolean
}
