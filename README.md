# Ayush Raj Geddamuri’s portfolio

A single-page engineering portfolio built with HTML, CSS, and JavaScript. The model viewer uses meshes exported from three original FreeCAD parts. The FTC diagram plots selected redNear waypoints, and the interactive lunar terrain illustrates the theme of the separate 2D simulator.

## Preview

Open `index.html` directly, or serve the repository from a terminal:

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. There are no dependencies or build steps.

## Project structure

- `index.html` contains the portfolio copy, links, and project notes.
- `stylesheet.css` defines the responsive page layout.
- `portfolio.js` draws the project visuals and handles filtering and rotation.
- `assets/linkage.js` contains the exported mesh data.

The existing GitHub Pages address is https://ayushrg10.github.io/AyushPersonalWebsite/.
