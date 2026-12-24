(function () {
  "use strict";

  const STORAGE_KEY = "mikemon_unlock_v1";
  const VAULT_URL = "vault.enc";

  const overlay = document.getElementById("lock-overlay");
  const form = document.getElementById("unlock-form");
  const input = document.getElementById("passcode-input");
  const toggleBtn = document.getElementById("toggle-pass");
  const rememberChk = document.getElementById("remember-device");
  const submitBtn = document.getElementById("unlock-btn");
  const statusEl = document.getElementById("lock-status");
  const cardEl = document.getElementById("lock-card");

  let vaultPromise = null;
  let unlocked = false;

  function fetchVault() {
    if (!vaultPromise) {
      vaultPromise = fetch(VAULT_URL + "?t=" + Date.now(), { cache: "no-store" }).then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.arrayBuffer();
      });
    }
    return vaultPromise;
  }

  function normalizePass(raw) {
    return String(raw || "").trim().toLowerCase();
  }

  function setStatus(msg, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-error", Boolean(isError));
  }

  function triggerShake() {
    if (!cardEl) return;
    cardEl.classList.remove("is-shaking");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-shaking");
  }

  function base64ToBlobUrl(b64, mime) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: mime || "application/octet-stream" }));
  }

  async function decryptVault(buffer, passcode) {
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 52) throw new Error("Invalid vault");
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== "MKV1") throw new Error("Unknown vault format");

    const view = new DataView(buffer);
    const iterations = view.getUint32(4, false);
    const salt = bytes.slice(8, 24);
    const iv = bytes.slice(24, 36);
    const ciphertextWithTag = bytes.slice(36);

    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(normalizePass(passcode)),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    const aesKey = await window.crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    const plainBuf = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      aesKey,
      ciphertextWithTag
    );
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  function mountPayload(payload) {
    const assetMap = {};
    for (const [rel, meta] of Object.entries(payload.assets || {})) {
      assetMap[rel] = base64ToBlobUrl(meta.b64, meta.mime);
    }
    window.__MIKEMON_ASSETS__ = assetMap;

    // Update page title & favicon only after unlock
    document.title = "MIKEMON — Atrapa'ls a tots!";
    if (assetMap["assets/portraits/miquel.jpg"]) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/jpeg";
      link.href = assetMap["assets/portraits/miquel.jpg"];
      document.head.appendChild(link);
    }

    const order = payload.scriptOrder || ["familyData.js", "mapData.js", "audio.js", "sprites.js", "game.js"];
    for (const name of order) {
      const code = payload.scripts && payload.scripts[name];
      if (!code) continue;
      const s = document.createElement("script");
      s.textContent = code + `\n//# sourceURL=${name}`;
      document.body.appendChild(s);
    }
  }

  async function tryUnlock(passcode, fromStorage = false) {
    if (unlocked) return;
    if (!window.crypto || !window.crypto.subtle) {
      setStatus("Cal obrir el joc per HTTPS per desbloquejar.", true);
      return;
    }
    const clean = normalizePass(passcode);
    if (!clean) {
      setStatus("Escriu la contrasenya familiar.", true);
      triggerShake();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    setStatus(fromStorage ? "Carregant sessió desada..." : "Desxifrant MIKEMON...");

    try {
      const buf = await fetchVault();
      const payload = await decryptVault(buf, clean);
      unlocked = true;
      try {
        if (!fromStorage && rememberChk && rememberChk.checked) {
          localStorage.setItem(STORAGE_KEY, clean);
        } else if (!fromStorage && rememberChk && !rememberChk.checked) {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch (e) {}

      mountPayload(payload);

      if (overlay) {
        overlay.classList.add("is-unlocked");
        setTimeout(() => { overlay.remove(); }, 280);
      }
    } catch (err) {
      if (fromStorage) {
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        setStatus("");
      } else {
        setStatus("Contrasenya incorrecta! Torna-ho a provar.", true);
        triggerShake();
        if (input) { input.select(); input.focus(); }
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  if (toggleBtn && input) {
    toggleBtn.addEventListener("click", () => {
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      toggleBtn.textContent = showing ? "👁" : "🙈";
      input.focus();
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      tryUnlock(input ? input.value : "", false);
    });
  }

  // Pre-fetch encrypted vault right away & attempt remembered unlock
  fetchVault().catch(() => {});
  let saved = "";
  try { saved = localStorage.getItem(STORAGE_KEY) || ""; } catch (e) {}
  if (saved) {
    tryUnlock(saved, true);
  } else if (input) {
    setTimeout(() => { try { input.focus(); } catch (e) {} }, 120);
  }
})();
