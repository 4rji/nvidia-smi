import { invoke, isTauri } from '@tauri-apps/api/core';

const TIMEOUT_MS = 5000;

// Reads an endpoint of the agent, 'status' or 'ollama'. Rejects with a message to show; "unreachable" when
// there was no answer. The desktop app asks through Rust (see src-tauri/src/main.rs),
// the web version asks directly.
export async function readAgent(url, endpoint) {
  if (isTauri()) {
    const { hostname, port } = new URL(url);
    return invoke('read_agent', { host: hostname, port: Number(port) || 80, endpoint }).catch((message) => {
      throw new Error(message);
    });
  }
  const res = await fetch(`${url}/${endpoint}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' }).catch(() => {
    throw new Error('unreachable');
  });
  if (!res.ok) throw new Error(`Agent error ${res.status}`);
  return res.json().catch(() => {
    throw new Error('Invalid response');
  });
}
