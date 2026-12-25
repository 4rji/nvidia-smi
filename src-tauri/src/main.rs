#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Deserialize;
use serde_json::Value;
use std::time::Duration;

/// The only paths the page can ask for.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "lowercase")]
enum Endpoint {
    Status,
    Ollama,
}

fn agent_url(host: &str, port: u16, endpoint: Endpoint) -> Option<String> {
    let path = match endpoint {
        Endpoint::Status => "status",
        Endpoint::Ollama => "ollama",
    };
    let valid = |c: char| c.is_ascii_alphanumeric() || c == '.' || c == '-';
    (!host.is_empty() && port > 0 && host.chars().all(valid))
        .then(|| format!("http://{host}:{port}/{path}"))
}

fn fetch(url: &str) -> Result<Value, String> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(5)))
        .max_redirects(0)
        .proxy(None)
        .build()
        .into();
    let mut response = agent.get(url).call().map_err(|err| match err {
        ureq::Error::StatusCode(code) => format!("Agent error {code}"),
        _ => "unreachable".into(),
    })?;
    response
        .body_mut()
        .read_json()
        .map_err(|_| "Invalid response".into())
}

/// Reads the agent from here rather than from the page: a WebView refuses plain
/// HTTP requests on some platforms, and the agents only speak HTTP.
#[tauri::command]
async fn read_agent(host: String, port: u16, endpoint: Endpoint) -> Result<Value, String> {
    let url = agent_url(&host, port, endpoint).ok_or("Invalid address")?;
    tauri::async_runtime::spawn_blocking(move || fetch(&url))
        .await
        .map_err(|err| err.to_string())?
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![read_agent])
        .run(tauri::generate_context!())
        .expect("could not start the application");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};

    fn serve_once(reply: &'static str) -> String {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        std::thread::spawn(move || {
            let (mut socket, _) = listener.accept().unwrap();
            let _ = socket.read(&mut [0; 1024]);
            socket.write_all(reply.as_bytes()).unwrap();
        });
        agent_url("127.0.0.1", port, Endpoint::Status).unwrap()
    }

    #[test]
    fn only_plain_hosts_make_a_url() {
        let url = |host, port| agent_url(host, port, Endpoint::Ollama);
        assert_eq!(url("10.0.0.2", 3001).unwrap(), "http://10.0.0.2:3001/ollama");
        for host in ["", "a/b", "a@b", "a:1", "a b", "a?b", "a#b"] {
            assert!(url(host, 3001).is_none(), "{host}");
        }
        assert!(url("host", 0).is_none());
    }

    #[test]
    fn reads_the_agent_and_names_failures() {
        let ok = serve_once("HTTP/1.1 200 OK\r\nContent-Length: 14\r\n\r\n[{\"name\":\"x\"}]");
        assert_eq!(fetch(&ok).unwrap()[0]["name"], "x");
        let failed = serve_once("HTTP/1.1 500 Oops\r\nContent-Length: 0\r\n\r\n");
        assert_eq!(fetch(&failed).unwrap_err(), "Agent error 500");
        let garbage = serve_once("HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nhi");
        assert_eq!(fetch(&garbage).unwrap_err(), "Invalid response");
        assert_eq!(fetch("http://127.0.0.1:1/status").unwrap_err(), "unreachable");
    }
}
