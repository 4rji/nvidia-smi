import './style.css';
import { readAgent } from './agent.js';
import { agentUrl, litDashes, loadText, memoryText, modelNames, parseGpu, percent, powerText } from './gpu.js';

const $ = (id) => document.getElementById(id);
const form = $('connect');
const monitor = $('monitor');
const cards = $('cards');
const model = $('model');
const status = $('status');
const interval = $('interval');
const { host: hostInput, port: portInput } = form.elements;

const STORE = 'gpu-monitor';
const METRICS = [
  { key: 'utilization', label: 'GPU', text: loadText },
  { key: 'memory', label: 'Memory', text: memoryText },
  { key: 'power', label: 'Power', text: powerText },
];

let url = null;
let timer = 0;
let request = 0; // id of the latest poll; answers to older ones are ignored

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) ?? {};
  } catch {
    return {};
  }
}

function saveSettings() {
  const settings = { host: hostInput.value.trim(), port: portInput.value, interval: interval.value };
  localStorage.setItem(STORE, JSON.stringify(settings));
}

function setStatus(state, text) {
  status.dataset.state = state;
  status.textContent = text;
  status.title = text; // small windows cut it short
}

const clone = (id) => $(id).content.firstElementChild.cloneNode(true);

function createCard() {
  const card = clone('card');
  for (const { key, label } of METRICS) {
    const gauge = clone('gauge');
    gauge.dataset.metric = key;
    gauge.setAttribute('aria-label', label);
    gauge.querySelector('.label').textContent = label;
    card.querySelector('.gauges').append(gauge);
  }
  return card;
}

function paintGauge(gauge, pct, detail) {
  for (const path of gauge.querySelectorAll('[data-zone]')) {
    path.style.strokeDasharray = litDashes(pct, path.dataset.zone);
  }
  gauge.querySelector('.value').textContent = pct ?? '–';
  gauge.querySelector('.detail').textContent = detail;
  gauge.title = detail; // the smallest layouts hide the line below the arc
  gauge.classList.toggle('empty', pct === null);
  gauge.setAttribute('aria-valuenow', pct ?? 0);
  gauge.setAttribute('aria-valuetext', pct === null ? detail : `${pct}%, ${detail}`);
}

// Cards are created once per GPU and then updated in place.
function render(gpus) {
  while (cards.children.length > gpus.length) cards.lastElementChild.remove();
  while (cards.children.length < gpus.length) cards.append(createCard());
  gpus.forEach((gpu, i) => {
    const card = cards.children[i];
    card.querySelector('h2').textContent = gpu.name;
    const gauges = card.querySelectorAll('.gauge');
    METRICS.forEach(({ key, text }, m) => paintGauge(gauges[m], percent(gpu[key]), text(gpu[key])));
  });
}

function showModel(names) {
  model.textContent = names;
  model.title = names && `Loaded in Ollama: ${names}`;
}

function stop() {
  clearTimeout(timer);
  request++;
}

async function poll() {
  stop();
  if (!url || document.hidden) return;
  const current = request;
  const { host } = new URL(url);
  readAgent(url, 'ollama').then(modelNames).catch(() => '').then((names) => {
    if (request === current) showModel(names);
  });
  try {
    const data = await readAgent(url, 'status');
    if (request !== current) return;
    if (!Array.isArray(data) || !data.length) throw new Error('No GPU reported');
    render(data.map(parseGpu));
    monitor.classList.remove('stale');
    setStatus('ok', host);
  } catch ({ message }) {
    if (request !== current) return;
    monitor.classList.add('stale');
    setStatus('error', message === 'unreachable' ? `Can't reach ${host}. Is the agent running?` : `${message} (${host})`);
  }
  timer = setTimeout(poll, interval.value * 1000);
}

function show(connected) {
  form.hidden = connected;
  monitor.hidden = !connected;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  url = agentUrl(hostInput.value, portInput.value);
  $('form-error').textContent = url ? '' : 'Enter a valid IP or hostname and a port from 1 to 65535.';
  if (!url) return;
  saveSettings();
  cards.replaceChildren();
  showModel('');
  setStatus('wait', 'Connecting…');
  show(true);
  poll();
});

$('disconnect').addEventListener('click', () => {
  url = null;
  stop();
  show(false);
  hostInput.focus();
});

interval.addEventListener('change', () => {
  saveSettings();
  poll();
});

// No requests while the window is minimised or covered; refresh when it is back.
document.addEventListener('visibilitychange', poll);

const saved = loadSettings();
if (saved.host) hostInput.value = saved.host;
if (saved.port) portInput.value = saved.port;
if ([...interval.options].some((o) => o.value === saved.interval)) interval.value = saved.interval;
