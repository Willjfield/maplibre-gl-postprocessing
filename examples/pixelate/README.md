# Pixelate pass (example)

This folder shows how to add a **custom pass** with:

- GLSL in `pixelate.frag`
- A small factory in `createPixelatePass.ts` using `createShaderPass` + `withResizeUniform` (updates `u_resolution` on resize)

The pixelate effect is **not** part of the published core API; copy the pattern into your app.

## Loading `.frag` in your app

### Vite

```ts
import pixelateFragmentSource from "./pixelate.frag?raw";
import { createShaderPass, withResizeUniform, type PostPass } from "maplibre-gl-postprocessing";

export function createPixelatePass(): PostPass {
  const base = createShaderPass({
    id: "pixelate",
    fragmentSource: pixelateFragmentSource,
    uniforms: { u_resolution: [1, 1], u_pixelSize: 8 },
  });
  return withResizeUniform(base, "u_resolution");
}
```

Add to `vite-env.d.ts`:

```ts
declare module "*.frag?raw" {
  const source: string;
  export default source;
}
```

### Webpack 5

Use [`asset/source`](https://webpack.js.org/guides/asset-modules/#source-assets) or `raw-loader` for `.frag` imports.

### Without raw imports

- Paste the shader into a `.ts` file as a template literal, or
- Use the same **embed script pattern** as this library: `scripts/embed-shaders.mjs` generates `src/shaders/embedded.ts` from `*.frag` before `tsc`.

### This repository

Built-in shaders live in `src/shaders/*.frag` and are embedded by `npm run embed-shaders` into `src/shaders/embedded.ts` so the npm package does not require Vite.

## Presets (style → passes)

See the main [README.md](../../README.md) sections **Preset registry** and **`createMapShaderPlugin`**.
