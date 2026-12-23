/**
 * Hash router.
 *
 * A view is `async (ctx) => ViewResult` where ViewResult is
 * `{ element, title?, focusMode?, bare?, nav?, onMount?, cleanup? }`.
 * `focusMode` drops the page padding; `bare` also hides the navigation.
 * The router owns mounting, teardown and scroll restoration.
 */

import { emit, EVENTS } from './eventBus.js';
import { t } from '../i18n/index.js';

const routes = [];
let outlet = null;
const LOADING_AFTER_MS = 300;
let notFoundView = null;
let currentView = null;
let currentPath = null;
let onNavigate = null;
let pendingToken = 0;

function compile(pattern) {
  const keys = [];
  const regexSource = pattern
    .replace(/\/+$/, '')
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1).replace(/\?$/, ''));
        return segment.endsWith('?') ? '(?:/([^/]+))?' : '/([^/]+)';
      }
      return segment ? `/${segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` : '';
    })
    .join('');
  return { regex: new RegExp(`^${regexSource || '/'}/?$`, 'i'), keys };
}

export function route(pattern, view, meta = {}) {
  const { regex, keys } = compile(pattern);
  routes.push({ pattern, regex, keys, view, meta });
}

export function setNotFound(view) {
  notFoundView = view;
}

function parseHash() {
  const raw = window.location.hash.slice(1) || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.replace(/\/+$/, '') || '/';
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  return { path, query, raw };
}

function match(path) {
  for (const entry of routes) {
    const result = entry.regex.exec(path);
    if (result) {
      const params = {};
      entry.keys.forEach((key, i) => {
        const value = result[i + 1];
        if (value !== undefined) params[key] = decodeURIComponent(value);
      });
      return { entry, params };
    }
  }
  return null;
}

/** Navigate programmatically. `replace` avoids adding a history entry. */
export function navigate(path, { replace = false } = {}) {
  const target = path.startsWith('#') ? path : `#${path}`;
  if (window.location.hash === target) {
    handleRoute();
    return;
  }
  if (replace) {
    const url = `${window.location.pathname}${window.location.search}${target}`;
    window.history.replaceState(null, '', url);
    handleRoute();
  } else {
    window.location.hash = target;
  }
}

export function back(fallback = '/dashboard') {
  if (window.history.length > 1) window.history.back();
  else navigate(fallback, { replace: true });
}

export function currentRoute() {
  return parseHash();
}

async function handleRoute() {
  const token = ++pendingToken;
  const { path, query } = parseHash();
  const matched = match(path);

  const view = matched ? matched.entry.view : notFoundView;
  const params = matched ? matched.params : {};
  const meta = matched ? matched.entry.meta : {};

  if (!view) return;

  const ctx = { path, params, query, meta, navigate, back };

  // A view that loads content first (every topic, the question generators) can
  // take seconds on a first visit over a slow line: say so instead of a blank page.
  const slow = setTimeout(() => {
    if (token !== pendingToken) return;
    const note = document.createElement('p');
    note.className = 'route-loading';
    note.setAttribute('role', 'status');
    note.textContent = t('Loading…');
    outlet.replaceChildren(note);
  }, LOADING_AFTER_MS);

  let result;
  try {
    result = await view(ctx);
  } catch (error) {
    console.error(`[router] view failed for "${path}"`, error);
    result = {
      title: 'Something went wrong',
      element: renderRouteError(error)
    };
  }

  clearTimeout(slow);
  // A newer navigation started while this view was loading.
  if (token !== pendingToken) return;

  if (currentView?.cleanup) {
    try {
      currentView.cleanup();
    } catch (error) {
      console.error('[router] cleanup failed', error);
    }
  }

  currentView = result;
  currentPath = path;

  outlet.replaceChildren(result.element);
  result.element.classList.add('view-enter');

  if (onNavigate) onNavigate({ ...ctx, result });
  emit(EVENTS.routeChanged, { path, query, params, result });

  if (!result.keepScroll) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  if (result.onMount) {
    try {
      result.onMount(result.element);
    } catch (error) {
      console.error('[router] onMount failed', error);
    }
  }
}

export function startRouter({ mount, onNavigate: navHook }) {
  outlet = mount;
  onNavigate = navHook;
  window.addEventListener('hashchange', handleRoute);
  if (!window.location.hash) {
    window.history.replaceState(null, '', `${window.location.pathname}#/`);
  }
  handleRoute();
}

export function refresh() {
  handleRoute();
}

export function getCurrentPath() {
  return currentPath;
}

function renderRouteError(error) {
  const wrap = document.createElement('div');
  wrap.className = 'empty-state';
  const h = document.createElement('h3');
  h.textContent = t('This screen failed to load');
  const p = document.createElement('p');
  p.textContent = error?.message || t('An unexpected error occurred.');
  const btn = document.createElement('button');
  btn.className = 'btn btn--primary';
  btn.textContent = t('Back to dashboard');
  btn.addEventListener('click', () => navigate('/dashboard'));
  wrap.append(h, p, btn);
  return wrap;
}
