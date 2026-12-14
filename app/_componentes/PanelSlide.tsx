'use client';

import { useEffect, useRef, useState } from 'react';
import { BuscadorClinicas } from './BuscadorClinicas';
import { BuscadorFotos } from './BuscadorFotos';
import { BuscadorIconos } from './BuscadorIconos';
import {
  FOTO_PENDIENTE,
  OVERRIDES_DEMASIADOS,
  ajustesDe,
  borrarSlide,
  cambiarSlide,
  contarOverrides,
  duplicarSlide,
  limpiarOverrides,
  moverSlide,
  nuevoSlide,
  ponerEncuadre,
  ponerFotoDeBanco,
  tituloDeTarjeta,
} from '@/lib/edicion';
import type { NombrePaleta } from '@/plantillas/clinica/tokens';
import type { Credito, Post, Slide } from '@/plantillas/clinica/tipos';
import type { EstadoAjuste } from '@/plantillas/clinica/usarAjuste';
import { useApi } from './proyecto';

export type Seleccion = { slide: number; parte: 'bloque' | 'titulo' | 'cuerpo' | 'media' };

type Props = {
  slide: Slide;
  /** La plantilla `foto`: el slide elige cómo va el texto sobre la foto. */
  conEstilos?: boolean;
  /** El slug del post: la búsqueda de fotos lo necesita para guardar. */
  slug: string;
  /** Sube una imagen propia al slide. La misma que arrastrar la foto encima. */
  onSubir: (archivo: File) => void;
  /** Si la imagen de este slide se está subiendo ahora. */
  subiendo: boolean;
  /** Los últimos íconos usados, de proyecto.json. */
  recientes: string[];
  /** La paleta del post: decide qué íconos se funden con el fondo. */
  paleta: NombrePaleta;
  /** El color de ese fondo en esta cuenta: en la plantilla plana es el suyo. */
  fondo?: string;
  onUsarIcono: (slug: string) => void;
  indice: number;
  total: number;
  abierta: boolean;
  onAbrir: () => void;
  aviso?: EstadoAjuste;
  seleccion: Seleccion | null;
  onSeleccion: (s: Seleccion | null) => void;
  setPost: (f: (p: Post) => Post) => void;
};

