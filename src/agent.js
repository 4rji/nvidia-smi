import { invoke, isTauri } from '@tauri-apps/api/core';

const TIMEOUT_MS = 5000;

// Reads the agent's GPU list. Rejects with a message to show; "unreachable" when
// there was no answer. The desktop app asks through Rust (see src-tauri/src/main.rs),
// the web version asks directly.
export async function readAgent(url) {
  if (isTauri()) {
    const { hostname, port } = new URL(url);
    return invoke('gpu_status', { host: hostname, port: Number(port) || 80 }).catch((message) => {
      throw new Error(message);
    });
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' }).catch(() => {
    throw new Error('unreachable');
  });
  if (!res.ok) throw new Error(`Agent error ${res.status}`);
  return res.json().catch(() => {
    throw new Error('Invalid response');
  });
}
