// Armado común de todas las páginas públicas: encabezado, pie y contenido que viene de la base.
(function () {
  const BGC = window.BGC;
  const cfg = window.BGC_CONFIG || {};
  const D = BGC.datos;
  const $ = (s, r = document) => r.querySelector(s);

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const parrafos = (t) =>
    String(t || "")
      .split(/\n\s*\n/)
      .filter((p) => p.trim())
      .map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`)
      .join("");
  // Texto con formato simple (cartas): "## " subtítulo, "### " frase citada, "- " lista,
  // **negrita**, y un párrafo entero entre _guiones bajos_ va en cursiva.
  const negrita = (s) => s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const prosaRica = (t) =>
    String(t || "")
      .replace(/\r/g, "")
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean)
      .map((b) => {
        const e = esc(b);
        if (e.startsWith("### ")) return `<h3 class="cita">${negrita(e.slice(4))}</h3>`;
        if (e.startsWith("## ")) return `<h2>${negrita(e.slice(3))}</h2>`;
        const lineas = e.split("\n");
        if (lineas.every((l) => /^- /.test(l))) return `<ul>${lineas.map((l) => `<li>${negrita(l.slice(2))}</li>`).join("")}</ul>`;
        if (/^_[\s\S]+_$/.test(e)) return `<p class="cierre"><em>${negrita(e.slice(1, -1)).replace(/\n/g, "<br>")}</em></p>`;
        return `<p>${negrita(e).replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
  const MESES =["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const fecha = (f) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || "");
    return m ? `${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}` : "";
  };
  const linkSeguro = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  Object.assign(BGC, { esc, parrafos, fecha, linkSeguro });

  const LOGO = `<svg class="logo" viewBox="0 0 40 56" aria-hidden="true"><path d="M4 2h32v40L20 35 4 42z" fill="#1b1f8a"/><path d="M20 2v52M7 12l26 22M33 12 7 34" stroke="#8c1c2c" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>`;

  const IG = `<svg class="ig-logo" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>`;

  const WA = `<svg class="ig-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.2c-.3 0-.6.1-.8.4-.3.4-.8 1-.8 2 0 1.100.8 2.300 1.900 3.500 1.200 1.200 2.600 2 3.700 2.200.9.200 1.700-.2 2.200-.8.2-.3.3-.7.2-.9l-1.600-.9c-.2-.1-.5 0-.6.1l-.6.7c-.1.2-.4.2-.6.1-.9-.4-2-1.400-2.500-2.300-.1-.2-.1-.4.1-.6l.5-.6c.1-.2.2-.4.1-.6l-.7-1.800c-.1-.3-.3-.5-.5-.5z" fill="currentColor"/></svg>`;
  // Link para abrir un chat de WhatsApp con ese número (solo los dígitos)
  const linkWa = (n) => { const d = String(n || "").replace(/\D/g, ""); return d.length >= 8 ? "https://wa.me/" + d : ""; };

  // Una novedad: la imagen se muestra entera (sirve la misma placa vertical que se manda por WhatsApp)
  const tarjetaNovedad = (n) => {
    const l = linkSeguro(n.link);
    return `<article class="nov">
      ${n.foto_url ? `<a class="nov-img" href="${esc(BGC.ruta(n.foto_url))}" target="_blank" rel="noopener"><img src="${esc(BGC.ruta(n.foto_url))}" alt="${esc(n.titulo)}" loading="lazy"></a>` : ""}
      <div class="nov-txt"><time>${esc(fecha(n.fecha))}</time><h2>${esc(n.titulo)}</h2>${parrafos(n.texto)}
      ${l ? `<a class="btn btn-linea" href="${esc(l)}" target="_blank" rel="noopener">Ver más</a>` : ""}</div>
    </article>`;
  };

  const NAV = [
    ["historia.html", "Historia", "historia"],
    ["situacion.html", "Defendiendo nuestro Club", "situacion", "nav-defensa"],
    ["novedades.html", "Novedades", "novedades"],
    ["cancha.html", "Cancha", "cancha"],
    ["fotos.html", "Fotos", "fotos"],
    ["reglas.html", "Reglas", "reglas"],
    ["aag.html", "AAG", "aag"],
    ["info.html", "Información útil", "info"],
    ["envianos.html", "Sumate", "envianos"],
  ];

  function encabezado(activa) {
    const links = NAV.map(([h, t, k, c]) => `<a href="${h}"${c ? ` class="${c}"` : ""}${k === activa ? ' aria-current="page"' : ""}>${t}</a>`).join("");
    const h = document.createElement("header");
    h.className = "cab";
    h.innerHTML = `
      <div class="cab-in">
        <a class="marca" href="index.html">${LOGO}<span><b>Boulogne</b> Golf Club</span></a>
        <nav class="nav" id="nav" aria-label="Secciones">${links}</nav>
        <a class="btn btn-reservas" href="${esc(cfg.reservasUrl)}">Reservas<span class="largo"> y resultados</span></a>
        <button class="menu-btn" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
      </div>`;
    document.body.prepend(h);
    const b = $(".menu-btn", h);
    b.addEventListener("click", () => {
      const ab = h.classList.toggle("abierto");
      b.setAttribute("aria-expanded", ab);
    });
    if (BGC.modo === "demo") {
      const a = document.createElement("div");
      a.className = "aviso-demo";
      a.textContent = "Versión de prueba: el contenido es de muestra.";
      document.body.prepend(a);
    }
  }

  async function pie() {
    const info = await D.ajuste("info").catch(() => ({}));
    const f = document.createElement("footer");
    f.className = "pie";
    f.innerHTML = `
      <div class="pie-in">
        <div>
          <div class="marca marca-pie">${LOGO}<span><b>Boulogne</b> Golf Club</span></div>
          <p class="pie-lema">Cancha popular. Club de vecinos.</p>
        </div>
        <div>
          <h3>Dónde estamos</h3>
          <p>${esc(info.direccion || "")}</p>
          ${info.telefono ? `<p><a href="tel:${esc(info.telefono.replace(/[^+\d]/g, ""))}">${esc(info.telefono)}</a></p>` : ""}
          ${linkWa(info.whatsapp) ? `<p><a class="pie-ig" href="${esc(linkWa(info.whatsapp))}" target="_blank" rel="noopener">${WA} WhatsApp ${esc(info.whatsapp)}</a></p>` : ""}
          ${info.email ? `<p><a href="mailto:${esc(info.email)}">${esc(info.email)}</a></p>` : ""}
        </div>
        <div>
          <h3>Accesos</h3>
          <p><a href="${esc(cfg.reservasUrl)}">Reservas y resultados</a></p>
          <p><a href="cancha.html">Condiciones de la cancha</a></p>
          <p><a href="historia.html">Historia del club</a></p>
          <p><a href="situacion.html">La Municipalidad vs. nuestro club</a></p>
          <p><a href="envianos.html">Sumate con tus novedades</a></p>
          ${linkSeguro(cfg.instagramUrl) ? `<p><a class="pie-ig" href="${esc(cfg.instagramUrl)}" target="_blank" rel="noopener">${IG} Instagram del club</a></p>` : ""}
        </div>
      </div>
      <div class="pie-fin"><span>© ${new Date().getFullYear()} Boulogne Golf Club</span><a href="admin/">Administración</a></div>`;
    document.body.append(f);
  }

  const ESTADOS = {
    abierta: ["Abierta", "ok"],
    restricciones: ["Abierta con restricciones", "medio"],
    cerrada: ["Cerrada", "mal"],
  };
  BGC.ESTADOS = ESTADOS;

  const CARTAS = {
    vecinos: { titulo: "Carta abierta a los vecinos de Boulogne", bajada: "El mensaje del club a su barrio.", pdf: "assets/docs/carta-abierta-vecinos-de-boulogne.pdf", publicada: "Noviembre de 2026" },
    municipio: { titulo: "Carta abierta a la Municipalidad de San Isidro", bajada: "El planteo del club a las autoridades.", pdf: "assets/docs/carta-abierta-municipalidad-de-san-isidro.pdf", publicada: "Noviembre de 2026" },
  };

  // Primer párrafo de cada carta (sin títulos ni marcas), para la vista previa
  function previa(k) {
    const t = String(((window.BGC_CARTAS || {})[k] || {}).texto || "");
    const p = t.split(/\n\s*\n/).map((s) => s.trim()).find((s) => s.length > 90 && !/^#|^-/.test(s)) || "";
    const limpio = p.replace(/\*\*|_/g, "").replace(/\s+/g, " ");
    return limpio.length > 260 ? limpio.slice(0, 250).replace(/\s\S*$/, "") + "…" : limpio;
  }

  // Tarjetas de las dos cartas, con vista previa, link para leerlas y PDF para descargar
  function tarjetasCartas() {
    return Object.entries(CARTAS)
      .map(([k, c]) => `<article class="carta">
          <small>Carta abierta · ${c.publicada}</small><h3>${c.titulo}</h3>
          <p class="previa">${esc(previa(k)) || c.bajada}</p>
          <div class="carta-acc"><a class="btn btn-linea" href="carta.html?c=${k}">Leer la carta</a><a class="btn btn-texto" href="${c.pdf}" download>Descargar PDF ↓</a></div>
        </article>`)
      .join("");
  }

  // Bloque "Seguinos y apoyanos en las redes" (si todavía no está cargado el link, no se muestra).
  // Si hay un posteo cargado (instagramPostUrl), invita a darle Like y compartirlo.
  function bloqueIG(el) {
    if (!el) return;
    const u = linkSeguro(cfg.instagramUrl);
    const post = linkSeguro(cfg.instagramPostUrl);
    if (!u) { el.remove(); return; }
    const usuario = u.replace(/\/+$/, "").split("/").pop();
    el.innerHTML = `<div class="ig">
        <div class="ig-cab">${IG}<div><b>¡Seguinos y apoyanos en las redes!</b>
          <p>${post ? "Dale Like y compartí el posteo de nuestra carta abierta a la Municipalidad: así nuestro reclamo llega a más gente que nos apoya." : "Cuanta más gente nos acompañe, más lejos llega nuestro reclamo."}</p></div></div>
        <div class="ig-acc">
          <a href="${esc(u)}" target="_blank" rel="noopener">Seguir a @${esc(usuario)}</a>
          ${post ? `<a href="${esc(post)}" target="_blank" rel="noopener">♥ Like y compartir el posteo</a>` : ""}
        </div>
      </div>`;
  }

  // ---------- PÁGINAS ----------
  const paginas = {
    async inicio() {
      carrusel($("#carrusel"));
      const [fotos, cond, info, novs] = await Promise.all([
        D.listar("fotos", { orden: "orden", asc: true }),
        D.ajuste("condiciones"),
        D.ajuste("info").catch(() => ({})),
        D.listar("novedades", { orden: "fecha", soloPublicadas: true, limite: 1 }).catch(() => []),
      ]);
      // Última novedad del club (si no hay ninguna publicada, la sección no se muestra)
      if (novs.length) {
        $("#ultima-nov").innerHTML = tarjetaNovedad(novs[0]);
        $("#ultima").hidden = false;
      }
      // Condiciones de la cancha y horarios
      const [txt, cls] = ESTADOS[cond.estado] || ESTADOS.abierta;
      const hor = String(info.horarios || "").trim();
      $("#estado").innerHTML = `
        <span class="punto ${cls}"></span>
        <div><small>Condiciones de la cancha${cond.fecha ? " · " + esc(fecha(cond.fecha)) : ""}</small><strong>${esc(cond.titulo || txt)}</strong></div>
        <div class="horarios"><small>Horarios</small><p>${hor ? esc(hor).replace(/\n/g, "<br>") : "A confirmar"}</p></div>
        <a href="cancha.html" class="flecha">Ver detalle</a>`;
      // Mosaico de fotos (sin repetir las del carrusel)
      const enCarrusel = [...document.querySelectorAll(".diapo img")].map((i) => i.getAttribute("src").split("/").pop());
      const resto = fotos.filter((f) => !enCarrusel.includes(String(f.url).split("/").pop()));
      const port = resto.filter((f) => f.portada);
      const elegir = (album, n) => resto.filter((f) => f.album === album && !port.includes(f)).slice(0, n);
      const mosaico = [...port, ...elegir("La cancha", 2), ...elegir("Escuela y torneos", 3), ...elegir("Vida de club", 2), ...elegir("Archivo del club", 3)].slice(0, 8);
      $("#mosaico").innerHTML = (mosaico.length >= 8 ? mosaico : fotos.slice(0, 8))
        .map((f) => `<a href="fotos.html" class="mos"><img src="${esc(BGC.ruta(f.url_chica || f.url))}" alt="${esc(f.titulo || "Foto del club")}" loading="lazy"></a>`)
        .join("");
    },

    historia() {
      $("#hist-cartas").innerHTML = tarjetasCartas();
      bloqueIG($("#ig"));
    },

    async novedades() {
      const filas = await D.listar("novedades", { orden: "fecha", soloPublicadas: true });
      $("#lista").innerHTML = filas.length
        ? filas.map(tarjetaNovedad).join("")
        : `<p class="vacio">Todavía no hay novedades cargadas.</p>`;
    },

    async cancha() {
      const [c, info] = await Promise.all([D.ajuste("condiciones"), D.ajuste("info").catch(() => ({}))]);
      const [txt, cls] = ESTADOS[c.estado] || ESTADOS.abierta;
      const hor = String(info.horarios || "").trim();
      $("#cancha").innerHTML = `
        <div class="estado-grande ${cls}"><span class="punto ${cls}"></span><div><small>${esc(txt)}</small><h2>${esc(c.titulo || txt)}</h2></div>
          <div class="horarios"><small>Horarios</small><p>${hor ? esc(hor).replace(/\n/g, "<br>") : "A confirmar"}</p></div></div>
        <div class="prosa">${parrafos(c.detalle) || "<p>Sin avisos por el momento.</p>"}</div>
        ${c.fecha ? `<p class="nota">Última actualización: ${esc(fecha(c.fecha))}</p>` : ""}`;
    },

    async fotos() {
      const fotos = await D.listar("fotos", { orden: "orden", asc: true });
      const albumes = [...new Set(fotos.map((f) => f.album || "Otras"))];
      let actual = "";
      const filtros = $("#filtros");
      const grilla = $("#grilla");
      const pintar = () => {
        const ver = fotos.filter((f) => !actual || (f.album || "Otras") === actual);
        filtros.innerHTML = ["", ...albumes]
          .map((a) => `<button class="chip${a === actual ? " on" : ""}" data-a="${esc(a)}">${esc(a || "Todas")}</button>`)
          .join("");
        grilla.innerHTML = ver
          .map((f, i) => `<button class="foto" data-i="${i}"><img src="${esc(BGC.ruta(f.url_chica || f.url))}" alt="${esc(f.titulo || "Foto del club")}" loading="lazy"></button>`)
          .join("");
        grilla.onclick = (e) => {
          const b = e.target.closest(".foto");
          if (b) visor(ver, +b.dataset.i);
        };
      };
      filtros.onclick = (e) => {
        const b = e.target.closest(".chip");
        if (!b) return;
        actual = b.dataset.a;
        pintar();
      };
      pintar();
    },

    async situacion() {
      const [s, avances] = await Promise.all([D.ajuste("situacion"), D.listar("situacion", { orden: "fecha" })]);
      const resumen = String(s.resumen || "").trim() || window.BGC_RESUMEN_SITUACION || "";
      $("#sit-resumen").innerHTML = prosaRica(resumen) || `<p class="vacio">El resumen de la situación se publicará en breve.</p>`;
      $("#cartas").innerHTML = tarjetasCartas();
      bloqueIG($("#ig"));
      $("#avances").innerHTML = avances.length
        ? avances
            .map((a) => {
              const l = linkSeguro(a.link);
              return `<li><time>${esc(fecha(a.fecha))}</time><h3>${esc(a.titulo)}</h3>${parrafos(a.texto)}${
                l ? `<a href="${esc(l)}" target="_blank" rel="noopener">Ver documento</a>` : ""
              }</li>`;
            })
            .join("")
        : `<li class="vacio">Todavía no hay avances publicados.</li>`;
    },

    async carta() {
      const k = new URLSearchParams(location.search).get("c") === "municipio" ? "municipio" : "vecinos";
      const otra = k === "vecinos" ? "municipio" : "vecinos";
      const cargada = await D.ajuste("carta_" + k);
      // Si desde el panel todavía no se cargó otra versión, se muestra el texto original de la carta
      const c = cargada && String(cargada.texto || "").trim() ? cargada : (window.BGC_CARTAS || {})[k] || {};
      document.title = `${CARTAS[k].titulo} · Boulogne Golf Club`;
      $("#carta-titulo").textContent = c.titulo || CARTAS[k].titulo;
      $("#carta").innerHTML = `
        <p class="carta-fecha">Publicada: ${esc(c.fecha ? fecha(c.fecha) : CARTAS[k].publicada)}</p>
        <div class="prosa carta-txt">${prosaRica(c.texto) || `<p class="vacio">El texto de la carta se publicará en breve.</p>`}</div>
        ${c.firma ? `<p class="carta-firma">${esc(c.firma).replace(/\n/g, "<br>")}</p>` : ""}
        <div class="carta-pie"><a class="btn btn-linea" href="carta.html?c=${otra}">${CARTAS[otra].titulo}</a><a class="btn btn-linea" href="situacion.html">Qué está pasando</a></div>`;
    },

    async aag() {
      try {
        const r = await fetch("data/aag.json", { cache: "no-cache" });
        const d = await r.json();
        $("#lista").innerHTML = d.items
          .map(
            (n) => `<a class="aag" href="${esc(linkSeguro(n.link))}" target="_blank" rel="noopener">
              ${n.imagen ? `<img src="${esc(linkSeguro(n.imagen) || (/^assets\/[\w\/.-]+$/.test(n.imagen) ? n.imagen : ""))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="aag-sin">AAG</span>`}
              <div><time>${esc(fecha(n.fecha))}</time><h2>${esc(n.titulo)}</h2><p>${esc(n.resumen)}</p></div></a>`
          )
          .join("");
        // Si una foto de la AAG no carga, se muestra un recuadro en su lugar
        $("#lista").querySelectorAll("img").forEach((im) => {
          const cambiar = () => { const s = document.createElement("span"); s.className = "aag-sin"; s.textContent = "AAG"; im.replaceWith(s); };
          if (im.complete && !im.naturalWidth) cambiar();
          else im.addEventListener("error", cambiar);
        });
      } catch (e) {
        $("#lista").innerHTML = `<p class="vacio">No se pudieron cargar las novedades. Podés verlas directamente en el sitio de la AAG.</p>`;
      }
      $("#mas-aag").href = cfg.novedadesAagUrl;
    },

    async info() {
      const i = await D.ajuste("info");
      const tel = (i.telefono || "").replace(/[^+\d]/g, "");
      const mapa = linkSeguro(i.mapa);
      $("#info").innerHTML = `
        <div class="dato"><small>Dirección</small><p>${esc(i.direccion || "")}</p>${mapa ? `<a class="btn btn-linea" href="${esc(mapa)}" target="_blank" rel="noopener">Cómo llegar</a>` : ""}</div>
        <div class="dato"><small>Teléfono</small><p>${i.telefono ? `<a href="tel:${esc(tel)}">${esc(i.telefono)}</a>` : "-"}</p></div>
        ${linkWa(i.whatsapp) ? `<div class="dato"><small>WhatsApp de la administración</small><p><a href="${esc(linkWa(i.whatsapp))}" target="_blank" rel="noopener">${esc(i.whatsapp)}</a></p></div>` : ""}
        <div class="dato"><small>Secretaría</small><p>${i.email ? `<a href="mailto:${esc(i.email)}">${esc(i.email)}</a>` : "-"}</p></div>
        ${i.horarios ? `<div class="dato"><small>Horarios</small>${parrafos(i.horarios)}</div>` : ""}`;
      // Plano: imagen fija (anda en cualquier lado) que abre Google Maps al tocarla
      const q = encodeURIComponent(i.direccion || "Boulogne Golf Club");
      $("#mapa-link").href = mapa || `https://www.google.com/maps/search/?api=1&query=${q}`;
    },

    reglas() {
      $("#link-reglas").href = cfg.reglasAagUrl;
    },

    envianos() {
      const f = $("#form-envio");
      const est = $("#envio-estado");
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = new FormData(f);
        if (datos.get("web")) return; // trampa para robots
        const archivo = datos.get("archivo");
        const hay = archivo && archivo.size;
        const mal = (t) => {
          est.textContent = t;
          est.className = "estado-form mal";
        };
        const nombre = datos.get("nombre").trim(), email = datos.get("email").trim(), tel = datos.get("telefono").trim(), mensaje = datos.get("mensaje").trim();
        if (!nombre) return mal("Escribí tu nombre.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return mal("Escribí un mail válido, así el club puede responderte.");
        if (!mensaje) return mal("Escribí un mensaje: contanos qué es o qué querés decirle al club.");
        if (hay && !/^image\/(jpeg|png|webp)$/.test(archivo.type)) return mal("Solo se pueden mandar fotos (JPG, PNG o WebP). Videos no.");
        if (hay && archivo.size > 15 * 1024 * 1024) return mal("La foto pesa más de 15 MB. Probá con una más liviana.");
        const b = $("button[type=submit]", f);
        b.disabled = true;
        est.textContent = hay ? "Enviando… puede tardar si la foto es grande." : "Enviando…";
        est.className = "estado-form";
        try {
          let camino = "";
          let tipo = "texto";
          if (hay) {
            camino = await D.subir("envios", archivo);
            tipo = "foto";
          }
          await D.guardarEnvio({
            nombre: nombre.slice(0, 120),
            contacto: (email + (tel ? " · Tel. " + tel : "")).slice(0, 160),
            mensaje: mensaje.slice(0, 4000),
            archivo: camino,
            tipo,
          });
          f.reset();
          est.textContent = "¡Gracias! Lo recibió la administración del club.";
          est.className = "estado-form ok";
        } catch (err) {
          est.textContent = "No se pudo enviar. Probá de nuevo en un rato.";
          est.className = "estado-form mal";
        }
        b.disabled = false;
      });
    },
  };

  // Carrusel de la portada: pasa solo cada 5 segundos. Si la persona elige una foto a mano
  // (flechas, puntos o deslizando el dedo), deja de pasar solo para siempre.
  function carrusel(sec) {
    if (!sec) return;
    const diapos = [...sec.querySelectorAll(".diapo")];
    const textos = $(".textos", sec);
    const puntos = $(".puntos", sec);
    diapos.forEach((d, i) => {
      const cap = $("figcaption", d);
      const t = document.createElement("div");
      t.className = "texto" + (i ? "" : " ver");
      t.innerHTML = cap.innerHTML;
      if (i) t.setAttribute("aria-hidden", "true");
      textos.append(t);
      cap.remove();
      const p = document.createElement("button");
      p.setAttribute("role", "tab");
      p.setAttribute("aria-label", `Foto ${i + 1} de ${diapos.length}`);
      p.addEventListener("click", () => { ir(i); parar(); });
      puntos.append(p);
    });
    const tx = [...textos.children];
    const ps = [...puntos.children];
    let actual = 0;
    let reloj = null;
    function ir(n) {
      actual = (n + diapos.length) % diapos.length;
      diapos.forEach((d, i) => d.classList.toggle("ver", i === actual));
      tx.forEach((t, i) => { t.classList.toggle("ver", i === actual); t.toggleAttribute("aria-hidden", i !== actual); });
      ps.forEach((p, i) => p.setAttribute("aria-selected", i === actual));
    }
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const arrancar = () => { if (!quieto && !reloj) reloj = setInterval(() => ir(actual + 1), 5000); };
    const parar = () => { clearInterval(reloj); reloj = null; };
    $(".c-ant", sec).addEventListener("click", () => { ir(actual - 1); parar(); });
    $(".c-sig", sec).addEventListener("click", () => { ir(actual + 1); parar(); });
    // Deslizar hacia los dos lados: con el dedo en el celular o arrastrando con el mouse.
    // Solo cuenta un gesto horizontal, para no molestar al bajar por la página.
    let x0 = null, y0 = null;
    const inicio = (x, y, t) => { if (t && t.closest("a, button")) return; x0 = x; y0 = y; };
    const fin = (x, y) => {
      if (x0 == null) return;
      const dx = x - x0, dy = y - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { ir(actual + (dx < 0 ? 1 : -1)); parar(); }
    };
    sec.addEventListener("touchstart", (e) => inicio(e.touches[0].clientX, e.touches[0].clientY, e.target), { passive: true });
    sec.addEventListener("touchend", (e) => fin(e.changedTouches[0].clientX, e.changedTouches[0].clientY));
    sec.addEventListener("touchcancel", () => { x0 = null; });
    sec.addEventListener("mousedown", (e) => { if (e.button === 0) inicio(e.clientX, e.clientY, e.target); });
    sec.addEventListener("mouseup", (e) => fin(e.clientX, e.clientY));
    sec.addEventListener("dragstart", (e) => e.preventDefault());
    ir(0);
    arrancar();
  }

  // Visor de fotos a pantalla completa
  function visor(lista, i) {
    const v = document.createElement("div");
    v.className = "visor";
    v.innerHTML = `<button class="v-x" aria-label="Cerrar">×</button><button class="v-ant" aria-label="Anterior">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="v-sig" aria-label="Siguiente">›</button>`;
    const img = $("img", v);
    const cap = $("figcaption", v);
    const ir = (n) => {
      i = (n + lista.length) % lista.length;
      img.src = BGC.ruta(lista[i].url);
      cap.textContent = lista[i].titulo || "";
    };
    const cerrar = () => {
      v.remove();
      document.removeEventListener("keydown", tecla);
    };
    const tecla = (e) => {
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowLeft") ir(i - 1);
      if (e.key === "ArrowRight") ir(i + 1);
    };
    v.addEventListener("click", (e) => {
      if (e.target.closest(".v-ant")) ir(i - 1);
      else if (e.target.closest(".v-sig")) ir(i + 1);
      else if (e.target.tagName !== "IMG") cerrar();
    });
    document.addEventListener("keydown", tecla);
    document.body.append(v);
    ir(i);
    $(".v-x", v).focus();
  }

  // Los envíos públicos no devuelven la fila (el público no puede leer la tabla)
  D.guardarEnvio = async (fila) => {
    if (BGC.modo === "demo") return D.guardar("envios", fila);
    const c = await BGC.cliente();
    const r = await c.from("envios").insert(fila);
    if (r.error) throw r.error;
  };

  document.addEventListener("DOMContentLoaded", async () => {
    const p = document.body.dataset.pagina;
    encabezado(p);
    try {
      if (paginas[p]) await paginas[p]();
    } catch (e) {
      console.error(e);
      const m = $("main");
      if (m) m.insertAdjacentHTML("beforeend", `<p class="vacio ancho">No se pudo cargar el contenido. Probá recargar la página.</p>`);
    }
    await pie();
  });
})();
