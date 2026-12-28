import { describe, expect, it } from "vitest";
import { fijarCantidad } from "./cantidad";
import type { Item } from "./types";

const antes = "2026-12-24T10:00:00.000Z";
const ahora = "2026-12-24T11:00:00.000Z";

const items: Item[] = [
  { nombre: "Cortada", precio: 1.6, cantidad: 2, added_at: antes },
  { nombre: "Queso", precio: 3.6, cantidad: 1, categoria: "Montaditos", added_at: antes },
  { nombre: "Queso", precio: 3, cantidad: 1, categoria: "Tapas", added_at: antes },
];

describe("fijarCantidad", () => {
  it("pone la cantidad escrita", () => {
    const r = fijarCantidad(items, { nombre: "Cortada", precio: 1.6 }, 7, 0, ahora);
    expect(r[0].cantidad).toBe(7);
    expect(r).toHaveLength(3);
  });

  it("solo toca la línea de esa categoría", () => {
    const r = fijarCantidad(items, { nombre: "Queso", precio: 3.6, categoria: "Montaditos" }, 4, 0, ahora);
    expect(r[1].cantidad).toBe(4);
    expect(r[2].cantidad).toBe(1);
  });

  it("con 0 quita la línea", () => {
    const r = fijarCantidad(items, { nombre: "Cortada", precio: 1.6 }, 0, 0, ahora);
    expect(r.map((i) => i.nombre)).toEqual(["Queso", "Queso"]);
  });

  it("si cocina ya lo sirvió todo, lo nuevo va al final de la cola", () => {
    const r = fijarCantidad(items, { nombre: "Queso", precio: 3.6, categoria: "Montaditos" }, 3, 1, ahora);
    expect(r[1].added_at).toBe(ahora);
  });

  it("si queda algo pendiente, mantiene su sitio en la cola", () => {
    const r = fijarCantidad(items, { nombre: "Cortada", precio: 1.6 }, 5, 1, ahora);
    expect(r[0].added_at).toBe(antes);
  });

  it("al bajar la cantidad no cambia la hora", () => {
    const r = fijarCantidad(items, { nombre: "Cortada", precio: 1.6 }, 1, 2, ahora);
    expect(r[0]).toMatchObject({ cantidad: 1, added_at: antes });
  });
});
