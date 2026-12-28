import { describe, expect, it } from "vitest";
import { inicioPeriodo, masVendido } from "./masVendido";

const item = (nombre: string, cantidad: number, categoria?: string, precio = 3) => ({ nombre, precio, cantidad, categoria });

describe("masVendido", () => {
  it("suma entre cobros y ordena de más a menos", () => {
    const r = masVendido([
      { items: [item("Caña", 2, "Bebidas"), item("Cortada", 3, "Bebidas")] },
      { items: [item("Caña", 4, "Bebidas")] },
    ]);
    expect(r.Bebidas).toEqual([{ nombre: "Caña", unidades: 6 }, { nombre: "Cortada", unidades: 3 }]);
  });

  it("no mezcla la tapa y el montadito del mismo nombre", () => {
    const r = masVendido([{ items: [item("Queso", 2, "Tapas"), item("Queso", 5, "Montaditos")] }]);
    expect(r.Tapas).toEqual([{ nombre: "Queso", unidades: 2 }]);
    expect(r.Montaditos).toEqual([{ nombre: "Queso", unidades: 5 }]);
  });

  it("junta el mismo plato aunque cambiara de precio", () => {
    const r = masVendido([{ items: [item("Piripi", 1, "Montaditos", 3.4), item("Piripi", 2, "Montaditos", 3.6)] }]);
    expect(r.Montaditos).toEqual([{ nombre: "Piripi", unidades: 3 }]);
  });

  it("no cuenta los pagos a cuenta", () => {
    expect(masVendido([{ items: [item("Pago a cuenta", 1)] }])).toEqual({});
  });

  it("sin categoría usa la carta solo si el nombre no se repite", () => {
    const r = masVendido([{ items: [item("Cortada", 1), item("Queso", 1), item("Varios 5.00€", 1)] }]);
    expect(r.Bebidas).toEqual([{ nombre: "Cortada", unidades: 1 }]);
    expect(r.Otros).toHaveLength(2);
  });
});

describe("inicioPeriodo", () => {
  it("de madrugada sigue siendo el día anterior", () => {
    expect(inicioPeriodo("hoy", new Date(2026, 11, 28, 2, 0))).toEqual(new Date(2026, 11, 27, 6, 0));
  });
  it("7 días incluye hoy", () => {
    expect(inicioPeriodo("7d", new Date(2026, 11, 28, 14, 0))).toEqual(new Date(2026, 11, 22, 6, 0));
  });
  it("todo no tiene límite", () => {
    expect(inicioPeriodo("todo", new Date())).toBeNull();
  });
});
