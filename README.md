# maplibre-gl-postprocessing

Extensible postprocessing for [`maplibre-gl-js`](https://github.com/maplibre/maplibre-gl-js), with built-in passes and first-class custom pass support.

- Works with JavaScript and TypeScript
- Register passes at runtime
- Use built-ins (`fxaa`, `vignette`, `colorGrade`) or bring your own shader code

## Install

```bash
npm install maplibre-gl-postprocessing maplibre-gl
```

`maplibre-gl` is a peer dependency.

## Requirements

- `maplibre-gl` (v5+ recommended)
- Browser with **WebGL2** support

---

## Quick Start (TypeScript)

```ts
import maplibregl from "maplibre-gl";
import {
  createPostprocessingPlugin,
  builtInPasses,
} from "maplibre-gl-postprocessing";

const map = new maplibregl.Map({
  container: "map",
  style: "https://demotiles.maplibre.org/style.json",
  center: [0, 0],
  zoom: 2,
});

const plugin = createPostprocessingPlugin({
  enabled: true,
  customPasses: [
    builtInPasses.fxaa(),
    builtInPasses.vignette({ uniforms: { u_intensity: 0.35 } }),
    builtInPasses.colorGrade({ uniforms: { u_saturation: 1.1 } }),
  ],
  // Optional pass config updates by id
  passes: [
    { id: "fxaa", enabled: true },
    { id: "vignette", enabled: true },
    { id: "colorGrade", enabled: true },
  ],
});

map.on("load", () => {
  plugin.attach(map);
});

// Runtime controls
plugin.setUniform("vignette", "u_intensity", 0.5);
plugin.disablePass("colorGrade");
plugin.enablePass("colorGrade");
```

## Quick Start (JavaScript)

```js
import maplibregl from "maplibre-gl";
import { createPostprocessingPlugin, builtInPasses } from "maplibre-gl-postprocessing";

const map = new maplibregl.Map({
  container: "map",
  style: "https://demotiles.maplibre.org/style.json",
  center: [0, 0],
  zoom: 2,
});

const plugin = createPostprocessingPlugin({
  customPasses: [builtInPasses.vignette()],
  passes: [{ id: "vignette", enabled: true }],
});

map.on("load", () => plugin.attach(map));
```

---

## Core Concepts

### 1) Passes

A pass is any object implementing `PostPass`:

- optional `init(ctx)`
- optional `resize(ctx)`
- required `render(ctx)`
- optional `dispose(ctx)`
- optional `setUniform(name, value)`

### 2) Pipeline Order

Passes execute in ascending order and receive:

- `inputTexture`: the previous pass output (or captured map frame)
- `outputFramebuffer`: target for this pass (`null` means screen)

Use `setPassOrder([...])` to reorder at runtime.

### 3) Built-in vs Custom

- Built-ins are helpers (`builtInPasses`)
- Custom passes can be:
  - Shader-only (`createShaderPass`)
  - Fully manual (`PostPass` implementation)

---

## Public API

## `createPostprocessingPlugin(options?)`

Creates a plugin controller.

Options:

- `enabled?: boolean` global plugin toggle (default `true`)
- `customPasses?: PostPass[]` passes to register at creation
- `passes?: Array<{ id; enabled?; uniforms? }>` initial pass settings
- `debug?: boolean` console debug logs

Returns `PostprocessingPlugin`.

## `PostprocessingPlugin`

- `attach(map)` bind plugin to a MapLibre map
- `detach()` unbind and dispose resources
- `registerPass(pass, options?)` register pass at runtime
- `unregisterPass(id)` remove pass
- `enablePass(id)` / `disablePass(id)` toggle pass
- `setUniform(passId, uniform, value)` update pass uniform
- `setPassOrder(idsInExecutionOrder)` reorder pass execution
- `setEnabled(enabled)` toggle whole plugin
- `getStats()` read `{ enabled, frameMs, passes }`

## `builtInPasses`

- `builtInPasses.fxaa(options?)`
- `builtInPasses.vignette(options?)`
- `builtInPasses.colorGrade(options?)`

Each built-in returns a `PostPass` you can register like any custom pass.

## `createShaderPass(definition)`

Convenience factory for fullscreen shader passes.

Definition fields:

- `id: string`
- `fragmentSource: string` (required)
- `vertexSource?: string` (optional; defaults to fullscreen quad vertex shader)
- `uniforms?: Record<string, number | number[]>`
- `pingPong?: boolean` (reserved for advanced workflows)

## `withResizeUniform(pass, uniformName?)`

Wraps a pass so `resize` keeps a `vec2` uniform in sync with the canvas size (default name `u_resolution`). Use this for shaders that sample in pixel space (blur, FXAA, pixelate, etc.), same idea as the built-in FXAA pass.

## Preset registry (`applyPostprocessingPreset`, `createPresetRegistry`)

Map **app style keys** (or any string id) to which passes are on, without inlining shaders in the app shell.

- Define the full pass list once (`knownPassIds` — every pass you registered on the plugin).
- Define `presets[styleId].enabledPassIds`.
- Call `applyPostprocessingPreset` when the active style changes; passes **not** listed for that style are **disabled** (among `knownPassIds` only).

```ts
import {
  applyPostprocessingPreset,
  builtInPasses,
  createPostprocessingPlugin,
} from "maplibre-gl-postprocessing";

const KNOWN_PASS_IDS = ["fxaa", "vignette", "colorGrade"] as const;

const POSTPROCESSING_BY_STYLE_ID = {
  minimal: { enabledPassIds: ["vignette"] },
  full: { enabledPassIds: ["fxaa", "vignette", "colorGrade"] },
} as const;

const plugin = createPostprocessingPlugin({
  customPasses: [builtInPasses.fxaa(), builtInPasses.vignette(), builtInPasses.colorGrade()],
  passes: KNOWN_PASS_IDS.map((id) => ({ id, enabled: false })),
});

function onAppStyleChange(styleId: keyof typeof POSTPROCESSING_BY_STYLE_ID) {
  applyPostprocessingPreset(plugin, {
    styleId,
    knownPassIds: KNOWN_PASS_IDS,
    presets: POSTPROCESSING_BY_STYLE_ID,
    onUnknownStyle: "disable-all", // optional: disable all known passes if style missing
  });
}
```

**`createPresetRegistry`** bundles `knownPassIds` + `presets` so you can call `registry.apply(plugin, styleId)` (optional `defaultOnUnknownStyle` on the registry).

## `createMapShaderPlugin(options)`

Single factory that builds **one** `createPostprocessingPlugin` from:

- `knownPassIds` — order of passes in the pipeline
- `passFactories` — `Record<passId, () => PostPass>` (your modular per-pass factories)
- `presets` + `initialStyleId` — who starts enabled

Then switch styles with `applyPostprocessingPreset` / `registry.apply` as usual.

```ts
import {
  createMapShaderPlugin,
  applyPostprocessingPreset,
  builtInPasses,
} from "maplibre-gl-postprocessing";

const KNOWN = ["fxaa", "vignette"] as const;

const plugin = createMapShaderPlugin({
  initialStyleId: "a",
  knownPassIds: KNOWN,
  presets: {
    a: { enabledPassIds: ["vignette"] },
    b: { enabledPassIds: ["fxaa", "vignette"] },
  },
  passFactories: {
    fxaa: () => builtInPasses.fxaa(),
    vignette: () => builtInPasses.vignette(),
  },
});

applyPostprocessingPreset(plugin, {
  styleId: "b",
  knownPassIds: KNOWN,
  presets: {
    a: { enabledPassIds: ["vignette"] },
    b: { enabledPassIds: ["fxaa", "vignette"] },
  },
});
```

## Built-in fragment sources (advanced)

The package also exports the embedded GLSL strings used by built-ins (for tooling or custom wrappers):

- `fxaaFragmentSource`
- `vignetteFragmentSource`
- `colorGradeFragmentSource`

## GLSL in `.frag` files (this package)

Core shaders live under `src/shaders/*.frag`. **`npm run build`** runs `scripts/embed-shaders.mjs`, which generates `src/shaders/embedded.ts`, then `tsc` compiles. Consumers of the **npm package** do not need Vite; the strings are already in `dist/`.

For **your** app, see [examples/pixelate/README.md](examples/pixelate/README.md) (Vite `?raw`, webpack, or paste inline).

---

## Creating a Custom Shader Pass (Gaussian Blur)

```ts
import { createShaderPass, createPostprocessingPlugin } from "maplibre-gl-postprocessing";

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_input;
uniform vec2 u_resolution;
uniform vec2 u_direction;
uniform float u_radius;
out vec4 outColor;
void main() {
  vec2 texel = 1.0 / u_resolution;
  vec2 dir = normalize(u_direction) * texel * u_radius;
  vec3 color = vec3(0.0);
  color += texture(u_input, v_uv - dir * 2.0).rgb * 0.1216216;
  color += texture(u_input, v_uv - dir).rgb * 0.2332432;
  color += texture(u_input, v_uv).rgb * 0.2902720;
  color += texture(u_input, v_uv + dir).rgb * 0.2332432;
  color += texture(u_input, v_uv + dir * 2.0).rgb * 0.1216216;
  outColor = vec4(color, 1.0);
}`;

const blurPass = createShaderPass({
  id: "gaussianBlur",
  fragmentSource: FRAGMENT,
  uniforms: {
    u_resolution: [1, 1],
    u_direction: [1, 0],
    u_radius: 1.0,
  },
});

const plugin = createPostprocessingPlugin({
  customPasses: [blurPass],
  passes: [{ id: "gaussianBlur", enabled: true }],
});
```

Then at runtime:

```ts
plugin.setUniform("gaussianBlur", "u_radius", 2.0);
plugin.setUniform("gaussianBlur", "u_direction", [0, 1]); // vertical blur
```

For separable blur, register two passes (horizontal then vertical) with different IDs and directions.

---

## Creating a Fully Custom Pass (Manual WebGL)

Use this when you need custom framebuffers, multiple internal shader steps, or nonstandard rendering behavior.

```ts
import type { PostPass } from "maplibre-gl-postprocessing";

const myPass: PostPass = {
  id: "myCustomPass",
  init({ gl, width, height }) {
    // allocate resources
  },
  resize({ gl, width, height }) {
    // resize resources
  },
  render({ gl, width, height, inputTexture, outputFramebuffer, timeMs }) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, outputFramebuffer);
    // draw using inputTexture
  },
  dispose({ gl }) {
    // cleanup resources
  },
  setUniform(name, value) {
    // optional state updates
  },
};
```

Register it:

```ts
plugin.registerPass(myPass, { enabled: true });
```

---

## Runtime Operations

```ts
plugin.enablePass("vignette");
plugin.disablePass("fxaa");

