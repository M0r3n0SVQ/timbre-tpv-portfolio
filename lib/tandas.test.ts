import { describe, expect, it } from "vitest";
import { conCantidad, tandasDe, tandasPendientes } from "./tandas";
import type { Item } from "./types";

const t1 = "2026-12-24T12:00:00.000Z";
const t2 = "2026-12-24T12:05:00.000Z";
const t3 = "2026-12-24T12:10:00.000Z";

const queso: Item = { nombre: "Queso", precio: 3.6, cantidad: 1, categoria: "Montaditos", added_at: t1 };

describe("tandas", () => {
  it("una línea antigua sin tandas es una sola tanda", () => {
    expect(tandasDe({ ...queso, cantidad: 3 })).toEqual([{ at: t1, n: 3 }]);
  });

  it("pedir más con lo anterior sin servir crea una tanda nueva", () => {
    const r = conCantidad(queso, 2, t3);
    expect(r.cantidad).toBe(2);
    expect(r.tandas).toEqual([{ at: t1, n: 1 }, { at: t3, n: 1 }]);
    expect(tandasPendientes(r, 0)).toEqual([{ at: t1, n: 1 }, { at: t3, n: 1 }]);
  });

  it("lo servido se descuenta de lo más antiguo", () => {
    const r = conCantidad(conCantidad(queso, 3, t2), 5, t3);
    expect(tandasPendientes(r, 2)).toEqual([{ at: t2, n: 1 }, { at: t3, n: 2 }]);
    expect(tandasPendientes(r, 5)).toEqual([]);
  });

  it("bajar la cantidad quita de lo último pedido", () => {
    const r = conCantidad(conCantidad(queso, 3, t2), 2, t3);
    expect(r.tandas).toEqual([{ at: t1, n: 1 }, { at: t2, n: 1 }]);
    const cero = conCantidad(r, 0, t3);
    expect(cero.tandas).toEqual([]);
  });

  it("si otro móvil cambió la cantidad sin tandas, se cuadra", () => {
    const viejo: Item = { ...queso, cantidad: 4, tandas: [{ at: t1, n: 1 }, { at: t2, n: 1 }], added_at: t3 };
    expect(tandasDe(viejo)).toEqual([{ at: t1, n: 1 }, { at: t2, n: 1 }, { at: t3, n: 2 }]);
    const menos: Item = { ...queso, cantidad: 1, tandas: [{ at: t1, n: 1 }, { at: t2, n: 2 }] };
    expect(tandasDe(menos)).toEqual([{ at: t1, n: 1 }]);
  });
});
