import { createColorGradePass } from "./passes/colorGradePass";
import { createFxaaPass } from "./passes/fxaaPass";
import { createShaderPass } from "./passes/shaderPass";
import { createVignettePass } from "./passes/vignettePass";
import { createPostprocessingPlugin } from "./plugin/createPlugin";

export { createPostprocessingPlugin, createShaderPass };

export const builtInPasses = {
  fxaa: createFxaaPass,
  vignette: createVignettePass,
  colorGrade: createColorGradePass,
};

export type {
  CreatePluginOptions,
  MapLike,
  PassDisposeContext,
  PassInitContext,
  PassResizeContext,
  PassStat,
  PluginStats,
  PostPass,
  PostPassContext,
  PostPassId,
  PostprocessingPlugin,
  RegisteredPassOptions,
  ShaderPassDefinition,
  UniformValue,
} from "./types/public";
