# MIKEMON

Private password-protected retro 2D RPG hosted on GitHub Pages.

All game data and media assets are encrypted at rest inside `vault.enc` (AES-256-GCM + PBKDF2-SHA256) and decrypted client-side in the browser via the Web Crypto API after entering the passcode.

## Packing / Unpacking Locally

```bash
# Unpack encrypted vault into a local working directory
node tools/vault.mjs unpack vault.enc ./work_src <passcode>

# Re-pack updated sources into vault.enc
node tools/vault.mjs pack ./work_src vault.enc <passcode>
```
