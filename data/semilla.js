// Contenido de ejemplo para el MODO DEMO (cuando todavía no hay base conectada).
// Con la base conectada este archivo no se usa.
window.BGC_SEMILLA = {
  novedades: [
    {
      id: "ej-1",
      titulo: "Ejemplo: así se ve una novedad del club",
      texto:
        "Este texto es de muestra. Desde el panel de administración se carga el título, el texto, una foto y, si hace falta, un link.\n\nSe pueden escribir varios párrafos.",
      foto_url: "assets/fotos/g/galeria-074.jpg",
      link: "",
      fecha: "2026-12-01",
      publicada: true,
    },
    {
      id: "ej-2",
      titulo: "Ejemplo: novedad con link",
      texto: "Otra novedad de muestra, esta vez con un botón que lleva a otra página.",
      foto_url: "assets/fotos/g/galeria-094.jpg",
      link: "https://www.aag.org.ar/",
      fecha: "2026-11-20",
      publicada: true,
    },
  ],
  situacion: [
    {
      id: "ej-s1",
      fecha: "2026-12-01",
      titulo: "Ejemplo de avance",
      texto: "Texto de muestra. Acá la administración del club va contando cada novedad del tema, con fecha.",
      link: "",
    },
  ],
  envios: [],
  admins: [{ email: "admin@demo", nombre: "Administrador de prueba" }],
  ajustes: {
    condiciones: {
      estado: "abierta",
      titulo: "Cancha abierta",
      detalle: "Texto de muestra: acá se avisa si se juega con lie mejorado, si hay torneo en juego, hoyos cerrados, carros, etc.",
      fecha: "2026-12-01",
    },
    info: {
      direccion: "Colectora Este Panamericana 5445, Boulogne, Buenos Aires",
      telefono: "+54 (011) 4765-7508",
      email: "boulognegolf@bgc.com.ar",
      whatsapp: "+54 9 11 3451-1544",
      horarios: "Ejemplo: martes a domingo, de 7 a 19 h",
      mapa: "https://www.google.com/maps?q=-34.4860153,-58.5878784",
    },
    situacion: {
      visible: true,
      boton: "La Municipalidad de San Isidro vs. nuestro club",
      bajada: "Enterate de qué está pasando y conocé la verdad, documento por documento.",
      resumen: "",
      carta_vecinos_url: "",
      carta_municipio_url: "",
    },
  },
};
