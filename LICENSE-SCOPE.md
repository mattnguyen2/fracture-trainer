# What each license covers

This repo holds several kinds of work under different terms. The MIT license in `LICENSE` covers the app code only.

| What | Where | Terms |
|---|---|---|
| **App code** | `src/`, `tests/`, `tools/` and the configuration files | MIT (`LICENSE`) |
| **Teaching content and research** | `content/`, `specs/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Approved by Mathew Nguyen, 2026-12-21. Credit: "FractureWise, Mathew Nguyen" |
| **Our own bone meshes** | `public/models/own-*.glb`, built by `tools/own-model`. Released in the app 2026-12-25 | All rights reserved, (c) 2026 Mathew Nguyen. See below |
| **Interim 3D model** | `public/models/ankle.*.glb` | CC BY-SA 4.0, adapted from Open3DModel. Adapted versions must be shared under the same license |
| **Images** | `public/images/` | Each has its own license, listed in `ATTRIBUTION.md`. Some are CC BY-SA 4.0. Pictures of our own meshes (`anatomy/own-*.webp`) are all rights reserved |
| **Third-party packages** | `node_modules/` | Their own licenses |

- **CC BY 4.0 covers our own words and data only.** Films, models and anything quoted or adapted from a source keep that source's terms,
  including image files kept under `content/` or `specs/`.
- **Own meshes.** The scripts, settings and provenance records in `tools/own-model` are MIT. The meshes they produce are not.
- **NLM credit, required.** Wherever our own meshes, or pictures of them, appear: "Courtesy of the U.S. National Library of Medicine".
  NLM has not endorsed this app. The meshes do not reflect the most current or accurate data available from NLM.
- **The two models stay in separate files.** Interim CC BY-SA geometry is never merged into, or bent to fit, our own meshes.
