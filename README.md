<div align="center">

<img src="public/assets/logo1.png" alt="Logo Iron & Mind" width="72">

# Iron & Mind · Forja & Mente

**Tracker de rutinas de gimnasio con récords personales, frases filosóficas y sincronización con Google Drive.**

[![CI](https://github.com/Kener-Cartagena/iron-and-mind/actions/workflows/ci.yml/badge.svg)](https://github.com/Kener-Cartagena/iron-and-mind/actions/workflows/ci.yml)
<!-- Badge de Netlify: Site configuration → General → Status badges, y pega aquí el snippet -->

### [▶ Ver demo en vivo](https://frabjous-puppy-ba9a6a.netlify.app)

</div>

![Vista de escritorio](docs/desktop.png)

## ¿Qué es?

Una web app para llevar tu rutina semanal, tu progreso y tus récords. Al empezar eliges tu perfil (**Hombre** o **Mujer**) y la app arranca con la rutina y los colores de ese perfil. Funciona sin backend: los datos viven en el navegador y, si quieres, se sincronizan con tu Google Drive para usarlos en varios dispositivos.

## Funcionalidades

- **Perfil Hombre / Mujer**: cada uno empieza con su rutina de fábrica (PPL + Torso, 5 días; o Glúteo, Pierna & Espalda, 4 días).
- **3 paletas de colores** (Océano, Rosa, Fuego) que cualquiera puede elegir; cada perfil trae la suya por defecto.
- **Hasta dos rutinas** con progreso y PR independientes: la segunda puede empezar como copia, desde una plantilla o vacía.
- **Progreso semanal** con barra principal, barra de día bonus y contador por día.
- **Editor integrado**: añade, edita y reordena días, ejercicios y frases sin tocar código.
- **Récords personales (PR)** por ejercicio, con historial, peso de trabajo y cambio entre kg y lb.
- **Filosofía diaria**: más de 70 frases en 8 categorías (Disciplina, Propósito, Carácter, Dolor...), sin repetirse hasta agotar la categoría (bolsa barajada con Fisher–Yates).
- **Sincronización con Google Drive** (OAuth 2.0, scope `drive.appdata`): los datos se guardan en la carpeta oculta de la app, en la cuenta de cada usuario. Lo que ya está en Drive manda: un dispositivo nuevo siempre trae lo de Drive en lugar de subir su rutina por defecto, y la sesión (1 h) sobrevive a recargas de la página.
- **Exportar e importar** los datos en JSON.
- **Celebración al completar la semana**: modal con confeti animado en `<canvas>` (respeta `prefers-reduced-motion`).
- **Responsive / mobile-first**, con atributos ARIA en pestañas, diálogos y zonas dinámicas.

<p align="center">
  <img src="docs/mobile.png" alt="Vista móvil" width="280">
  &nbsp;&nbsp;
  <img src="docs/sidebar.png" alt="Selector de rutinas" width="460">
</p>

## Stack

| Capa | Tecnología |
|---|---|
| UI | HTML5, CSS3, [Tailwind CSS](https://tailwindcss.com) (CDN), Font Awesome |
| Lógica | JavaScript vanilla (ES2022), sin frameworks ni build |
| Persistencia | `localStorage` + Google Drive API (Google Identity Services) |
| Calidad | ESLint, html-validate, Lighthouse CI |
| CI/CD | GitHub Actions + Netlify (deploy continuo y deploy previews por PR) |

## Arquitectura

```
public/
├── index.html    # Estructura y punto de entrada
├── styles.css    # Estilos propios (animaciones, splash, modal, componentes)
├── script.js     # Núcleo: datos por defecto, estado, tabs, progreso, frases, confeti
├── editor.js     # Edición de rutinas/frases + sync con Google Drive (se engancha a script.js)
├── pr.js         # Récords personales (se engancha a editor.js)
└── assets/       # Logos
```

Los scripts se cargan en orden y cada módulo **extiende** las funciones del anterior (por ejemplo, `pr.js` envuelve `renderTab` y `snap` para añadir sus datos), lo que mantiene cada funcionalidad aislada en su propio archivo sin necesidad de un bundler.

## CI/CD

```
push / PR a main
   ├─ GitHub Actions ─► Lint (ESLint + html-validate) ─► Lighthouse CI
   └─ Netlify ────────► Deploy preview (PR) / Producción (main)
```

- **Lint**: ESLint para el JavaScript y html-validate para el HTML (accesibilidad y validez).
- **Lighthouse CI**: audita rendimiento, accesibilidad, buenas prácticas y SEO. Falla si la accesibilidad baja de 85.
- **Netlify**: publica `public/` automáticamente en cada push a `main` y genera una URL de preview para cada pull request.

## Ejecutar en local

No requiere build. Basta con servir la carpeta `public/`:

```bash
npx serve public
```

Para correr los mismos chequeos que el CI:

```bash
npm install
npm run lint
```

> La sincronización con Drive solo funciona en los orígenes autorizados en Google Cloud Console (el dominio de producción y `localhost` si se añade).

## Autor

**Kener Cartagena** · [GitHub](https://github.com/Kener-Cartagena)
