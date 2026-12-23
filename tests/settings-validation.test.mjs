// Run: node tests/settings-validation.test.mjs (Node 22.6+ strips the TypeScript types).
import assert from 'node:assert/strict';
import { validateSettingsInput } from '../src/utils/settingsValidation.ts';

const valid = {
  mode: 'grid', positioning: 'grid_snap', tileWidth: 512, tileHeight: 512, aspectRatio: '1:1',
  gridCols: 6, gridRows: 4, minScale: 0.4, maxScale: 1.2, scaleMode: 'random', fixedScale: 0.8,
  minRotation: -45, maxRotation: 45, rotationMode: 'random', fixedRotation: 0,
  minOpacity: 0.5, maxOpacity: 1, opacityMode: 'fixed', fixedOpacity: 1,
  seamlessCorrection: true, edgeBleed: 1, collisionAvoidance: true, collisionThreshold: 1.2,
  gridType: 'diagonal', gridJitter: 10, gridOffset: 50, gridFlipAlternating: false,
  seed: 142, density: 1.25, backgroundColor: '#102030', showTileBorder: true,
};

// Exported settings round-trip unchanged.
assert.deepEqual(validateSettingsInput(valid), valid);

// Files that are not settings are refused instead of silently replacing the editor state.
assert.throws(() => validateSettingsInput({}), /does not contain pattern settings/);
assert.throws(() => validateSettingsInput([]), /does not contain pattern settings/);
assert.throws(() => validateSettingsInput('text'), /does not contain pattern settings/);

// Wrong types and unsafe values are refused with the field name.
assert.throws(() => validateSettingsInput({ tileWidth: 'wide' }), /tileWidth/);
assert.throws(() => validateSettingsInput({ tileWidth: Number.NaN }), /tileWidth/);
assert.throws(() => validateSettingsInput({ mode: 'spiral' }), /mode/);
assert.throws(() => validateSettingsInput({ seamlessCorrection: 'yes' }), /seamlessCorrection/);
assert.throws(() => validateSettingsInput({ backgroundColor: 'red;} body{display:none' }), /backgroundColor/);

// Extreme numbers are clamped so a hand-edited file cannot hang the browser.
const clamped = validateSettingsInput({ density: 1e9, gridCols: 1e6, tileWidth: 0, minOpacity: 5, maxOpacity: -2 });
assert.equal(clamped.density, 20);
assert.equal(clamped.gridCols, 64);
assert.equal(clamped.tileWidth, 1);
assert.equal(clamped.minOpacity, 0);
assert.equal(clamped.maxOpacity, 1);

// An inverted random range is put back in order so random values stay in the range.
const swapped = validateSettingsInput({ minScale: 2, maxScale: 0.5 });
assert.equal(swapped.minScale, 0.5);
assert.equal(swapped.maxScale, 2);

// Unknown keys from another tool are dropped, not carried into the editor state.
assert.deepEqual(validateSettingsInput({ seed: 7, injected: '<script>' }), { seed: 7 });

console.log('settings validation: all checks passed');
