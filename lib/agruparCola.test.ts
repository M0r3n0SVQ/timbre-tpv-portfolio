import { describe, expect, it } from "vitest";
import { agruparCola } from "./tandas";

const p = (cuentaId: string, clave: string, pendiente = 1) => ({ cuentaId, clave, pendiente });

describe("agruparCola", () => {
  it("tres veces el mismo plato es una tarjeta de 3", () => {
    expect(agruparCola([p("A", "queso"), p("A", "queso"), p("A", "queso")])).toEqual([p("A", "queso", 3)]);
  });

  it("si pide otra mesa entre medias, lo nuevo va abajo aparte", () => {
    const cola = [p("A", "queso", 2), p("B", "lomo"), p("A", "queso")];
    expect(agruparCola(cola)).toEqual(cola);
  });

  it("junta aunque la mesa pida otro plato entre medias", () => {
    expect(agruparCola([p("A", "queso"), p("A", "lomo"), p("A", "queso")])).toEqual([p("A", "queso", 2), p("A", "lomo")]);
  });

  it("no junta el mismo plato de mesas distintas", () => {
    const cola = [p("A", "queso"), p("B", "queso"), p("B", "queso")];
    expect(agruparCola(cola)).toEqual([p("A", "queso"), p("B", "queso", 2)]);
  });
});
