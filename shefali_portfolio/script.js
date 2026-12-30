{
const EMAIL = 'shefalitrivedi222@gmail.com';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* Photo: until assets/photo.jpg exists, the initials show instead */
$$('[data-photo]').forEach(img => {
  const drop = () => img.remove();
  if (img.complete && !img.naturalWidth) drop(); else img.addEventListener('error', drop);
});

/* Vehicle network map. x and y sit on the 800 by 380 drawing */
const GATEWAY = [355, 190];
const nodes = [
  { name: 'CAN gateway', x: 355, y: 190, title: 'Reading traffic on the CAN bus', text: 'I use CANoe and CANalyzer to investigate CAN communication and assess weaknesses such as message injection.', uses: 'CANoe, CANalyzer, CAN, CAN FD' },
  { name: 'Diagnostic port', x: 490, y: 92, title: 'Checking who can open diagnostics', text: 'I analyze UDS communication to investigate diagnostic behaviour and unauthorized access scenarios.', uses: 'UDS, CANoe, CANalyzer' },
  { name: 'Ethernet', x: 672, y: 190, title: 'Inspecting Automotive Ethernet', text: 'I examine network traffic and support triage of communication and security findings.', uses: 'Wireshark, Python, Scapy' },
  { name: 'Vehicle ECU', x: 560, y: 285, title: 'Finding threats before they reach the road', text: 'I perform TARA for ECUs, documenting threats, attack paths, risks and proposed treatments.', uses: 'TARA, ISO/SAE 21434' },
  { name: 'Software updates', x: 150, y: 190, title: 'Preparing evidence for software updates', text: 'I contribute to SUMS documentation, compliance validation and audit preparation.', uses: 'UNECE R156, ISO 24089' },
  { name: 'AUTOSAR stack', x: 265, y: 285, title: 'Knowing the software underneath', text: 'I configured and validated AUTOSAR Classic Basic Software modules before moving into security.', uses: 'EB tresos, Vector DaVinci Configurator' }
];

/* Draws a twisted pair, the way CAN wiring runs in a real car */
const twisted = ([x1, y1], [x2, y2]) => {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const turns = Math.round(len / 26);
  return [1, -1].map(side => {
    let d = '';
    for (let t = 0; t <= len; t += 3) {
      const o = side * 6 * Math.sin(t / len * turns * Math.PI);
      d += `${d ? 'L' : 'M'}${(x1 + ux * t - uy * o).toFixed(1)} ${(y1 + uy * t + ux * o).toFixed(1)}`;
    }
    return d;
  }).join('');
};
$('#wires').innerHTML = nodes.map((n, i) => i ? `<path class="wire" data-i="${i}" d="${twisted(GATEWAY, [n.x, n.y])}"/>` : '').join('');
$('#nodes').innerHTML = nodes.map((n, i) => `<button class="node" type="button" data-i="${i}" aria-label="${n.name}" style="left:${n.x / 8}%;top:${n.y / 3.8}%"><i></i><span>${n.name}</span></button>`).join('');
const pick = i => {
  const n = nodes[i];
  $$('.node').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $$('.wire').forEach(w => w.classList.toggle('on', i === 0 || +w.dataset.i === i));
  $('#readout').innerHTML = `<h2>${n.title}</h2><p>${n.text}</p><b>${n.uses}</b>`;
};
$('#nodes').addEventListener('click', e => { const b = e.target.closest('.node'); if (b) pick(+b.dataset.i); });
pick(1);

/* CAN monitor: each ID has a fixed cycle, and an early arrival is flagged */
const ids = {
  '0x0C9': { name: 'Engine', every: 100 },
  '0x1A4': { name: 'Wheels', every: 200 },
  '0x3B0': { name: 'Doors', every: 500 }
};
const next = { '0x0C9': 20, '0x1A4': 45, '0x3B0': 70 }, last = {}, frames = [];
let clock = 0, caught = 0, ticking = null;
const bytes = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase()).join(' ');
const receive = (id, at) => {
  const gap = id in last ? at - last[id] : null;
  const bad = gap !== null && gap < ids[id].every * .5;
  frames.push({ id, at, gap, bad, data: bytes() });
  if (frames.length > 8) frames.shift();
  if (bad) caught++; else last[id] = at;
  clock = at;
};
const step = () => {
  const id = Object.keys(next).reduce((a, b) => next[a] <= next[b] ? a : b);
  receive(id, next[id]);
  next[id] += ids[id].every;
};
const inject = () => {
  while (!('0x1A4' in last)) step();
  /* Wait for a genuine frame, then forge a copy a few milliseconds later */
  do step(); while (frames.at(-1).id !== '0x1A4');
  receive('0x1A4', clock + 12);
};
const paint = () => {
  $('#frames').innerHTML = frames.map(f => `<tr class="${f.bad ? 'bad' : ''}"><td>${(f.at / 1000).toFixed(3)}</td><td>${f.id}</td><td>${ids[f.id].name}</td><td>${f.data}</td><td>${f.gap === null ? 'first' : f.gap + ' ms'}</td><td>${f.bad ? 'Early' : 'OK'}</td></tr>`).join('');
  const bad = frames.some(f => f.bad);
  const text = bad ? 'Forged message detected on 0x1A4' : 'Traffic looks normal';
  const st = $('#status');
  st.classList.toggle('bad', bad);
  const label = `${text}. Caught so far: ${caught}`;
  if (st.textContent !== label) st.textContent = label;
};
const run = on => {
  clearInterval(ticking);
  ticking = on ? setInterval(() => { if (!document.hidden) { step(); paint(); } }, 900) : null;
  $('#pause').textContent = on ? 'Pause' : 'Play';
};
for (let i = 0; i < 8; i++) step();
inject();
step();
paint();
run(!matchMedia('(prefers-reduced-motion:reduce)').matches);
$('#inject').addEventListener('click', () => { inject(); paint(); });
$('#pause').addEventListener('click', () => run(!ticking));

