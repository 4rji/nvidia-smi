# NVIDIA GPU Monitor

A small, real-time monitor for NVIDIA GPUs: usage, memory and power of a remote machine, in a light desktop app or in the browser.

🌐 **Live Demo**: [https://4rji.github.io/nvidia-smi/](https://4rji.github.io/nvidia-smi/)

> The demo is served over HTTPS, and browsers block requests from it to an HTTP agent on your network. Use the desktop app, or `npm run dev`, to monitor a real GPU.

<img width="744" alt="GPU Monitor showing usage, memory and power gauges" src="docs/screenshots/monitor.png" />

## Features

- Real-time monitoring of NVIDIA GPU metrics:
  - GPU Usage (%)
  - Memory Usage (GiB)
  - Power Consumption (W)
- Customizable refresh rate (1–10 seconds)
- One color per metric (blue for GPU, teal for memory, violet for power), with the top of each arc lighting up orange above 70% and red above 90%
- One card per GPU, for machines with several
- Adapts to the window, down to 220×180: the gauges shrink with it, stack in a vertical window, and the controls turn into icons and then disappear
- Name of the model Ollama has loaded, next to the server address (only while one is loaded)
- Lightweight: about 5 MB installed and 90 MB of memory on macOS; polling pauses while the window is hidden
- Configurable server connection settings, remembered between sessions
- Desktop application built on Tauri, which uses the system WebView (tested on macOS; Linux and Windows builds are configured but untested)

## Prerequisites

- Node.js 18 or higher
- [Rust](https://rustup.rs) and the [Tauri system dependencies](https://v2.tauri.app/start/prerequisites/) (desktop app only)
- Python 3.7 or higher (for the agent)
- NVIDIA GPU with updated drivers
- `nvidia-smi` command available on the server machine

## Installation

### Client Application

1. Clone the repository:
   ```bash
   git clone https://github.com/4rji/nvidia-smi.git
   cd nvidia-smi
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run or build the application:
   ```bash
   # Web development
   npm run dev          # Start development server
   npm run build        # Build for production
   npm test             # Unit tests
   npm run lint         # ESLint
   npm run preview      # Preview production build
   
   # Desktop app
   npm run app:dev      # Run the app in development
   npm run app:build    # Build the app and its installers
   ./build_mac          # macOS: .app, .dmg and .zip in release/
   
   # Deploy to GitHub Pages
   npm run deploy       # Deploy web version to GitHub Pages
   ```

### Building for macOS

```bash
./build_mac              # architecture of this Mac
./build_mac arm64        # Apple Silicon
./build_mac x64          # Intel
./build_mac universal    # both in one app
```

The `.app`, `.dmg` and `.zip` are written to `release/`. The first build takes a few minutes. Building for another architecture needs Rust from [rustup](https://rustup.rs) with that target installed (`rustup target add x86_64-apple-darwin`); Homebrew's Rust only builds for the Mac it runs on.

The app is signed ad hoc, not notarized, so on another Mac you have to allow it in System Settings → Privacy & Security the first time.

### Server Agent

1. Copy `agente.py` to the machine with the NVIDIA GPU. It is a single script with no dependencies beyond Python:
   ```bash
   scp agente.py user@server:
   ```

2. Run it on that machine:
   ```bash
   python3 agente.py
   ```

By default, the agent runs on port 3001. You can modify this in the agent script if needed.

If the old compiled agent already runs as a systemd service from `/opt/4rji/bin/nv-agent`, put the script in its place and restart the service; the unit file does not change:

```bash
sudo install -m 755 agente.py /opt/4rji/bin/nv-agent
sudo systemctl restart nvidia
curl localhost:3001/ollama
```

## Usage

### Starting the Application

- Installed app: open **GPU Status App**. If macOS asks for access to the local network, allow it; the app needs it to reach the agent.
- Development mode:
  ```bash
  npm run app:dev
  ```
- In the browser:
  ```bash
  npm run dev
  ```

### Connecting to a GPU

1. Launch the application  
2. Enter the IP address of the machine running the agent (default: 192.168.44.34)  
3. Verify the port number (default: 3001)  
4. Click “Connect”  

<img width="744" alt="Connection form with server and port" src="docs/screenshots/connect.png" />

### Monitoring Features

- **Refresh Rate**: 1, 2, 4, 6 or 10 seconds  
- **GPU Metrics**:
  - Usage percentage (0–100%)
  - Memory usage (Used/Total GiB)
  - Power consumption (Current/Max Watts)
- **Connection Controls**:
  - Disconnect/Reconnect

## Agent Details

Use `agente.py`. The compiled agents in the [releases](https://github.com/4rji/nvidia-smi/releases/tag/agents) (`nv-agent` for Linux and `nv-agent.exe` for Windows) are the first version: they still work with the app, but they do not report the Ollama model.

The `agente.py` script runs on the machine with the NVIDIA GPU and provides the following functionality:

- Creates a REST API endpoint at `/status`
- Collects GPU metrics using `nvidia-smi`
- Enables CORS for cross-origin requests
- Returns JSON-formatted GPU data:
  ```json
  [{
    "name": "NVIDIA GeForce RTX 3070",
    "utilization": "0%",
    "memory": "3489MiB / 8192MiB",
    "power": "42.95W / 240.00W"
  }]
  ```
- Creates a second endpoint at `/ollama` with the models Ollama has loaded in memory. The agent asks Ollama on the same machine, so Ollama does not have to be exposed to the network:
  ```json
  {"models": ["llama3.1:8b"]}
  ```

<img width="744" alt="Image" src="https://github.com/user-attachments/assets/6e66daa5-f7cf-4d64-afeb-28e1b4b6c0f4" />

### Agent Configuration

The default configuration in `agente.py`:

- Host: `0.0.0.0` (accessible from any IP)  
- Port: `3001`  
- Ollama: `http://127.0.0.1:11434` (change it with the `OLLAMA_URL` environment variable)  

To modify these settings, edit the corresponding values in `agente.py`. The refresh rate is chosen in the app: the agent runs `nvidia-smi` once per request.

## GitHub Pages Deployment

This project is configured to automatically deploy to GitHub Pages using GitHub Actions. Here's how to set it up:

### Automatic Deployment (Recommended)

1. **Enable GitHub Pages**:
   - Go to your repository settings
   - Navigate to "Pages" in the sidebar
   - Under "Source", select "GitHub Actions"

2. **Deploy automatically**:
   - Every push to the `main` branch will trigger a deployment
   - The workflow is already configured in `.github/workflows/deploy.yml`
   - Your app will be available at `https://yourusername.github.io/nvidia-smi/`

### Manual Deployment

If you prefer to deploy manually:

```bash
# Install gh-pages if not already installed
npm install --save-dev gh-pages

# Deploy
npm run deploy
```

### Custom Domain (Optional)

To use a custom domain:

1. Create a `public` folder and add a `CNAME` file to it with your domain name
2. Configure your DNS to point to GitHub Pages
3. Update the `base` in `vite.config.js` to match your domain

## Development

The application is built with:

- Plain JavaScript and CSS, bundled with Vite  
- Tauri (Rust) for the desktop application, in `src-tauri/`  
- Python's standard library for the agent (`agente.py`)  

## License

This project is licensed under the MIT License – see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- NVIDIA for providing the NVML library  
- The Tauri community  
