// Capa de datos del sitio.
// - Con Supabase configurado en config.js: lee y escribe en la base real.
// - Sin configurar: MODO DEMO, todo se guarda solo en este navegador.
(function () {
  const cfg = window.BGC_CONFIG || {};
  const conBase = !!(cfg.supabaseUrl && cfg.supabaseClavePublica);
  const RAIZ = window.BGC_RAIZ || "";
  const BGC = (window.BGC = window.BGC || {});

  BGC.modo = conBase ? "base" : "demo";
  BGC.ruta = (u) => (!u || /^(https?:|data:|blob:|\/)/.test(u) ? u : RAIZ + u);

  // ---------- MODO DEMO ----------
  const CLAVE = "bgc-demo-v2";
  function demoLeer() {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE));
      if (g) return g;
    } catch (e) {}
    const s = JSON.parse(JSON.stringify(window.BGC_SEMILLA || {}));
    s.fotos = JSON.parse(JSON.stringify(window.BGC_FOTOS_BASE || []));
    return s;
  }
  function demoGuardar(d) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(d));
    } catch (e) {
      throw new Error("No hay más lugar en el modo demo (las fotos ocupan mucho). Con la base conectada no pasa.");
    }
  }
  const nuevoId = () => "d-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const archivoADataUrl = (f) =>
    new Promise((ok, mal) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = mal;
      r.readAsDataURL(f);
    });

  const demo = {
    async listar(tabla, o = {}) {
      let filas = (demoLeer()[tabla] || []).slice();
      if (o.soloPublicadas) filas = filas.filter((f) => f.publicada !== false);
      if (o.orden) {
        const s = o.asc ? 1 : -1;
        filas.sort((a, b) => (a[o.orden] > b[o.orden] ? s : a[o.orden] < b[o.orden] ? -s : 0));
      }
      return o.limite ? filas.slice(0, o.limite) : filas;
    },
    async guardar(tabla, fila) {
      const d = demoLeer();
      d[tabla] = d[tabla] || [];
      const pk = tabla === "admins" ? "email" : "id";
      if (pk === "id" && !fila.id) fila = { ...fila, id: nuevoId(), creado: new Date().toISOString() };
      const i = d[tabla].findIndex((f) => f[pk] === fila[pk]);
      if (i >= 0) d[tabla][i] = { ...d[tabla][i], ...fila };
      else d[tabla].push(fila);
      demoGuardar(d);
      return fila;
    },
    async borrar(tabla, id) {
      const d = demoLeer();
      const pk = tabla === "admins" ? "email" : "id";
      d[tabla] = (d[tabla] || []).filter((f) => f[pk] !== id);
      demoGuardar(d);
    },
    async ajuste(clave) {
      return (demoLeer().ajustes || {})[clave] || {};
    },
    async guardarAjuste(clave, valor) {
      const d = demoLeer();
      d.ajustes = d.ajustes || {};
      d.ajustes[clave] = valor;
      demoGuardar(d);
    },
    async subir(carpeta, archivo) {
      if (carpeta === "envios") return "(modo demo) " + archivo.name;
      return archivoADataUrl(archivo);
    },
    async urlPrivada() {
      return "";
    },
    async adminAccion(accion, d) {
      if (accion === "crear") return demo.guardar("admins", { email: d.email, nombre: d.nombre });
      if (accion === "baja") return demo.borrar("admins", d.email);
    },
    auth: {
      async sesion() {
        const e = sessionStorage.getItem("bgc-demo-sesion");
        return e ? { email: e } : null;
      },
      async entrar(email) {
        email = email.trim().toLowerCase();
        const ok = (demoLeer().admins || []).some((a) => a.email.toLowerCase() === email);
        if (!ok) throw new Error("Ese mail no está en la lista de administradores. En el modo demo probá con admin@demo.");
        sessionStorage.setItem("bgc-demo-sesion", email);
        return { email };
      },
      async registrar(email) {
        return demo.auth.entrar(email);
      },
      async recuperar() {},
      async cambiarClave() {},
      async salir() {
        sessionStorage.removeItem("bgc-demo-sesion");
      },
      async esAdmin() {
        return !!(await demo.auth.sesion());
      },
    },
  };

  // ---------- BASE REAL (Supabase) ----------
  let clientePromesa = null;
  function cliente() {
    if (!clientePromesa) {
      clientePromesa = new Promise((ok, mal) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
        s.onload = () => ok(window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseClavePublica));
        s.onerror = () => mal(new Error("No se pudo conectar con la base. Revisá tu conexión."));
        document.head.appendChild(s);
      });
    }
    return clientePromesa;
  }
  const rev = (r) => {
    if (r.error) throw new Error(traducir(r.error.message));
    return r.data;
  };
  function traducir(m) {
    if (/Invalid login credentials/i.test(m)) return "Mail o clave incorrectos.";
    if (/Email not confirmed/i.test(m)) return "Falta confirmar el mail: buscá el correo de confirmación y tocá el link.";
    if (/already registered/i.test(m)) return "Ese mail ya tiene clave. Usá «Ingresar» u «Olvidé mi clave».";
    if (/at least 6|Password should/i.test(m)) return "La clave tiene que tener al menos 8 caracteres.";
    if (/row-level security|permission denied/i.test(m)) return "No tenés permiso para hacer eso.";
    if (/rate limit/i.test(m)) return "Demasiados intentos seguidos. Esperá unos minutos y probá de nuevo.";
    return m;
  }

  const base = {
    async listar(tabla, o = {}) {
      const c = await cliente();
      let q = c.from(tabla).select("*");
      if (o.soloPublicadas) q = q.eq("publicada", true);
      if (o.orden) q = q.order(o.orden, { ascending: !!o.asc });
      if (o.limite) q = q.limit(o.limite);
      return rev(await q);
    },
    async guardar(tabla, fila) {
      const c = await cliente();
      const limpia = { ...fila };
      if (!limpia.id) delete limpia.id;
      const pk = tabla === "admins" ? "email" : "id";
      return rev(await c.from(tabla).upsert(limpia, { onConflict: pk }).select().single());
    },
    async borrar(tabla, id) {
      const c = await cliente();
      const pk = tabla === "admins" ? "email" : "id";
      rev(await c.from(tabla).delete().eq(pk, id));
    },
    async ajuste(clave) {
      const c = await cliente();
      const d = rev(await c.from("ajustes").select("valor").eq("clave", clave).maybeSingle());
      return (d && d.valor) || {};
    },
    async guardarAjuste(clave, valor) {
      const c = await cliente();
      rev(await c.from("ajustes").upsert({ clave, valor, actualizado: new Date().toISOString() }));
    },
    async subir(carpeta, archivo) {
      const c = await cliente();
      const ext = (archivo.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
      const nombre = `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
      const balde = carpeta === "envios" ? "envios" : "fotos";
      const camino = carpeta === "envios" ? nombre : `${carpeta}/${nombre}`;
      rev(await c.storage.from(balde).upload(camino, archivo, { contentType: archivo.type || undefined }));
      if (balde === "envios") return camino;
      return c.storage.from(balde).getPublicUrl(camino).data.publicUrl;
    },
    // Alta, baja y cambio de clave de administradores: lo hace una función del servidor
    async adminAccion(accion, d) {
      const c = await cliente();
      const r = await c.functions.invoke("admins", { body: { accion, ...d } });
      if (r.error) throw new Error("No se pudo completar. Probá de nuevo en un rato.");
      if (!r.data || !r.data.ok) throw new Error((r.data && r.data.error) || "No se pudo completar.");
    },
    async urlPrivada(camino) {
      const c = await cliente();
      const d = rev(await c.storage.from("envios").createSignedUrl(camino, 3600));
      return d.signedUrl;
    },
    auth: {
      async sesion() {
        const c = await cliente();
        const { data } = await c.auth.getSession();
        return data.session ? { email: data.session.user.email } : null;
      },
      async entrar(email, clave) {
        const c = await cliente();
        const d = rev(await c.auth.signInWithPassword({ email: email.trim(), password: clave }));
        return { email: d.user.email };
      },
      async registrar(email, clave) {
        const c = await cliente();
        const destino = location.origin + location.pathname;
        rev(await c.auth.signUp({ email: email.trim(), password: clave, options: { emailRedirectTo: destino } }));
        return null;
      },
      async recuperar(email) {
        const c = await cliente();
        rev(await c.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + location.pathname }));
      },
      async cambiarClave(clave) {
        const c = await cliente();
        rev(await c.auth.updateUser({ password: clave }));
      },
      async salir() {
        const c = await cliente();
        await c.auth.signOut();
      },
      async esAdmin() {
        const c = await cliente();
        const r = await c.rpc("es_admin");
        return !r.error && r.data === true;
      },
      async alCambiar(fn) {
        const c = await cliente();
        c.auth.onAuthStateChange((evento) => fn(evento));
      },
    },
  };

  BGC.cliente = cliente;
  BGC.datos = conBase ? base : demo;
})();
