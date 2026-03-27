import { vignetteFragmentSource } from "../shaders/embedded";
import { createShaderPass } from "./shaderPass";
import type { PostPass, UniformValue } from "../types/public";

export function createVignettePass(options?: {
  id?: string;
  uniforms?: Record<string, UniformValue>;
}): PostPass {
  return createShaderPass({
    id: options?.id ?? "vignette",
    fragmentSource: vignetteFragmentSource,
    uniforms: {
      u_intensity: 0.45,
      u_roundness: 1.2,
      ...(options?.uniforms ?? {}),
    },
  });
}
