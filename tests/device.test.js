/** Which phones are spared the 3D tour. */

import { describe, expect, it } from 'vitest';
import { lightDeviceReason } from '../src/app/device.js';

const media = (reducedData) => (query) => ({ matches: reducedData && query === '(prefers-reduced-data: reduce)' });

describe('lightDeviceReason', () => {
  it('spares a phone with Data Saver on, or one that asks for less data', () => {
    expect(lightDeviceReason({ connection: { saveData: true }, deviceMemory: 8 }, media(false))).toBe('data');
    expect(lightDeviceReason({ deviceMemory: 8 }, media(true))).toBe('data');
  });

  it('spares a phone with 2 GB of memory or less', () => {
    for (const memory of [0.5, 1, 2]) expect(lightDeviceReason({ deviceMemory: memory }, media(false))).toBe('memory');
  });

  it('leaves a capable phone, or one that says nothing, with the tour', () => {
    expect(lightDeviceReason({ deviceMemory: 4, connection: { saveData: false } }, media(false))).toBeNull();
    expect(lightDeviceReason({}, media(false))).toBeNull();
    expect(lightDeviceReason({}, undefined)).toBeNull();
    expect(lightDeviceReason(undefined, undefined)).toBeNull();
    expect(lightDeviceReason({ deviceMemory: 0 }, () => { throw new Error('no matchMedia'); })).toBeNull();
  });
});
