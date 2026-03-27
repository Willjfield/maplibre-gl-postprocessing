#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_input;
uniform float u_exposure;
uniform float u_contrast;
uniform float u_saturation;
out vec4 outColor;

vec3 adjustContrast(vec3 color, float contrast) {
  return (color - 0.5) * contrast + 0.5;
}

vec3 adjustSaturation(vec3 color, float saturation) {
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  return mix(vec3(luma), color, saturation);
}

void main() {
  vec4 color = texture(u_input, v_uv);
  color.rgb *= u_exposure;
  color.rgb = adjustContrast(color.rgb, u_contrast);
  color.rgb = adjustSaturation(color.rgb, u_saturation);
  outColor = color;
}
