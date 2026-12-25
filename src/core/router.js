// موجّه بسيط يعتمد على الـ hash:  #/stories/a1-kite?x=1

const routes = [];
let handler = () => {};

export function addRoute(pattern, data) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/\/:([\w]+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  routes.push({ pattern, re, keys, data });
}

export function currentPath() {
  return location.hash.slice(1) || '/';
}

export function navigate(path, { replace = false } = {}) {
  const target = '#' + path;
  if (location.hash === target) { resolve(); return; }
  if (replace) history.replaceState(null, '', target);
  else location.hash = target;
  if (replace) resolve();
}

export function startRouter(onRoute) {
  handler = onRoute;
  addEventListener('hashchange', resolve);
  resolve();
}

function resolve() {
  const full = currentPath();
  const [path, qs = ''] = full.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      handler(r.data, { ...params, query }, path);
      return;
    }
  }
  handler(null, { query }, path);
}