export function PanelSlide({
  slide,
  conEstilos,
  slug,
  onSubir,
  subiendo,
  recientes,
  paleta,
  fondo,
  onUsarIcono,
  indice,
  total,
  abierta,
  onAbrir,
  aviso,
  seleccion,
  onSeleccion,
  setPost,
}: Props) {
  const [buscando, setBuscando] = useState(false);
  const cambiar = (cambios: Partial<Slide>) => setPost((p) => cambiarSlide(p, indice, cambios));
  const overrides = contarOverrides(slide);

  // `icono` y no `slug`: ahora el panel recibe el slug del post como prop y dos
  // cosas distintas con el mismo nombre en el mismo archivo se confunden.
  const elegirIcono = (icono: string) => {
    if (slide.tipo !== 'contenido' || slide.visual.clase !== 'icono') return;
    cambiar({ visual: { ...slide.visual, slug: icono } } as Partial<Slide>);
    setBuscando(false);
    onUsarIcono(icono);
  };

  return (
    <details className="tarjeta" data-slide={indice} open={abierta}>
      <summary
        onClick={(e) => {
          e.preventDefault();
          onAbrir();
        }}
      >
        <span className="chip">
          {slide.tipo === 'portada' || slide.tipo === 'cierre'
            ? slide.tipo
            : String(indice).padStart(2, '0')}
        </span>
        <span className="tarjeta__titulo">{tituloDeTarjeta(slide)}</span>
        {aviso?.tituloApretado || aviso?.cuerpoApretado ? <span className="punto" title="hay que recortar" /> : null}
        <span className="tarjeta__botones">
          <button className="boton sm" title="subir" onClick={() => setPost((p) => moverSlide(p, indice, -1))}>
            ↑
          </button>
          <button className="boton sm" title="bajar" onClick={() => setPost((p) => moverSlide(p, indice, 1))}>
            ↓
          </button>
          <button className="boton sm" title="duplicar" onClick={() => setPost((p) => duplicarSlide(p, indice))}>
            ⧉
          </button>
          <button
            className="boton sm"
            title="borrar"
            onClick={() => {
              // Con confirmación a propósito: los otros tres botones son
              // reversibles de un vistazo y este no. Un clic perdido en la
              // cabecera de la tarjeta llegó a tirar un slide ya publicado.
              if (confirm(`¿Borrar el slide ${indice}? Esto no se deshace.`)) {
                setPost((p) => borrarSlide(p, indice));
              }
            }}
          >
            ✕
          </button>
        </span>
      </summary>

      <div className="tarjeta__cuerpo">
        <Avisos aviso={aviso} slide={slide} />

        {conEstilos && (slide.tipo === 'portada' || slide.tipo === 'contenido') ? (
          <>
            <label>Estilo del slide</label>
            <select
              data-estilo
              value={slide.estilo ?? 'frase'}
              onChange={(e) => cambiar({ estilo: e.target.value } as Partial<Slide>)}
            >
              <option value="frase">frase — dos renglones grandes al centro</option>
              <option value="texto">texto — título y un párrafo corto</option>
              <option value="imagen">imagen — casi solo la foto, con un pie chico</option>
            </select>
          </>
        ) : null}

        {slide.tipo === 'portada' ? (
          <>
            <label>Título — *itálica serif* y **negrita crema**</label>
            <textarea rows={2} value={slide.titulo} onChange={(e) => cambiar({ titulo: e.target.value } as Partial<Slide>)} />
            <label>Pregunta del papel rasgado</label>
            <input value={slide.pregunta} onChange={(e) => cambiar({ pregunta: e.target.value } as Partial<Slide>)} />
            <Imagen ruta={slide.foto} />
            <SubirPropia onSubir={onSubir} subiendo={subiendo} />

            {/* La portada es la que más se ve y era la única sin buscador: su
                foto había que arrastrarla a mano. El crédito se escribe en el
                mismo movimiento, igual que en los slides de contenido. */}
            <BuscadorFotos
              slug={slug}
              indice={indice}
              onElegir={(ruta, credito) =>
                cambiar({ foto: ruta, fotoCredito: credito } as Partial<Slide>)
              }
            />

            {slide.foto ? (
              <Encuadre
                foto={slide.foto}
                ov={slide.overrides}
                poner={(e) => setPost((p) => ponerEncuadre(p, indice, e))}
              />
            ) : null}

            {slide.foto ? (
              <CamposCredito
                credito={slide.fotoCredito}
                cambiar={(fotoCredito) => cambiar({ fotoCredito } as Partial<Slide>)}
              />
            ) : null}
          </>
        ) : null}

        {slide.tipo === 'contenido' ? (
          <>
            <label>Título</label>
            <textarea rows={2} value={slide.titulo} onChange={(e) => cambiar({ titulo: e.target.value } as Partial<Slide>)} />
            <label>Bajada en negrita (opcional)</label>
            <textarea
              rows={2}
              value={slide.bajada ?? ''}
              onChange={(e) => cambiar({ bajada: e.target.value || undefined } as Partial<Slide>)}
            />
            <label>Cuerpo — de 35 a 55 palabras</label>
            <textarea rows={5} value={slide.cuerpo} onChange={(e) => cambiar({ cuerpo: e.target.value } as Partial<Slide>)} />

            <label>Elemento visual</label>
            <select
              value={slide.visual.clase}
              onChange={(e) => {
                const clase = e.target.value as 'ninguno' | 'foto' | 'icono';
                if (clase === 'ninguno') return cambiar({ visual: { clase: 'ninguno' } } as Partial<Slide>);
                if (clase === 'icono') return cambiar({ visual: { clase: 'icono', tam: 260 } } as Partial<Slide>);
                cambiar({ visual: { clase: 'foto', src: FOTO_PENDIENTE } } as Partial<Slide>);
              }}
            >
              <option value="ninguno">ninguno</option>
              <option value="foto">foto</option>
              <option value="icono">ícono</option>
            </select>

            {/* Funciona con cualquier elemento visual: subir una imagen la pone
                como foto del slide, aunque antes llevara ícono o nada. */}
            <SubirPropia onSubir={onSubir} subiendo={subiendo} />

            {slide.visual.clase === 'foto' ? (
              <>
                <Imagen ruta={slide.visual.src} />
                {slide.visual.src && slide.visual.src !== FOTO_PENDIENTE ? (
                  <Encuadre
                    foto={slide.visual.src}
                    ov={slide.overrides}
                    poner={(e) => setPost((p) => ponerEncuadre(p, indice, e))}
                    enRecuadro
                  />
                ) : null}
                {/* La idea de imagen es lo que habría cazado la foto del gimnasio:
                    dice qué debería mostrar el slide. Va como campo y no como
                    nota al pie porque hay que poder corregir lo que escribió la
                    IA, y porque un campo se lee y una nota al pie no. */}
                <label>Qué debería mostrar esta imagen</label>
                <input
                  value={slide.visual.ideaImagen ?? ''}
                  placeholder="niño con costras color miel alrededor de la boca"
                  onChange={(e) =>
                    cambiar({
                      visual: { ...slide.visual, ideaImagen: e.target.value || undefined },
                    } as Partial<Slide>)
                  }
                />

                <BuscadorFotos
                  slug={slug}
                  indice={indice}
                  onElegir={(ruta, credito) =>
                    setPost((p) => ponerFotoDeBanco(p, indice, ruta, credito))
                  }
                />

                <BuscadorClinicas
                  slug={slug}
                  onElegir={(ruta, credito) =>
                    setPost((p) => ponerFotoDeBanco(p, indice, ruta, credito))
                  }
                />

                <CamposCredito
                  credito={slide.visual.credito}
                  cambiar={(credito) =>
                    cambiar({ visual: { ...slide.visual, credito } } as Partial<Slide>)
                  }
                />
              </>
            ) : null}

            {slide.visual.clase === 'icono' ? (
              <>
                <div className="fila">
                  <div>
                    <label>Ícono</label>
                    <button className="boton" onClick={() => setBuscando(true)}>
                      {slide.visual.slug ? `cambiar · ${slide.visual.slug}` : 'buscar ícono…'}
                    </button>
                  </div>
                  <div style={{ flex: '0 0 92px' }}>
                    <label>Tamaño</label>
                    <input
                      value={slide.visual.tam ?? 260}
                      onChange={(e) =>
                        cambiar({
                          visual: { ...slide.visual, tam: Number(e.target.value) || 260 },
                        } as Partial<Slide>)
                      }
                    />
                  </div>
                </div>
                {!slide.visual.slug ? (
                  <p className="pista pista--aviso">
                    Falta elegir el ícono
                    {slide.visual.iconoSugerido ? ` · el brief sugiere “${slide.visual.iconoSugerido}”` : ''}.
                  </p>
                ) : null}

                {buscando ? (
                  <BuscadorIconos
                    sugerencia={slide.visual.iconoSugerido}
                    recientes={recientes}
                    paleta={paleta}
                    fondo={fondo}
                    onElegir={elegirIcono}
                    onCerrar={() => setBuscando(false)}
                  />
                ) : null}
              </>
            ) : null}

            <label>Emblema encima del título (slug, opcional)</label>
            <input
              value={slide.emblema?.slug ?? ''}
              onChange={(e) =>
                cambiar({ emblema: e.target.value ? { slug: e.target.value } : undefined } as Partial<Slide>)
              }
            />

            <label>Fuente citada</label>
            <input
              value={slide.fuente ?? ''}
              onChange={(e) => cambiar({ fuente: e.target.value || undefined } as Partial<Slide>)}
            />
          </>
        ) : null}

        {slide.tipo === 'lista' ? (
          <>
            <label>Título</label>
            <textarea rows={2} value={slide.titulo} onChange={(e) => cambiar({ titulo: e.target.value } as Partial<Slide>)} />
            <label>Puntos — uno por renglón, cuatro es el máximo cómodo</label>
            <textarea
              rows={6}
              value={slide.puntos.join('\n')}
              onChange={(e) =>
                cambiar({ puntos: e.target.value.split('\n').filter((p) => p.trim()) } as Partial<Slide>)
              }
            />
            <label>Fuente citada</label>
            <input
              value={slide.fuente ?? ''}
              onChange={(e) => cambiar({ fuente: e.target.value || undefined } as Partial<Slide>)}
            />
          </>
        ) : null}

        {slide.tipo === 'cierre' ? (
          <>
            <label>Línea grande (opcional) — acepta *itálica* y **negrita**</label>
            <textarea
              rows={2}
              value={slide.frase ?? ''}
              onChange={(e) => cambiar({ frase: e.target.value || undefined } as Partial<Slide>)}
            />
            <p className="pista">
              Lo demás de este slide se arma solo con los datos de proyecto.json.
            </p>
          </>
        ) : null}

        {slide.tipo !== 'cierre' ? (
          <Ajustes
            slide={slide}
            indice={indice}
            overrides={overrides}
            seleccion={seleccion}
            onSeleccion={onSeleccion}
            setPost={setPost}
          />
        ) : null}

        <button className="boton" onClick={() => setPost((p) => nuevoSlide(p, indice))}>
          + slide debajo
        </button>
      </div>
    </details>
  );
}

