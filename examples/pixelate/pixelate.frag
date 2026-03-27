#version 300 es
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
