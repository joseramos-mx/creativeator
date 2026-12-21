'use client';

import { useState } from 'react';
import { useApi } from './proyecto';

/**
 * Pide el carrusel a /api/exportar y lo baja.
 *
 * La exportación tarda unos segundos por slide porque abre un navegador de
 * verdad, así que el botón dice en qué va en vez de quedarse mudo.
 */
export function BotonExportar({ slug, slides }: { slug: string; slides: number }) {
  const api = useApi();
  const [estado, setEstado] = useState<'listo' | 'trabajando' | 'error'>('listo');
  const [aviso, setAviso] = useState<string>();

  async function exportar() {
    setEstado('trabajando');
    setAviso(undefined);
    try {
      const r = await fetch(api('/exportar'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      if (!r.ok) {
        const { error } = await r.json().catch(() => ({ error: 'No se pudo exportar.' }));
        throw new Error(error);
      }

      const carpeta = r.headers.get('X-Salida');
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `carrusel-${slug}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);

      setEstado('listo');
      setAviso(carpeta ? `También quedó en ${carpeta}` : undefined);
    } catch (e) {
      setEstado('error');
      setAviso(e instanceof Error ? e.message : 'No se pudo exportar.');
    }
  }

  return (
    <>
      <button className="boton" onClick={exportar} disabled={estado === 'trabajando'}>
        {estado === 'trabajando' ? `Exportando ${slides} slides…` : 'Exportar carrusel (ZIP)'}
      </button>
      {aviso ? <p data-error={estado === 'error' ? '' : undefined}>{aviso}</p> : null}
    </>
  );
}

/**
 * Baja un solo slide como PNG, del mismo tamaño que los del ZIP.
 *
 * Es la misma ruta de exportar, pidiendo una sola posición: cuando se pide una,
 * devuelve el PNG directo en vez del ZIP. Sirve para mandar a revisar o
 * corregir una lámina sin bajar el carrusel entero.
 *
 * Exporta lo que está guardado, así que mientras se guarda se apaga: si no,
 * bajaría la versión de antes del último cambio.
 */
export function DescargarSlide({
  slug,
  posicion,
  guardando,
}: {
  slug: string;
  /** Empieza en 1: la portada es la 1. */
  posicion: number;
  guardando: boolean;
}) {
  const api = useApi();
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string>();
  const nombre = `${slug}-${String(posicion).padStart(2, '0')}.png`;

  async function bajar() {
    setTrabajando(true);
    setError(undefined);
    try {
      const r = await fetch(api('/exportar'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, slides: [posicion] }),
      });
      if (!r.ok) {
        const { error } = await r.json().catch(() => ({ error: 'No se pudo descargar.' }));
        throw new Error(error);
      }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nombre;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descargar.');
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <div className="descargar-slide" data-trabajando={trabajando ? '' : undefined}>
      <button
        type="button"
        className="cuadrado"
        onClick={() => void bajar()}
        disabled={trabajando || guardando}
        title={guardando ? 'Esperando a que se guarde…' : `Descargar este slide (${nombre})`}
        aria-label="Descargar este slide como PNG"
      >
        <svg viewBox="0 0 16 16" aria-hidden focusable="false" className={trabajando ? 'gira' : undefined}>
          {trabajando ? (
            <path d="M8 2.2a5.8 5.8 0 1 1-5.8 5.8" />
          ) : (
            <path d="M8 2.5V10m0 0l3.2-3.2M8 10L4.8 6.8M2.5 12.2v1.3h11v-1.3" />
          )}
        </svg>
      </button>
      {error ? <span className="descargar-slide__error">{error}</span> : null}
    </div>
  );
}
