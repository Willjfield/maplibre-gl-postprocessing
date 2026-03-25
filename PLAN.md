# MapLibre Postprocessing Plugin Plan

## Goal
Build a reusable plugin for `maplibre-gl-js` that adds a configurable postprocessing pipeline (fullscreen effects and optional multi-pass compositing) without requiring app-level WebGL boilerplate.

## Non-Goals
- Replacing MapLibre's core rendering pipeline
- Re-implementing a full 3D engine post stack
- Supporting every custom layer edge case in v1

## Success Criteria
- Works with MapLibre map lifecycle (`load`, `styledata`, `remove`, `resize`)
- Supports at least 3 effects in v1 (example: FXAA, vignette, color grading)
- Supports user-defined custom passes loaded from app code (no plugin source edits required)
- Runtime effect toggling and uniform updates without map re-init
- Minimal performance overhead when disabled (near no-op)
- Typed API with documented defaults and examples

## High-Level Architecture
1. **Plugin entrypoint**
   - `createPostprocessingPlugin(options)` returns controller object.
   - Attaches to a map instance and manages lifecycle hooks.
2. **Render interception**
   - Hook render frame timing through MapLibre events.
   - Capture color output to offscreen target when effects enabled.
3. **Pass system**
   - Each pass has `init`, `resize`, `render`, `dispose`.
   - Pipeline executes passes in order and writes final image to screen.
   - Registry supports both built-in and externally registered custom passes.
4. **Resource manager**
   - Central ownership of framebuffers, textures, shader programs.
   - Handles context loss/restoration and safe reallocation on resize.
5. **State store**
   - Effect enable/disable, uniform values, global intensity, debug mode.
   - Emits small change events for UI tooling or dev overlays.

## Proposed Public API (TypeScript)
```ts
type PostPassId = string;

interface PostPassContext {
  gl: WebGL2RenderingContext;
  width: number;
  height: number;
  // Source color texture from previous pass (or map render target)
  inputTexture: WebGLTexture;
  // Output framebuffer for this pass (or null for final screen)
  outputFramebuffer: WebGLFramebuffer | null;
  timeMs: number;
}

interface PostPass {
  id: PostPassId;
  init?(ctx: { gl: WebGL2RenderingContext; width: number; height: number }): void;
  resize?(ctx: { gl: WebGL2RenderingContext; width: number; height: number }): void;
  render(ctx: PostPassContext): void;
  dispose?(ctx: { gl: WebGL2RenderingContext }): void;
}

interface ShaderPassDefinition {
  id: PostPassId;
  vertexSource?: string;
  fragmentSource: string;
  uniforms?: Record<string, number | number[]>;
  // When true, pass can render to an intermediate target for multi-pass effects.
  pingPong?: boolean;
}

interface PostprocessingPlugin {
  attach(map: maplibregl.Map): void;
  detach(): void;
  registerPass(pass: PostPass, options?: { enabled?: boolean; order?: number }): void;
  unregisterPass(id: PostPassId): void;
  enablePass(id: PostPassId): void;
  disablePass(id: PostPassId): void;
  setUniform(passId: PostPassId, uniform: string, value: number | number[]): void;
  setPassOrder(idsInExecutionOrder: PostPassId[]): void;
  setEnabled(enabled: boolean): void;
  getStats(): {
    enabled: boolean;
    frameMs: number;
    passes: Array<{ id: PostPassId; enabled: boolean; order: number }>;
  };
}

interface CreatePluginOptions {
  enabled?: boolean;
  passes?: Array<{ id: PostPassId; enabled?: boolean; uniforms?: Record<string, number | number[]> }>;
  customPasses?: Array<PostPass>;
  debug?: boolean;
}

declare function createPostprocessingPlugin(options?: CreatePluginOptions): PostprocessingPlugin;

declare function createShaderPass(def: ShaderPassDefinition): PostPass;

declare const builtInPasses: {
  fxaa(options?: { enabled?: boolean; uniforms?: Record<string, number | number[]> }): PostPass;
  vignette(options?: { enabled?: boolean; uniforms?: Record<string, number | number[]> }): PostPass;
  colorGrade(options?: { enabled?: boolean; uniforms?: Record<string, number | number[]> }): PostPass;
};
```

