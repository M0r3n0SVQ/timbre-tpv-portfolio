import type { Item, Tanda } from "./types";

// Tandas de una línea, siempre cuadradas con la cantidad. Las líneas antiguas
// (o tocadas por un móvil con la versión anterior) no tienen tandas o no
// cuadran: lo que falta se añade con su added_at y lo que sobra se quita
// de las últimas.
export function tandasDe(item: Item): Tanda[] {
  const base = (item.tandas ?? []).filter((t) => t.n > 0).map((t) => ({ ...t }));
  let suma = base.reduce((acc, t) => acc + t.n, 0);
  if (suma < item.cantidad) {
    base.push({ at: item.added_at ?? base[base.length - 1]?.at ?? "", n: item.cantidad - suma });
    suma = item.cantidad;
  }
  while (suma > item.cantidad && base.length > 0) {
    const ultima = base[base.length - 1];
    const quitar = Math.min(ultima.n, suma - item.cantidad);
    ultima.n -= quitar;
    suma -= quitar;
    if (ultima.n === 0) base.pop();
  }
  return base.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

// Cambia la cantidad de la línea. Si sube, lo nuevo es una tanda con la hora
// de ahora; si baja, se quita de lo último que se pidió.
export function conCantidad(item: Item, nueva: number, now: string): Item {
  const tandas = tandasDe(item);
  if (nueva > item.cantidad) tandas.push({ at: now, n: nueva - item.cantidad });
  return { ...item, cantidad: nueva, tandas: tandasDe({ ...item, cantidad: nueva, tandas }) };
}

// Lo que le queda a cada tanda. Lo servido se descuenta de las más antiguas.
export function tandasPendientes(item: Item, servida: number): Tanda[] {
  let restante = servida;
  const out: Tanda[] = [];
  for (const t of tandasDe(item)) {
    const usa = Math.min(t.n, Math.max(restante, 0));
    restante -= usa;
    if (t.n - usa > 0) out.push({ at: t.at, n: t.n - usa });
  }
  return out;
}

// Junta el mismo plato de la misma mesa en una tarjeta (×3 en vez de tres ×1)
// mientras no haya pedido otra mesa entre medias. Recibe la cola ya ordenada.
export function agruparCola<T extends { cuentaId: string; clave: string; pendiente: number }>(cola: T[]): T[] {
  const out: T[] = [];
  let inicio = 0; // primera tarjeta seguida de la mesa actual
  for (const x of cola) {
    if (out.length > 0 && out[out.length - 1].cuentaId !== x.cuentaId) inicio = out.length;
    const i = out.findIndex((y, idx) => idx >= inicio && y.clave === x.clave);
    if (i >= 0) out[i] = { ...out[i], pendiente: out[i].pendiente + x.pendiente };
    else out.push(x);
  }
  return out;
}
