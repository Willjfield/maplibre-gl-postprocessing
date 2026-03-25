import type { PassRecord } from "../types/internal";
import type { PluginStats, PostPassId } from "../types/public";

export interface PluginState {
  enabled: boolean;
  lastFrameMs: number;
  passRecords: PassRecord[];
}

export function createPluginState(enabled: boolean): PluginState {
  return {
    enabled,
    lastFrameMs: 0,
    passRecords: [],
  };
}

export function getPassRecord(state: PluginState, id: PostPassId): PassRecord {
  const record = state.passRecords.find((entry) => entry.id === id);
  if (!record) {
    throw new Error(`Pass "${id}" is not registered.`);
  }
  return record;
}

export function toPluginStats(state: PluginState): PluginStats {
  return {
    enabled: state.enabled,
    frameMs: state.lastFrameMs,
    passes: state.passRecords
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((record) => ({
        id: record.id,
        enabled: record.enabled,
        order: record.order,
      })),
  };
}
