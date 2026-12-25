// BoltAi site configuration.
// Domain confirmed in Hostinger hPanel: coreclips.xyz (active, expires
// 2027-07-01, currently parking nameservers). DNS + publish are HELD until
// Yannick approves screenshots. At publish time add a CNAME file containing
// only: coreclips.xyz
window.HYPERCORE_CONFIG = {
  customDomain: "coreclips.xyz",
  workerBase: "https://long-hall-50c4.yannicklaflamme25.workers.dev",
  manifestUrl: "https://masterqc819.github.io/boltai-files/latest.json",
  releasesUrl: "https://github.com/masterqc819/boltai-files/releases",
  windows: {
    version: "1.7.0",
    note: "Windows split parts join + SHA-verify in the app updater.",
    url: ""
  }
};