plugin.setPassOrder(["fxaa", "vignette", "colorGrade"]);

plugin.setEnabled(false); // disables whole pipeline
plugin.setEnabled(true);

const stats = plugin.getStats();
console.log(stats.frameMs, stats.passes);
```

---

## Lifecycle and Cleanup

- Call `attach(map)` once the map is ready (typically on `load`)
- Call `detach()` if you remove the plugin manually
- Plugin automatically detaches when the map emits `remove`

---

## TypeScript Tips

- Import types directly:

```ts
import type { PostPass, PostprocessingPlugin, ShaderPassDefinition } from "maplibre-gl-postprocessing";
```

- `PostPassId` is `string`, so you can use your own IDs without editing the library.

---

## Troubleshooting

- **`WebGL2 is required`**: Ensure browser/device supports WebGL2.
- **Pass renders black**:
  - Check shader compile/link errors
  - Verify uniforms expected by shader are set
  - Ensure shader writes `outColor`
- **Uniform updates do nothing**:
  - Confirm pass implements `setUniform` (all `createShaderPass` passes do)
  - Confirm pass ID and uniform name match exactly
- **No visual change**:
  - Confirm pass is enabled
  - Check pass order and whether another pass overrides expected output

---

## Development

```bash
npm install
npm run typecheck
npm run build
```

---

## License

MIT