/**
 * El aviso del ajuste automático.
 *
 * Dice lo que hay que hacer, no lo que pasó. "Se encogió la letra" describe el
 * síntoma y deja al usuario sin saber qué hacer; el problema real es que el
 * texto es más largo de lo que cabe, y la solución es recortarlo.
 */
function Avisos({ aviso, slide }: { aviso?: EstadoAjuste; slide: Slide }) {
  if (!aviso?.tituloApretado && !aviso?.cuerpoApretado) return null;

  const cuerpo = slide.tipo === 'lista' ? 'los puntos' : 'el cuerpo';
  const que = [aviso.tituloApretado && 'el título', aviso.cuerpoApretado && cuerpo]
    .filter(Boolean)
    .join(' y ');

  return (
    <p className="aviso">
      Hay que recortar {que}: ya no cabe ni en el tamaño mínimo. Encogerlo más lo vuelve ilegible en
      un teléfono.
    </p>
  );
}

/** El modo de empuje y el contador de ajustes a mano. */
function Ajustes({
  slide,
  indice,
  overrides,
  seleccion,
  onSeleccion,
  setPost,
}: {
  slide: Slide;
  indice: number;
  overrides: number;
  seleccion: Seleccion | null;
  onSeleccion: (s: Seleccion | null) => void;
  setPost: (f: (p: Post) => Post) => void;
}) {
  if (slide.tipo === 'cierre') return null;
  const detalle = ajustesDe(slide)
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ');

  return (
    <div className="ajustes">
      <div className="fila">
        {(['bloque', 'titulo', 'cuerpo', 'media'] as const).map((parte) => (
          <button
            key={parte}
            className="boton sm"
            aria-pressed={seleccion?.parte === parte}
            onClick={() => onSeleccion(seleccion?.parte === parte ? null : { slide: indice, parte })}
          >
            {parte}
          </button>
        ))}
      </div>

      {overrides === 0 ? (
        <p className="pista">Sin ajustes a mano: este slide sale tal cual lo dice la plantilla.</p>
      ) : (
        <>
          <p className="pista">
            {overrides === 1 ? '1 ajuste a mano' : `${overrides} ajustes a mano`} · {detalle}
          </p>
          {overrides >= OVERRIDES_DEMASIADOS ? (
            <p className="aviso">
              Este slide ya junta {overrides} ajustes a mano. Si te pasa en varios slides, lo que está
              mal es el valor de la plantilla, no este slide: súbelo a plantillas/clinica/tokens.ts.
            </p>
          ) : null}
          <button className="boton" onClick={() => setPost((p) => limpiarOverrides(p, indice))}>
            quitar los ajustes
          </button>
        </>
      )}
    </div>
  );
}

