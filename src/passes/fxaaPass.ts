import { createShaderPass } from "./shaderPass";
import type { PostPass, UniformValue } from "../types/public";

const FXAA_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_input;
uniform vec2 u_resolution;
uniform float u_strength;
out vec4 outColor;

void main() {
  vec2 px = 1.0 / u_resolution;
  vec3 rgbNW = texture(u_input, v_uv + vec2(-1.0, -1.0) * px).rgb;
  vec3 rgbNE = texture(u_input, v_uv + vec2(1.0, -1.0) * px).rgb;
  vec3 rgbSW = texture(u_input, v_uv + vec2(-1.0, 1.0) * px).rgb;
  vec3 rgbSE = texture(u_input, v_uv + vec2(1.0, 1.0) * px).rgb;
  vec3 rgbM = texture(u_input, v_uv).rgb;

  vec3 luma = vec3(0.299, 0.587, 0.114);
  float lumaNW = dot(rgbNW, luma);
  float lumaNE = dot(rgbNE, luma);
  float lumaSW = dot(rgbSW, luma);
  float lumaSE = dot(rgbSE, luma);
  float lumaM = dot(rgbM, luma);

  float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
  float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));

  vec2 dir;
  dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
  dir.y = ((lumaNW + lumaSW) - (lumaNE + lumaSE));

  float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * (0.25 * 0.125), 1.0 / 64.0);
  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
  dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * px;

  vec3 rgbA = 0.5 * (
    texture(u_input, v_uv + dir * (1.0 / 3.0 - 0.5)).rgb +
    texture(u_input, v_uv + dir * (2.0 / 3.0 - 0.5)).rgb
  );
  vec3 rgbB = rgbA * 0.5 + 0.25 * (
    texture(u_input, v_uv + dir * -0.5).rgb +
    texture(u_input, v_uv + dir * 0.5).rgb
  );

  float lumaB = dot(rgbB, luma);
  vec3 aa = (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;
  vec3 finalRgb = mix(rgbM, aa, clamp(u_strength, 0.0, 1.0));
  outColor = vec4(finalRgb, 1.0);
}
`;

export function createFxaaPass(options?: {
  id?: string;
  uniforms?: Record<string, UniformValue>;
}): PostPass {
  const pass = createShaderPass({
    id: options?.id ?? "fxaa",
    fragmentSource: FXAA_FRAGMENT_SHADER,
    uniforms: {
      u_resolution: [1, 1],
      u_strength: 1,
      ...(options?.uniforms ?? {}),
    },
  });

  return {
    ...pass,
    resize(ctx) {
      pass.setUniform?.("u_resolution", [ctx.width, ctx.height]);
      pass.resize?.(ctx);
    },
  };
}
