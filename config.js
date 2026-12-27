// BoltAi site configuration. Live at coreclips.xyz (GitHub Pages + CNAME file).
// coreclips.xyz is a temporary domain name only — the site is BoltAi.
// windows{} is the static fallback; the live manifest wins when it loads.
window.HYPERCORE_CONFIG = {
  customDomain: "coreclips.xyz",
  workerBase: "https://long-hall-50c4.yannicklaflamme25.workers.dev",
  manifestUrl: "https://masterqc819.github.io/boltai-files/latest.json",
  releasesUrl: "https://github.com/masterqc819/boltai-files/releases",
  windows: {
    version: "1.9.0",
    note: "Single zip download, SHA-256 verified by the app updater.",
    url: "https://github.com/masterqc819/boltai-files/releases/download/boltai-windows-v1.9.0/BoltAI-Windows-v1.9.0.zip"
  }
};
