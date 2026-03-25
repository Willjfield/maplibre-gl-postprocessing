import { createRenderTarget, disposeRenderTarget, resizeTexture, type RenderTarget } from "./framebuffer";
import type { Size } from "../types/internal";

export class PingPongTargets {
  private readonly gl: WebGL2RenderingContext;
  private readonly targets: [RenderTarget, RenderTarget];
  private activeIndex: 0 | 1 = 0;

  constructor(gl: WebGL2RenderingContext, size: Size) {
    this.gl = gl;
    this.targets = [createRenderTarget(gl, size), createRenderTarget(gl, size)];
  }

  get read(): RenderTarget {
    return this.targets[this.activeIndex];
  }

  get write(): RenderTarget {
    return this.targets[this.activeIndex === 0 ? 1 : 0];
  }

  swap(): void {
    this.activeIndex = this.activeIndex === 0 ? 1 : 0;
  }

  resize(size: Size): void {
    const { gl } = this;
    resizeTexture(gl, this.targets[0].texture, size);
    resizeTexture(gl, this.targets[1].texture, size);
  }

  dispose(): void {
    const { gl } = this;
    disposeRenderTarget(gl, this.targets[0]);
    disposeRenderTarget(gl, this.targets[1]);
  }
}
