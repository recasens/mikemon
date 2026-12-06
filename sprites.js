window.SpriteEngine = (function () {
  const tileCache = new Map();
  const customImages = new Map();
  let photoMode = "hd";

  function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function setPhotoMode(m) { photoMode = m === "gba" ? "gba" : "hd"; return photoMode; }
  function getPhotoMode() { return photoMode; }

  function buildGbaPixelCanvas(img, size = 64) {
    const c = makeCanvas(size, size), bctx = c.getContext("2d");
    const s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = Math.max(0, (img.height - s) * 0.25);
    bctx.imageSmoothingEnabled = true; bctx.imageSmoothingQuality = "high";
    bctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
    try {
      const id = bctx.getImageData(0, 0, size, size), d = id.data, step = 255 / 11;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 20) continue;
        d[i] = Math.round(Math.round(d[i] / step) * step);
        d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
        d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
      }
      bctx.putImageData(id, 0, 0);
    } catch (e) {}
    return c;
  }

  function buildHdPortraitCanvas(img, size = 160) {
    const c = makeCanvas(size, size), bctx = c.getContext("2d");
    const s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = Math.max(0, (img.height - s) * 0.22);
    bctx.imageSmoothingEnabled = true; bctx.imageSmoothingQuality = "high";
    bctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
    return c;
  }

  function registerPhotoSource(path) {
    if (!path || customImages.has(path)) return;
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => { customImages.set(path, { loaded: true, hd: buildHdPortraitCanvas(img, 160), gba: buildGbaPixelCanvas(img, 64) }); };
    img.onerror = () => customImages.set(path, { loaded: false });
    img.src = path;
  }

  function preloadCustomSprites() {
    const fd = window.FAMILY_DATA;
    [...(fd.familyRoster || []), ...(fd.wildEnemies || []), fd.miniBoss, fd.finalBoss].filter(Boolean).forEach((entry) => {
      if (entry.spritePath) registerPhotoSource(entry.spritePath);
    });
  }

  function drawPixelArt(ctx, grid, palette, ox = 0, oy = 0, scale = 1) {
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const col = palette[row[x]];
        if (col) { ctx.fillStyle = col; ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale); }
      }
    }
  }

  function getTileCanvas(tileId, frame = 0) {
    const af = frame % 2, key = `${tileId}_${af}`;
    if (tileCache.has(key)) return tileCache.get(key);
    const T = window.MAP_DATA.T, c = makeCanvas(16, 16), ctx = c.getContext("2d");
    const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

    switch (tileId) {
      case T.GRASS: rect(0, 0, 16, 16, "#78c850"); rect(2, 3, 2, 1, "#62b040"); rect(11, 6, 2, 1, "#8ee062"); rect(5, 11, 2, 1, "#62b040"); rect(12, 13, 1, 2, "#62b040"); break;
      case T.TALL_GRASS: { rect(0, 0, 16, 16, "#58a838"); const s = af === 0 ? 0 : 1; for (let r = 0; r < 2; r++) for (let bx = 1; bx < 14; bx += 4) { const by = r * 8 + 1; rect(bx + s, by, 1, 5, "#2a6e22"); rect(bx + 1 + s, by + 1, 1, 5, "#8ee062"); rect(bx + 2, by + 2, 1, 4, "#38882c"); } break; }
      case T.SIDEWALK: rect(0, 0, 16, 16, "#d9d6ca"); rect(0, 0, 16, 1, "#eceae0"); rect(0, 15, 16, 1, "#b0ada0"); rect(7, 0, 1, 16, "#c2bfb2"); rect(0, 7, 16, 1, "#c2bfb2"); rect(3, 3, 1, 1, "#c2bfb2"); rect(11, 3, 1, 1, "#c2bfb2"); rect(3, 11, 1, 1, "#c2bfb2"); rect(11, 11, 1, 1, "#c2bfb2"); break;
      case T.ROAD: rect(0, 0, 16, 16, "#464d56"); rect(3, 4, 1, 1, "#555d68"); rect(11, 12, 1, 1, "#394048"); break;
      case T.ROAD_LINE: rect(0, 0, 16, 16, "#464d56"); rect(4, 7, 8, 2, "#f0e8c8"); break;
      case T.CROSSWALK: rect(0, 0, 16, 16, "#464d56"); rect(2, 2, 12, 2, "#f4f4ee"); rect(2, 7, 12, 2, "#f4f4ee"); rect(2, 12, 12, 2, "#f4f4ee"); break;
      case T.TREE: rect(0, 0, 16, 16, "#78c850"); rect(6, 11, 4, 5, "#6b4423"); rect(7, 12, 1, 4, "#8a5a32"); rect(2, 2, 12, 10, "#1d5b28"); rect(3, 1, 10, 9, "#2d8238"); rect(4, 2, 6, 4, "#48ad4a"); rect(9, 6, 3, 3, "#1f6128"); break;
      case T.HEDGE: rect(0, 0, 16, 16, "#78c850"); rect(1, 2, 14, 12, "#1f5e2a"); rect(2, 3, 12, 9, "#328a3c"); rect(3, 4, 4, 3, "#54b852"); rect(9, 4, 4, 3, "#54b852"); break;
      case T.WATER: rect(0, 0, 16, 16, "#3b8eea"); if (af === 0) { rect(2, 4, 4, 1, "#9bd4ff"); rect(9, 10, 5, 1, "#9bd4ff"); rect(4, 13, 3, 1, "#2a71c4"); } else { rect(4, 4, 4, 1, "#9bd4ff"); rect(7, 10, 5, 1, "#9bd4ff"); rect(10, 3, 3, 1, "#2a71c4"); } break;
      case T.FLOWER: { const ox = af === 0 ? 0 : 1; rect(0, 0, 16, 16, "#78c850"); rect(4 + ox, 4, 3, 3, "#ff6b6b"); rect(5 + ox, 5, 1, 1, "#ffe66d"); rect(5, 7, 1, 2, "#2f7d2f"); rect(10 - ox, 10, 3, 3, "#ffd93d"); rect(11 - ox, 11, 1, 1, "#ff6b6b"); rect(11, 13, 1, 2, "#2f7d2f"); break; }
      case T.WALL_BRICK: rect(0, 0, 16, 16, "#c97455"); for (let y = 0; y < 16; y += 4) { rect(0, y, 16, 1, "#9e4f36"); for (let x = (y % 8 === 0 ? 0 : 4); x < 16; x += 8) rect(x, y, 1, 4, "#9e4f36"); } break;
      case T.ROOF_RED: rect(0, 0, 16, 16, "#a83c32"); for (let y = 0; y < 16; y += 4) { rect(0, y, 16, 1, "#cf574c"); rect(0, y + 3, 16, 1, "#70201a"); } break;
      case T.WALL_CAFE: rect(0, 0, 16, 16, "#ebd7ad"); rect(0, 0, 2, 16, "#6a4326"); rect(14, 0, 2, 16, "#6a4326"); rect(0, 14, 16, 2, "#6a4326"); break;
      case T.ROOF_BLUE: rect(0, 0, 16, 16, "#28587b"); for (let y = 0; y < 16; y += 4) { rect(0, y, 16, 1, "#3f7ca5"); rect(0, y + 3, 16, 1, "#183952"); } break;
      case T.WALL_SHOP: rect(0, 0, 16, 16, "#d4c2a8"); rect(0, 0, 16, 3, "#c83e3b"); for (let x = 0; x < 16; x += 4) rect(x, 0, 2, 3, "#f7f3e8"); rect(0, 15, 16, 1, "#8b7a66"); break;
      case T.ROOF_SLATE: rect(0, 0, 16, 16, "#505d6b"); for (let y = 0; y < 16; y += 4) { rect(0, y, 16, 1, "#6c7b8b"); rect(0, y + 3, 16, 1, "#36404a"); } break;
      case T.DOOR: rect(0, 0, 16, 16, "#3a2518"); rect(2, 1, 12, 15, "#874e2a"); rect(3, 2, 10, 6, "#6d3d1f"); rect(3, 9, 10, 6, "#6d3d1f"); rect(11, 8, 2, 2, "#f4d35e"); break;
      case T.WINDOW: rect(0, 0, 16, 16, "#8f3f2c"); rect(2, 2, 12, 12, "#f5f5ef"); rect(3, 3, 10, 10, "#75c9f0"); rect(3, 3, 4, 4, "#b8eaff"); rect(7, 2, 2, 12, "#f5f5ef"); rect(2, 7, 12, 2, "#f5f5ef"); break;
      case T.FENCE: rect(0, 0, 16, 16, "#78c850"); rect(0, 5, 16, 2, "#f2ebd9"); rect(0, 10, 16, 2, "#d8cfb8"); rect(2, 3, 3, 11, "#fffaf0"); rect(11, 3, 3, 11, "#fffaf0"); break;
      case T.BENCH: rect(0, 0, 16, 16, "#d9d6ca"); rect(1, 3, 14, 4, "#9c6234"); rect(1, 8, 14, 3, "#b87844"); rect(2, 11, 2, 4, "#363b40"); rect(12, 11, 2, 4, "#363b40"); break;
      case T.SIGN: rect(0, 0, 16, 16, "#78c850"); rect(7, 9, 2, 6, "#6b4423"); rect(2, 2, 12, 8, "#c98d4b"); rect(3, 3, 10, 6, "#e8be7a"); rect(4, 4, 8, 1, "#6b4423"); rect(4, 6, 6, 1, "#6b4423"); break;
      case T.LAMP: rect(0, 0, 16, 16, "#d9d6ca"); rect(7, 6, 2, 9, "#2d343b"); rect(5, 14, 6, 2, "#2d343b"); rect(5, 1, 6, 5, "#2d343b"); rect(6, 2, 4, 3, "#ffe87a"); break;
      case T.PATH_GRAVEL: rect(0, 0, 16, 16, "#e3cfa3"); rect(3, 3, 2, 1, "#c9b384"); rect(10, 9, 2, 1, "#f2e2be"); rect(6, 13, 2, 1, "#c9b384"); break;
      case T.STATION_ARCH: rect(0, 0, 16, 16, "#d9d6ca"); rect(0, 0, 16, 3, "#c83355"); rect(2, 1, 12, 1, "#fff3f6"); rect(0, 3, 2, 13, "#2c4c6e"); rect(14, 3, 2, 13, "#2c4c6e"); break;
      case T.CELEBRATION: rect(0, 0, 16, 16, "#d43b4f"); rect(1, 1, 14, 14, "#f0c846"); rect(3, 3, 10, 10, "#e34a5f"); rect(7, 7, 2, 2, "#fff5b8"); break;
      case T.BBQ: rect(0, 0, 16, 16, "#78c850"); rect(4, 11, 2, 4, "#2b3036"); rect(10, 11, 2, 4, "#2b3036"); rect(2, 6, 12, 6, "#2c3238"); rect(3, 5, 10, 2, "#5a636e"); rect(4, 6, 3, 2, af === 0 ? "#ff6b35" : "#ffd166"); rect(8, 6, 4, 2, af === 0 ? "#ffd166" : "#ff6b35"); rect(af === 0 ? 5 : 6, 2, 2, 2, "rgba(255,255,255,0.85)"); rect(af === 0 ? 9 : 10, 1, 2, 2, "rgba(255,255,255,0.65)"); break;
      case T.BIKE: rect(0, 0, 16, 16, "#78c850"); rect(1, 9, 5, 5, "#1c2026"); rect(2, 10, 3, 3, "#cdd5df"); rect(10, 9, 5, 5, "#1c2026"); rect(11, 10, 3, 3, "#cdd5df"); rect(3, 6, 9, 2, "#e63946"); rect(6, 7, 2, 4, "#e63946"); rect(10, 4, 3, 2, "#222"); rect(4, 5, 3, 1, "#222"); break;
      case T.MOTO: rect(0, 0, 16, 16, "#78c850"); rect(1, 9, 5, 5, "#14171c"); rect(2, 10, 3, 3, "#7f8c9a"); rect(10, 9, 5, 5, "#14171c"); rect(11, 10, 3, 3, "#7f8c9a"); rect(3, 6, 10, 4, "#242c37"); rect(5, 5, 6, 2, "#3a86ff"); rect(2, 8, 3, 2, "#9aa5b1"); rect(12, 6, 2, 2, "#ffe66d"); rect(10, 3, 3, 3, "#14171c"); break;
      case T.SAND: rect(0, 0, 16, 16, "#f4d58d"); rect(2, 3, 2, 1, "#e2be6e"); rect(10, 7, 2, 1, "#fae3aa"); rect(5, 12, 2, 1, "#e2be6e"); rect(12, 13, 2, 1, "#e2be6e"); break;
      case T.PALM: rect(0, 0, 16, 16, "#d9d6ca"); rect(7, 8, 2, 7, "#8c5a32"); rect(6, 11, 1, 3, "#6b4222"); rect(2, 3, 12, 3, "#2a8c3c"); rect(4, 1, 8, 3, "#43b555"); rect(1, 5, 4, 2, "#1f6e2d"); rect(11, 5, 4, 2, "#1f6e2d"); break;
      case T.SAGRADA_TOP: rect(0, 0, 16, 16, "#e3cfa3"); rect(2, 3, 4, 13, "#d4a97d"); rect(3, 1, 2, 3, "#f0c869"); rect(10, 3, 4, 13, "#d4a97d"); rect(11, 1, 2, 3, "#f0c869"); rect(6, 6, 4, 10, "#c29263"); rect(7, 4, 2, 2, "#e8b44c"); rect(3, 6, 2, 2, "#6e4e34"); rect(11, 6, 2, 2, "#6e4e34"); rect(3, 10, 2, 2, "#6e4e34"); rect(11, 10, 2, 2, "#6e4e34"); break;
      case T.SAGRADA_BASE: rect(0, 0, 16, 16, "#c79a6b"); rect(0, 0, 16, 2, "#9e7348"); rect(2, 3, 12, 13, "#d9b084"); rect(5, 8, 6, 8, "#5c3d24"); rect(6, 6, 4, 3, "#7a5230"); rect(2, 4, 2, 3, "#4ea8de"); rect(12, 4, 2, 3, "#f4a261"); break;
      case T.TIBIDABO: rect(0, 0, 16, 16, "#2d8238"); rect(1, 8, 14, 8, "#1d5b28"); rect(6, 2, 4, 10, "#e8eef2"); rect(7, 0, 2, 3, "#c83355"); rect(4, 7, 8, 2, "#b8c5d0"); break;
      case T.COURT: rect(0, 0, 16, 16, "#d99b52"); rect(0, 0, 16, 1, "#c4843d"); rect(0, 8, 16, 1, "#c4843d"); rect(0, 15, 16, 1, "#f7f3e8"); break;
      case T.HOOP: rect(0, 0, 16, 16, "#ebe2cc"); rect(2, 2, 12, 8, "#ffffff"); rect(3, 3, 10, 6, "#dce3e8"); rect(5, 5, 6, 3, "#e63946"); rect(5, 10, 6, 2, "#ff6b35"); rect(6, 12, 4, 3, "#f4f6f8"); break;
      case T.FLOOR_WOOD: rect(0, 0, 16, 16, "#cfa16b"); rect(0, 0, 16, 1, "#b5854f"); rect(0, 8, 16, 1, "#b5854f"); rect(8, 0, 1, 8, "#b5854f"); rect(3, 8, 1, 8, "#b5854f"); break;
      case T.FLOOR_CHECK: rect(0, 0, 8, 8, "#efe7d6"); rect(8, 8, 8, 8, "#efe7d6"); rect(8, 0, 8, 8, "#7c5840"); rect(0, 8, 8, 8, "#7c5840"); break;
      case T.WALL_INT: rect(0, 0, 16, 16, "#ebe2cc"); rect(0, 12, 16, 4, "#8a6849"); rect(0, 12, 16, 1, "#694c33"); break;
      case T.RUG: rect(0, 0, 16, 16, "#b83a4b"); rect(2, 2, 12, 12, "#d95b6a"); rect(4, 4, 8, 8, "#f0c869"); break;
      case T.COUNTER: rect(0, 0, 16, 16, "#754829"); rect(0, 0, 16, 5, "#b88454"); rect(0, 5, 16, 1, "#4f2f18"); break;
      case T.KETTLE: rect(0, 0, 16, 16, "#754829"); rect(0, 0, 16, 5, "#b88454"); rect(4, 3, 8, 7, "#d9e2e8"); rect(5, 2, 6, 2, "#36414a"); rect(11, 5, 3, 4, "#36414a"); rect(2, 5, 2, 2, "#d9e2e8"); rect(af === 0 ? 5 : 7, 0, 2, 2, "#ffffff"); break;
      case T.SOFA: rect(0, 0, 16, 16, "#cfa16b"); rect(1, 2, 14, 12, "#396e62"); rect(2, 3, 12, 5, "#4c8f7f"); rect(2, 9, 12, 4, "#5ea897"); rect(1, 6, 2, 7, "#274f46"); rect(13, 6, 2, 7, "#274f46"); break;
      case T.TABLE: rect(0, 0, 16, 16, "#efe7d6"); rect(1, 2, 14, 10, "#9c6234"); rect(2, 3, 12, 7, "#c2824b"); rect(3, 12, 2, 3, "#5e3819"); rect(11, 12, 2, 3, "#5e3819"); break;
      case T.ESPRESSO: rect(0, 0, 16, 16, "#754829"); rect(0, 0, 16, 5, "#b88454"); rect(2, 1, 12, 10, "#47525c"); rect(3, 2, 10, 4, "#c9d4dc"); rect(5, 7, 2, 3, "#222"); rect(9, 7, 2, 3, "#222"); rect(11, 2, 2, 2, af === 0 ? "#4ce07a" : "#ff6b6b"); break;
      case T.LAPTOP: rect(0, 0, 16, 16, "#754829"); rect(0, 0, 16, 6, "#b88454"); rect(3, 2, 10, 7, "#2a323b"); rect(4, 3, 8, 5, af === 0 ? "#5cd6c4" : "#7ee8d8"); rect(2, 9, 12, 3, "#96a2ad"); break;
      case T.BOOKSHELF: rect(0, 0, 16, 16, "#694122"); rect(2, 2, 3, 5, "#d94e4e"); rect(5, 2, 3, 5, "#4e89d9"); rect(8, 2, 3, 5, "#4ec46a"); rect(11, 2, 3, 5, "#e6b84c"); rect(2, 9, 4, 5, "#8f5ec4"); rect(7, 9, 3, 5, "#d97a4e"); rect(11, 9, 3, 5, "#4ec4c4"); break;
      case T.PLANT: rect(0, 0, 16, 16, "#cfa16b"); rect(5, 10, 6, 5, "#b55d38"); rect(4, 3, 8, 7, "#2d8a3e"); rect(6, 1, 4, 4, "#52bd59"); break;
      case T.EXIT_MAT: rect(0, 0, 16, 16, "#cfa16b"); rect(1, 3, 14, 10, "#d46a3e"); rect(2, 4, 12, 8, "#f09c5a"); rect(6, 7, 4, 2, "#fff5d6"); break;
      case T.ERMITA:
        rect(0, 0, 16, 16, "#78c850");
        // Campanar d'espadanya & stone chapel of Ermita de l'Erola
        rect(6, 0, 4, 4, "#c9bfa8"); rect(7, 1, 2, 2, "#5c4d3c"); rect(7, 1, 2, 1, "#f4c430");
        rect(2, 4, 12, 3, "#a84432"); rect(3, 3, 10, 2, "#c95b45");
        rect(2, 7, 12, 8, "#dfd6c3"); rect(2, 7, 12, 1, "#b0a590");
        rect(6, 10, 4, 5, "#6b4423"); rect(7, 9, 2, 1, "#6b4423");
        rect(3, 9, 2, 2, "#75c9f0"); rect(11, 9, 2, 2, "#75c9f0");
        break;
      default: rect(0, 0, 16, 16, "#78c850");
    }
    tileCache.set(key, c); return c;
  }

  const CHAR_PALETTES = {
    player:       { hair: "#3d2616", skin: "#f4c29f", shirt: "#2c7be5", pants: "#2a3545", hat: null, hairStyle: "short", beard: true },
    gemma:        { hair: "#6e381c", skin: "#f5c5a3", shirt: "#d6456b", pants: "#333d4a", hat: null, hairStyle: "long", accessory: "coffee" },
    vera:         { hair: "#7a4424", skin: "#f5c8a8", shirt: "#e86fa0", pants: "#3d5a80", hat: null, hairStyle: "pigtails", accessory: "star" },
    guillem:      { hair: "#4a2c17", skin: "#f5c8a8", shirt: "#e0483e", pants: "#2c4a70", hat: "#e0483e", hairStyle: "cap", accessory: "lego" },
    miquel_jr:    { hair: "#3a2515", skin: "#f2c19d", shirt: "#2b9348", pants: "#222933", hat: null, hairStyle: "messy", accessory: "headphones" },
    jon:          { hair: "#3d2616", skin: "#f4c5a2", shirt: "#f4a261", pants: "#264653", hat: null, hairStyle: "messy" },
    gloria:       { hair: "#8a5a3c", skin: "#f5c7a8", shirt: "#8d5eb5", pants: "#333d4a", hat: null, hairStyle: "long", accessory: "glasses" },
    adam:         { hair: "#4a3321", skin: "#f0be9c", shirt: "#2a9d8f", pants: "#2c3645", hat: null, hairStyle: "short", beard: true },
    nene:         { hair: "#c7bdb2", skin: "#f5c8a8", shirt: "#c95b78", pants: "#333d4a", hat: null, hairStyle: "long", accessory: "glasses" },
    pare_miquel:  { hair: "#b8b4ae", skin: "#f0be9c", shirt: "#2d6a4f", pants: "#2c3645", hat: null, hairStyle: "short", beard: true },
    nuria:        { hair: "#5c3317", skin: "#f5c7a8", shirt: "#e07a5f", pants: "#2f3e46", hat: null, hairStyle: "long" },
    adria:        { hair: "#362417", skin: "#f2c19d", shirt: "#1d3557", pants: "#222933", hat: null, hairStyle: "short", beard: true, accessory: "glasses" },
    aleu:         { hair: "#5a3820", skin: "#f5c8a8", shirt: "#4ea8de", pants: "#264653", hat: null, hairStyle: "messy" },
    quim:         { hair: "#6b4226", skin: "#f6ccb0", shirt: "#ffb703", pants: "#3d5a80", hat: null, hairStyle: "short" },
    erola:        { hair: "#5c3317", skin: "#f5c7a8", shirt: "#52b788", pants: "#2f3e46", hat: null, hairStyle: "long" },
    magi:         { hair: "#7a4c2a", skin: "#f6ccb0", shirt: "#8ecae6", pants: "#3d5a80", hat: null, hairStyle: "short" },
    guifre:       { hair: "#f4d35e", skin: "#fff2d6", shirt: "#f7c948", pants: "#e8b44c", hat: null, hairStyle: "short", accessory: "star_angel" },
    avia_magda:   { hair: "#e0dcd5", skin: "#f5c8a8", shirt: "#9d6eb5", pants: "#3b4252", hat: null, hairStyle: "long", accessory: "glasses" },
    avi_miquel:   { hair: "#d4d0c8", skin: "#f0be9c", shirt: "#4a6fa5", pants: "#2b303a", hat: null, hairStyle: "short", accessory: "glasses" },
    avia_roser:   { hair: "#e5e0d8", skin: "#f5c8a8", shirt: "#d67b8f", pants: "#3b4252", hat: null, hairStyle: "long", accessory: "glasses" },
    avi_manel:    { hair: "#cfc9c0", skin: "#f0be9c", shirt: "#52796f", pants: "#2b303a", hat: null, hairStyle: "short" },
    eli:          { hair: "#734222", skin: "#f5c7a8", shirt: "#3d85c6", pants: "#2c3645", hat: null, hairStyle: "long" },
    david:        { hair: "#523a28", skin: "#f2c19d", shirt: "#457b9d", pants: "#2a3545", hat: null, hairStyle: "short", beard: true, accessory: "warm_halo" },
    max:          { hair: "#3d2616", skin: "#f2c19d", shirt: "#2b9348", pants: "#222933", hat: null, hairStyle: "messy" },
    marteta:      { hair: "#8c5228", skin: "#f5c8a8", shirt: "#f28482", pants: "#333d4a", hat: null, hairStyle: "long" },
    georgina:     { hair: "#6e381c", skin: "#f5c7a8", shirt: "#9b5de5", pants: "#333d4a", hat: null, hairStyle: "long" },
    tieta_magda:  { hair: "#8a522c", skin: "#f5c7a8", shirt: "#e09f3e", pants: "#333d4a", hat: null, hairStyle: "long" },
    rafa:         { hair: "#4a3321", skin: "#f0be9c", shirt: "#354f52", pants: "#2c3645", hat: null, hairStyle: "short", beard: true },
    jordi:        { hair: "#3d2616", skin: "#f2c19d", shirt: "#e76f51", pants: "#264653", hat: null, hairStyle: "short" },
    ester:        { hair: "#6b3e26", skin: "#f5c8a8", shirt: "#2a9d8f", pants: "#333d4a", hat: null, hairStyle: "long" },
    terry:        { hair: "#d8d2c8", skin: "#f5c8a8", shirt: "#e5989b", pants: "#3b4252", hat: null, hairStyle: "long", accessory: "glasses" },
    pablo:        { hair: "#b5b0a8", skin: "#f0be9c", shirt: "#3d5a80", pants: "#2b303a", hat: null, hairStyle: "short", accessory: "glasses" },
    carmen:       { hair: "#5e3c28", skin: "#f0be9c", shirt: "#6c5b7b", pants: "#2c3645", hat: null, hairStyle: "long" },
    manolo:       { hair: "#2b2118", skin: "#eab691", shirt: "#2b2d42", pants: "#1f242b", hat: null, hairStyle: "messy", beard: true },
    isa:          { hair: "#7a4b2a", skin: "#f5c7a8", shirt: "#43aa8b", pants: "#333d4a", hat: null, hairStyle: "long" },
    coro:         { hair: "#5a4636", skin: "#f0be9c", shirt: "#577590", pants: "#2c3645", hat: null, hairStyle: "short" },
    roser_cosina: { hair: "#6e381c", skin: "#f5c7a8", shirt: "#f4a261", pants: "#333d4a", hat: null, hairStyle: "long" },
    julia:        { hair: "#5c3317", skin: "#f5c7a8", shirt: "#bc6c25", pants: "#333d4a", hat: null, hairStyle: "long" },
    gerald:       { hair: "#2b2118", skin: "#f0be9c", shirt: "#222b36", pants: "#574a3e", hat: null, hairStyle: "slick", accessory: "glasses" },
    warden_victor:{ hair: "#2b2b2b", skin: "#f2c19d", shirt: "#d4e62e", pants: "#1f2933", hat: "#1f2933", hairStyle: "warden", accessory: "clipboard" },
    barista:      { hair: "#4a2511", skin: "#e0a57c", shirt: "#2f6e53", pants: "#2b2d30", hat: "#2f6e53", hairStyle: "long", accessory: "coffee" },
    walker:       { hair: "#6b4c35", skin: "#f2c3a0", shirt: "#568a46", pants: "#3b424d", hat: null, hairStyle: "short" }
  };

  function hashPalette(s) {
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    const hairs = ["#2b1d12", "#6b3e26", "#c9973b", "#8a2e22", "#dcdcdc", "#1f242b"];
    const shirts = ["#d94e4e", "#3b82d6", "#3da35d", "#e08e26", "#8d5eb5", "#2a9d8f"];
    const skins = ["#f5c8a8", "#e8b48c", "#c98b5b", "#8d5836"];
    const styles = ["short", "long", "messy", "pigtails"];
    return { hair: hairs[Math.abs(h) % hairs.length], skin: skins[Math.abs(h >> 3) % skins.length], shirt: shirts[Math.abs(h >> 6) % shirts.length], pants: "#2c3645", hat: null, hairStyle: styles[Math.abs(h >> 9) % styles.length] };
  }

  function drawOverworldSprite(ctx, spriteKey, x, y, dir = "down", step = 0, scale = 2, vehicle = "foot") {
    if (spriteKey === "trophy") {
      drawPixelArt(ctx, ["....YYYYYYYY....","...YWWWWWWWWY...","..YYWYYYYYYWYY..","..YYWYYYYYYWYY..","...YYYYYYYYYY...",".....YYYYYY.....","......YYYY......","......YYYY......","....YYYYYYYY....","...YBBBBBBBBY...","...BBBBBBBBBB..."], { Y: "#f4c430", W: "#fff8c4", B: "#8c5220" }, x, y + 4, scale);
      return;
    }
    if (spriteKey === "guifre") {
      drawPixelArt(ctx, [".......YY.......","......YWWY......",".....YYWWYY.....","..YYYYWWWWYYYY..","...YWWWWWWWWY...","....YYWWWWYY....",".....YWWWWY.....","....YYWYYWYY....","...YY..YY..YY...","................"], { Y: "#f4c430", W: "#fffbe0" }, x, y + 4, scale);
      return;
    }
    if (["lynn", "plank", "darwin"].includes(spriteKey)) {
      const dogPal = spriteKey === "lynn"
        ? { F: "#d49452", D: "#8f5928", W: "#fff3df", C: "#d94e4e", K: "#1c2026" }
        : spriteKey === "plank"
        ? { F: "#e6c687", D: "#b08c4f", W: "#fff9eb", C: "#f4c430", K: "#1c2026" }
        : { F: "#7d5538", D: "#4a301d", W: "#f2dec4", C: "#4ea8de", K: "#1c2026" };
      drawPixelArt(ctx, [
        "................",
        "................",
        "....DD....DD....",
        "...DFFD..DFFD...",
        "...DFFFFFFFFD...",
        "...DFKFFFFKFD...",
        "...DFFFKKFFFD...",
        "....DWWKKWWD....",
        ".....CCCCCC.....",
        "...FFFFFFFFFF.F.",
        "..FFFFFFFFFFFF..",
        "..FFFFWWWWFFF...",
        "...FF......FF...",
        "...DD......DD...",
        "................"
      ], dogPal, x, y + 2, scale);
      return;
    }
    const mode = vehicle === true ? "bike" : (vehicle || "foot"), pal = CHAR_PALETTES[spriteKey] || hashPalette(spriteKey || "npc");
    const legL = step === 1 ? 1 : 0, legR = step === 2 ? 1 : 0;
    const px = (gx, gy, gw, gh, col) => { ctx.fillStyle = col; ctx.fillRect(x + gx * scale, y + gy * scale, gw * scale, gh * scale); };
    px(3, 14, 10, 2, "rgba(0,0,0,0.28)");
    if (mode === "bike") { px(1, 11, 4, 4, "#1c2026"); px(2, 12, 2, 2, "#cdd5df"); px(11, 11, 4, 4, "#1c2026"); px(12, 12, 2, 2, "#cdd5df"); px(3, 10, 10, 2, "#e63946"); }
    else if (mode === "moto") {
      px(0, 11, 5, 4, "#14171c"); px(1, 12, 3, 2, "#8a99a8"); px(11, 11, 5, 4, "#14171c"); px(12, 12, 3, 2, "#8a99a8");
      px(2, 9, 12, 3, "#242c37"); px(4, 8, 8, 2, "#3a86ff");
      if (dir === "right") px(14, 9, 2, 2, "#ffe66d"); else if (dir === "left") px(0, 9, 2, 2, "#ffe66d"); else if (dir === "down") px(6, 11, 4, 2, "#ffe66d"); else px(6, 12, 4, 1, "#e63946");
    }
    const oy = mode !== "foot" ? -2 : 0;
    px(4, 12 + oy - legL, 3, 3, pal.pants); px(9, 12 + oy - legR, 3, 3, pal.pants);
    px(4, 14 + oy - legL, 3, 1, "#1a1a1a"); px(9, 14 + oy - legR, 3, 1, "#1a1a1a");
    px(3, 7 + oy, 10, 5, pal.shirt); px(2, 8 + oy + legR, 2, 4, pal.shirt); px(12, 8 + oy + legL, 2, 4, pal.shirt);
    px(2, 11 + oy + legR, 2, 1, pal.skin); px(12, 11 + oy + legL, 2, 1, pal.skin); px(4, 2 + oy, 8, 6, pal.skin);
    if (mode === "moto") { px(3, 0 + oy, 10, 5, "#1f2933"); px(4, 1 + oy, 8, 2, "#3a86ff"); if (dir !== "up") px(5, 4 + oy, 6, 2, "#7bdff2"); }
    else {
      if (pal.hat) { px(3, 1 + oy, 10, 3, pal.hat); px(4, 0 + oy, 8, 2, pal.hat); }
      else { px(4, 1 + oy, 8, 3, pal.hair); px(3, 2 + oy, 2, 3, pal.hair); px(11, 2 + oy, 2, 3, pal.hair); }
      if (dir === "down") { px(5, 5 + oy, 1, 2, "#1c1f24"); px(10, 5 + oy, 1, 2, "#1c1f24"); }
      else if (dir === "up") px(4, 2 + oy, 8, 5, pal.hat || pal.hair);
      else if (dir === "left") { px(5, 5 + oy, 1, 2, "#1c1f24"); px(10, 2 + oy, 2, 5, pal.hair); }
      else if (dir === "right") { px(10, 5 + oy, 1, 2, "#1c1f24"); px(4, 2 + oy, 2, 5, pal.hair); }
    }
    if (spriteKey === "warden_victor") { px(3, 9, 10, 1, "#f2f7fa"); px(4, 1, 8, 1, "#f4d35e"); }
  }

  const WILD_ART = {
    seagull: { pal: { W: "#f5f7fa", G: "#9aa5b1", K: "#1a1d21", Y: "#f4b41a", R: "#d94141", C: "#ffe07d" }, grid: ["................","......WWWW......",".....WWWWWW.....","....WWKWWWWW....","....WWWWWYYYY...",".....WWWWYYCC...","...GGWWWWWW.....","..GGGGWWWWWW....",".GGGGWWWWWWWW...","..GGWWWWWWWWW...","....WWWWWWWW....",".....GGGGGG.....","......Y..Y......","......Y..Y......",".....YY..YY.....","................"] },
    delivery_van: { pal: { W: "#f0f2f5", G: "#aeb8c4", B: "#3a7bd5", K: "#1c2026", A: "#ff9f1c", R: "#e63946" }, grid: ["................","................","..WWWWWWWWWW....",".WWWWWWWWWWWW...",".WWBBBBBBBBWW...",".WWBBBBBBBBWW...",".WWWWWWWWWWWW...",".WWGGGGGGGGWW...",".AAWWWWWWWWAA...",".WWWWWWWWWWWW...",".RRRRWWWWWRRR...",".KKKKKKKKKKKK...","..KKK....KKK....","..KGK....KGK....","..KKK....KKK....","................"] },
    rogue_fox: { pal: { O: "#e06422", D: "#a63c12", W: "#fff7eb", K: "#1a1a1a" }, grid: ["................","..OO......OO....","..OKOO..OOKO....","..OOOOOOOOOO....","...OOKOOOKOO....","...OWOOOOOWO....","....WWKKWW......",".....OOOO...OO..","...OOOOOOOOOOW..","..OOOWWWWOOOOW..","..OOOWWWWOOOO...","...OOOOOOOOO....","...DD....DD.....","...KK....KK.....","................","................"] },
    self_checkout: { pal: { G: "#cdd5df", D: "#6c7a89", K: "#1a1f24", R: "#ff3b3b", B: "#38bdf8", W: "#ffffff" }, grid: ["......RRRR......","......RRRR......",".......DD.......","...GGGGGGGGGG...","..GGKKKKKKKKGG..","..GKBBBBBBBBKG..","..GKBWBBBBWBKG..","..GKBBBBBBBBKG..","..GKBBRRRRBBKG..","..GGKKKKKKKKGG..","..GGDDDDDDDDGG..","..GGDDWWWWDDGG..","..GGGGGGGGGGGG..","..DDDDDDDDDDDD..","...DD......DD...","................"] }
  };

  function drawHdHumanPortrait(ctx, key, typeColor, x, y, size) {
    const pal = CHAR_PALETTES[key] || hashPalette(key || "person");
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip();
    const grad = ctx.createLinearGradient(x, y, x, y + size);
    grad.addColorStop(0, "#fdfdf8"); grad.addColorStop(1, typeColor ? typeColor + "33" : "#d8ece7");
    ctx.fillStyle = grad; ctx.fillRect(x, y, size, size);
    const u = size / 64;
    ctx.fillStyle = pal.shirt; ctx.beginPath(); ctx.roundRect(x + 12 * u, y + 40 * u, 40 * u, 28 * u, 10 * u); ctx.fill();
    ctx.strokeStyle = "#1c242b"; ctx.lineWidth = Math.max(1.2, 1.4 * u); ctx.stroke();

    if (key === "warden_victor") { ctx.fillStyle = "#f4f9fc"; ctx.fillRect(x + 13 * u, y + 49 * u, 38 * u, 5 * u); }
    else if (key === "gemma") { ctx.fillStyle = "#fff8f0"; ctx.beginPath(); ctx.moveTo(x + 25 * u, y + 40 * u); ctx.lineTo(x + 32 * u, y + 51 * u); ctx.lineTo(x + 39 * u, y + 40 * u); ctx.fill(); }
    else if (key === "miquel_jr") { ctx.fillStyle = "#1d6632"; ctx.fillRect(x + 23 * u, y + 42 * u, 18 * u, 20 * u); }
    else if (key === "vera") { ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.arc(x + 32 * u, y + 51 * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
    else if (key === "guillem") { ctx.fillStyle = "#ffd166"; ctx.fillRect(x + 24 * u, y + 49 * u, 16 * u, 5 * u); }

    ctx.fillStyle = pal.hair;
    if (pal.hairStyle === "long") { ctx.beginPath(); ctx.roundRect(x + 15 * u, y + 14 * u, 34 * u, 32 * u, 12 * u); ctx.fill(); }
    else if (pal.hairStyle === "pigtails") {
      ctx.beginPath(); ctx.arc(x + 14 * u, y + 27 * u, 7 * u, 0, Math.PI * 2); ctx.arc(x + 50 * u, y + 27 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe066"; ctx.fillRect(x + 16 * u, y + 21 * u, 3 * u, 4 * u); ctx.fillRect(x + 45 * u, y + 21 * u, 3 * u, 4 * u);
    }

    ctx.fillStyle = pal.skin; ctx.fillRect(x + 27 * u, y + 36 * u, 10 * u, 8 * u);
    ctx.beginPath(); ctx.arc(x + 32 * u, y + 26 * u, 14.5 * u, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1c242b"; ctx.lineWidth = Math.max(1.2, 1.3 * u); ctx.stroke();

    if (["guillem", "vera", "aleu", "quim", "magi", "guifre"].includes(key)) {
      ctx.fillStyle = "rgba(232, 111, 130, 0.35)";
      ctx.beginPath(); ctx.arc(x + 22.5 * u, y + 29 * u, 3 * u, 0, Math.PI * 2); ctx.arc(x + 41.5 * u, y + 29 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = pal.hair;
    if (pal.hairStyle === "cap") {
      ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.arc(x + 32 * u, y + 20 * u, 15 * u, Math.PI, 0); ctx.fill();
      ctx.fillRect(x + 17 * u, y + 17 * u, 34 * u, 4 * u); ctx.strokeStyle = "#1c242b"; ctx.strokeRect(x + 17 * u, y + 17 * u, 34 * u, 4 * u);
    } else if (pal.hairStyle === "warden") {
      ctx.fillStyle = "#1f2933"; ctx.fillRect(x + 16 * u, y + 10 * u, 32 * u, 9 * u);
      ctx.fillStyle = "#f4d35e"; ctx.fillRect(x + 18 * u, y + 16 * u, 28 * u, 2.5 * u);
    } else {
      ctx.beginPath(); ctx.arc(x + 32 * u, y + 21 * u, 15 * u, Math.PI * 1.05, Math.PI * -0.05); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 18 * u, y + 21 * u);
      ctx.quadraticCurveTo(x + 28 * u, y + 15 * u, x + 36 * u, y + 21 * u);
      ctx.quadraticCurveTo(x + 42 * u, y + 17 * u, x + 46 * u, y + 22 * u);
      ctx.lineTo(x + 46 * u, y + 14 * u); ctx.lineTo(x + 18 * u, y + 14 * u); ctx.fill();
    }

    if (pal.accessory === "headphones") {
      ctx.strokeStyle = "#222933"; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(x + 32 * u, y + 23 * u, 16.5 * u, Math.PI * 1.08, Math.PI * -0.08); ctx.stroke();
      ctx.fillStyle = "#4cc9f0"; ctx.fillRect(x + 13 * u, y + 22 * u, 4.5 * u, 9 * u); ctx.fillRect(x + 46.5 * u, y + 22 * u, 4.5 * u, 9 * u);
    }

    ctx.fillStyle = "#1c242b"; ctx.beginPath(); ctx.ellipse(x + 26.5 * u, y + 26 * u, 2.2 * u, 2.8 * u, 0, 0, Math.PI * 2); ctx.ellipse(x + 37.5 * u, y + 26 * u, 2.2 * u, 2.8 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 25.5 * u, y + 24.3 * u, 1.3 * u, 1.3 * u); ctx.fillRect(x + 36.5 * u, y + 24.3 * u, 1.3 * u, 1.3 * u);

    if (pal.accessory === "glasses") {
      ctx.strokeStyle = "#1c242b"; ctx.lineWidth = 1.5 * u;
      ctx.strokeRect(x + 21.5 * u, y + 23 * u, 9 * u, 6 * u); ctx.strokeRect(x + 33.5 * u, y + 23 * u, 9 * u, 6 * u);
      ctx.beginPath(); ctx.moveTo(x + 30.5 * u, y + 26 * u); ctx.lineTo(x + 33.5 * u, y + 26 * u); ctx.stroke();
    }
    if (pal.beard) { ctx.fillStyle = "rgba(61, 38, 22, 0.25)"; ctx.beginPath(); ctx.arc(x + 32 * u, y + 31 * u, 11 * u, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill(); }

    ctx.strokeStyle = "#1c242b"; ctx.lineWidth = Math.max(1.2, 1.4 * u); ctx.beginPath();
    if (key === "warden_victor" || key === "gerald") { ctx.moveTo(x + 27 * u, y + 34 * u); ctx.lineTo(x + 37 * u, y + 33 * u); }
    else if (["guillem", "vera", "aleu", "quim", "magi", "guifre"].includes(key)) { ctx.arc(x + 32 * u, y + 31.5 * u, 4.5 * u, 0.1 * Math.PI, 0.9 * Math.PI); }
    else { ctx.arc(x + 32 * u, y + 31 * u, 4 * u, 0.15 * Math.PI, 0.85 * Math.PI); }
    ctx.stroke();

    if (pal.accessory === "star_angel" || pal.accessory === "warm_halo") {
      ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 2.2 * u; ctx.beginPath(); ctx.ellipse(x + 32 * u, y + 7.5 * u, 11 * u, 3 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ffe66d"; ctx.beginPath(); ctx.arc(x + 11 * u, y + 12 * u, 2.2 * u, 0, Math.PI * 2); ctx.arc(x + 53 * u, y + 14 * u, 2.5 * u, 0, Math.PI * 2); ctx.fill();
    }
    if (pal.accessory === "coffee") {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 45 * u, y + 46 * u, 11 * u, 13 * u);
      ctx.fillStyle = "#b87a4b"; ctx.fillRect(x + 45 * u, y + 50 * u, 11 * u, 5 * u);
      ctx.strokeStyle = "#1c242b"; ctx.strokeRect(x + 45 * u, y + 46 * u, 11 * u, 13 * u);
    }
    if (key === "player") {
      ctx.fillStyle = "#f4a261"; ctx.fillRect(x + 36 * u, y + 33 * u, 3 * u, 1.8 * u);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 39 * u, y + 33 * u, 7 * u, 1.8 * u);
      ctx.fillStyle = "#e63946"; ctx.fillRect(x + 46 * u, y + 33 * u, 1.5 * u, 1.8 * u);
      ctx.fillStyle = "rgba(220, 230, 238, 0.78)"; ctx.beginPath(); ctx.arc(x + 48 * u, y + 29 * u, 2.2 * u, 0, Math.PI * 2); ctx.arc(x + 51 * u, y + 24 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawCardFrame(ctx, x, y, size, accentColor) {
    ctx.save(); ctx.fillStyle = "#1c242b"; ctx.fillRect(x - 3, y - 3, size + 6, size + 6);
    ctx.fillStyle = accentColor || "#2a9d8f"; ctx.fillRect(x - 1.5, y - 1.5, size + 3, size + 3); ctx.restore();
  }

  function drawHdDogPortrait(ctx, key, typeColor, x, y, size) {
    const pal = key === "lynn"
      ? { fur: "#d49452", ear: "#8f5928", muzzle: "#fff3df", collar: "#d94e4e", halo: false }
      : key === "plank"
      ? { fur: "#e6c687", ear: "#b08c4f", muzzle: "#fff9eb", collar: "#f4c430", halo: true }
      : { fur: "#7d5538", ear: "#4a301d", muzzle: "#f2dec4", collar: "#4ea8de", halo: true };
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip();
    const grad = ctx.createLinearGradient(x, y, x, y + size);
    grad.addColorStop(0, "#fdfdf8"); grad.addColorStop(1, typeColor ? typeColor + "33" : "#d8ece7");
    ctx.fillStyle = grad; ctx.fillRect(x, y, size, size);
    const u = size / 64;
    // Body & collar
    ctx.fillStyle = pal.fur; ctx.beginPath(); ctx.roundRect(x + 15 * u, y + 41 * u, 34 * u, 26 * u, 10 * u); ctx.fill();
    ctx.strokeStyle = "#1c242b"; ctx.lineWidth = Math.max(1.2, 1.3 * u); ctx.stroke();
    ctx.fillStyle = pal.collar; ctx.fillRect(x + 21 * u, y + 39 * u, 22 * u, 5 * u);
    ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.arc(x + 32 * u, y + 45 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
    // Floppy ears
    ctx.fillStyle = pal.ear;
    ctx.beginPath(); ctx.ellipse(x + 16 * u, y + 28 * u, 6 * u, 11 * u, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 48 * u, y + 28 * u, 6 * u, 11 * u, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Head
    ctx.fillStyle = pal.fur; ctx.beginPath(); ctx.arc(x + 32 * u, y + 26 * u, 14.5 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Muzzle
    ctx.fillStyle = pal.muzzle; ctx.beginPath(); ctx.ellipse(x + 32 * u, y + 32 * u, 9 * u, 6.5 * u, 0, 0, Math.PI * 2); ctx.fill();
    // Eyes
    ctx.fillStyle = "#1c242b"; ctx.beginPath(); ctx.arc(x + 26 * u, y + 24 * u, 2.5 * u, 0, Math.PI * 2); ctx.arc(x + 38 * u, y + 24 * u, 2.5 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 25 * u, y + 22.5 * u, 1.4 * u, 1.4 * u); ctx.fillRect(x + 37 * u, y + 22.5 * u, 1.4 * u, 1.4 * u);
    // Nose & happy mouth/tongue
    ctx.fillStyle = "#1c242b"; ctx.beginPath(); ctx.ellipse(x + 32 * u, y + 29.5 * u, 3.4 * u, 2.3 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1c242b"; ctx.lineWidth = Math.max(1.1, 1.2 * u);
    ctx.beginPath(); ctx.moveTo(x + 32 * u, y + 31.8 * u); ctx.lineTo(x + 32 * u, y + 34.5 * u); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 29 * u, y + 34 * u, 3 * u, 0, Math.PI * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 35 * u, y + 34 * u, 3 * u, Math.PI * 0.15, Math.PI); ctx.stroke();
    ctx.fillStyle = "#f28482"; ctx.beginPath(); ctx.ellipse(x + 32 * u, y + 36.8 * u, 2.3 * u, 2.8 * u, 0, 0, Math.PI * 2); ctx.fill();
    if (pal.halo) {
      ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 2.2 * u; ctx.beginPath(); ctx.ellipse(x + 32 * u, y + 7.5 * u, 11 * u, 3 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ffe66d"; ctx.beginPath(); ctx.arc(x + 11 * u, y + 12 * u, 2.2 * u, 0, Math.PI * 2); ctx.arc(x + 53 * u, y + 14 * u, 2.5 * u, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBattleSprite(ctx, unit, x, y, size = 68) {
    const fd = window.FAMILY_DATA, accent = unit && unit.type && fd.typeColors[unit.type] ? fd.typeColors[unit.type] : "#2a9d8f";
    if (unit && unit.spritePath) {
      if (!customImages.has(unit.spritePath)) registerPhotoSource(unit.spritePath);
      const entry = customImages.get(unit.spritePath);
      if (entry && entry.loaded) {
        drawCardFrame(ctx, x, y, size, accent); ctx.save();
        if (photoMode === "gba") { ctx.imageSmoothingEnabled = false; ctx.drawImage(entry.gba, x, y, size, size); }
        else { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(entry.hd, x, y, size, size); }
        ctx.restore(); return;
      }
    }
    const wildArt = unit && WILD_ART[unit.spriteKey];
    if (wildArt) { ctx.save(); ctx.imageSmoothingEnabled = false; drawPixelArt(ctx, wildArt.grid, wildArt.pal, x, y, size / 16); ctx.restore(); return; }
    const key = (unit && (unit.spriteKey || unit.id || unit.name)) || "npc";
    drawCardFrame(ctx, x, y, size, accent);
    if (["lynn", "plank", "darwin"].includes(key)) { drawHdDogPortrait(ctx, key, accent, x, y, size); return; }
    drawHdHumanPortrait(ctx, key, accent, x, y, size);
  }

  function drawMikeball(ctx, cx, cy, r = 13, tilt = 0, locked = false) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.fillStyle = locked ? "#2a9d8f" : "#d93b3b"; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.fillStyle = "#f8f9fa"; ctx.fill();
    ctx.strokeStyle = "#1c242b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#1c242b"; ctx.fillRect(-r, -1.8, r * 2, 3.6);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fillStyle = "#1c242b"; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.21, 0, Math.PI * 2); ctx.fillStyle = locked ? "#ffe066" : "#ffffff"; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.max(7, Math.round(r * 0.65))}px monospace`; ctx.textAlign = "center"; ctx.fillText("M", 0, -r * 0.28);
    ctx.restore();
  }

  return { preloadCustomSprites, registerPhotoSource, setPhotoMode, getPhotoMode, getTileCanvas, drawOverworldSprite, drawBattleSprite, drawMikeball };
})();
