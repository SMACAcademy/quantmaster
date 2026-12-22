/**
 * Whether this phone should be spared heavy extras such as the 3D tour (about
 * 600 kB of three.js plus a WebGL scene). Browsers say so in three ways:
 * Data Saver (`navigator.connection.saveData`), the `prefers-reduced-data`
 * media query, and `navigator.deviceMemory`, which reports 2 GB or less on
 * budget phones. Browsers that report none of these are treated as able.
 */

/** 'data' when the user asked to save data, 'memory' on a phone with little memory, else null. */
export function lightDeviceReason(nav = globalThis.navigator, matchMedia = globalThis.matchMedia) {
  if (nav?.connection?.saveData === true) return 'data';
  try {
    if (matchMedia?.('(prefers-reduced-data: reduce)').matches) return 'data';
  } catch {
    /* an old browser without matchMedia */
  }
  const memory = nav?.deviceMemory;
  if (typeof memory === 'number' && memory > 0 && memory <= 2) return 'memory';
  return null;
}
