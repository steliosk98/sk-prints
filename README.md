# SK Prints

[Visit the portfolio](https://steliosk98.github.io/sk-prints/)

Stelios Kiliaris’s custom 3D printing portfolio. GitHub Pages serves the root of `main`. The site uses static HTML, CSS, JavaScript and locally hosted fonts. The interactive trefoil is drawn in WebGL 2 and has a static fallback.

## Adding projects

Keep each project in its own folder under `projects/`. The folder name is a lowercase identifier with hyphens.

```text
projects/
  index.json
  example-project/
    project.json
    models/
      part.stl
      assembly.3mf
    renders/
      cover.webp
      side.webp
```

Add the identifier to `projects/index.json` in display order. Use this structure for the project's `project.json` file.

```json
{
  "title": "Project title",
  "category": "Functional",
  "description": "What the project does and why it was designed.",
  "notes": "Material, orientation and build notes, if known.",
  "dimensions": "Width × depth × height in mm",
  "renders": ["cover.webp", "side.webp"],
  "files": ["part.stl", "assembly.3mf"]
}
```

The first render is the gallery cover. For in-use photos, save the images in the project’s `photos/` folder and add a `photos` array of objects with `file`, `label`, and `alt` fields. The project dialog shows these photos before the renders. At least one render is required. Notes and dimensions are optional. An empty files array omits the download links. All committed files are public, including any files without download links. Keep private source files out of the repository.

With one project, the gallery uses a full-width feature. Multiple projects automatically enable grid and list views. For multi-part models, put the complete download first in `files`. Use a matching `fileLabels` array to give each variant a clear name. An optional `status` field displays prototype or testing information below the print notes.

## Preview and publish

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository and visit [the local preview](http://127.0.0.1:8000/). Check both mobile and desktop layouts, project details, renders and downloads. Push changes to `main` to deploy and verify the live site.

Anton, Caveat, Archivo, Space Grotesk, and IBM Plex Mono are distributed under their respective licenses in `assets/fonts/`.

Each project has a permanent link in the form `#project/example-project`. Keep its folder name stable after sharing. For accessible image descriptions, include a `renderAlts` array with one description per render, in the same order as `renders`.
