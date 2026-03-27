#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_input;
uniform float u_intensity;
uniform float u_roundness;
out vec4 outColor;

void main() {
  vec2 centered = v_uv - 0.5;
  float dist = length(centered * vec2(u_roundness, 1.0));
  float vignette = smoothstep(0.9, 0.2, dist);
  vec4 color = texture(u_input, v_uv);
  color.rgb *= mix(1.0 - u_intensity, 1.0, vignette);
  outColor = color;
}
