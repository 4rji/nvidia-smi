// Pure helpers: agent payload -> numbers -> what a gauge shows.

const TICKS = 36;

const number = (text) => {
  const n = parseFloat(text);
  return Number.isFinite(n) ? n : null;
};

const pair = (text) => {
  const [used, total] = String(text ?? '').split('/').map(number);
  return { used: used ?? null, total: total ?? null };
};

// nvidia-smi reports "[N/A]" for fields a card does not support; those become null.
export function parseGpu(gpu) {
  return {
    name: gpu.name || 'Unknown GPU',
    utilization: { used: number(gpu.utilization), total: 100 },
    memory: pair(gpu.memory),
    power: pair(gpu.power),
  };
}

export function percent({ used, total }) {
  if (used === null || !total) return null;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

// The arc is a rev counter: a gauge's own colour, then a warm and a hot stretch.
const ZONES = { own: [0, 25], warm: [25, 32], hot: [32, TICKS] };

// Dash pattern that lights the ticks of one zone (each is 6 long, 4 apart).
export function litDashes(pct, zone) {
  const [from, to] = ZONES[zone];
  const reached = pct ? Math.max(1, Math.round((pct / 100) * TICKS)) : 0;
  const lit = Math.min(reached, to) - from;
  return lit > 0 ? `0 ${from * 10} ${'6 4 '.repeat(lit - 1)}6 999` : '0 999';
}

export const loadText = ({ used }) => (used === null ? 'Not reported' : 'Core load');

const gib = (mib) => (mib / 1024).toFixed(1);

export function memoryText({ used, total }) {
  return used === null || total === null ? 'Not reported' : `${gib(used)} / ${gib(total)} GiB`;
}

export function powerText({ used, total }) {
  if (used === null) return 'Not reported';
  return total === null ? `${Math.round(used)} W` : `${Math.round(used)} / ${Math.round(total)} W`;
}

// Names of the models Ollama has loaded; empty when none, or when the agent cannot tell.
export const modelNames = (data) => (Array.isArray(data?.models) ? data.models.join(', ') : '');

// "192.168.1.5" + "3001" -> agent URL, or null when they do not form one.
export function agentUrl(host, port) {
  const h = host.trim();
  const p = Number(port);
  if (!/^[a-z0-9.-]+$/i.test(h) || !Number.isInteger(p) || p < 1 || p > 65535) return null;
  const url = `http://${h}:${p}`;
  return URL.canParse(url) ? url : null;
}