## Custom Pass Usage Model
- Built-in passes are optional conveniences, not hardcoded requirements.
- Apps can define pass code in their own project (for example `app/passes/blurPass.ts`) and register it at runtime.
- `createShaderPass` enables direct GLSL-based passes for common fullscreen effects.
- Advanced use cases can implement raw `PostPass` for custom framebuffers, multi-kernel blur, or temporal effects.

Example app-side flow:
1. Install and import the compiled plugin library.
2. Create `blurPass.ts` in the app codebase with GLSL or custom render logic.
3. Register it via `customPasses` at plugin creation or `registerPass()` at runtime.
4. Control it with `enablePass("gaussianBlur")` and `setUniform(...)`.

## Project Structure
```
src/
  index.ts
  plugin/
    createPlugin.ts
    lifecycle.ts
    state.ts
    registry.ts
  gl/
    context.ts
    fullscreenQuad.ts
    program.ts
    framebuffer.ts
    pingPong.ts
  passes/
    basePass.ts
    fxaaPass.ts
    vignettePass.ts
    colorGradePass.ts
    shaderPass.ts
  types/
    public.ts
    internal.ts
examples/
  basic/
  controls/
test/
  unit/
  integration/
```

## Delivery Milestones

### Milestone 1: Core skeleton
- Setup TypeScript library project and build output (`esm` + types).
- Add plugin lifecycle (`attach`, `detach`, cleanup).
- Add no-op render hook and feature flag.
- Deliver: minimal plugin package that can mount/unmount safely.

### Milestone 2: GL foundation
- Implement shader/program utilities and fullscreen quad.
- Implement framebuffer/texture manager with resize support.
- Add robust dispose path and context-loss handling hooks.
- Deliver: one-pass blit pipeline with no visual effect.

### Milestone 3: First effects
- Implement FXAA pass.
- Implement vignette pass with intensity/roundness uniforms.
- Implement color grading pass (exposure, contrast, saturation).
- Implement `createShaderPass` helper for external GLSL-defined passes.
- Deliver: configurable pass chain with runtime toggles and custom pass registration.

### Milestone 4: DX and observability
- Add plugin stats (`frame time`, pass timings where possible).
- Add debug logging guards and optional overlay hooks.
- Harden API validation for dynamic/custom pass IDs and pass ordering.
- Deliver: stable developer-facing API.

### Milestone 5: Quality and release
- Unit tests for state/store/pass registration.
- Integration tests for map lifecycle + resize + toggles.
- Example app docs and usage guide.
- Publish package and changelog for `v0.1.0`.

## Test Strategy
- **Unit tests**
  - Pass registry and execution order
  - Uniform update routing
  - State transitions and defaults
- **Integration tests**
  - Attach/detach map safely
  - Resize and style changes do not leak resources
  - Enable/disable passes during pan/zoom
- **Manual perf checks**
  - Baseline map fps vs plugin disabled vs enabled
  - Mobile and hiDPI sanity checks

## Risks and Mitigations
- **MapLibre internals change**
  - Keep interception minimal and version-pin compatibility matrix.
- **WebGL state conflicts**
  - Explicitly save/restore touched GL state and centralize state ops.
- **Performance regressions**
  - Short-circuit pipeline when disabled; support quality knobs.
- **Context loss edge cases**
  - Rebuild all GL resources via single re-init path.

## Definition of Done
- Public API typed and documented
- Three built-in passes working with runtime controls
- At least one app-defined custom pass example (Gaussian blur) works without editing plugin internals
- Tests passing in CI for supported environments
- Example app demonstrates toggles and live uniform editing
- Release artifact ready for npm publish

## Immediate Next Tasks
1. Scaffold the TypeScript package (`src`, `examples`, `test`, `tsconfig`, bundler).
2. Implement plugin lifecycle + pass registry (`registerPass`, `unregisterPass`, order management).
3. Add GL utilities (`program`, `framebuffer`, fullscreen quad, ping-pong targets).
4. Implement `createShaderPass` and first built-in pass (vignette) as proof of extensibility.
5. Add minimal example with map + runtime registration of an app-defined `blurPass`.
