import type { MapLike } from "../types/public";

export interface MapLifecycleHandlers {
  onRender: () => void;
  onResize: () => void;
  onRemove: () => void;
}

export function bindMapLifecycle(map: MapLike, handlers: MapLifecycleHandlers): () => void {
  map.on("render", handlers.onRender);
  map.on("resize", handlers.onResize);
  map.on("remove", handlers.onRemove);

  return () => {
    map.off("render", handlers.onRender);
    map.off("resize", handlers.onResize);
    map.off("remove", handlers.onRemove);
  };
}
