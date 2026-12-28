import type { Item } from "./types";
import { claveItem } from "./itemIdentity";
import { conCantidad } from "./tandas";

// Pone la línea a la cantidad escrita en el teclado. Con 0 la quita.
// Si cocina ya había servido todo y se piden más, las nuevas van al final
// de la cola (added_at nuevo), igual que al pulsar +.
export function fijarCantidad(
  items: Item[],
  objetivo: { nombre: string; precio: number; categoria?: string },
  nueva: number,
  servida: number,
  now: string
): Item[] {
  const clave = claveItem(objetivo.nombre, objetivo.precio, objetivo.categoria);
  const cantidad = Math.floor(nueva);
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    return items.filter((i) => claveItem(i.nombre, i.precio, i.categoria) !== clave);
  }
  return items.map((i) => {
    if (claveItem(i.nombre, i.precio, i.categoria) !== clave) return i;
    const pideMas = cantidad > i.cantidad && servida >= i.cantidad;
    return { ...conCantidad(i, cantidad, now), ...(pideMas ? { added_at: now } : {}) };
  });
}
