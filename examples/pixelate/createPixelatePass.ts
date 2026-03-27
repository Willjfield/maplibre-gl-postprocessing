/**
 * Example: pixelate pass (not shipped in the core package).
 * Keep fragment source in sync with `./pixelate.frag`, or use a bundler raw import (see README).
 */
import { createShaderPass, withResizeUniform, type PostPass } from "../../src";

const PIXELATE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_input;
uniform vec2 u_resolution;
uniform float u_pixelSize;
out vec4 outColor;

void main() {
  vec2 block = max(u_pixelSize, 1.0) / u_resolution;
  vec2 uv = floor(v_uv / block) * block + block * 0.5;
  outColor = texture(u_input, uv);
}
`;

export function createPixelatePass(options?: { id?: string; pixelSize?: number }): PostPass {
  const base = createShaderPass({
    id: options?.id ?? "pixelate",
    fragmentSource: PIXELATE_FRAGMENT,
    uniforms: {
      u_resolution: [1, 1],
      u_pixelSize: options?.pixelSize ?? 8,
    },
  });
  return withResizeUniform(base, "u_resolution");
}