type ValoresEncuadre = { fotoX?: number; fotoY?: number; fotoZoom?: number };

/**
 * El encuadre de la foto de fondo: qué parte queda a la vista y cuánto se
 * acerca. Ver plantillas/encuadre.ts y lib/foco.ts.
 *
 * Cuando la foto cambia —del buscador, subida, arrastrada— se encuadra sola.
 * Al abrir el editor no: un post ya aprobado no debe cambiar por mirarlo.
 */
function Encuadre({
  foto,
  ov,
  poner,
  enRecuadro = false,
}: {
  foto: string;
  ov: ValoresEncuadre | undefined;
  poner: (e: ValoresEncuadre | undefined) => void;
  /**
   * La foto de un slide de contenido: va en un recuadro de tamaño variable,
   * así que no hay zoom (agrandaría el recuadro) ni automático (calcula para
   * la vista de la portada). Solo se mueve.
   */
  enRecuadro?: boolean;
}) {
  const api = useApi();
  const [calculando, setCalculando] = useState(false);
  const [error, setError] = useState<string>();
  const anterior = useRef(foto);

  async function automatico() {
    setCalculando(true);
    setError(undefined);
    try {
      const r = await fetch(api('/fotos/encuadre'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ src: foto }),
      });
      const c = await r.json();
      if (!r.ok) throw new Error(c.error);
      poner({ fotoX: c.fotoX, fotoY: c.fotoY });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo encuadrar.');
    } finally {
      setCalculando(false);
    }
  }

  useEffect(() => {
    if (anterior.current === foto) return;
    anterior.current = foto;
    if (foto !== FOTO_PENDIENTE && !enRecuadro) void automatico();
    // Solo cuando cambia la foto; `automatico` lee la foto nueva.
  }, [foto]); // eslint-disable-line react-hooks/exhaustive-deps

  const x = ov?.fotoX ?? 50;
  const y = ov?.fotoY ?? 50;
  const zoom = ov?.fotoZoom ?? 1;
  const mover = (cambio: ValoresEncuadre) =>
    poner({ fotoX: x, fotoY: y, ...(enRecuadro ? {} : { fotoZoom: zoom }), ...cambio });

  return (
    <div className="encuadre">
      <label>Encuadre de la foto</label>
      <label className="encuadre__fila">
        <span>← →</span>
        <input type="range" min={0} max={100} step={1} value={x} onChange={(e) => mover({ fotoX: Number(e.target.value) })} />
      </label>
      <label className="encuadre__fila">
        <span>↑ ↓</span>
        <input type="range" min={0} max={100} step={1} value={y} onChange={(e) => mover({ fotoY: Number(e.target.value) })} />
      </label>
      {enRecuadro ? null : (
        <label className="encuadre__fila">
          <span>zoom</span>
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.05}
            value={zoom}
            onChange={(e) => mover({ fotoZoom: Number(e.target.value) })}
          />
        </label>
      )}
      <div className="fila">
        {enRecuadro ? null : (
          <button type="button" className="boton sm" onClick={() => void automatico()} disabled={calculando}>
            {calculando ? 'buscando el foco…' : 'Automático'}
          </button>
        )}
        <button type="button" className="boton sm" onClick={() => poner(undefined)} disabled={ov?.fotoX === undefined && ov?.fotoY === undefined && ov?.fotoZoom === undefined}>
          como venía
        </button>
      </div>
      {error ? <p className="aviso">{error}</p> : null}
    </div>
  );
}

