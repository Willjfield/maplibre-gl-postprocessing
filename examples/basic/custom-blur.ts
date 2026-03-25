import { createPostprocessingPlugin, createShaderPass } from "../../src";

const GAUSSIAN_BLUR_FRAGMENT_SHADER = `#version 300 es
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
}
`;

export function createGaussianBlurPass(id = "gaussianBlur") {
  return createShaderPass({
    id,
    fragmentSource: GAUSSIAN_BLUR_FRAGMENT_SHADER,
    uniforms: {
      u_resolution: [1, 1],
      u_direction: [1, 0],
      u_radius: 1.0,
    },
  });
}

export function createExamplePlugin() {
  return createPostprocessingPlugin({
    customPasses: [createGaussianBlurPass()],
    passes: [{ id: "gaussianBlur", enabled: true }],
  });
}
