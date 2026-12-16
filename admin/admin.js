// Panel de administración del Boulogne Golf Club
(function () {
  const BGC = window.BGC;
  const D = BGC.datos;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hoy = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const fechaCorta = (f) => (f || "").slice(0, 10).split("-").reverse().join("/");
  let yo = null;

  // ---------- avisos ----------
  let tAviso;
  function aviso(txt, mal) {
    const a = $("#aviso");
    a.textContent = txt;
    a.className = "aviso" + (mal ? " mal" : "");
    a.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => (a.hidden = true), mal ? 6000 : 2800);
  }
  async function intentar(fn, okTxt) {
    try {
      await fn();
      if (okTxt) aviso(okTxt);
      return true;
    } catch (e) {
      console.error(e);
      aviso(e.message || "No se pudo guardar.", true);
      return false;
    }
  }

  // ---------- fotos: achicar antes de subir (también quita los datos ocultos de la foto) ----------
  function achicar(archivo, max) {
    return new Promise((ok, mal) => {
      const img = new Image();
      const url = URL.createObjectURL(archivo);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(
          (b) => (b ? ok({ archivo: new File([b], "foto.jpg", { type: "image/jpeg" }), w: c.width, h: c.height }) : mal(new Error("No se pudo leer la foto."))),
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => mal(new Error("Ese archivo no es una foto que se pueda leer."));
      img.src = url;
    });
  }
  async function subirFoto(carpeta, archivo, conChica) {
    const g = await achicar(archivo, 1600);
    const url = await D.subir(carpeta, g.archivo);
    let url_chica = url;
    if (conChica) url_chica = await D.subir(carpeta, (await achicar(archivo, 640)).archivo);
    return { url, url_chica, w: g.w, h: g.h };
  }

  // ---------- secciones ----------
  const vista = () => $("#vista");
  const SECCIONES = [
    ["novedades", "Novedades"],
    ["cancha", "Condiciones de la cancha"],
    ["situacion", "Municipalidad"],
    ["fotos", "Fotos"],
    ["mensajes", "Mensajes recibidos"],
    ["info", "Información útil"],
    ["admins", "Administradores"],
  ];

  const S = {
    // ----- Novedades -----
    async novedades(editar) {
      const filas = await D.listar("novedades", { orden: "fecha" });
      const n = editar ? filas.find((f) => f.id === editar) || {} : {};
      vista().innerHTML = `
        <h2>Novedades del club</h2>
        <p class="ayuda">Lo que cargues acá aparece en la sección Novedades del sitio. La más reciente también se ve en la portada.</p>
        <form class="form" id="f">
          <h3 style="margin:0">${n.id ? "Editar novedad" : "Nueva novedad"}</h3>
          <label>Título<input name="titulo" required maxlength="160" value="${esc(n.titulo)}"></label>
          <label>Texto<textarea name="texto" maxlength="6000">${esc(n.texto)}</textarea></label>
          <div class="fila2">
            <label>Fecha<input type="date" name="fecha" required value="${esc(n.fecha || hoy())}"></label>
            <label>Link <span>Opcional. Tiene que empezar con https://</span><input type="url" name="link" placeholder="https://" value="${esc(n.link)}"></label>
          </div>
          <label>Foto <span>${n.foto_url ? "Ya tiene una imagen. Elegí otra solo si la querés cambiar." : "Opcional. Podés subir la misma placa que mandan por WhatsApp: se muestra entera, sin recortar."}</span><input type="file" name="foto" accept="image/*"></label>
          <label class="check"><input type="checkbox" name="publicada" ${n.publicada === false ? "" : "checked"}> Publicada (visible en el sitio)</label>
          <div class="acciones"><button class="btn" type="submit">${n.id ? "Guardar cambios" : "Publicar novedad"}</button>
          ${n.id ? `<button type="button" class="btn-chico" id="cancelar">Cancelar</button>` : ""}</div>
        </form>
        <h3>Cargadas (${filas.length})</h3>
        ${filas
          .map(
            (f) => `<div class="item">${f.foto_url ? `<img src="${esc(BGC.ruta(f.foto_url))}" alt="">` : ""}
            <div class="txt"><b>${esc(f.titulo)}${f.publicada === false ? '<span class="etq">Oculta</span>' : ""}</b><span>${fechaCorta(f.fecha)}</span></div>
            <div class="acciones"><button class="btn-chico" data-ed="${esc(f.id)}">Editar</button><button class="btn-chico peligro" data-del="${esc(f.id)}">Borrar</button></div></div>`
          )
          .join("") || `<p class="vacio">Todavía no hay novedades.</p>`}`;
      const f = $("#f");
      f.onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const b = $("button[type=submit]", f);
        b.disabled = true;
        const ok = await intentar(async () => {
          const fila = { id: n.id, titulo: d.get("titulo").trim(), texto: d.get("texto").trim(), fecha: d.get("fecha"), link: d.get("link").trim(), publicada: !!d.get("publicada"), foto_url: n.foto_url || "" };
          if (fila.link && !/^https?:\/\//i.test(fila.link)) throw new Error("El link tiene que empezar con https://");
          const foto = d.get("foto");
          if (foto && foto.size) fila.foto_url = (await subirFoto("novedades", foto)).url;
          await D.guardar("novedades", fila);
        }, "Novedad guardada");
        b.disabled = false;
        if (ok) S.novedades();
      };
      if ($("#cancelar")) $("#cancelar").onclick = () => S.novedades();
      vista().onclick = async (e) => {
        const ed = e.target.dataset.ed, del = e.target.dataset.del;
        if (ed) { await S.novedades(ed); scrollTo(0, 0); }
        if (del && confirm("¿Borrar esta novedad? No se puede deshacer.")) {
          if (await intentar(() => D.borrar("novedades", del), "Novedad borrada")) S.novedades();
        }
      };
    },

    // ----- Condiciones de la cancha -----
    async cancha() {
      const c = await D.ajuste("condiciones");
      vista().onclick = null;
      vista().innerHTML = `
        <h2>Condiciones de la cancha</h2>
        <p class="ayuda">Se muestra en la portada y en la sección Condiciones de la cancha. La fecha se pone sola al guardar.</p>
        <form class="form" id="f">
          <label>Estado<select name="estado">
            <option value="abierta">Abierta</option>
            <option value="restricciones">Abierta con restricciones</option>
            <option value="cerrada">Cerrada</option></select></label>
          <label>Título corto <span>Lo que se lee en la portada. Ej.: «Cancha abierta», «Cerrada por lluvia».</span><input name="titulo" maxlength="80" required value="${esc(c.titulo)}"></label>
          <label>Detalle <span>Lie mejorado, torneo en juego, hoyos cerrados, carros, etc.</span><textarea name="detalle" maxlength="3000">${esc(c.detalle)}</textarea></label>
          <div class="acciones"><button class="btn" type="submit">Guardar</button>${c.fecha ? `<span class="nota">Última actualización: ${fechaCorta(c.fecha)}</span>` : ""}</div>
        </form>`;
      const f = $("#f");
      f.estado.value = c.estado || "abierta";
      f.onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        if (await intentar(() => D.guardarAjuste("condiciones", { estado: d.get("estado"), titulo: d.get("titulo").trim(), detalle: d.get("detalle").trim(), fecha: hoy() }), "Condiciones de la cancha actualizado")) S.cancha();
      };
    },

    // ----- Municipalidad -----
    async situacion(editar) {
      const [s, filas, ...cartas] = await Promise.all([D.ajuste("situacion"), D.listar("situacion", { orden: "fecha" }), D.ajuste("carta_vecinos"), D.ajuste("carta_municipio")]);
      const a = editar ? filas.find((f) => f.id === editar) || {} : {};
      // Si una carta todavía no se cargó en la base, el formulario arranca con el texto original
      const orig = window.BGC_CARTAS || {};
      ["vecinos", "municipio"].forEach((k, i) => { if (!String(cartas[i].texto || "").trim() && orig[k]) cartas[i] = orig[k]; });
      vista().innerHTML = `
        <h2>La Municipalidad vs. nuestro club</h2>
        <p class="ayuda">Controla la página "Defendiendo nuestro Club": el resumen de qué está pasando, las dos cartas abiertas y los avances.</p>
        <form class="form" id="f1">
          <label>Qué está pasando <span>Resumen que se muestra arriba de todo en la página. Mismo formato que las cartas.</span><textarea name="resumen" maxlength="8000" style="min-height:220px">${esc(String(s.resumen || "").trim() || window.BGC_RESUMEN_SITUACION || "")}</textarea></label>
          <div class="acciones"><button class="btn" type="submit">Guardar</button></div>
        </form>
        <h3>Cartas abiertas</h3>
        ${[["vecinos", "Carta abierta a los vecinos de Boulogne"], ["municipio", "Carta abierta a la Municipalidad de San Isidro"]]
          .map(
            ([k, t], i) => `<form class="form" data-carta="${k}">
          <h3 style="margin:0">${t}</h3>
          <label>Texto de la carta <span>Línea en blanco entre párrafos. "## " al principio = subtítulo; "### " = frase citada; "- " = punto de lista; **así** = negrita.</span><textarea name="texto" maxlength="30000" style="min-height:260px">${esc(cartas[i].texto)}</textarea></label>
          <div class="fila2"><label>Fecha de la carta<input type="date" name="fecha" value="${esc(cartas[i].fecha)}"></label>
          <label>Firma <span>Ej.: Comisión Directiva.</span><textarea name="firma" maxlength="300" style="min-height:70px">${esc(cartas[i].firma)}</textarea></label></div>
          <div class="acciones"><button class="btn" type="submit">Guardar carta</button><a href="../carta.html?c=${k}" target="_blank" rel="noopener">Ver en el sitio</a></div>
        </form>`
          )
          .join("")}
        <h3>${a.id ? "Editar avance" : "Agregar un avance"}</h3>
        <form class="form" id="f2">
          <div class="fila2"><label>Fecha<input type="date" name="fecha" required value="${esc(a.fecha || hoy())}"></label>
          <label>Título<input name="titulo" required maxlength="160" value="${esc(a.titulo)}"></label></div>
          <label>Texto<textarea name="texto" maxlength="6000">${esc(a.texto)}</textarea></label>
          <label>Link a un documento <span>Opcional.</span><input type="url" name="link" placeholder="https://" value="${esc(a.link)}"></label>
          <div class="acciones"><button class="btn" type="submit">${a.id ? "Guardar cambios" : "Agregar avance"}</button>${a.id ? `<button type="button" class="btn-chico" id="cancelar">Cancelar</button>` : ""}</div>
        </form>
        <h3>Avances publicados (${filas.length})</h3>
        ${filas
          .map(
            (f) => `<div class="item"><div class="txt"><b>${esc(f.titulo)}</b><span>${fechaCorta(f.fecha)}</span></div>
            <div class="acciones"><button class="btn-chico" data-ed="${esc(f.id)}">Editar</button><button class="btn-chico peligro" data-del="${esc(f.id)}">Borrar</button></div></div>`
          )
          .join("") || `<p class="vacio">Todavía no hay avances.</p>`}`;
      const urlOk = (u) => !u || /^https?:\/\//i.test(u);
      $("#f1").onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(e.target);
        await intentar(async () => {
          const v = { ...s, resumen: d.get("resumen").trim() };
          await D.guardarAjuste("situacion", v);
        }, "Guardado");
      };
      document.querySelectorAll("form[data-carta]").forEach((fc) => {
        fc.onsubmit = async (e) => {
          e.preventDefault();
          const d = new FormData(fc);
          await intentar(() => D.guardarAjuste("carta_" + fc.dataset.carta, { texto: d.get("texto").trim(), fecha: d.get("fecha"), firma: d.get("firma").trim() }), "Carta guardada");
        };
      });
      $("#f2").onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(e.target);
        const ok = await intentar(async () => {
          const fila = { id: a.id, fecha: d.get("fecha"), titulo: d.get("titulo").trim(), texto: d.get("texto").trim(), link: d.get("link").trim() };
          if (!urlOk(fila.link)) throw new Error("El link tiene que empezar con https://");
          await D.guardar("situacion", fila);
        }, "Avance guardado");
        if (ok) S.situacion();
      };
      if ($("#cancelar")) $("#cancelar").onclick = () => S.situacion();
      vista().onclick = async (e) => {
        const ed = e.target.dataset.ed, del = e.target.dataset.del;
        if (ed) { await S.situacion(ed); $("#f2").scrollIntoView(); }
        if (del && confirm("¿Borrar este avance?")) {
          if (await intentar(() => D.borrar("situacion", del), "Avance borrado")) S.situacion();
        }
      };
    },

    // ----- Fotos -----
    async fotos() {
      const fotos = await D.listar("fotos", { orden: "orden", asc: true });
      const albumes = [...new Set(["La cancha", "Escuela y torneos", "Vida de club", "Archivo del club", ...fotos.map((f) => f.album).filter(Boolean)])];
      vista().innerHTML = `
        <h2>Fotos</h2>
        <p class="ayuda">La galería del sitio. Las marcadas «En portada» son las fotos grandes que van pasando en la página de inicio.</p>
        <form class="form" id="f">
          <label>Elegí una o varias fotos<input type="file" name="fotos" accept="image/*" multiple required></label>
          <div class="fila2">
            <label>Álbum<input name="album" list="albumes" value="La cancha" required maxlength="60"><datalist id="albumes">${albumes.map((a) => `<option value="${esc(a)}">`).join("")}</datalist></label>
            <label>Título <span>Opcional.</span><input name="titulo" maxlength="140"></label>
          </div>
          <label class="check"><input type="checkbox" name="portada"> Usar también en la portada</label>
          <div class="acciones"><button class="btn" type="submit">Subir fotos</button><span class="nota" id="prog"></span></div>
        </form>
        <h3>En la galería (${fotos.length})</h3>
        <div class="fotos-adm">${fotos
          .map(
            (f) => `<div class="fa"><img src="${esc(BGC.ruta(f.url_chica || f.url))}" alt="" loading="lazy"><small>${esc(f.album || "")}</small>
            <div><button class="btn-chico${f.portada ? " on" : ""}" data-port="${esc(f.id)}">${f.portada ? "✓ En portada" : "A portada"}</button><button class="btn-chico peligro" data-del="${esc(f.id)}">Borrar</button></div></div>`
          )
          .join("")}</div>`;
      const f = $("#f");
      f.onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const archivos = d.getAll("fotos").filter((a) => a.size);
        const b = $("button[type=submit]", f);
        b.disabled = true;
        let orden = fotos.reduce((m, x) => Math.min(m, x.orden || 0), 1) - archivos.length;
        const ok = await intentar(async () => {
          for (let i = 0; i < archivos.length; i++) {
            $("#prog").textContent = `Subiendo ${i + 1} de ${archivos.length}…`;
            const s = await subirFoto("galeria", archivos[i], true);
            await D.guardar("fotos", { ...s, titulo: d.get("titulo").trim(), album: d.get("album").trim(), portada: !!d.get("portada"), orden: orden++ });
          }
        }, archivos.length > 1 ? "Fotos subidas" : "Foto subida");
        b.disabled = false;
        if (ok) S.fotos();
      };
      vista().onclick = async (e) => {
        const port = e.target.dataset.port, del = e.target.dataset.del;
        if (port) {
          const x = fotos.find((q) => q.id === port);
          if (await intentar(() => D.guardar("fotos", { ...x, portada: !x.portada }))) S.fotos();
        }
        if (del && confirm("¿Borrar esta foto de la galería?")) {
          if (await intentar(() => D.borrar("fotos", del), "Foto borrada")) S.fotos();
        }
      };
    },

    // ----- Mensajes recibidos -----
    async mensajes() {
      const ALBUM_SOCIOS = "Enviadas por socios";
      const [filas, pub] = await Promise.all([D.listar("envios", { orden: "creado" }), D.ajuste("envios_publicados")]);
      const publicados = Array.isArray(pub.ids) ? pub.ids : [];
      const contacto = (t) => {
        const mail = (String(t).match(/[^\s@·]+@[^\s@·]+\.[^\s@·]+/) || [])[0];
        return mail ? esc(t).replace(esc(mail), `<a href="mailto:${esc(mail)}">${esc(mail)}</a>`) : esc(t);
      };
      vista().innerHTML = `
        <h2>Mensajes recibidos</h2>
        <p class="ayuda">Lo que la gente manda desde la sección Sumate. Solo lo ven los administradores. Para responder, tocá el mail. Si alguien mandó una foto y está bien para mostrarla, «Publicar en Fotos» la suma a la galería del sitio, en el álbum «${ALBUM_SOCIOS}».</p>
        ${filas
          .map((m) => {
            const esFoto = m.archivo && m.tipo !== "video";
            const ya = publicados.includes(m.id);
            return `<div class="item alto"><div class="txt"><b>${esc(m.nombre || "Sin nombre")}<span class="etq">${esc(m.tipo || "texto")}</span></b>
            <span>${fechaCorta(m.creado)}${m.contacto ? " · " + contacto(m.contacto) : ""}</span>${m.mensaje ? `<p>${esc(m.mensaje)}</p>` : ""}</div>
            <div class="acciones">${m.archivo ? `<button class="btn-chico" data-ver="${esc(m.archivo)}">Ver archivo</button>` : ""}${
              esFoto ? (ya ? `<button class="btn-chico on" disabled>✓ Publicada en Fotos</button>` : `<button class="btn-chico" data-pub="${esc(m.id)}">Publicar en Fotos</button>`) : ""
            }<button class="btn-chico peligro" data-del="${esc(m.id)}">Borrar</button></div></div>`;
          })
          .join("") || `<p class="vacio">No hay mensajes.</p>`}`;
      vista().onclick = async (e) => {
        const ver = e.target.dataset.ver, del = e.target.dataset.del, pubId = e.target.dataset.pub;
        if (ver) {
          await intentar(async () => {
            const u = await D.urlPrivada(ver);
            if (!u) throw new Error("En el modo demo los archivos no se guardan.");
            window.open(u, "_blank", "noopener");
          });
        }
        if (pubId) {
          const m = filas.find((x) => x.id === pubId);
          const titulo = prompt("Título que se va a ver con la foto en el sitio:", m.nombre ? `Foto de ${m.nombre}` : "");
          if (titulo === null) return;
          e.target.disabled = true;
          const ok = await intentar(async () => {
            const u = await D.urlPrivada(m.archivo);
            if (!u) throw new Error("En el modo demo los archivos no se guardan.");
            const r = await fetch(u);
            if (!r.ok) throw new Error("No se pudo leer la foto enviada.");
            const blob = await r.blob();
            const s = await subirFoto("galeria", new File([blob], "foto", { type: blob.type }), true);
            const fotos = await D.listar("fotos", { orden: "orden", asc: true });
            const orden = fotos.reduce((mx, x) => Math.max(mx, x.orden || 0), 0) + 1;
            await D.guardar("fotos", { ...s, titulo: titulo.trim().slice(0, 140), album: ALBUM_SOCIOS, portada: false, orden });
            await D.guardarAjuste("envios_publicados", { ids: [...publicados, m.id].slice(-500) });
          }, "Foto publicada en la galería");
          if (ok) S.mensajes();
          else e.target.disabled = false;
        }
        if (del && confirm("¿Borrar este mensaje?")) {
          if (await intentar(() => D.borrar("envios", del), "Mensaje borrado")) S.mensajes();
        }
      };
    },

    // ----- Información útil -----
    async info() {
      const i = await D.ajuste("info");
      vista().onclick = null;
      vista().innerHTML = `
        <h2>Información útil</h2>
        <p class="ayuda">Los datos de contacto que se ven en el sitio y al pie de todas las páginas.</p>
        <form class="form" id="f">
          <label>Dirección<input name="direccion" maxlength="200" value="${esc(i.direccion)}"></label>
          <div class="fila2"><label>Teléfono<input name="telefono" maxlength="60" value="${esc(i.telefono)}"></label>
          <label>Mail de secretaría<input type="email" name="email" maxlength="120" value="${esc(i.email)}"></label></div>
          <label>WhatsApp de la administración <span>Con código de país, por ejemplo +54 9 11 1234-5678. Se muestra al pie de todas las páginas.</span><input name="whatsapp" maxlength="40" value="${esc(i.whatsapp)}"></label>
          <label>Horarios <span>Se muestran en la portada, al lado de las condiciones de la cancha.</span><textarea name="horarios" maxlength="1000">${esc(i.horarios)}</textarea></label>
          <label>Link de «Cómo llegar» <span>Un link de Google Maps.</span><input type="url" name="mapa" placeholder="https://" value="${esc(i.mapa)}"></label>
          <div class="acciones"><button class="btn" type="submit">Guardar</button></div>
        </form>`;
      $("#f").onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(e.target);
        const v = {};
        for (const k of ["direccion", "telefono", "email", "whatsapp", "horarios", "mapa"]) v[k] = d.get(k).trim();
        await intentar(() => D.guardarAjuste("info", v), "Información guardada");
      };
    },

    // ----- Administradores -----
    async admins() {
      const filas = await D.listar("admins", { orden: "email", asc: true });
      vista().innerHTML = `
        <h2>Administradores</h2>
        <p class="ayuda">Las personas que pueden entrar a este panel. Al agregar a alguien le ponés una clave provisoria: pasásela en persona o por teléfono, y pedile que la cambie apenas entre (abajo, en «Mi clave»).</p>
        <form class="form" id="f">
          <div class="fila2"><label>Mail<input type="email" name="email" required maxlength="120" autocomplete="off"></label>
          <label>Nombre<input name="nombre" maxlength="80" autocomplete="off"></label></div>
          <label>Clave provisoria <span>Mínimo 8 caracteres.</span><input name="clave" minlength="8" maxlength="72" required autocomplete="off"></label>
          <div class="acciones"><button class="btn" type="submit">Agregar administrador</button></div>
        </form>
        <h3>Con acceso (${filas.length})</h3>
        ${filas
          .map((a) => {
            const soyYo = yo && a.email.toLowerCase() === yo.email.toLowerCase();
            return `<div class="item"><div class="txt"><b>${esc(a.nombre || a.email)}${soyYo ? '<span class="etq">Vos</span>' : ""}</b><span>${esc(a.email)}</span></div>
            <div class="acciones">${soyYo ? "" : `<button class="btn-chico" data-clave="${esc(a.email)}">Cambiarle la clave</button><button class="btn-chico peligro" data-del="${esc(a.email)}">Dar de baja</button>`}</div></div>`;
          })
          .join("")}
        <h3>Mi clave</h3>
        <form class="form" id="fc">
          <label>Nueva clave <span>Mínimo 8 caracteres.</span><input type="password" name="clave" minlength="8" required autocomplete="new-password"></label>
          <div class="acciones"><button class="btn btn-linea" type="submit">Cambiar mi clave</button></div>
        </form>`;
      $("#f").onsubmit = async (e) => {
        e.preventDefault();
        const d = new FormData(e.target);
        const b = $("button[type=submit]", e.target);
        b.disabled = true;
        const ok = await intentar(() => D.adminAccion("crear", { email: d.get("email").trim().toLowerCase(), nombre: d.get("nombre").trim(), clave: d.get("clave") }), "Administrador agregado");
        b.disabled = false;
        if (ok) S.admins();
      };
      $("#fc").onsubmit = async (e) => {
        e.preventDefault();
        const clave = new FormData(e.target).get("clave");
        if (await intentar(() => D.auth.cambiarClave(clave), "Clave cambiada")) e.target.reset();
      };
      vista().onclick = async (e) => {
        const del = e.target.dataset.del, cl = e.target.dataset.clave;
        if (del && confirm(`¿Dar de baja a ${del}? Ya no va a poder entrar al panel.`)) {
          if (await intentar(() => D.adminAccion("baja", { email: del }), "Administrador dado de baja")) S.admins();
        }
        if (cl) {
          const clave = prompt(`Clave provisoria nueva para ${cl} (mínimo 8 caracteres):`);
          if (clave === null) return;
          if (clave.length < 8) return aviso("La clave tiene que tener al menos 8 caracteres.", true);
          await intentar(() => D.adminAccion("clave", { email: cl, clave }), "Clave cambiada. Pasásela a esa persona.");
        }
      };
    },
  };

  // ---------- armado del panel ----------
  async function abrir(seccion) {
    document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.s === seccion));
    vista().innerHTML = `<p class="vacio">Cargando…</p>`;
    try {
      await S[seccion]();
    } catch (e) {
      console.error(e);
      vista().innerHTML = `<p class="vacio">No se pudo cargar esta sección: ${esc(e.message)}</p>`;
    }
    history.replaceState(null, "", "#" + seccion);
  }

  async function mostrarPanel() {
    $("#ingreso").hidden = true;
    $("#panel").hidden = false;
    $("#quien").textContent = yo.email + (BGC.modo === "demo" ? " · MODO DEMO" : "");
    $("#tabs").innerHTML = SECCIONES.map(([k, t]) => `<button role="tab" data-s="${k}">${t}</button>`).join("");
    $("#tabs").onclick = (e) => e.target.dataset.s && abrir(e.target.dataset.s);
    const inicial = location.hash.slice(1);
    abrir(S[inicial] ? inicial : "novedades");
  }

  function mostrarIngreso(mensaje) {
    $("#panel").hidden = true;
    $("#ingreso").hidden = false;
    $("#demo-nota").hidden = BGC.modo !== "demo";
    if (mensaje) {
      $("#ingreso-estado").textContent = mensaje;
      $("#ingreso-estado").className = "estado-form mal";
    }
  }

  let modo = "entrar";
  function ponerModo(m) {
    modo = m;
    const f = $("#form-ingreso");
    $("#campo-clave").hidden = m === "olvido";
    f.clave.required = m !== "olvido";
    f.clave.autocomplete = m === "registro" || m === "nueva" ? "new-password" : "current-password";
    $("#btn-ingreso").textContent = { entrar: "Ingresar", registro: "Crear mi clave", olvido: "Enviarme el mail", nueva: "Guardar clave nueva" }[m];
    f.email.closest("label").hidden = m === "nueva";
    f.email.required = m !== "nueva";
    document.querySelectorAll(".links-ing button").forEach((b) => (b.hidden = m === "nueva" || b.dataset.modo === m || (m === "entrar" && b.dataset.modo === "entrar")));
    $("#ingreso-estado").textContent = m === "nueva" ? "Elegí tu clave nueva." : "";
    $("#ingreso-estado").className = "estado-form";
  }

  async function entrarSiAdmin() {
    yo = await D.auth.sesion();
    if (!yo) return mostrarIngreso();
    if (!(await D.auth.esAdmin())) {
      const mail = yo.email;
      await D.auth.salir();
      yo = null;
      return mostrarIngreso(`El mail ${mail} no está habilitado como administrador. Pedile a otro administrador que te agregue.`);
    }
    mostrarPanel();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const f = $("#form-ingreso");
    const est = $("#ingreso-estado");
    document.querySelectorAll(".links-ing button").forEach((b) => (b.onclick = () => ponerModo(b.dataset.modo)));
    ponerModo("entrar");

    f.onsubmit = async (e) => {
      e.preventDefault();
      const email = f.email.value, clave = f.clave.value;
      const b = $("#btn-ingreso");
      b.disabled = true;
      est.className = "estado-form";
      est.textContent = "Un momento…";
      try {
        if (modo === "entrar") {
          await D.auth.entrar(email, clave);
          await entrarSiAdmin();
        } else if (modo === "registro") {
          const r = await D.auth.registrar(email, clave);
          if (r) await entrarSiAdmin();
          else {
            ponerModo("entrar");
            est.textContent = "Listo. Te mandamos un mail para confirmar: tocá el link y después ingresá con tu clave.";
            est.className = "estado-form ok";
          }
        } else if (modo === "olvido") {
          await D.auth.recuperar(email);
          ponerModo("entrar");
          est.textContent = "Si ese mail tiene cuenta, te llega un correo con un link para elegir una clave nueva.";
          est.className = "estado-form ok";
        } else if (modo === "nueva") {
          await D.auth.cambiarClave(clave);
          await entrarSiAdmin();
        }
      } catch (err) {
        est.textContent = err.message || "No se pudo ingresar.";
        est.className = "estado-form mal";
      }
      b.disabled = false;
    };

    $("#salir").onclick = async () => {
      await D.auth.salir();
      yo = null;
      mostrarIngreso();
      ponerModo("entrar");
    };

    try {
      let recuperando = false;
      if (D.auth.alCambiar) {
        await D.auth.alCambiar((evento) => {
          if (evento === "PASSWORD_RECOVERY") {
            recuperando = true;
            mostrarIngreso();
            ponerModo("nueva");
          }
        });
      }
      if (/type=recovery/.test(location.hash)) recuperando = true;
      if (recuperando) {
        mostrarIngreso();
        ponerModo("nueva");
      } else await entrarSiAdmin();
    } catch (e) {
      console.error(e);
      mostrarIngreso(e.message);
    }
  });
})();
