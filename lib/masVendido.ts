import { CATEGORIAS, PRODUCTOS } from "./carta";
import type { Item } from "./types";

export type Periodo = "hoy" | "7d" | "30d" | "todo";
export type Venta = { nombre: string; unidades: number };

export const OTROS = "Otros";

// El día de bar empieza a las 6:00, igual que en el Historial
export function inicioPeriodo(periodo: Periodo, ahora: Date): Date | null {
  if (periodo === "todo") return null;
  const inicio = new Date(ahora);
  if (inicio.getHours() < 6) inicio.setDate(inicio.getDate() - 1);
  inicio.setHours(6, 0, 0, 0);
  if (periodo === "7d") inicio.setDate(inicio.getDate() - 6);
  if (periodo === "30d") inicio.setDate(inicio.getDate() - 29);
  return inicio;
}

// Si la línea no trae categoría, se saca de la carta, pero solo cuando el
// nombre no se repite ("Queso" es tapa y montadito: no se puede saber cuál).
function categoriaDe(item: Pick<Item, "nombre" | "categoria">): string {
  if (item.categoria) return CATEGORIAS.includes(item.categoria) ? item.categoria : OTROS;
  const posibles = PRODUCTOS.filter((p) => p.nombre === item.nombre);
  return posibles.length === 1 ? posibles[0].categoria : OTROS;
}

// Unidades por plato y categoría, de más a menos. El precio no cuenta: un
// montadito a 3,40 y a 3,60 es el mismo.
export function masVendido(cobros: { items: Item[] }[]): Record<string, Venta[]> {
  const porCategoria = new Map<string, Map<string, number>>();
  for (const cobro of cobros) {
    for (const item of cobro.items ?? []) {
      // Cobro por importe suelto: es dinero, no un plato
      if (item.nombre === "Pago a cuenta") continue;
      const categoria = categoriaDe(item);
      const ventas = porCategoria.get(categoria) ?? new Map<string, number>();
      ventas.set(item.nombre, (ventas.get(item.nombre) ?? 0) + item.cantidad);
      porCategoria.set(categoria, ventas);
    }
  }
  return Object.fromEntries(
    Array.from(porCategoria, ([categoria, ventas]) => [
      categoria,
      Array.from(ventas, ([nombre, unidades]) => ({ nombre, unidades }))
        .sort((a, b) => b.unidades - a.unidades || a.nombre.localeCompare(b.nombre, "es")),
    ])
  );
}
