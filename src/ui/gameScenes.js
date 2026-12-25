// مشهد مرسوم لكل عالم في «جمل ألعاب»: ظلال وألوان قليلة، والأرض على ارتفاع 150 من 180.
// الألوان ثابتة لأنه رسم، فلا تتبع شكل الواجهة. لإضافة عالم: مفتاح جديد بنفس id العالم. ولقطات الألعاب تختار رسمها بـ scene.
import { h } from '../core/dom.js';

const box = (x, y, w, hh, fill) => `<path fill="${fill}" d="M${x} ${y}h${w}v${hh}h${-w}z"/>`;
const dots = (list, r, fill, op = 1) => `<g fill="${fill}" opacity="${op}">${list.map(([x, y, k = 1]) => `<circle cx="${x}" cy="${y}" r="${r * k}"/>`).join('')}</g>`;
/** نوافذ مضيئة: كل زوج [س، ص] */
const lights = (list, w, hh, fill) => `<path fill="${fill}" d="${list.map(([x, y]) => `M${x} ${y}h${w}v${hh}h${-w}z`).join('')}"/>`;

const SCENES = {
  west: `
    ${box(0, 0, 320, 180, '#e8894a')}${box(0, 0, 320, 44, '#b4503a')}${box(0, 44, 320, 36, '#d26c40')}
    <circle cx="214" cy="104" r="34" fill="#ffd9a0"/>
    <path fill="#a8452f" d="M0 128V84h14l5-12h42l6 14h12l6 20h20l8 22zM236 128l10-26h12l4-22h34l6 20h18v28z"/>
    <path fill="#5c2620" d="M0 126q80-10 160 0t160-4v58H0z"/>
    <path fill="#2b1213" d="M0 150q90-12 180-2t140-4v36H0z"/>
    <path fill="#2b1213" d="M52 150V86q0-7 7-7t7 7v26h8V98q0-5 5-5t5 5v18q0 7-7 7H66v27zM52 128h-9q-8 0-8-8v-12q0-5 5-5t5 5v9h7z"/>
    <g fill="#2b1213" transform="translate(150 98)"><path d="M4 50l4-24q-6 2-8 12l-3-1q1-14 11-17 8-3 24-1l8-1 8-12 3-4 1 4 8 8-3 5-8-2-6 9-1 8 5 17h-4l-6-15-19 1-6 14h-4l3-14-3-3z"/><path d="M22 20l-2 12 4 1 4-11 1-14 6-1-1-4-7 1q0-3-2-5l7 0-1-2-5 0-2-4h-8l-1 5-6 1 0 2 6-1q-2 6 0 9l3 2z"/></g>`,
  lobby: `
    ${box(0, 0, 320, 180, '#23262f')}${box(0, 138, 320, 42, '#171920')}
    <path fill="#3b4152" d="M92 36h136q6 0 6 6v76q0 6-6 6H92q-6 0-6-6V42q0-6 6-6zM150 124h20v10h-20zM132 134h56v5h-56z"/>
    <path fill="#8fd0c4" d="M94 44h132v72H94z"/><circle cx="196" cy="64" r="9" fill="#fbf1d0"/>
    <path fill="#4f9c8f" d="M94 116V92l22-18 20 16 18-10 30 20 20-12 22 14v14z"/><path fill="#23524c" d="M94 116v-12q60-14 132 0v12z"/>
    <g fill="#23524c"><circle cx="142" cy="90" r="4"/><path d="M137 95h10l2 14h-14zM171 98h8l2 11h-12z"/><circle cx="175" cy="94" r="3.500"/></g>
    <path fill="#e9ae17" d="M100 50h34v4h-34z"/><path fill="#c94f43" d="M100 57h22v4h-22z"/>
    <path fill="#565d72" d="M112 142h96v8h-96z"/><path fill="#717a92" d="M118 144h84v3h-84z"/>
    <path fill="none" stroke="#d8dbe4" stroke-width="5" d="M34 122V104q0-22 20-22t20 22v18"/><path fill="#c94f43" d="M28 108h11v24H28zM69 108h11v24H69z"/><path fill="none" stroke="#d8dbe4" stroke-width="2.500" d="M34 132q0 12 18 12"/>
    <path fill="#d8dbe4" d="M252 124q4-10 14-8h20q10-2 14 8l5 20q1 9-6 9-5 0-9-9h-28q-4 9-9 9-7 0-6-9z"/><path fill="#23262f" d="M262 126h3v4h4v3h-4v4h-3v-4h-4v-3h4z"/><circle cx="288" cy="127" r="2.500" fill="#c94f43"/><circle cx="293" cy="133" r="2.500" fill="#23524c"/>`,
  blocks: `
    ${box(0, 0, 320, 180, '#8cc7e6')}${box(250, 18, 28, 28, '#fff3b8')}
    ${box(24, 28, 48, 10, '#e8f5fb')}${box(40, 18, 24, 10, '#e8f5fb')}${box(150, 40, 56, 10, '#e8f5fb')}
    <path fill="#6fae58" d="M0 180v-70h40V96h60v14h30v20h70v-10h40v-20h50v10h30v70z"/>
    <path fill="#4f8d42" d="M0 180v-42h70v10h90v-6h100v-8h60v46z"/>
    <path fill="#8a5a37" d="M0 180v-24h80v6h90v-6h90v-6h60v30z"/><path fill="#6f4529" d="M20 164h14v8H20zM98 168h14v8H98zM204 164h14v8h-14zM280 158h14v8h-14zM142 172h14v8h-14z"/>
    ${box(118, 96, 70, 52, '#c79a5e')}<path fill="#a87a42" d="M118 109h70v3h-70zM118 122h70v3h-70zM118 135h70v3h-70z"/>
    <path fill="#a4483a" d="M108 96h90V86h-10V76h-10V66h-50v10h-10v10h-10z"/>${box(146, 118, 16, 30, '#5a3820')}${box(126, 112, 12, 12, '#fff3b8')}${box(170, 112, 12, 12, '#fff3b8')}
    ${box(44, 104, 12, 36, '#6a4627')}<path fill="#3d7a35" d="M26 106V82h10V70h28v12h10v24z"/>
    ${box(228, 124, 26, 16, '#f6f4ee')}${box(222, 118, 12, 12, '#e6d3bd')}${box(231, 140, 5, 8, '#e6d3bd')}${box(246, 140, 5, 8, '#e6d3bd')}${box(224, 122, 3, 3, '#33383a')}
    <path fill="#7fe0dc" d="M284 166h8v-6h8v6h8v6h-8v6h-8v-6h-8z"/>`,
  match: `
    ${box(0, 0, 320, 180, '#16324a')}
    <path fill="#0e2436" d="M0 62l320-14v64H0z"/>
    ${dots(Array.from({ length: 66 }, (_, i) => [6 + (i % 33) * 9.700, 74 + Math.floor(i / 33) * 14 - (i % 33) * 0.350 + (i % 3) * 2]), 2.600, '#6f93ad', 0.7)}
    ${dots(Array.from({ length: 12 }, (_, i) => [14 + i * 26, 70 + (i % 4) * 6]), 2.600, '#e9ae17')}
    <path fill="#dfe8ee" d="M22 58h3V20h-3zM295 48h3V14h-3z"/><path fill="#f7fbff" d="M10 12h28v12H10zM282 6h28v12h-28z"/>
    <path fill="#f7fbff" opacity=".1" d="M10 24h28l70 88H-40zM282 18h28l60 94H190z"/>
    <path fill="#2f8a4e" d="M0 108h320v72H0z"/><path fill="#287a44" d="M0 108h52L20 180H0zM104 108h52l-12 36-8 36H76zM208 108h52l44 72h-68zM312 108h8v14z"/>
    <path fill="none" stroke="#eef6f0" stroke-width="2.500" d="M40 146h240M70 146l14-22h152l14 22"/>
    <path fill="none" stroke="#c8d6df" stroke-width="1" opacity=".7" d="M108 70h104M108 82h104M108 94h104M108 106h104M120 58v64M136 58v64M152 58v64M168 58v64M184 58v64M200 58v64"/>
    <path fill="none" stroke="#ffffff" stroke-width="5" d="M104 126V56h112v70"/>
    <g transform="translate(196 76)"><circle r="11" fill="#ffffff"/><path fill="#1d2b36" d="M0-5l5 3.500-2 6h-6l-2-6zM-10-3l3-4 1 4-3 3zM10-3l-3-4-1 4 3 3zM-4 10l1-3h6l1 3q-4 1.500-8 0z"/></g>
    <path fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".55" d="M208 88q22 28 58 66M200 92q12 24 30 46"/>`,
  racing: `
    ${box(0, 0, 320, 180, '#2a2244')}${box(0, 60, 320, 40, '#5a3560')}${box(0, 84, 320, 24, '#b25a5c')}
    <path fill="#1c1732" d="M0 108V66h22V48h26v22h14V56h22v26h16v26zM222 108V78h18V50h24v20h10V38h26v34h20v36z"/>
    ${lights([[8, 74], [8, 86], [28, 56], [38, 56], [28, 70], [38, 82], [68, 64], [76, 76], [246, 58], [254, 70], [246, 82], [280, 46], [290, 46], [280, 62], [290, 74], [306, 82]], 4, 6, '#ffd58a')}
    ${box(0, 106, 320, 74, '#241f33')}
    <path fill="#37304c" d="M140 106h40l110 74H30z"/><path fill="#f4ead2" d="M159 110h2l1 8h-4zM157 124h6l2 14h-10zM153 146h14l4 34h-22z"/>
    <path fill="#e9ae17" d="M138 106h2L34 180h-8zM180 106h2l112 74h-8z"/>
    <g transform="translate(188 112)"><path fill="#0f0c1c" d="M0 46h92v8H0z" opacity=".5"/><path fill="#c6402f" d="M2 44V28q0-6 7-7l9-14q2-4 8-4h40q6 0 8 4l9 14q7 1 7 7v16z"/><path fill="#1c1732" d="M20 19l6-11h40l6 11z"/><path fill="#ffb4a0" d="M6 26h16v6H6zM70 26h16v6H70z"/><path fill="#8e2a20" d="M30 28h32v8H30z"/><path fill="#0f0c1c" d="M6 44h16v9H6zM70 44h16v9H70zM6-1h80v4H6zM18 3h4v6h-4zM70 3h4v6h-4z"/></g>`,
  squad: `
    ${box(0, 0, 320, 180, '#8b9a86')}<circle cx="70" cy="56" r="20" fill="#dbe0c8"/>
    <path fill="#74846f" d="M0 116l44-34 32 20 46-44 50 42 36-24 48 36 34-18 30 22v64H0z"/>
    <path fill="#556450" d="M0 134q80-24 160-8t160-6v60H0z"/><path fill="#2c362b" d="M0 154q90-14 190-6t130-6v38H0z"/>
    <g fill="#2c362b" transform="translate(178 26) rotate(-5)"><path d="M0 6h104v3H0zM50 6h4v8h-4zM30 14h36q18 2 20 18 0 8-10 8H38Q24 40 22 30l-46-4-6-14h5l8 8 40-2q2-4 7-4zM24 44h54v3H24zM34 38h3v8h-3zM66 38h3v8h-3z"/><path fill="#8b9a86" d="M66 18q12 2 14 13H66z"/></g>
    ${[[58, 104, 1], [104, 106, 1], [150, 104, 1]].map(([x, y, k]) => `<g fill="#1a211a" transform="translate(${x} ${y}) scale(${k})"><path d="M4 0q8-3 13 2l1 6H3zM5 8h11l-1 6H7z"/><path d="M0 16q10-5 20 0l3 14-3 3-2 20h-6l-2-14-3 14H1l1-22z"/><path d="M12 20l26-4 1 3-10 2v4h-4v-3l-11 3z"/></g>`).join('')}
    <path fill="#1a211a" d="M240 148h70v-6h-8v-8h-10v-8h-34v8h-10v8h-8z"/><path fill="none" stroke="#3b473a" stroke-width="1.500" d="M248 142h54M258 134h34"/>`,
  zombies: `
    ${box(0, 0, 320, 180, '#20302f')}<circle cx="232" cy="52" r="26" fill="#e6e3b8"/>${dots([[224, 46], [240, 60], [236, 40, 0.6]], 4, '#cfcb98')}
    <path fill="#2d4341" d="M0 128V74h30V58h34v24h18v-14h26v60zM136 128V88h30V70h24v58zM258 128V84h22V66h40v62z"/>
    ${lights([[40, 68], [146, 98]], 7, 9, '#e9ae17')}
    <path fill="#162221" d="M0 132q90-12 170-4t150-4v56H0z"/>
    <path fill="#3b5654" opacity=".55" d="M0 126q60-12 120-2t110-2 90 0v14q-80 8-160 2T0 142z"/>
    <path fill="#0c1413" d="M0 156q100-12 200-4t120-4v32H0z"/>
    <path fill="none" stroke="#0c1413" stroke-width="5" stroke-linecap="round" d="M290 156q-4-40 4-76M292 118l-20-22M292 106l20-20M276 100l-10 0M306 92l2-14"/>
    ${[[52, 108, 1, 0], [118, 114, 0.8, 0], [168, 104, 1.1, 1]].map(([x, y, k, f]) => `<g fill="#0c1413" transform="translate(${x} ${y}) scale(${f ? -k : k} ${k})"><path d="M2 2q4-5 10-1t3 9l-5 4-7-3z"/><path d="M1 15q9-3 13 3l22-6 2 3-9 4 8 2-1 3-20-1-1 9 5 18h-6l-6-13-4 14H0l4-22z"/></g>`).join('')}
    <path fill="#0c1413" d="M0 142h8v-12h4v12h14v-14h4v14h12v5H30v14h-4v-14H12v14H8v-14H0z"/>`,
  knights: `
    ${box(0, 0, 320, 180, '#d9c08a')}${box(0, 0, 320, 40, '#b99a62')}<circle cx="96" cy="58" r="28" fill="#f8e9bd"/>
    <path fill="#a5895c" d="M0 130l60-46 40 28 40-40 60 48 50-34 70 44v50H0z"/>
    <path fill="#5f4d3b" d="M206 142V74h-4V62h6v5h6v-5h6v5h6v-5h6v12h-4v22h12V48h-4V34h7v6h7v-6h7v6h7v-6h7v14h-4v48h12V82h-4V70h6v5h6v-5h6v5h6v-5h6v12h-4v60z"/>
    <path fill="#8e2f28" d="M257 34V14l20 6-18 7v7z"/><path fill="#e9ae17" d="M212 86h5v9h-5zM255 60h6v11h-6zM291 94h5v9h-5zM250 142v-20q0-8 8-8t8 8v20z"/>
    <path fill="#3a2f28" d="M0 144q100-14 200-4t120-2v42H0z"/>
    <g fill="#8e2f28" transform="translate(116 14)"><path d="M0 34q18 2 26-8Q22 8 40 0q0 12 8 18Q62 4 84 6 74 12 74 22q-10-4-16 2 2 6-4 10-12 8-24 4-12 6-30-4z"/><path d="M0 34l-10-4 2 6-6 4 12 0z"/></g>
    <g fill="#1f1915" transform="translate(92 98)"><path d="M6 8q0-8 8-8t8 8v9H6z"/><path d="M14 0q10-6 12 4-6-2-12-1z"/><path d="M2 18h24l3 30H-1z"/><path d="M30-8h4v48h-4zM24 22h16v4H24z"/></g><path fill="#d9c08a" d="M99 107h14v2.500H99z"/>`,
  heist: `
    ${box(0, 0, 320, 180, '#f0a37a')}${box(0, 0, 320, 40, '#d9708a')}${box(0, 40, 320, 34, '#ea8a80')}
    <circle cx="160" cy="92" r="40" fill="#ffe2a6"/><path fill="#ea8a80" d="M116 84h88v3h-88zM116 96h88v4h-88z"/>
    <path fill="#8d4a75" d="M0 128V70h20V54h22v28h16V44h26v84zM234 128V60h26V40h22v34h16V58h22v70z"/>
    ${lights([[6, 80], [26, 64], [32, 78], [64, 54], [72, 66], [64, 82], [242, 70], [250, 84], [266, 50], [272, 64], [304, 68], [310, 84]], 4, 6, '#ffe2a6')}
    ${box(0, 126, 320, 54, '#4a2746')}<path fill="#ffe2a6" opacity=".7" d="M20 164h36v3H20zM92 164h36v3H92zM164 164h36v3h-36zM236 164h36v3h-36z"/>
    ${[[36, 1], [286, -1]].map(([x, f]) => `<g transform="translate(${x} 128) scale(${f} 1)"><path fill="none" stroke="#33182f" stroke-width="6" d="M0 0Q-2-34 8-66"/><path fill="#33182f" d="M8-66q-20-14-34 2 18-6 34 0zM8-66q-10-20-28-20 16 6 28 20zM8-66q6-22 26-22-16 8-24 24zM8-66q20-12 34 6-18-8-34-4zM8-66q14 6 16 24-8-14-18-22zM8-66q-16 4-20 22 8-14 20-20z"/></g>`).join('')}
    <g transform="translate(104 112)"><path fill="#f7efe2" d="M0 34V22q0-5 8-6l22-3Q40 2 52 2h22q12 0 18 11l14 3q8 2 8 8v10z"/><path fill="#33182f" d="M36 14Q43 6 52 6h7v9H36zM63 6h10q8 0 13 9H63z"/><path fill="#c6402f" d="M0 24h114v4H0z"/><circle cx="24" cy="36" r="9" fill="#1f0f1d"/><circle cx="24" cy="36" r="4" fill="#d8c9c0"/><circle cx="90" cy="36" r="9" fill="#1f0f1d"/><circle cx="90" cy="36" r="4" fill="#d8c9c0"/></g>`,
  space: `
    ${box(0, 0, 320, 180, '#12182b')}
    ${dots([[18, 24], [46, 70], [72, 18], [98, 48, 1.500], [128, 26], [150, 66], [176, 20, 1.400], [30, 104], [304, 22], [288, 66], [206, 36], [120, 92], [66, 122], [310, 110]], 1.300, '#dfe6f5')}
    <circle cx="246" cy="62" r="34" fill="#c9764a"/><path fill="#a65a38" d="M214 50q30 10 63-2l3 10q-34 12-68 2zM217 78q30 8 56 0l-5 9q-24 6-45 0z"/>
    <path fill="none" stroke="#e8c79a" stroke-width="4" d="M213 72q-24 12-18 18 10 8 58-10t48-30q-2-7-22-3"/>
    <path fill="#2d3a5c" d="M0 142q80-26 170-12t150-2v52H0z"/><path fill="#1d2742" d="M0 158q100-18 200-6t120-4v32H0z"/>
    <path fill="#2d3a5c" d="M40 162q12-5 24 0-12 5-24 0zM250 164q14-5 28 0-14 5-28 0z"/>
    <g transform="translate(96 72)"><path fill="#8fd0c4" opacity=".28" d="M22 40L-8 84h84L46 40z"/><path fill="#dfe6f5" d="M-8 28q10-12 28-13Q22 0 34 0t14 15q18 1 28 13-14 14-42 14T-8 28z"/><path fill="#12182b" d="M24 14q1-10 10-10t10 10z"/><path fill="#6f7ea3" d="M-8 28q42 12 84 0-14 14-42 14T-8 28z"/><path fill="#e9ae17" d="M6 30h6v4H6zM31 33h6v4h-6zM56 30h6v4h-6z"/></g>
    <g fill="#dfe6f5" transform="translate(196 122)"><path d="M2 6q0-7 8-7t8 7v5q0 5-8 5T2 11zM0 17h20l1 15h-5v12h-5V34H9v10H4V32H-1z"/></g><path fill="#12182b" d="M200 126h12v5h-12z"/>`,
  city: `
    ${box(0, 0, 320, 180, '#f2b98a')}${box(0, 0, 320, 38, '#7fb0cf')}${box(0, 38, 320, 34, '#c9c3b4')}
    <circle cx="86" cy="88" r="26" fill="#fff0c9"/>
    <path fill="#b98877" d="M0 150V84h16V66h22v18h14V52h18V38h4V24h3v14h4v14h16v50h20V74h24v-14h22v36h18V62h26v24h20V56h24v26h22V70h22v80z"/>
    <path fill="#6f4a55" d="M0 180V112h26V92h34v22h22v18h30v-28h26v20h44v18h30v-32h34v-16h30v24h44v72z"/>
    ${lights([[8, 122], [18, 122], [34, 102], [46, 102], [34, 114], [118, 114], [128, 114], [118, 126], [220, 120], [232, 120], [254, 104], [266, 104], [266, 118], [290, 124], [304, 124]], 5, 7, '#ffd98f')}
    <path fill="#33222c" d="M0 180v-34h92v-10h30v10h18v34zM206 180v-24h114v24z"/><path fill="#33222c" d="M96 136v-22h22v22zM93 110h28l-4-8H97zM98 136h3v10h-3zM114 136h3v10h-3z"/>
    <path fill="none" stroke="#33222c" stroke-width="2" d="M214 0Q206 40 178 75"/>
    <g transform="translate(150 66)" fill="none" stroke="#33222c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M28 9L21 28 11 48-3 55-14 48M11 48L5 63-7 68M20 29L8 34 3 25"/><circle cx="12" cy="20" r="3.500"/></g>`,
  lab: `
    ${box(0, 0, 320, 180, '#dfe3e1')}
    <path fill="#c9cfcd" d="M0 0h70v150H0zM250 0h70v150h-70z"/><path fill="none" stroke="#b3bbb9" stroke-width="2" d="M70 0v150M250 0v150M70 50h180M70 100h180M130 0v150M190 0v150M0 50h70M0 100h70M250 50h70M250 100h70"/>
    <ellipse cx="100" cy="112" rx="16" ry="34" fill="#e8923a"/><ellipse cx="100" cy="112" rx="11" ry="28" fill="#4a3428"/><ellipse cx="220" cy="112" rx="16" ry="34" fill="#4a9bd1"/><ellipse cx="220" cy="112" rx="11" ry="28" fill="#24384a"/>
    <path fill="#6d7977" d="M157 0h6v22h-6z"/><path fill="#8c9896" d="M144 22h32l6 18-10 18h-24l-10-18z"/><circle cx="160" cy="42" r="8" fill="#2a3130"/><circle cx="160" cy="42" r="4" fill="#f2c14b"/>
    ${box(0, 146, 320, 34, '#a9b3b1')}<path fill="#8c9896" d="M0 146h320v4H0z"/><path fill="#6d7977" d="M142 126h36v24h-36z"/><path fill="#c9cfcd" d="M146 130h28v16h-28z"/><circle cx="160" cy="138" r="5" fill="#6d7977"/>`,
  coast: `
    ${box(0, 0, 320, 180, '#f6b98c')}${box(0, 0, 320, 40, '#c98fa8')}${box(0, 40, 320, 30, '#e6a297')}
    <circle cx="96" cy="104" r="26" fill="#fff0cf"/>
    ${box(0, 112, 320, 68, '#5c7f99')}<path fill="#fff0cf" opacity=".55" d="M70 118h52v3H70zM78 128h38v3H78zM84 138h24v3H84z"/>
    <path fill="#3f3a4d" d="M320 180V96l-46 8-30 14-22 22-34 14-26 26z"/><path fill="#56516a" d="M320 96l-46 8-30 14 34-2 42-8z"/>
    <path fill="#f4ece2" d="M262 106l5-62h16l5 62z"/><path fill="#c2564a" d="M266 60h18l1 14h-20zM264 86h22l1 14h-24z"/><path fill="#3f3a4d" d="M263 38h24v6h-24zM266 26h18v12h-18zM264 26l11-9 11 9z"/><path fill="#ffe7a8" d="M270 28h10v8h-10z"/>
    <path fill="#ffe7a8" opacity=".4" d="M266 28L120 8v22l146 6z"/>
    <path fill="none" stroke="#3f3a4d" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" d="M150 58l7-5 7 5M176 70l6-4 6 4M134 74l5-4 5 4"/>`,
  sea: `
    ${box(0, 0, 320, 180, '#8fc6c9')}${box(0, 0, 320, 40, '#5f9fb0')}${box(0, 40, 320, 32, '#78b4be')}
    <circle cx="64" cy="62" r="20" fill="#fff3cf"/><path fill="#d5ebe6" d="M196 40q8-12 22-8 10-12 24-2 14-2 16 10zM14 98q6-9 16-6 8-8 18 0 10 0 12 6z"/>
    <path fill="#2f7a80" d="M0 126h320v54H0z"/>
    <path fill="#4a2f22" d="M96 122h16l6 8h76l12-14h18q-4 36-30 40h-66q-26-2-32-34z"/><path fill="#6e4630" d="M112 138h96l-4 8h-86z"/>
    <path fill="none" stroke="#4a2f22" stroke-width="4" d="M136 132V44M176 132V30M96 122L70 108"/>
    <path fill="#f4ecd9" d="M118 54h36q8 18 0 34h-36q8-16 0-34zM154 42h46q9 20 0 38h-46q9-18 0-38zM156 86h46q8 16 0 30h-46q8-14 0-30zM118 94h36q6 14 0 26h-36q6-12 0-26z"/>
    <path fill="#2a1c1a" d="M178 28h22l-6 6 6 6h-22z"/><g fill="#ffd98f"><circle cx="134" cy="142" r="2.500"/><circle cx="158" cy="142" r="2.500"/><circle cx="182" cy="142" r="2.500"/></g>
    <path fill="#256469" d="M0 154q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v26H0z"/><path fill="#8fc6c9" opacity=".5" d="M20 136h34v3H20zM240 134h44v3h-44zM262 144h30v3h-30z"/>`,
  wilds: `
    ${box(0, 0, 320, 180, '#f3dcae')}${box(0, 0, 320, 44, '#9fc3b8')}${box(0, 44, 320, 34, '#cfd3ae')}
    <circle cx="78" cy="70" r="20" fill="#fff6da"/>
    <path fill="#a9b58f" d="M0 150V104l46-42 38 34 52-56 60 58 44-34 80 46v40z"/><path fill="#fff6da" d="M136 40l20 19-10 4-10-6-12 5-5-4z"/>
    <path fill="#6d8a68" d="M0 134q70-24 150-8t170-14v68H0z"/><path fill="#3f5f4e" d="M0 158q90-20 190-6t130-8v36H0z"/>
    <g fill="#2a3b38"><path d="M190 96l10-14h34l18 10 14-18 14-4 12 8-4 10-14 2-10 18-10 6h-44z"/><path d="M196 104l8 4-6 22 4 20h-8l-4-20zM212 110h8l-2 20 4 20h-8l-4-20zM238 110h8l2 20-4 20h-8l3-20zM252 104l8-2 4 24-3 24h-8l2-24zM190 96l-16 8-6 14 4 1 8-10 12-4z"/></g>
    <circle cx="281" cy="78" r="3.500" fill="#6fd0e6"/><path fill="#6fd0e6" d="M206 88h24v3h-24zM206 95h32v3h-32z"/>
    <g fill="#2a3b38"><path d="M60 158l4-26q1-6 5-8-1-8 6-8 6 1 5 8 5 2 5 9l4 25z"/></g><path fill="none" stroke="#2a3b38" stroke-width="2.500" stroke-linecap="round" d="M94 118q12 18 0 36M94 118v36M84 136h12"/>`,
};

export const hasScene = (id) => id in SCENES;

export function gameScene(id) {
  const el = h('div', { class: 'gl-scene' });
  el.innerHTML = `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${SCENES[id] || ''}</svg>`;
  return el;
}
