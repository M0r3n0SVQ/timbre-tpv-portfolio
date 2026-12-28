"use client";

import { useEffect, useState } from "react";
import BottomSheet from "@/components/BottomSheet";
import { CATEGORIAS } from "@/lib/carta";
import { inicioPeriodo, masVendido, OTROS, type Periodo, type Venta } from "@/lib/masVendido";
import { supabase } from "@/lib/supabase";
import type { Item } from "@/lib/types";

const PERIODOS: { id: Periodo; texto: string }[] = [
  { id: "hoy", texto: "Hoy" },
  { id: "7d", texto: "7 días" },
  { id: "30d", texto: "30 días" },
  { id: "todo", texto: "Todo" },
];

// Supabase devuelve como mucho 1000 filas por consulta
const PAGINA = 1000;

async function cargarCobros(periodo: Periodo) {
  const desde = inicioPeriodo(periodo, new Date());
  const filas: { items: Item[]; created_at: string }[] = [];
  for (let i = 0; ; i += PAGINA) {
    let consulta = supabase.from("cobros").select("items, created_at");
    if (desde) consulta = consulta.gte("created_at", desde.toISOString());
    const { data, error } = await consulta.order("created_at").order("id").range(i, i + PAGINA - 1);
    if (error) return null;
    filas.push(...(data ?? []));
    if ((data ?? []).length < PAGINA) return filas;
  }
}

type Resultado = { periodo: Periodo; ventas: Record<string, Venta[]> | null; desde?: string };

export default function MasVendido({ onCerrar }: { onCerrar: () => void }) {
  const [periodo, setPeriodo] = useState<Periodo>("30d");
  const [categoria, setCategoria] = useState("Montaditos");
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => {
    let vigente = true;
    cargarCobros(periodo).then((filas) => {
      if (vigente) setResultado({ periodo, ventas: filas && masVendido(filas), desde: filas?.[0]?.created_at });
    });
    return () => { vigente = false; };
  }, [periodo]);

  const cargando = resultado?.periodo !== periodo;
  const ventas = resultado?.ventas;
  const lista = ventas?.[categoria] ?? [];
  const maximo = lista[0]?.unidades ?? 1;
  const total = lista.reduce((s, v) => s + v.unidades, 0);
  const categorias = ventas?.[OTROS] || categoria === OTROS ? [...CATEGORIAS, OTROS] : CATEGORIAS;

  return (
    <BottomSheet maxWidth="md" maxHeight="85dvh">
      <div className="flex items-center justify-between px-5 pt-4 pb-3 shrink-0">
        <h2 className="text-xl font-bold">Lo más vendido</h2>
        <button onClick={onCerrar} aria-label="Cerrar" className="w-9 h-9 rounded-full bg-gray-100 active:bg-gray-200 text-gray-500 text-sm touch-manipulation">✕</button>
      </div>
      <div className="px-4 pb-2 grid grid-cols-4 gap-1.5 shrink-0">
        {PERIODOS.map((p) => (
          <button key={p.id} onClick={() => setPeriodo(p.id)}
            className={`py-2.5 rounded-xl text-sm font-semibold touch-manipulation ${periodo === p.id ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-500"}`}>
            {p.texto}
          </button>
        ))}
      </div>
      <div className="px-4 pb-3 flex flex-wrap gap-1.5 shrink-0">
        {categorias.map((c) => (
          <button key={c} onClick={() => setCategoria(c)}
            className={`px-3 py-2 rounded-xl text-sm font-semibold touch-manipulation ${categoria === c ? "bg-amber-500 text-black" : "bg-gray-100 text-gray-500"}`}>
            {c}
          </button>
        ))}
      </div>
      <div className="overflow-y-auto scroll-touch px-4 pb-5" style={{ height: "55dvh" }}>
        {cargando ? (
          <p className="text-center text-sm text-gray-500 py-10">Cargando…</p>
        ) : !ventas ? (
          <p className="text-center text-sm text-red-600 py-10">No se pudieron cargar las ventas. Mira la conexión y vuelve a probar.</p>
        ) : lista.length === 0 ? (
          <p className="text-center text-sm text-gray-500 py-10">No hay ventas de {categoria.toLowerCase()} guardadas en este periodo</p>
        ) : (
          <>
            <p className="text-xs text-gray-500 pb-2">
              {total} unidades cobradas
              {periodo !== "hoy" && resultado.desde && ` · datos desde el ${new Date(resultado.desde).toLocaleDateString("es-ES")}`}
            </p>
            <ol className="flex flex-col gap-3">
              {lista.map((v, i) => (
                <li key={v.nombre}>
                  <div className="flex items-baseline gap-2">
                    <span className="w-6 text-sm text-gray-500 tabular-nums">{i + 1}</span>
                    <span className="flex-1 min-w-0 font-semibold">{v.nombre}</span>
                    <span className="text-lg font-bold tabular-nums">{v.unidades}</span>
                  </div>
                  <div className="ml-8 mt-1 h-1.5 rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${(v.unidades / maximo) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
