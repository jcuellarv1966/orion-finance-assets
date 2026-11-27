"use client";

import Image from "next/image";
import { useState } from "react";
import {
  BookOpen,
  LayoutGrid,
  PiggyBank,
  SearchX,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";

const CATEGORIAS = ["Todos", "Mercados", "Ahorro", "Glosario"] as const;
type Categoria = (typeof CATEGORIAS)[number];

type Material = {
  titulo: string;
  categoria: Exclude<Categoria, "Todos">;
  resumen: string;
  imagen: string;
  alt: string;
  detalle: string;
  claves: string[];
  fuente: string;
  lectura: string;
};

const ICONOS = {
  Todos: LayoutGrid,
  Mercados: TrendingUp,
  Ahorro: PiggyBank,
  Glosario: BookOpen,
} as const;

const MATERIALES: Material[] = [
  {
    titulo: "Cómo leer un mercado", categoria: "Mercados",
    resumen: "Conceptos básicos de oferta, demanda y liquidez.",
    imagen: "/images/mercados-orion.jpg", alt: "Gráfico de precios con velas japonesas",
    detalle: "Un mercado se mueve por la interacción entre quienes desean comprar y quienes desean vender. Observar volumen, liquidez y tendencia ayuda a interpretar movimientos sin atribuirles una causa única.",
    claves: ["La demanda sostiene los precios cuando supera a la oferta.", "La liquidez permite operar sin alterar significativamente el precio.", "Una tendencia no garantiza resultados futuros."],
    fuente: "Glosario de Términos Económicos · BCRP", lectura: "4 min",
  },
  {
    titulo: "Riesgo y volatilidad", categoria: "Mercados",
    resumen: "Diferencias entre riesgo esperado y pérdida realizada.",
    imagen: "/images/cartera-orion.jpg", alt: "Panel de análisis de cartera en una pantalla",
    detalle: "La volatilidad mide la variación de precios en un periodo, mientras que el riesgo considera la posibilidad de pérdidas permanentes. No son conceptos intercambiables.",
    claves: ["Mayor volatilidad implica variaciones más amplias.", "El riesgo incluye la probabilidad de pérdida definitiva.", "La diversificación reduce riesgo específico, no el riesgo de mercado."],
    fuente: "Glosario de Términos Económicos · BCRP", lectura: "5 min",
  },
  {
    titulo: "Fondo de emergencia", categoria: "Ahorro",
    resumen: "Por qué separar liquidez antes de invertir.",
    imagen: "/images/ahorro-orion.jpg", alt: "Plant pequeño creciendo sobre monedas",
    detalle: "Un fondo de emergencia es liquidez disponible para imprevistos. Se mantiene en instrumentos de bajo riesgo y fácil acceso, separados del patrimonio invertido.",
    claves: ["Se calcula en meses de gastos esenciales.", "Debe estar disponible sin penalizaciones relevantes.", "Evita vender inversiones en momentos adversos."],
    fuente: "Educación financiera · Indecopi / BCRP", lectura: "4 min",
  },
  {
    titulo: "Ahorro programado", categoria: "Ahorro",
    resumen: "Hábitos y periodicidad en la construcción de ahorro.",
    imagen: "/images/ahorro-orion.jpg", alt: "Plant pequeño creciendo sobre monedas",
    detalle: "Ahorrar de forma periódica y automática reduce la dependencia de la voluntad. El hábito importa más que el monto inicial.",
    claves: ["Define un monto alcanzable y constante.", "Separa el ahorro del gasto corriente.", "Revisa el objetivo cada cierto tiempo."],
    fuente: "Educación financiera · Indecopi", lectura: "3 min",
  },
  {
    titulo: "TEA y TCEA", categoria: "Glosario",
    resumen: "Cómo comparar tasas en productos financieros.",
    imagen: "/images/glosario-orion.jpg", alt: "Persona tomando notas con una libreta",
    detalle: "La TEA es la tasa efectiva anual y refleja intereses. La TCEA incorpora además comisiones y gastos, por eso es una medida más completa del costo total.",
    claves: ["Compara siempre la TCEA en créditos.", "La TEA puede subestimar el costo real.", "Ambas tasas se expresan en términos anuales."],
    fuente: "SBS · Glosario financiero / BCRP", lectura: "5 min",
  },
  {
    titulo: "Pagaré mercantil", categoria: "Glosario",
    resumen: "Definición, vencimiento y obligaciones del emisor.",
    imagen: "/images/documentos-orion.jpg", alt: "Documentos financieros y calculadora sobre una mesa",
    detalle: "El pagaré es un título de crédito mediante el cual el emisor promete pagar una suma en una fecha determinada. Su contenido y vencimiento deben verificarse antes de aceptarlo.",
    claves: ["Identifica al emisor y al beneficiario.", "Revisa fecha de vencimiento y tasa pactada.", "La retención de intereses se rige por norma tributaria."],
    fuente: "SUNAT · PDT 0617 Otras Retenciones", lectura: "6 min",
  },
  {
    titulo: "Oferta, demanda y precio", categoria: "Mercados",
    resumen: "Cómo interactúan la escasez y el interés en el precio.",
    imagen: "/images/mercados-orion.jpg", alt: "Gráfico de precios con velas japonesas",
    detalle: "Cuando un bien es escaso y muchos lo desean, el precio tiende a subir. Si la oferta se normaliza o el interés cae, el precio puede ajustarse a la baja.",
    claves: ["El precio es una señal, no una predicción.", "La escasez temporal genera presión alcista.", "El equilibrio cambia con nueva información."],
    fuente: "Glosario de Términos Económicos · BCRP", lectura: "4 min",
  },
  {
    titulo: "Liquidez y volumen operado", categoria: "Mercados",
    resumen: "Por qué importa poder comprar o vender sin impacto.",
    imagen: "/images/cartera-orion.jpg", alt: "Panel de análisis de cartera en una pantalla",
    detalle: "La liquidez indica con qué facilidad se puede convertir un activo en efectivo. El volumen diario es una referencia práctica para estimarla.",
    claves: ["Alta liquidez reduce el riesgo de salida forzada.", "Un volumen bajo amplía diferencias de precio.", "La liquidez puede cambiar en escenarios de estrés."],
    fuente: "Glosario de Términos Económicos · BCRP", lectura: "4 min",
  },
  {
    titulo: "Diversificación y correlación", categoria: "Mercados",
    resumen: "Repartir el riesgo entre activos que no se mueven igual.",
    imagen: "/images/institucional-orion.jpg", alt: "Oficina institucional luminosa y minimalista",
    detalle: "Diversificar no es acumular muchos activos, sino combinar exposiciones con correlaciones distintas. Así se reduce el riesgo propio de un solo emisor o sector.",
    claves: ["La correlación mide cuánto se mueven juntos dos activos.", "Diversificar no elimina el riesgo de mercado.", "La concentración incrementa la vulnerabilidad."],
    fuente: "Material educativo · BCRP / SBS", lectura: "6 min",
  },
  {
    titulo: "Ciclos económicos", categoria: "Mercados",
    resumen: "Expansión, desaceleración y su efecto en los mercados.",
    imagen: "/images/mercados-orion.jpg", alt: "Gráfico de precios con velas japonesas",
    detalle: "La actividad económica alterna fases de expansión y contracción. Estas fases influyen en tasas, utilidades y apetito por riesgo, aunque no determinan el resultado de cada inversión.",
    claves: ["No todas las industrias reacciones igual.", "Las tasas suelen moverse en respuesta a la inflación.", "Evita decisiones basadas solo en un indicador."],
    fuente: "BCRP · Informe de inflación y glosario", lectura: "5 min",
  },
  {
    titulo: "Presupuesto 50/30/20", categoria: "Ahorro",
    resumen: "Una referencia sencilla para ordenar ingresos.",
    imagen: "/images/ahorro-orion.jpg", alt: "Plant pequeño creciendo sobre monedas",
    detalle: "La regla 50/30/20 propone destinar aproximadamente la mitad de los ingresos a necesidades, un tercio a deseos y el resto a ahorro y objetivos.",
    claves: ["Es una guía, no una norma rígida.", "Primero cubre necesidades esenciales.", "Ajusta los porcentajes a tu realidad."],
    fuente: "Educación financiera · Indecopi", lectura: "4 min",
  },
  {
    titulo: "Interés compuesto", categoria: "Ahorro",
    resumen: "Cuando el rendimiento genera nuevos rendimientos.",
    imagen: "/images/glosario-orion.jpg", alt: "Persona tomando notas con una libreta",
    detalle: "El interés compuesto surge cuando los intereses generados se suman al capital y empiezan a producir intereses a su vez. El tiempo es su principal aliado.",
    claves: ["Reinvertir acelera el crecimiento del capital.", "Las comisiones pueden reducir el efecto.", "Las proyecciones no garantizan rendimientos."],
    fuente: "BCRP · Glosario de términos económicos", lectura: "5 min",
  },
  {
    titulo: "Inflación y poder adquisitivo", categoria: "Ahorro",
    resumen: "Por qué un mismo monto compra menos con el tiempo.",
    imagen: "/images/seminarios-orion.jpg", alt: "Público asistiendo a una charla educativa",
    detalle: "La inflación es el aumento generalizado y sostenido de precios. Reduce el poder adquisitivo del dinero si los ingresos no crecen al mismo ritmo.",
    claves: ["El BCRP publica la inflación oficial.", "Compara rendimientos frente a inflación.", "El valor nominal no siempre refleja el real."],
    fuente: "BCRP · Glosario e informes de inflación", lectura: "5 min",
  },
  {
    titulo: "Fondo de emergencia: cuántos meses", categoria: "Ahorro",
    resumen: "Cómo estimar un colchón adecuado a tu situación.",
    imagen: "/images/ahorro-orion.jpg", alt: "Plant pequeño creciendo sobre monedas",
    detalle: "El número de meses depende de la estabilidad de ingresos y de los gastos fijos. Una referencia habitual es entre tres y seis meses de gastos esenciales.",
    claves: ["Incluye renta, alimentación y servicios.", "Ingresos variables requieren un colchón mayor.", "Revísalo tras cambios relevantes."],
    fuente: "Educación financiera · Indecopi", lectura: "4 min",
  },
  {
    titulo: "Comisión y spread", categoria: "Glosario",
    resumen: "Costos que no aparecen en la tasa anunciada.",
    imagen: "/images/documentos-orion.jpg", alt: "Documentos financieros y calculadora sobre una mesa",
    detalle: "La comisión es un cargo explícito y el spread es la diferencia entre precio de compra y de venta. Ambos afectan el resultado final de una operación.",
    claves: ["Revisa comisiones antes de operar.", "El spread es un costo implícito.", "La TCEA suele reflejar mejor estos costos."],
    fuente: "SBS · Glosario financiero", lectura: "4 min",
  },
  {
    titulo: "Rendimiento vs rentabilidad", categoria: "Glosario",
    resumen: "Dos palabras que no significan lo mismo.",
    imagen: "/images/glosario-orion.jpg", alt: "Persona tomando notas con una libreta",
    detalle: "El rendimiento mide el resultado de un activo en un periodo; la rentabilidad suele expresar ese resultado frente al capital invertido o frente a un referente.",
    claves: ["Verifica siempre el periodo de medición.", "Compara contra un benchmark comparable.", "Distinguir conceptos evita confusiones."],
    fuente: "BCRP · Glosario de términos económicos", lectura: "3 min",
  },
  {
    titulo: "Volatilidad y desviación estándar", categoria: "Glosario",
    resumen: "Cómo se mide la dispersión de los resultados.",
    imagen: "/images/cartera-orion.jpg", alt: "Panel de análisis de cartera en una pantalla",
    detalle: "La desviación estándar cuánto se apartan los observaciones de su promedio. Es una forma común de aproximar la volatilidad histórica de un activo.",
    claves: ["Mide dispersión, no dirección.", "Se basa en datos pasados.", "Debe complementarse con otros indicadores."],
    fuente: "Material educativo · BCRP / SBS", lectura: "6 min",
  },
  {
    titulo: "Tasa libre de riesgo", categoria: "Glosario",
    resumen: "La referencia basal para evaluar otras inversiones.",
    imagen: "/images/institucional-orion.jpg", alt: "Oficina institucional luminosa y minimalista",
    detalle: "Es la tasa que se considera exenta de riesgo de incumplimiento en un plazo determinado. Sirve como referencia para exigir primas de riesgo mayores.",
    claves: ["Depende del plazo y la moneda.", "No implica ausencia de inflación.", "Es solo un punto de comparación."],
    fuente: "BCRP · Glosario de términos económicos", lectura: "4 min",
  },
];

/** S3-04 · Biblioteca con 18 materiales, filtros y vista de detalle accesible. */
export function Biblioteca() {
  const [filtro, setFiltro] = useState<Categoria>("Todos");
  const [seleccionado, setSeleccionado] = useState<Material | null>(null);
  const visibles =
    filtro === "Todos" ? MATERIALES : MATERIALES.filter((m) => m.categoria === filtro);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
        {CATEGORIAS.map((categoria) => {
          const Icono = ICONOS[categoria];
          const activo = filtro === categoria;
          return (
            <button
              key={categoria}
              type="button"
              onClick={() => setFiltro(categoria)}
              aria-pressed={activo}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                activo
                  ? "border-orion bg-orion text-white"
                  : "border-line bg-white text-ink-muted hover:border-orion hover:text-orion"
              }`}
            >
              <Icono size={16} aria-hidden="true" />
              {categoria}
            </button>
          );
        })}
      </div>

      <p className="text-sm text-ink-muted">
        {visibles.length} materiales disponibles · selecciona una tarjeta para ver el detalle.
      </p>

      {visibles.length === 0 ? (
        <EmptyState
          title="No hay material en esta categoría"
          description="Prueba con otra categoría o vuelve a consultar más adelante."
          icon={<SearchX size={24} strokeWidth={1.75} />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-6">
          {visibles.map((material) => {
            const Icono = ICONOS[material.categoria];
            return (
              <button
                key={material.titulo}
                type="button"
                onClick={() => setSeleccionado(material)}
                aria-label={`Ver detalle de ${material.titulo}`}
                className="rounded-[var(--radius-card)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orion"
              >
                <Card padded={false} className="h-full overflow-hidden">
                  <div className="relative h-28 overflow-hidden">
                    <Image
                      src={material.imagen}
                      alt={material.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg bg-white/90 text-orion shadow-sm"
                    >
                      <Icono size={18} strokeWidth={1.75} />
                    </span>
                  </div>
                  <div className="p-5">
                    <Badge tone="info">{material.categoria}</Badge>
                    <h2 className="mt-3 text-base font-semibold text-orion-dark">
                      {material.titulo}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-ink-muted">{material.resumen}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-orion">
                      Ver detalle →
                    </span>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <p className="text-sm leading-6 text-ink-muted">
        Material revisado por Cumplimiento. Solo fines educativos; no constituye
        recomendación de inversión.
      </p>

      <Modal
        open={seleccionado !== null}
        onClose={() => setSeleccionado(null)}
        title={seleccionado?.titulo ?? ""}
        footer={
          <Button variant="secondary" onClick={() => setSeleccionado(null)}>
            Cerrar
          </Button>
        }
      >
        {seleccionado ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">{seleccionado.categoria}</Badge>
              <span className="text-sm text-ink-muted">{seleccionado.lectura} de lectura</span>
            </div>
            <p>{seleccionado.detalle}</p>
            <div>
              <p className="font-semibold text-orion-dark">Puntos clave</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {seleccionado.claves.map((clave) => (
                  <li key={clave}>{clave}</li>
                ))}
              </ul>
            </div>
            <p className="text-sm text-ink-muted">Fuente: {seleccionado.fuente}</p>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