/* Career signals. Each item: [name, used at Noveltronix, used at HCLTech] */
const signals = {
  Tools: [['CANoe, CANalyzer', 1, 1], ['EB tresos', 1, 0], ['Vector DaVinci', 1, 0], ['Wireshark', 0, 1], ['Python and Scapy', 0, 1], ['Kali Linux', 0, 1], ['Jira, Confluence', 0, 1]],
  Standards: [['ISO 26262', 1, 1], ['MISRA C', 1, 0], ['ISO/SAE 21434', 0, 1], ['UNECE R155', 0, 1], ['UNECE R156', 0, 1], ['ISO 24089', 0, 1]],
  Networks: [['CAN', 1, 1], ['UDS diagnostics', 1, 1], ['Automotive Ethernet', 0, 1]]
};
const now = new Date();
const months = [12, Math.max(1, (now.getFullYear() - 2024) * 12 + now.getMonth() - 10 + 1)];
const widths = months.map(m => m / (months[0] + months[1]) * 100);
const show = key => {
  $$('#seg button').forEach(b => b.setAttribute('aria-pressed', b.textContent === key));
  $('#chart').innerHTML =
    `<div class="row cols"><b></b><div class="track"><span style="width:${widths[0]}%">Noveltronix<small>Nov 2023 to Oct 2024</small></span><span style="width:${widths[1]}%">HCLTech<small>Nov 2024 to present</small></span></div></div>` +
    signals[key].map(([name, a, b]) => `<div class="row"><b>${name}</b><div class="track" role="img" aria-label="Used at ${[a && 'Noveltronix', b && 'HCLTech'].filter(Boolean).join(' and ')}"><span class="${a ? 'hi' : ''}" style="width:${widths[0]}%"></span><span class="${b ? 'hi' : ''}" style="width:${widths[1]}%"></span></div></div>`).join('');
};
$('#seg').innerHTML = Object.keys(signals).map(k => `<button type="button">${k}</button>`).join('');
$('#seg').addEventListener('click', e => { if (e.target.matches('button')) show(e.target.textContent); });
show('Tools');

/* Skills */
const skills = {
  'Standards': ['ISO/SAE 21434', 'UNECE R155 (CSMS)', 'UNECE R156 (SUMS)', 'ISO 24089', 'ISO 26262', 'Automotive SPICE'],
  'Security assessment': ['TARA', 'VAPT', 'Vulnerability assessment', 'Penetration testing support', 'Network traffic analysis', 'Message injection testing'],
  'Protocols': ['CAN', 'CAN FD', 'LIN', 'UDS', 'Ethernet', 'Automotive Ethernet'],
  'Embedded': ['AUTOSAR Classic Platform', 'MCAL', 'BSW', 'RTE', 'Embedded C', 'ECU integration'],
  'Programming': ['Python', 'C', 'C++', 'SQL (basic)', 'Data structures and algorithms', 'Secure coding practices', 'Testing and debugging'],
  'Tools': ['Vector CANoe', 'CANalyzer', 'Wireshark', 'Scapy', 'Kali Linux', 'EB tresos', 'Vector DaVinci Configurator', 'Git', 'Jira', 'Confluence']
};
const filter = () => {
  const q = $('#q').value.trim().toLowerCase();
  const hit = s => {
    const at = q ? s.toLowerCase().indexOf(q) : -1;
    return at < 0 ? s : `${s.slice(0, at)}<mark>${s.slice(at, at + q.length)}</mark>${s.slice(at + q.length)}`;
  };
  const html = Object.entries(skills).map(([g, list]) => {
    const found = list.filter(s => s.toLowerCase().includes(q));
    return found.length ? `<div class="group"><h3>${g}</h3><ul class="tags">${found.map(s => `<li>${hit(s)}</li>`).join('')}</ul></div>` : '';
  }).join('');
  $('#groups').innerHTML = html;
  $('#none').hidden = !!html;
};
$('#q').addEventListener('input', filter);
filter();

/* Copy email */
let timer;
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2600); };
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(EMAIL); toast('Email copied'); }
  catch { toast(EMAIL); }
}));

/* Resume: a normal download link on any website. Inside a Claude preview, use its download feature */
if (window.claude?.use) {
  let saver = null;
  window.claude.use('downloads').then(d => { saver = d; });
  const file = fetch('assets/Shefali_Trivedi_Resume.pdf').then(r => r.ok ? r.blob() : null).catch(() => null);
  $$('[data-resume]').forEach(a => a.addEventListener('click', async e => {
    e.preventDefault();
    const data = await file;
    if (!saver || !data) return toast('Download is not available in this preview');
    try { await saver.save({ filename: 'Shefali_Trivedi_Resume.pdf', data }); }
    catch { toast('Resume was not saved'); }
  }));
}

/* Highlight the current section in the navigation */
const links = $$('.side nav a'), parts = links.map(a => $(a.getAttribute('href')));
let current = -1;
const track = () => {
  let i = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .35);
  if (scrollY && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = parts.length - 1;
  i = Math.max(0, i);
  if (i === current) return;
  current = i;
  links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const nav = $('.side nav');
  nav.scrollLeft = links[i].offsetLeft - nav.offsetLeft - 20;
};
addEventListener('scroll', track, { passive: true });
track();
}
