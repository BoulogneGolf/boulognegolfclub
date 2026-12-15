// Trae las últimas novedades de la AAG (feed público) y las guarda en data/aag.json.
// Lo corre GitHub Actions una vez por día. No necesita claves.
import { writeFile, mkdir } from "node:fs/promises";

const FEED = "https://www.aag.org.ar/feed/";
const MAX = 12;

const limpiar = (s) =>
  s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#8230;|&hellip;/g, "…")
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&#8211;|&#8212;/g, "-")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#\d+;/g, "")
    .replace(/\s+/g, " ")
    .trim();

const campo = (item, tag) => {
  const m = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? m[1] : "";
};

const res = await fetch(FEED, { headers: { "User-Agent": "Mozilla/5.0 (club site news reader)" } });
if (!res.ok) throw new Error(`El feed respondió ${res.status}`);
const xml = await res.text();

const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, MAX).map(([, it]) => {
  const desc = campo(it, "description");
  const img = desc.match(/<img[^>]+src="([^"]+)"/);
  let resumen = limpiar(desc).replace(/La entrada .*$/i, "").trim();
  if (resumen.length > 170) resumen = resumen.slice(0, 170).replace(/\s+\S*$/, "") + "…";
  const link = limpiar(campo(it, "link")).split("?")[0];
  return {
    titulo: limpiar(campo(it, "title")),
    link,
    fecha: new Date(limpiar(campo(it, "pubDate"))).toISOString().slice(0, 10),
    resumen,
    imagen: img ? img[1] : "",
  };
});

if (!items.length) throw new Error("El feed vino vacío; no se pisa el archivo.");

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../data/aag.json", import.meta.url),
  JSON.stringify({ actualizado: new Date().toISOString(), items }, null, 1) + "\n"
);
console.log(`Guardadas ${items.length} novedades de la AAG`);