function Imagen({ ruta }: { ruta?: string }) {
  return (
    <p className="pista">
      {ruta && ruta !== FOTO_PENDIENTE ? (
        <>
          Imagen: <code>{ruta}</code>
        </>
      ) : (
        'Sin imagen.'
      )}{' '}
      Arrástrala sobre el slide de la derecha para cambiarla.
    </p>
  );
}

/**
 * De dónde salió la foto y bajo qué términos.
 *
 * Se pregunta aquí, cuando la foto se pone, porque es el único momento en que
 * alguien lo sabe. Un mes después, mirando el JSON, ya nadie se acuerda de si
 * esa imagen era de banco, del consultorio o de una búsqueda.
 *
 * El crédito llega al JSON solo cuando están la fuente y la licencia. Uno a
 * medias es peor que ninguno: parece registrado y no dice lo que hace falta.
 */
function CamposCredito({
  credito,
  cambiar,
}: {
  credito?: Credito;
  cambiar: (c: Credito | undefined) => void;
}) {
  const [c, setC] = useState<Partial<Credito>>(credito ?? {});

  const poner = (campo: keyof Credito, valor: Credito[keyof Credito]) => {
    const nuevo = { ...c, [campo]: valor || undefined };
    setC(nuevo);
    cambiar(nuevo.fuente && nuevo.licencia ? (nuevo as Credito) : undefined);
  };

  const aMedias = Boolean(c.fuente) !== Boolean(c.licencia);

  return (
    <>
      <div className="fila">
        <div>
          <label>De dónde salió</label>
          <input
            value={c.fuente ?? ''}
            placeholder="Unsplash, consultorio…"
            onChange={(e) => poner('fuente', e.target.value)}
          />
        </div>
        <div>
          <label>Licencia</label>
          <input
            value={c.licencia ?? ''}
            placeholder="Unsplash License, propia…"
            onChange={(e) => poner('licencia', e.target.value)}
          />
        </div>
      </div>

      {aMedias ? (
        <p className="pista pista--aviso">
          Faltan las dos para que el crédito se guarde: {c.fuente ? 'la licencia' : 'de dónde salió'}.
        </p>
      ) : null}

      <div className="fila">
        <div>
          <label>Autor (si la licencia pide crédito)</label>
          <input value={c.autor ?? ''} onChange={(e) => poner('autor', e.target.value)} />
        </div>
        <div>
          <label>Enlace al original</label>
          <input
            value={c.url ?? ''}
            placeholder="https://…"
            onChange={(e) => poner('url', e.target.value)}
          />
        </div>
      </div>

      <label>Consentimiento — la referencia del documento, no un "sí"</label>
      <input
        value={c.consentimiento?.referencia ?? ''}
        placeholder="expediente 218, consentimiento del 2026-03-04"
        onChange={(e) =>
          poner(
            'consentimiento',
            e.target.value
              ? { referencia: e.target.value, fecha: new Date().toISOString().slice(0, 10) }
              : undefined,
          )
        }
      />
      <p className="pista">
        Se guarda para poder buscarlo: el consentimiento se puede retirar, y ese día hay que
        encontrar en qué carruseles salió la foto. <code>npm run consentimiento</code> los lista.
      </p>
    </>
  );
}

