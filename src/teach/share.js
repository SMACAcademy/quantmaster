/** Send a link or code on: the phone's share sheet where there is one, else the clipboard. */

import { showToast } from '../components/Toast.js';

/** @returns {Promise<'shared'|'copied'|'cancelled'|'failed'>} */
export async function shareText(text, { title = 'QuantMaster', copiedTitle = 'Copied' } = {}) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  return copyText(text, { copiedTitle });
}

export async function copyText(text, { copiedTitle = 'Copied' } = {}) {
  try {
    await navigator.clipboard.writeText(text);
    showToast({ title: copiedTitle, variant: 'success' });
    return 'copied';
  } catch (_) {
    showToast({ title: 'Could not copy', body: 'Select the text and copy it yourself.', variant: 'warning' });
    return 'failed';
  }
}
