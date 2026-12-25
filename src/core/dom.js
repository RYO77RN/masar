// أدوات بناء الواجهة — بدون إطار عمل، عشان المشروع يبقى بسيط وسهل التطوير.
// h('div', { class: 'card', onClick: fn }, 'text', childNode, [moreChildren])

const PROPS = new Set(['value', 'checked', 'disabled', 'selected', 'indeterminate']);

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [prop, val] of Object.entries(v)) {
          if (prop.startsWith('--')) el.style.setProperty(prop, String(val));
          else el.style[prop] = val;
        }
      }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v; // للمحتوى الموثوق فقط (أيقونات SVG)
      else if (PROPS.has(k)) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of [children].flat(Infinity)) {
    if (c == null || c === false || c === true) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

/** نص إنجليزي داخل واجهة عربية — يحافظ على الاتجاه الصحيح */
export const en = (text, cls = '') => h('span', { class: `en ${cls}`.trim(), dir: 'ltr', lang: 'en' }, text);

/**
 * نص عربي فيه مقاطع إنجليزية: يعزل كل مقطع لاتيني في <bdi dir="ltr"> عشان ما تتلخبط
 * الكلمات والعلامات عند التفاف السطر (مثلاً "at the moment." داخل جملة عربية).
 */
export function mixed(text) {
  const parts = [];
  let last = 0;
  for (const m of String(text).matchAll(/[A-Za-z][A-Za-z0-9'’\-]*(?:(?:,? |,)[A-Za-z0-9'’\-]+)*/g)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(h('bdi', { dir: 'ltr', lang: 'en', class: 'en' }, m[0]));
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** مثل replaceChildren لكن يتجاهل null/false */
export function replace(el, ...children) {
  el.replaceChildren();
  return append(el, children);
}

export function mount(root, node) {
  root.replaceChildren(node);
  return node;
}