/**
 * Subir una imagen propia al slide: la que tomó el doctor, la de un libro o un
 * estudio que la cuenta puede usar, la que llegó por WhatsApp.
 *
 * Es lo mismo que arrastrarla encima del slide, con un botón que se encuentra
 * sin saber que se puede arrastrar. La imagen queda con `CREDITO_PROPIO`, así
 * que el carrusel puede pasar a aprobado sin llenar nada más; si se sabe de
 * dónde salió, se escribe abajo, en fuente y licencia.
 *
 * Lo que sugirió el algoritmo no se toca hasta que se sube otra: los buscadores
 * de abajo siguen ahí para volver a una foto de banco.
 */
function SubirPropia({ onSubir, subiendo }: { onSubir: (archivo: File) => void; subiendo: boolean }) {
  const entrada = useRef<HTMLInputElement>(null);
  return (
    <div className="subir-propia">
      <button className="boton sm" data-subir-propia onClick={() => entrada.current?.click()} disabled={subiendo}>
        {subiendo ? 'subiendo…' : 'Subir mi imagen'}
      </button>
      <span className="pista">o arrástrala encima del slide</span>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          if (archivo) onSubir(archivo);
          // Para poder volver a elegir el mismo archivo si algo falló.
          e.target.value = '';
        }}
      />
    </div>
  );
}
