# Resultados C.R.I. — Aguapanela Race · Útica 2026

App web responsiva (un solo HTML, sin dependencias ni build) que muestra los
resultados de la final nocturna **C.R.I.** del **Parque Útica — Alto de la Cruz
(1 km)**, disputada el **28 de noviembre de 2026**, con filtros por nombre,
dorsal, género y ciudad.

## Cómo abrirla

Doble clic en `index.html`. Funciona sin servidor y sin conexión: los datos
están embebidos en `assets/data.js` y las tipografías son del sistema.

Si se prefiere servirla por HTTP:

```powershell
# desde esta carpeta
python -m http.server 8000
# luego abrir http://localhost:8000
```

## Estructura

```
index.html            estructura y textos de la app
assets/styles.css     tema nogal + musgo, diseño responsivo e impresión
assets/app.js         filtros, orden, podio y resumen dinámico
assets/data.js        los 36 finalistas extraídos del PDF
tools/extract.py      extrae el texto del PDF respetando las columnas
tools/build_data.py   normaliza y genera assets/data.js
tools/raw.json        texto crudo por línea/columna (auditoría)
ETAPA X GENERO.pdf    fuente original
```

## Funcionalidad

- **Búsqueda** por nombre, dorsal o ciudad, insensible a mayúsculas y tildes
  (`utica` encuentra «Útica»).
- **Género**: todos, femenino (4) o masculino (32).
- **Ciudad**: 8 ciudades registradas + la opción «Sin ciudad registrada».
- **Orden**: posición oficial, tiempo, nombre, dorsal o velocidad.
- **Podio** de la selección actual y **resumen** (mejor tiempo, ritmo medio,
  amplitud entre el primero y el último, ciudades representadas) que se
  recalculan con cada filtro.
- **Tabla** en escritorio y **tarjetas** en móvil (mismo dato, sin duplicar
  lógica), con animaciones suaves y respeto a `prefers-reduced-motion`.
- Estilos de **impresión** para entregar la lista en papel.

## Datos

- 36 finalistas: 4 mujeres y 32 hombres.
- Posición calculada **por género**, tal como aparece en la planilla oficial;
  la diferencia (`Dif.`) es contra el ganador de cada rama.
- Todos los participantes figuran con Colombia como país (una sola bandera en
  el PDF original).
- El PDF trae un nombre sin espacio («RodrigoRigoberto») y la ciudad «tenjo» en
  minúsculas; se corrigieron solo esas dos formas de escribir, sin alterar
  tiempos ni posiciones. Los campos de ciudad vacíos se muestran como
  «Sin dato».
- Tiempos en formato `m:ss,mmm` (minutos, segundos, milésimas).

## Publicación en Vercel

**Sitio en producción:** <https://aguapanelaracecri.vercel.app>

El proyecto es un sitio estático puro: no hay build, Vercel sirve `index.html` y
`assets/` tal cual (`vercel.json` solo activa URLs limpias y cacheo de assets).
`.vercelignore` deja fuera del sitio publicado el PDF, las capturas y `tools/`,
que siguen en el repositorio.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/vijumolo/aguapanelaRace_CRI)

Importación manual:

1. Abrir <https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fvijumolo%2FaguapanelaRace_CRI>.
2. Proyecto: **vijumolo/aguapanelaRace_CRI**. Framework preset: **Other**.
   Build command y Output directory: vacíos.
3. **Deploy**. Cada `git push` a `main` vuelve a desplegar automáticamente.

Por CLI, si se prefiere:

```powershell
npx vercel --prod
```

## Vista previa al compartir

`assets/og-image.jpg` (1200 × 630, 124 KB) es la tarjeta que muestran WhatsApp,
Telegram, X y LinkedIn al compartir el enlace: título del evento, ganadores de
cada rama y tiempos. Las etiquetas `og:*` y `twitter:*` de `index.html` apuntan
a ella con URL absoluta y a la canónica del sitio.

La tarjeta se genera desde `tools/og-card.html` —misma paleta y tipografías que
la app— renderizada a 1200 × 630 y comprimida a JPEG para quedar muy por debajo
del límite de ~600 KB de WhatsApp.

## Paleta

| Uso | Color |
| --- | --- |
| Nogal (fondo, paneles) | `#120c09` · `#1a110d` · `#2a1c15` · `#3d2a1f` |
| Musgo (acentos, datos) | `#4b5927` · `#647734` · `#809547` · `#a0b26a` · `#bccc93` |
| Texto | `#f5efe5` / `#d3c7b8` |
