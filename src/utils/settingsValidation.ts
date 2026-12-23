/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PatternSettings } from '../types';

// Hard limits, wider than the editor controls: they keep a hand-edited or foreign
// settings file from hanging the browser (huge density or grid counts) or producing
// NaN positions, without rejecting any value the editor itself can produce.
const NUMBER_LIMITS: Record<string, [min: number, max: number, integer?: boolean]> = {
  tileWidth: [1, 8192],
  tileHeight: [1, 8192],
  gridCols: [1, 64, true],
  gridRows: [1, 64, true],
  minScale: [0.01, 20],
  maxScale: [0.01, 20],
  fixedScale: [0.01, 20],
  minRotation: [-3600, 3600],
  maxRotation: [-3600, 3600],
  fixedRotation: [-3600, 3600],
  minOpacity: [0, 1],
  maxOpacity: [0, 1],
  fixedOpacity: [0, 1],
  edgeBleed: [0, 10],
  collisionThreshold: [0, 10],
  gridJitter: [0, 100],
  gridOffset: [0, 100],
  seed: [0, 2147483647, true],
  density: [0, 20],
};

const ENUMS: Record<string, readonly string[]> = {
  mode: ['grid', 'organic', 'sequence'],
  positioning: ['random_constrained', 'grid_snap'],
  aspectRatio: ['1:1', '16:9', '4:3', '3:2', '2:1', 'custom'],
  scaleMode: ['fixed', 'random'],
  rotationMode: ['fixed', 'random'],
  opacityMode: ['fixed', 'random'],
  gridType: ['standard', 'half_drop', 'half_slide', 'diagonal', 'alternate_flip'],
};

const BOOLEANS = ['seamlessCorrection', 'collisionAvoidance', 'gridFlipAlternating', 'showTileBorder'];

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function clampNumber(key: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`The file has an invalid value for ${key}.`);
  }
  const [min, max, integer] = NUMBER_LIMITS[key];
  const clamped = Math.min(max, Math.max(min, value));
  return integer ? Math.round(clamped) : clamped;
}

/**
 * Check settings read from a JSON file and return only valid, clamped fields.
 * Throws a message fit for the user when a field has the wrong type or value.
 */
export function validateSettingsInput(value: unknown): Partial<PatternSettings> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('That file does not contain pattern settings.');
  }
  const source = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  let recognised = 0;

  for (const key of Object.keys(NUMBER_LIMITS)) {
    if (!(key in source)) continue;
    recognised += 1;
    out[key] = clampNumber(key, source[key]);
  }
  for (const [key, allowed] of Object.entries(ENUMS)) {
    if (!(key in source)) continue;
    recognised += 1;
    if (typeof source[key] !== 'string' || !allowed.includes(source[key] as string)) {
      throw new Error(`The file has an invalid value for ${key}.`);
    }
    out[key] = source[key];
  }
  for (const key of BOOLEANS) {
    if (!(key in source)) continue;
    recognised += 1;
    if (typeof source[key] !== 'boolean') {
      throw new Error(`The file has an invalid value for ${key}.`);
    }
    out[key] = source[key];
  }
  if ('backgroundColor' in source) {
    recognised += 1;
    const colour = source.backgroundColor;
    if (typeof colour !== 'string' || !HEX_COLOR.test(colour)) {
      throw new Error('The file has an invalid value for backgroundColor.');
    }
    out.backgroundColor = colour;
  }

  if (recognised === 0) {
    throw new Error('That file does not contain pattern settings.');
  }
  // A range whose minimum is above its maximum would make every random value invert.
  for (const [low, high] of [['minScale', 'maxScale'], ['minRotation', 'maxRotation'], ['minOpacity', 'maxOpacity']]) {
    if (typeof out[low] === 'number' && typeof out[high] === 'number' && out[low] > out[high]) {
      const swap = out[low];
      out[low] = out[high];
      out[high] = swap;
    }
  }
  return out as Partial<PatternSettings>;
}
