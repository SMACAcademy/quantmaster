/**
 * The frame every printable shares.
 *
 * On screen: a toolbar (hidden when printing) above a white sheet the width of A4.
 * On paper: every page ends with the same footer: the site and GitHub links, a QR
 * code for this sheet, the licence, the edition and print date, and one line on
 * how to use the sheet. Page numbers come from the @page rule in print.css.
 *
 * Long documents repeat the footer through a table footer (browsers repeat
 * <tfoot> on every printed page). One-side sheets are a fixed A4 box instead, and
 * fitToPage trims them until they fit.
 */

import { el } from '../utils/dom.js';
import { button, linkButton } from '../components/ui.js';
import { REPO_URL } from '../app/community.js';
import { qrSvg } from './qr.js';
import { dateLocale, t } from '../i18n/index.js';

/* global __BUILD__ */
const BUILD = typeof __BUILD__ === 'object' ? __BUILD__ : { date: 'dev', commit: 'local' };

/** The address of the app this page was printed from, so copies of forks point to the fork. */
export function siteHome() {
  return typeof window === 'undefined' ? 'https://smacacademy.github.io/quantmaster/' : `${window.location.origin}${window.location.pathname}`;
}

/** A full link to a screen in the app, for QR codes and printed links. */
export const appLink = (path) => `${siteHome()}#${path}`;

const shortUrl = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

export const editionLabel = () => t('Edition {date} ({commit})', { date: BUILD.date, commit: BUILD.commit });

const printedOn = () =>
  t('Printed {date}', { date: new Date().toLocaleDateString(dateLocale() || 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) });

/** The footer on every printed page. `link` is what the QR code opens. */
export function printFooter({ link = siteHome(), howTo = '' } = {}) {
  return el('div.print-footer', {}, [
    el('div.print-footer__qr', {}, [qrSvg(link, { label: t('QR code: {link}', { link }) })]),
    el('div.print-footer__text', {}, [
      el('p.print-footer__links', {}, [
        el('strong', { text: 'QuantMaster' }),
        ` · ${shortUrl(siteHome())} · ${shortUrl(REPO_URL)}`
      ]),
      howTo ? el('p.print-footer__how', {}, [el('strong', { text: 'How to use: ' }), howTo]) : null,
      el('p.print-footer__meta', {
        text: `${t('Free and open: content CC BY-SA 4.0, code MIT. © SMACAcademy and contributors.')} ${editionLabel()}. ${printedOn()}. ${t('Scan the code to open this in the app.')}`
      })
    ])
  ]);
}

/** The sheet's own heading: title, a subtitle, and the brand. */
function sheetHead(title, subtitle) {
  return el('header.paper__head', {}, [
    el('div', {}, [el('h1.paper__title', { text: title }), subtitle ? el('p.paper__subtitle', { text: subtitle }) : null]),
    el('span.paper__brand', { text: 'QuantMaster' })
  ]);
}

/**
 * A printable page.
 * @param {object} options
 * @param {string} options.title
 * @param {string} [options.subtitle]
 * @param {string} options.howTo - one line, printed in the footer
 * @param {string} [options.link] - what the footer's QR code opens
 * @param {Node|Node[]} options.body
 * @param {boolean} [options.oneSide] - a single A4 side (fixed box, trimmed to fit)
 * @param {string} [options.back] - where Done goes
 * @param {Node[]} [options.controls] - extra toolbar controls (screen only)
 * @param {string} [options.kind] - a class for the sheet's own styles
 */
export function printableView({ title, subtitle = '', howTo, link, body, oneSide = false, back = '/print', controls = [], kind = '' }) {
  const bar = el('div.printable__bar', {}, [
    linkButton('Done', back, { variant: 'ghost', size: 'sm', iconName: 'arrowLeft' }),
    el('div.printable__controls', {}, controls.filter(Boolean)),
    button('Print', { size: 'sm', iconName: 'printer', onClick: () => window.print() })
  ]);
  const footer = printFooter({ link, howTo });
  const content = Array.isArray(body) ? body : [body];
  const sheet = oneSide
    ? el(`div.paper.paper--one${kind ? `.paper--${kind}` : ''}`, {}, [
        sheetHead(title, subtitle),
        el('div.paper__body', {}, content),
        el('footer.paper__foot', {}, [footer])
      ])
    : el(`table.paper.paper--flow${kind ? `.paper--${kind}` : ''}`, { role: 'presentation' }, [
        el('tfoot', {}, [el('tr', {}, [el('td', {}, [el('div.paper__foot', {}, [footer])])])]),
        el('tbody', {}, [el('tr', {}, [el('td', {}, [sheetHead(title, subtitle), el('div.paper__body', {}, content)])])])
      ]);
  return el('div.printable', {}, [bar, el('div.printable__desk', {}, [sheet])]);
}

/**
 * Trims a one-side sheet until it fits: `build(level)` returns the body for a
 * limit level (0 = fullest). After the page is on screen, the body is rebuilt one
 * level barer at a time while it overflows its A4 box. The sheet records the result
 * in data-fit ("fits" or "overflows") and data-fit-level.
 */
export function fitToPage(element, build, levels) {
  const paper = () => element.querySelector('.paper--one');
  const fit = (level, tries = 0) => {
    const sheet = paper();
    if (!sheet) return;
    if (!sheet.isConnected) {
      if (tries < 200) requestAnimationFrame(() => fit(level, tries + 1));
      return;
    }
    const body = sheet.querySelector('.paper__body');
    const overflows = body.scrollHeight > body.clientHeight + 1;
    if (overflows && level < levels - 1) {
      body.replaceChildren(...[build(level + 1)].flat().filter(Boolean));
      requestAnimationFrame(() => fit(level + 1));
      return;
    }
    sheet.dataset.fit = overflows ? 'overflows' : 'fits';
    sheet.dataset.fitLevel = String(level);
  };
  requestAnimationFrame(() => fit(0));
}

/**
 * Gives an existing screen (the quick sheets, the tables) the printed footer on
 * every page. On screen the wrapper is an ordinary block and the footer is hidden;
 * when printing it becomes a table whose footer repeats on each page.
 */
export function withPrintFooter(children, { link, howTo }) {
  return el('table.print-wrap', { role: 'presentation' }, [
    el('tfoot.print-wrap__foot', {}, [el('tr', {}, [el('td', {}, [el('div.paper__foot', {}, [printFooter({ link, howTo })])])])]),
    el('tbody', {}, [el('tr', {}, [el('td', {}, children)])])
  ]);
}
