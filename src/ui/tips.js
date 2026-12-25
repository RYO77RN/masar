// نصايح المدرّب: نفس الشكل في الرئيسية وفي التقرير.
import { h, mixed } from '../core/dom.js';
import { icon } from './icons.js';

export const tipList = (tips) => h('ul', { class: 'recs' }, tips.map((t) => h('li', { class: `rec rec-${t.kind}` },
  icon(t.icon || 'bulb', 18),
  h('div', { class: 'rec-body' }, t.title ? h('strong', null, mixed(t.title)) : null, h('p', null, mixed(t.text))),
  t.action ? h('a', { class: 'btn btn-sm btn-soft no-print', href: '#' + t.action.route }, t.action.label) : null)));
