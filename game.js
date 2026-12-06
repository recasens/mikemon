(function () {
  "use strict";
  const FD = window.FAMILY_DATA, MD = window.MAP_DATA, SE = window.SpriteEngine, AE = window.AudioEngine;
  const LOGICAL_W = 320, LOGICAL_H = 288, TILE_PX = 32, MAX_PARTY = 6;
  const canvas = document.getElementById("game-canvas"), ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const locationPill = document.getElementById("location-pill"), saveIndicator = document.getElementById("save-indicator"), muteBtn = document.getElementById("mute-btn");
  const STATUS_INFO = { CONF: { label: "CONF", name: "Confós", color: "#d9822b" }, CAFF: { label: "CAFE", name: "Cafeïnat", color: "#2a9d8f" }, GUILT: { label: "CULP", name: "Remordiment", color: "#7b52ab" } };

  let state = null, mode = "title", titleCursor = 0, hasSaveFile = false, hitboxes = [];
  let globalTime = 0, animFrame = 0, fadeAlpha = 0, fadeCallback = null, fadeDir = 0, zoneBanner = { text: "", timer: 0 }, saveToastTimer = 0;
  const heldDirs = [];
  let walkCooldown = 0, moveAnim = { active: false, fromX: 0, fromY: 0, toX: 0, toY: 0, progress: 0, stepToggle: 0 };
  let dialogue = { queue: [], index: 0, charCount: 0, onComplete: null, returnMode: "overworld" };
  let pauseState = { tab: "menu", cursor: 0, scroll: 0, selectedPartyIdx: -1, dexIndex: 0 };
  let boxState = { side: "party", cursor: 0, scroll: 0 };
  let battle = null, confetti = [], lastZoneLabel = "";

  function calcStats(base, level) {
    const scale = 1 + (level - 1) * 0.14;
    return { maxHp: Math.round(base.hp * scale), atk: Math.round(base.atk * scale), def: Math.round(base.def * scale), spd: Math.round(base.spd * scale) };
  }
  function xpForNextLevel(level) { return 25 + level * 15; }
  function createFamilyMember(tpl) {
    const lv = tpl.startLevel || 5, stats = calcStats(tpl.baseStats, lv);
    return { id: tpl.id, name: tpl.name, title: tpl.title || "", type: tpl.type, spriteKey: tpl.spriteKey || tpl.id, spritePath: tpl.spritePath || "", level: lv, xp: 0, nextXp: xpForNextLevel(lv), maxHp: stats.maxHp, hp: stats.maxHp, atk: stats.atk, def: stats.def, spd: stats.spd, status: null, statusTurns: 0, moves: tpl.moves.map((m) => ({ ...m })) };
  }
  function createEnemyUnit(tpl, lvOverride = null) {
    const lv = lvOverride != null ? lvOverride : (tpl.level || (tpl.minLevel + Math.floor(Math.random() * (tpl.maxLevel - tpl.minLevel + 1)))), stats = calcStats(tpl.baseStats, lv);
    return { id: tpl.id, name: tpl.name, type: tpl.type, spriteKey: tpl.spriteKey || tpl.id, spritePath: tpl.spritePath || "", level: lv, xpYield: tpl.xpYield || 28, maxHp: stats.maxHp, hp: stats.maxHp, atk: stats.atk, def: stats.def, spd: stats.spd, status: null, statusTurns: 0, moves: tpl.moves.map((m) => ({ ...m })) };
  }

  function createNewGameState() {
    const starters = FD.familyRoster.filter((f) => f.starter), starterList = starters.length ? starters : [FD.familyRoster[0]];
    const party = starterList.slice(0, MAX_PARTY).map(createFamilyMember);
    return {
      mapId: "house", x: 5, y: 6, dir: "down", party, familyBox: [], recruitedIds: party.map((m) => m.id),
      bag: { mikeball: 20, botifarra: 2, galetes: 3, cafe_llet: 2 }, collectedPickups: [], vehicle: "foot",
      flags: { introShown: false, gerardDefeated: false, hasFlatWhite: false, victorDefeated: false, celebrated: false },
      stats: { battlesWon: 0, steps: 0 }, encounterCooldown: 0
    };
  }

  function saveGame(showToast = true) {
    if (!state) return;
    try {
      localStorage.setItem(FD.config.saveKey, JSON.stringify({ version: 1, savedAt: Date.now(), muted: AE.isMuted(), state }));
      hasSaveFile = true;
      if (showToast) { saveToastTimer = 1.6; if (saveIndicator) saveIndicator.classList.add("visible"); }
    } catch (e) {}
  }
  function loadGame() {
    try {
      const raw = localStorage.getItem(FD.config.saveKey); if (!raw) return false;
      const parsed = JSON.parse(raw); if (!parsed || !parsed.state || !parsed.state.party || !parsed.state.party.length) return false;
      state = parsed.state; if (!state.familyBox) state.familyBox = []; if (!state.collectedPickups) state.collectedPickups = []; if (!state.stats) state.stats = { battlesWon: 0, steps: 0 };
      if (typeof parsed.muted === "boolean") { AE.setMuted(parsed.muted); updateMuteUI(); }
      return true;
    } catch (e) { return false; }
  }
  function checkSaveExists() { try { const raw = localStorage.getItem(FD.config.saveKey); return Boolean(raw && JSON.parse(raw).state); } catch (e) { return false; } }
  function deleteSave() { try { localStorage.removeItem(FD.config.saveKey); } catch (e) {} hasSaveFile = false; }

  function recruitFamilyMember(familyId) {
    if (state.recruitedIds.includes(familyId)) return false;
    const tpl = FD.familyRoster.find((f) => f.id === familyId); if (!tpl) return false;
    const member = createFamilyMember(tpl);
    state.recruitedIds.push(familyId);
    if (state.party.length < MAX_PARTY) { state.party.push(member); saveGame(true); return "party"; }
    state.familyBox.push(member); saveGame(true); return "box";
  }
  function healWholeParty() {
    [...state.party, ...state.familyBox].forEach((m) => { m.hp = m.maxHp; m.status = null; m.statusTurns = 0; });
    if ((state.bag.mikeball || 0) < 20) state.bag.mikeball = 20;
  }
  function isOutdoorMap(mapId) { return mapId === "overworld" || mapId === "viladrau"; }
  function getActiveZoneName() {
    if (!state) return FD.config.neighborhoodName;
    if (state.mapId === "overworld") return MD.getOverworldZone(state.x, state.y);
    if (state.mapId === "viladrau") return "Viladrau (Montseny)";
    if (state.mapId === "viladrau_house") return "Casa dels Pares (Viladrau)";
    if (state.mapId === "house") return FD.config.houseName;
    if (state.mapId === "cafe") return FD.config.cafeName;
    if (state.mapId === "lluisos") return "Lluïsos de Gràcia";
    return FD.config.neighborhoodName;
  }
  function updateLocationDisplay(showBanner = true) {
    const z = getActiveZoneName(); if (locationPill) locationPill.textContent = z;
    if (showBanner && z !== lastZoneLabel) { lastZoneLabel = z; zoneBanner = { text: z, timer: 2.3 }; }
  }
  function startDialogue(lines, onComplete = null, returnMode = "overworld", speaker = null) {
    dialogue = { queue: Array.isArray(lines) ? lines : [lines], index: 0, charCount: 0, onComplete, returnMode, speaker }; mode = "dialogue";
  }
  function advanceDialogue() {
    const cur = dialogue.queue[dialogue.index] || "";
    if (dialogue.charCount < cur.length) { dialogue.charCount = cur.length; AE.sfx.blip(); return; }
    AE.sfx.confirm(); dialogue.index++; dialogue.charCount = 0;
    if (dialogue.index >= dialogue.queue.length) { const cb = dialogue.onComplete; mode = dialogue.returnMode; dialogue.onComplete = null; if (cb) cb(); }
  }
  function startFadeTransition(onMidpoint) { fadeDir = 1; fadeAlpha = 0; fadeCallback = onMidpoint; }
  function getMap() { return MD.maps[state.mapId]; }
  function getActiveNpcs() {
    return (getMap().npcs || []).filter((npc) => {
      if (["recruit_talk", "recruit_spar", "recruit_item", "recruit_blessing"].includes(npc.type)) return !state.recruitedIds.includes(npc.familyId);
      if (npc.type === "mini_boss" && state.flags.gerardDefeated) return false;
      if (npc.type === "celebration" && !state.flags.victorDefeated) return false;
      return true;
    }).map((npc) => (npc.type === "final_boss" && state.flags.victorDefeated ? { ...npc, x: 36, y: 25, dir: "right" } : npc));
  }
  function getActivePickups() { return (getMap().pickups || []).filter((p) => !state.collectedPickups.includes(p.id)); }
  function isTileBlocked(x, y) {
    const map = getMap();
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return true;
    if (!MD.WALKABLE.has(map.tiles[y][x])) return true;
    if (state.mapId === "overworld" && !state.flags.victorDefeated && x === 39 && y === 24) return true;
    if (getActiveNpcs().some((n) => n.x === x && n.y === y)) return true;
    return false;
  }
  function dirDelta(d) { return d === "up" ? [0, -1] : d === "down" ? [0, 1] : d === "left" ? [-1, 0] : d === "right" ? [1, 0] : [0, 0]; }
  function tryMove(dir) {
    if (moveAnim.active || fadeDir !== 0) return;
    state.dir = dir;
    const [dx, dy] = dirDelta(dir), nx = state.x + dx, ny = state.y + dy;
    if (state.mapId === "overworld" && !state.flags.victorDefeated && nx === 39 && ny === 24) {
      const victorNpc = getActiveNpcs().find((n) => n.type === "final_boss"); if (victorNpc) { interactWithNpc(victorNpc); return; }
    }
    if (isTileBlocked(nx, ny)) { if (walkCooldown <= 0) { AE.sfx.bump(); walkCooldown = 0.25; } return; }
    moveAnim = { active: true, fromX: state.x, fromY: state.y, toX: nx, toY: ny, progress: 0, stepToggle: (moveAnim.stepToggle + 1) % 2 };
    AE.sfx.step();
  }
  function onFinishStep() {
    state.x = moveAnim.toX; state.y = moveAnim.toY; state.stats.steps = (state.stats.steps || 0) + 1;
    moveAnim.active = false; updateLocationDisplay(true);
    const map = getMap();
    const pickup = getActivePickups().find((p) => p.x === state.x && p.y === state.y);
    if (pickup) {
      state.collectedPickups.push(pickup.id); state.bag[pickup.itemId] = (state.bag[pickup.itemId] || 0) + pickup.qty;
      const itemInfo = FD.items[pickup.itemId]; AE.sfx.recruit(); saveGame(true);
      startDialogue([`Has trobat ${pickup.qty}x ${itemInfo.name}!`, itemInfo.description]); return;
    }
    const warp = (map.warps || []).find((w) => w.x === state.x && w.y === state.y);
    if (warp) {
      if (state.mapId === "house" && (!state.recruitedIds.includes("vera") || !state.recruitedIds.includes("miquel_jr"))) {
        state.y = 7; state.dir = "up"; AE.sfx.bump();
        startDialogue(["MIQUEL: Espera! Abans de sortir a recórrer Barcelona i Viladrau, captura la VERA i en MIQUEL JR. aquí dins d'Aguilar 17!", "Els tres fills (Guillem, Vera i Miquel Jr.) han de ser els tres primers Mikemons del teu equip!"]);
        return;
      }
      AE.sfx.door();
      startFadeTransition(() => {
        state.mapId = warp.toMap; state.x = warp.toX; state.y = warp.toY; state.dir = warp.dir || "down";
        if (!isOutdoorMap(state.mapId)) state.vehicle = "foot";
        updateLocationDisplay(true); saveGame(false);
      });
      return;
    }
    if (map.hasEncounters && map.tiles[state.y][state.x] === MD.T.TALL_GRASS) {
      if (state.encounterCooldown > 0) state.encounterCooldown--;
      else if (Math.random() < 0.19) { state.encounterCooldown = 3; triggerWildEncounter(); }
    }
  }

  function interactOverworld() {
    if (moveAnim.active || fadeDir !== 0) return;
    const [dx, dy] = dirDelta(state.dir), tx = state.x + dx, ty = state.y + dy, map = getMap();
    let npc = getActiveNpcs().find((n) => n.x === tx && n.y === ty);
    if (!npc && map.tiles[ty] && (map.tiles[ty][tx] === MD.T.COUNTER || map.tiles[ty][tx] === MD.T.ESPRESSO)) npc = getActiveNpcs().find((n) => n.x === tx + dx && n.y === ty + dy);
    if (npc) { interactWithNpc(npc); return; }
    const obj = (map.interactables || []).find((o) => o.x === tx && o.y === ty);
    if (obj) {
      if (obj.type === "heal") {
        AE.sfx.heal(); healWholeParty(); saveGame(true);
        startDialogue([
          obj.label === "Cuina de Viladrau" ? "La Nené serveix escudella calenta i castanyes a la casa de Viladrau..."
            : obj.label === "Cuina" ? "En Miquel cuina un sofregit espectacular i prepara cafè a la cuina d'Aguilar 17..."
            : "Tothom fa una migdiada ràpida al sofà...",
          "Equip recuperat al 100% de PS i Mikeballs recarregades (mín. 20)!"
        ]);
        return;
      }
      if (obj.type === "bbq") {
        AE.sfx.heal(); healWholeParty(); saveGame(true);
        startDialogue(["La BARBACOA d'Aguilar 17 treu un fum deliciós! En Miquel remena les brases amb un cigarret i cuina botifarres per a tothom!", "Equip recuperat al 100% de PS i Mikeballs recarregades!"]);
        return;
      }
      if (obj.type === "bike") {
        state.vehicle = state.vehicle === "bike" ? "foot" : "bike"; AE.sfx.confirm(); saveGame(false);
        startDialogue([state.vehicle === "bike" ? "Puges a la BICICLETA d'en Miquel! A pedalar per Barcelona i Viladrau (també al MENÚ)!" : "Aparques la bicicleta al jardí d'Aguilar 17."]);
        return;
      }
      if (obj.type === "moto") {
        state.vehicle = state.vehicle === "moto" ? "foot" : "moto"; if (state.vehicle === "moto") AE.sfx.moto(); else AE.sfx.confirm(); saveGame(false);
        startDialogue([state.vehicle === "moto" ? "BRUUUM! En Miquel es posa el casc i arrenca la MOTO! A tota màquina per Barcelona i cap a Viladrau!" : "Aparques la moto davant d'Aguilar 17."]);
        return;
      }
      if (obj.type === "family_box") { AE.sfx.confirm(); boxState = { side: "party", cursor: 0, scroll: 0 }; mode = "familybox"; return; }
    }
    const sign = (map.signs || []).find((s) => s.x === tx && s.y === ty);
    if (sign) { AE.sfx.blip(); startDialogue([typeof sign.text === "function" ? sign.text() : sign.text]); return; }
    if (state.mapId === "overworld" && state.flags.victorDefeated && map.tiles[ty] && map.tiles[ty][tx] === MD.T.CELEBRATION) openCelebration();
  }

  function launchFamilyCapture(fam, extraAfterLines = null) {
    startBattle({
      kind: "family_capture", catchableFamilyId: fam.id, enemy: createEnemyUnit({ ...fam, xpYield: 45 }, fam.startLevel), canRun: true,
      introText: `Ha aparegut ${fam.name} (${fam.title})! Debilita'l/la i prem MIKEBALL per capturar!`,
      onCaptured: (dest) => {
        const lines = [];
        if (extraAfterLines && extraAfterLines.length) lines.push(...extraAfterLines);
        lines.push(dest === "box" ? `${fam.name} capturat/da! Enviat/da al PC Mikemon (${state.recruitedIds.length}/${FD.familyRoster.length}).` : (fam.dialogue && fam.dialogue.afterJoin) || `${fam.name} s'ha unit al teu equip de Mikemon!`);
        if (state.recruitedIds.length >= FD.familyRoster.length) lines.push(`ENHORABONA! HAS REUNIT TOTS ELS ${FD.familyRoster.length} MIKEMON DE LA FAMÍLIA PAIRÓ! ETS UN MESTRE MIKEMON!`);
        startDialogue(lines, null, "overworld", fam);
      },
      onVictory: () => { startDialogue([`${fam.name}: Uff, m'has deixat KO! Torna a provar-ho i prem MIKEBALL abans de derrotar-me per capturar-me!`], null, "overworld", fam); }
    });
  }

  function interactWithNpc(npc) {
    AE.sfx.confirm();
    const npcSpeaker = { name: npc.name, spriteKey: npc.spriteKey, type: "NORMES" };
    if (npc.type === "chat") { startDialogue(npc.lines, null, "overworld", npcSpeaker); return; }
    if (npc.type === "recruit_blessing") {
      const fam = FD.familyRoster.find((f) => f.id === npc.familyId);
      startDialogue(fam.dialogue.beforeJoin, () => {
        AE.sfx.recruit(); const dest = recruitFamilyMember(fam.id);
        const lines = [(fam.dialogue && fam.dialogue.afterJoin) || `★ ${fam.name} s'ha unit a la teva Mikedex!`];
        if (dest === "box") lines.push(`Guardat amb molta estima al PC Mikemon (${state.recruitedIds.length}/${FD.familyRoster.length}).`);
        if (state.recruitedIds.length >= FD.familyRoster.length) lines.push("ENHORABONA! HAS REUNIT TOTA LA FAMÍLIA PAIRÓ A LA MIKEDEX!");
        startDialogue(lines, null, "overworld", fam);
      }, "overworld", fam);
      return;
    }
    if (npc.type === "recruit_talk") { const fam = FD.familyRoster.find((f) => f.id === npc.familyId); startDialogue(fam.dialogue.beforeJoin, () => launchFamilyCapture(fam), "overworld", fam); return; }
    if (npc.type === "recruit_spar") { const fam = FD.familyRoster.find((f) => f.id === npc.familyId); startDialogue(fam.dialogue.beforeSpar, () => launchFamilyCapture(fam, fam.dialogue.afterSpar), "overworld", fam); return; }
    if (npc.type === "recruit_item") {
      const fam = FD.familyRoster.find((f) => f.id === npc.familyId), req = fam.requiredItem || FD.config.questItemId;
      if ((state.bag[req] || 0) > 0) startDialogue(fam.dialogue.giveItem, () => { state.bag[req] = Math.max(0, (state.bag[req] || 1) - 1); saveGame(false); launchFamilyCapture(fam); }, "overworld", fam);
      else startDialogue(fam.dialogue.needItem, null, "overworld", fam);
      return;
    }
    if (npc.type === "barista") {
      const spk = { name: npc.name, spriteKey: "barista", type: "CAFEÏNA" };
      if (!state.flags.gerardDefeated) startDialogue(["CAMBRERA LAIA: Perdona Miquel! En Gerard el Colador està bloquejant tota la barra!", "Li podries parar els peus perquè pugui preparar el Tallat de Civada de la Gemma?"], null, "overworld", spk);
      else if (!state.flags.hasFlatWhite) {
        state.flags.hasFlatWhite = true; state.bag[FD.config.questItemId] = (state.bag[FD.config.questItemId] || 0) + 1; AE.sfx.recruit(); saveGame(true);
        startDialogue(["CAMBRERA LAIA: Gràcies de nou per fer fora en Gerard!", "Aquí tens un TALLAT DE CIVADA ben calent per a la Gemma!"], null, "overworld", spk);
      } else startDialogue(["CAMBRERA LAIA: Molta sort contra l'Inspector Víctor a Metro Maragall, Miquel!", "Pren un Cafè amb Llet per al camí!"], () => { if ((state.bag.cafe_llet || 0) < 3) { state.bag.cafe_llet = (state.bag.cafe_llet || 0) + 1; saveGame(false); } }, "overworld", spk);
      return;
    }
    if (npc.type === "mini_boss") {
      const mb = FD.miniBoss;
      startDialogue(mb.dialogueBefore, () => startBattle({
        kind: "miniboss", enemy: createEnemyUnit(mb, mb.level), canRun: false, introText: `${mb.name} bloqueja la màquina de cafè!`,
        onVictory: () => {
          state.flags.gerardDefeated = true; state.flags.hasFlatWhite = true; state.bag[FD.config.questItemId] = (state.bag[FD.config.questItemId] || 0) + 1; saveGame(true);
          startDialogue(mb.dialogueAfter, () => { AE.sfx.recruit(); startDialogue([`Has rebut: ${FD.items[FD.config.questItemId].name}!`, "Porta'l a la Gemma a Passeig Maragall (sud-est)!"]); }, "overworld", mb);
        }
      }), "overworld", mb);
      return;
    }
    if (npc.type === "final_boss") {
      const fb = FD.finalBoss;
      if (state.flags.victorDefeated) { startDialogue(["INSPECTOR VÍCTOR: Vinga, Miquel... gaudiu de la Barbacoa Familiar a Aguilar 17 amb la colla dels Lluïsos.", "Però a partir de les 22h no supereu els 78 decibels!"], null, "overworld", fb); return; }
      startDialogue(fb.dialogueBefore, () => startBattle({
        kind: "boss", enemy: createEnemyUnit(fb, fb.level), canRun: false, introText: `${fb.name} treu la impressora de multes!`,
        onVictory: () => { state.flags.victorDefeated = true; saveGame(true); startDialogue(fb.dialogueAfter, () => openCelebration(), "overworld", fb); }
      }), "overworld", fb);
      return;
    }
    if (npc.type === "celebration") openCelebration();
  }

  function openCelebration() {
    state.flags.celebrated = true; saveGame(true); AE.stopMusic(); AE.sfx.victory();
    confetti = Array.from({ length: 42 }, () => ({ x: Math.random() * LOGICAL_W, y: Math.random() * LOGICAL_H - LOGICAL_H, vy: 30 + Math.random() * 45, vx: (Math.random() - 0.5) * 28, col: ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#f4a261"][Math.floor(Math.random() * 5)], size: 3 + Math.floor(Math.random() * 3) }));
    mode = "celebration";
  }

  function getFirstHealthyPartyIndex() { return state.party.findIndex((m) => m.hp > 0); }
  function triggerWildEncounter() {
    const zone = MD.getWildZone(state.mapId, state.x, state.y);
    const wildFamily = FD.familyRoster.filter((f) => f.wildZones && f.wildZones.includes(zone) && !state.recruitedIds.includes(f.id));
    if (wildFamily.length && Math.random() < 0.78) { launchFamilyCapture(wildFamily[Math.floor(Math.random() * wildFamily.length)]); return; }
    const tpl = FD.wildEnemies[Math.floor(Math.random() * FD.wildEnemies.length)], enemy = createEnemyUnit(tpl);
    startBattle({ kind: "wild", enemy, canRun: true, introText: tpl.introText || `Ha aparegut ${enemy.name}!`, onVictory: null });
  }
  function startBattle({ kind, enemy, canRun, introText, onVictory, catchableFamilyId = null, onCaptured = null }) {
    if (getFirstHealthyPartyIndex() < 0) healWholeParty();
    const startIdx = Math.max(0, getFirstHealthyPartyIndex());
    AE.sfx.encounter(); AE.startMusic(kind === "boss" ? "boss" : "battle");
    battle = { kind, enemy, canRun, onVictory, catchableFamilyId, onCaptured, playerIdx: startIdx, phase: "message", menuCursor: 0, moveCursor: 0, partyCursor: startIdx, bagCursor: 0, forcedSwap: false, msgQueue: [introText, `Endavant, ${state.party[startIdx].name}!`], msgChar: 0, playerHpDraw: state.party[startIdx].hp, enemyHpDraw: enemy.hp, flashTimer: 0.45, shakeTarget: null, shakeTimer: 0, lungeTarget: null, lungeTimer: 0, ballAnim: { active: false, locked: false }, turnSteps: [] };
    mode = "battle";
  }
  function queueBattleMessage(text, callback = null) { battle.msgQueue.push({ text, callback }); if (battle.phase !== "message") { battle.phase = "message"; battle.msgChar = 0; } }
  function getActivePlayer() { return state.party[battle.playerIdx]; }
  function getTypeMultiplier(mt, tt) { return (FD.typeChart[mt] && FD.typeChart[mt][tt]) || 1.0; }

  function executeMove(attacker, defender, move, isPlayerAttacking) {
    const steps = [], targetTag = isPlayerAttacking ? "enemy" : "player", selfTag = isPlayerAttacking ? "player" : "enemy";
    if (attacker.status === "CONF") {
      attacker.statusTurns--;
      if (attacker.statusTurns <= 0) steps.push({ text: `${attacker.name} s'ha tret la confusió!`, run: () => { attacker.status = null; } });
      else if (Math.random() < 0.35) {
        const selfDmg = Math.max(3, Math.round(attacker.maxHp * 0.14));
        steps.push({ text: `${attacker.name} està Confós! Ha empès una porta que posa 'ESTIREU' (-${selfDmg} PS)!`, run: () => { AE.sfx.hit(); attacker.hp = Math.max(0, attacker.hp - selfDmg); battle.shakeTarget = selfTag; battle.shakeTimer = 0.35; } });
        return steps;
      }
    }
    if (attacker.status === "CAFF") { attacker.statusTurns--; if (attacker.statusTurns <= 0) steps.push({ text: `A ${attacker.name} li ha baixat l'efecte del cafè.`, run: () => { attacker.status = null; } }); }
    steps.push({ text: `${attacker.name} fa servir ${move.name}!`, run: () => { battle.lungeTarget = selfTag; battle.lungeTimer = 0.22; AE.sfx.blip(); } });
    if (Math.random() * 100 > (move.accuracy || 100)) { steps.push({ text: "Però ha fallat!" }); return steps; }
    if (move.healPercent) {
      const h = Math.max(6, Math.round(attacker.maxHp * move.healPercent));
      steps.push({ text: `${attacker.name} ${move.flavor || "recupera forces!"} (+${h} PS)`, run: () => { AE.sfx.heal(); attacker.hp = Math.min(attacker.maxHp, attacker.hp + h); if (move.cureStatus) { attacker.status = null; attacker.statusTurns = 0; } } });
    }
    if (move.selfStatus) { const st = STATUS_INFO[move.selfStatus]; steps.push({ text: `${attacker.name} està ${st.name}!`, run: () => { AE.sfx.status(); attacker.status = move.selfStatus; attacker.statusTurns = 3; } }); }
    if (move.power > 0) {
      const atkMult = (attacker.status === "CAFF" ? 1.25 : 1) * (attacker.status === "GUILT" ? 0.72 : 1), tm = getTypeMultiplier(move.type, defender.type), crit = Math.random() < 0.1;
      const dmg = Math.max(3, Math.round((((attacker.level * 0.45 + 3) * move.power * ((attacker.atk * atkMult) / Math.max(4, defender.def))) / 24) * tm * (crit ? 1.45 : 1) * (0.88 + Math.random() * 0.24)));
      steps.push({ text: `${attacker.name} ${move.flavor || "encerta el cop!"}`, run: () => { (tm > 1.1 || crit ? AE.sfx.superHit : AE.sfx.hit)(); defender.hp = Math.max(0, defender.hp - dmg); battle.shakeTarget = targetTag; battle.shakeTimer = 0.35; } });
      if (crit) steps.push({ text: "Un cop crític!" });
      if (tm >= 1.4) steps.push({ text: "És súper efectiu!" }); else if (tm <= 0.75) steps.push({ text: "No és gaire efectiu..." });
      if (move.drainRatio && dmg > 0 && attacker.hp > 0) { const gain = Math.max(3, Math.round(dmg * move.drainRatio)); steps.push({ text: `${attacker.name} recupera ${gain} PS!`, run: () => { AE.sfx.heal(); attacker.hp = Math.min(attacker.maxHp, attacker.hp + gain); } }); }
    }
    if (move.statusEffect && defender.hp > 0 && Math.random() * 100 <= (move.statusChance || 100)) {
      const st = STATUS_INFO[move.statusEffect];
      if (defender.status !== move.statusEffect) steps.push({ text: `${defender.name} pateix ${st.name}!`, run: () => { AE.sfx.status(); defender.status = move.statusEffect; defender.statusTurns = 3; } });
    }
    return steps;
  }

  function appendEndOfTurnStatus(unit, tag, steps) {
    if (unit.hp <= 0) return;
    if (unit.status === "GUILT") {
      unit.statusTurns--; const tick = Math.max(2, Math.round(unit.maxHp * 0.09));
      steps.push({ text: `${unit.name} té Remordiments! Perd moral (-${tick} PS).`, run: () => { AE.sfx.hit(); unit.hp = Math.max(0, unit.hp - tick); battle.shakeTarget = tag; battle.shakeTimer = 0.25; } });
      if (unit.statusTurns <= 0 && unit.hp > 0) steps.push({ text: `${unit.name} ha superat els remordiments!`, run: () => { unit.status = null; } });
    }
  }

  function runBattleRound(action) {
    const p = getActivePlayer(), e = battle.enemy, eMove = e.moves[Math.floor(Math.random() * e.moves.length)], steps = [];
    if (action.type === "move") {
      const pFirst = (p.spd * (p.status === "CAFF" ? 1.4 : 1)) >= (e.spd * (e.status === "CAFF" ? 1.4 : 1));
      if (pFirst) {
        steps.push(...executeMove(p, e, action.move, true));
        steps.push({ checkOutcome: true, nextAction: () => { if (e.hp > 0) { const es = executeMove(e, p, eMove, false); appendEndOfTurnStatus(p, "player", es); appendEndOfTurnStatus(e, "enemy", es); es.push({ checkOutcome: true }); enqueueBattleSteps(es); } } });
      } else {
        steps.push(...executeMove(e, p, eMove, false));
        steps.push({ checkOutcome: true, nextAction: () => { if (p.hp > 0) { const ps = executeMove(p, e, action.move, true); appendEndOfTurnStatus(p, "player", ps); appendEndOfTurnStatus(e, "enemy", ps); ps.push({ checkOutcome: true }); enqueueBattleSteps(ps); } } });
      }
    } else if (action.type === "swap") {
      const nm = state.party[action.idx];
      steps.push({ text: `Torna, ${p.name}! Surt, ${nm.name}!`, run: () => { battle.playerIdx = action.idx; battle.playerHpDraw = nm.hp; AE.sfx.confirm(); } });
      if (!action.free) steps.push(...executeMove(e, nm, eMove, false));
      steps.push({ checkOutcome: true });
    } else if (action.type === "capture") {
      if (!battle.catchableFamilyId) steps.push({ text: "Només pots capturar membres de la família amb la Mikeball!" });
      else if ((state.bag.mikeball || 0) <= 0) steps.push({ text: "No et queden Mikeballs! Passa per Aguilar 17 o Viladrau per recarregar gratis!" });
      else {
        state.bag.mikeball--;
        const hpRatio = e.hp / Math.max(1, e.maxHp), catchRate = Math.min(0.96, 0.62 + (1 - hpRatio) * 0.34 + (e.status ? 0.14 : 0)), caught = Math.random() < catchRate;
        steps.push({ text: `${FD.config.playerShortName} llança una MIKEBALL cap a ${e.name}!`, run: () => { AE.sfx.confirm(); battle.ballAnim = { active: true, locked: false }; } });
        steps.push({ text: "*Bota... bota... bota...*", run: () => { AE.sfx.blip(); } });
        if (caught) {
          steps.push({ text: `CLIC! Has capturat ${e.name} per a la MIKEDEX!`, run: () => { AE.stopMusic(); AE.sfx.recruit(); battle.ballAnim = { active: true, locked: true }; } });
          steps.push({ run: () => { const famId = battle.catchableFamilyId, onCap = battle.onCaptured, dest = recruitFamilyMember(famId); state.stats.battlesWon = (state.stats.battlesWon || 0) + 1; p.xp += 35; battle = null; mode = "overworld"; AE.startMusic("overworld"); saveGame(true); if (onCap) onCap(dest); } });
        } else {
          steps.push({ text: `Oh! ${e.name} ha escapat de la Mikeball! Prova de baixar-li una mica més els PS!`, run: () => { AE.sfx.cancel(); battle.ballAnim = { active: false, locked: false }; } });
          steps.push(...executeMove(e, p, eMove, false)); steps.push({ checkOutcome: true });
        }
      }
    } else if (action.type === "item") {
      const item = FD.items[action.itemId]; state.bag[action.itemId] = Math.max(0, (state.bag[action.itemId] || 1) - 1);
      steps.push({ text: `${FD.config.playerShortName} dóna ${item.name} a ${p.name}!`, run: () => { AE.sfx.heal(); p.hp = Math.min(p.maxHp, p.hp + (item.healAmount || 0)); if (item.kind === "cure") { p.status = null; p.statusTurns = 0; } } });
      steps.push(...executeMove(e, p, eMove, false)); steps.push({ checkOutcome: true });
    }
    enqueueBattleSteps(steps);
  }

  function enqueueBattleSteps(s) { battle.turnSteps.push(...s); processNextBattleStep(); }
  function processNextBattleStep() {
    if (!battle) return;
    if (battle.msgQueue.length > 0) { battle.phase = "message"; battle.msgChar = 0; return; }
    if (battle.turnSteps.length === 0) { battle.phase = "menu"; return; }
    const step = battle.turnSteps.shift();
    if (step.checkOutcome) {
      const p = getActivePlayer(), e = battle.enemy;
      if (e.hp <= 0) { battle.turnSteps = []; AE.sfx.faint(); handleBattleVictory(); return; }
      if (p.hp <= 0) {
        battle.turnSteps = []; AE.sfx.faint(); const nh = getFirstHealthyPartyIndex();
        if (nh >= 0) queueBattleMessage(`${p.name} necessita descansar! Tria un altre Mikemon!`, () => { battle.forcedSwap = true; battle.partyCursor = nh; battle.phase = "party"; });
        else handleBattleWhiteout();
        return;
      }
      if (step.nextAction) { step.nextAction(); return; }
      processNextBattleStep(); return;
    }
    if (step.run) step.run();
    if (!battle) return;
    if (step.text) { battle.msgQueue.push({ text: step.text, callback: () => processNextBattleStep() }); battle.phase = "message"; battle.msgChar = 0; }
    else processNextBattleStep();
  }

  function handleBattleVictory() {
    const e = battle.enemy, p = getActivePlayer(), xpGain = e.xpYield || 28;
    state.stats.battlesWon = (state.stats.battlesWon || 0) + 1; AE.stopMusic(); AE.sfx.victory();
    const msgs = [{ text: `${e.name} es rendeix! Has guanyat!` }, { text: `${p.name} guanya ${xpGain} EXP!` }];
    if (battle.kind === "wild" && (state.bag.mikeball || 0) < 20) { state.bag.mikeball = (state.bag.mikeball || 0) + 2; msgs.push({ text: "Has trobat +2 Mikeballs extra!" }); }
    p.xp += xpGain;
    while (p.xp >= p.nextXp) {
      p.xp -= p.nextXp; p.level++; p.nextXp = xpForNextLevel(p.level);
      const tpl = FD.familyRoster.find((f) => f.id === p.id), ns = calcStats(tpl ? tpl.baseStats : { hp: 34, atk: 14, def: 12, spd: 12 }, p.level), hpDiff = Math.max(2, ns.maxHp - p.maxHp);
      p.maxHp = ns.maxHp; p.hp = Math.min(p.maxHp, p.hp + hpDiff); p.atk = ns.atk; p.def = ns.def; p.spd = ns.spd;
      msgs.push({ text: `${p.name} puja al Nv.${p.level}! (+${hpDiff} PS, millors stats!)`, callback: () => AE.sfx.levelUp() });
    }
    state.party.forEach((m, idx) => { if (idx !== battle.playerIdx && m.hp > 0) m.xp += Math.round(xpGain * 0.4); if (m.status === "CAFF") { m.status = null; m.statusTurns = 0; } });
    const onVic = battle.onVictory;
    msgs.forEach((m, i) => battle.msgQueue.push({ text: m.text, callback: () => { if (m.callback) m.callback(); if (i === msgs.length - 1) { battle = null; mode = "overworld"; AE.startMusic("overworld"); saveGame(true); if (onVic) onVic(); } } }));
    battle.phase = "message"; battle.msgChar = 0;
  }

  function handleBattleWhiteout() {
    AE.stopMusic();
    battle.msgQueue.push({
      text: "Tot l'equip està esgotat! Tornant corrents cap a Aguilar 17 a fer un cafè...",
      callback: () => { battle = null; healWholeParty(); state.mapId = "house"; state.x = 5; state.y = 5; state.dir = "down"; mode = "overworld"; updateLocationDisplay(true); AE.sfx.heal(); AE.startMusic("overworld"); saveGame(true); startDialogue(["Un bon cafè a Aguilar 17 ho cura tot! L'equip torna a estar al 100%."]); }
    });
    battle.phase = "message"; battle.msgChar = 0;
  }

  function advanceBattleMessage() {
    const item = battle.msgQueue[0]; if (!item) { processNextBattleStep(); return; }
    const text = typeof item === "string" ? item : item.text;
    if (battle.msgChar < text.length) { battle.msgChar = text.length; AE.sfx.blip(); return; }
    AE.sfx.confirm(); battle.msgQueue.shift(); battle.msgChar = 0;
    if (typeof item === "object" && item.callback) item.callback();
    else if (battle.msgQueue.length === 0) processNextBattleStep();
  }

  function selectBattleMainAction(idx) {
    AE.sfx.confirm();
    if (idx === 0) { battle.phase = "moves"; battle.moveCursor = 0; }
    else if (idx === 1) { battle.phase = "party"; battle.forcedSwap = false; battle.partyCursor = battle.playerIdx; }
    else if (idx === 2) { battle.phase = "bag"; battle.bagCursor = 0; }
    else if (idx === 3) {
      if (battle.catchableFamilyId) { runBattleRound({ type: "capture" }); return; }
      if (!battle.canRun) queueBattleMessage("No pots fugir d'un duel del barri!", () => { battle.phase = "menu"; });
      else queueBattleMessage("Has fugit dignament cap a casa!", () => { battle = null; mode = "overworld"; AE.startMusic("overworld"); });
    }
  }
  function selectBattleMove(idx) { const mv = getActivePlayer().moves[idx]; if (!mv) return; AE.sfx.confirm(); runBattleRound({ type: "move", move: mv }); }
  function selectBattlePartySwap(idx) { const t = state.party[idx]; if (!t || t.hp <= 0 || idx === battle.playerIdx) { AE.sfx.bump(); return; } const f = battle.forcedSwap; battle.forcedSwap = false; runBattleRound({ type: "swap", idx, free: f }); }
  function getUsableBagItems() { return Object.keys(state.bag).filter((id) => state.bag[id] > 0 && FD.items[id] && FD.items[id].kind !== "key").map((id) => ({ ...FD.items[id], qty: state.bag[id] })); }
  function selectBattleBagItem(idx) { const c = getUsableBagItems()[idx]; if (!c) { AE.sfx.bump(); return; } AE.sfx.confirm(); if (c.kind === "capture") runBattleRound({ type: "capture" }); else runBattleRound({ type: "item", itemId: c.id }); }

  function pressDirection(dir) {
    AE.unlock();
    if (mode === "overworld") { if (!heldDirs.includes(dir)) heldDirs.unshift(dir); tryMove(dir); return; }
    AE.sfx.blip();
    if (mode === "title") { if (hasSaveFile && (dir === "up" || dir === "down")) titleCursor = (titleCursor + 1) % 2; return; }
    if (mode === "battle") {
      if (battle.phase === "menu") { const c = battle.menuCursor % 2, r = Math.floor(battle.menuCursor / 2); if (dir === "left" || dir === "right") battle.menuCursor = r * 2 + (1 - c); if (dir === "up" || dir === "down") battle.menuCursor = (1 - r) * 2 + c; }
      else if (battle.phase === "moves") { const cnt = getActivePlayer().moves.length, c = battle.moveCursor % 2, r = Math.floor(battle.moveCursor / 2); let n = battle.moveCursor; if (dir === "left" || dir === "right") n = r * 2 + (1 - c); if (dir === "up" || dir === "down") n = (1 - r) * 2 + c; if (n < cnt) battle.moveCursor = n; }
      else if (battle.phase === "party") { if (dir === "up") battle.partyCursor = (battle.partyCursor - 1 + state.party.length) % state.party.length; if (dir === "down") battle.partyCursor = (battle.partyCursor + 1) % state.party.length; }
      else if (battle.phase === "bag") { const l = Math.max(1, getUsableBagItems().length); if (dir === "up") battle.bagCursor = (battle.bagCursor - 1 + l) % l; if (dir === "down") battle.bagCursor = (battle.bagCursor + 1) % l; }
      return;
    }
    if (mode === "pause") handlePauseDir(dir);
    else if (mode === "familybox") handleBoxDir(dir);
  }
  function releaseDirection(dir) { const i = heldDirs.indexOf(dir); if (i >= 0) heldDirs.splice(i, 1); }

  function pressA() {
    AE.unlock();
    if (mode === "title") { AE.sfx.confirm(); if (hasSaveFile && titleCursor === 0) { loadGame(); mode = "overworld"; updateLocationDisplay(true); AE.startMusic("overworld"); } else startFreshGame(); return; }
    if (mode === "overworld") { interactOverworld(); return; }
    if (mode === "dialogue") { advanceDialogue(); return; }
    if (mode === "battle") {
      if (battle.phase === "message") advanceBattleMessage();
      else if (battle.phase === "menu") selectBattleMainAction(battle.menuCursor);
      else if (battle.phase === "moves") selectBattleMove(battle.moveCursor);
      else if (battle.phase === "party") selectBattlePartySwap(battle.partyCursor);
      else if (battle.phase === "bag") selectBattleBagItem(battle.bagCursor);
      return;
    }
    if (mode === "pause") handlePauseConfirm();
    else if (mode === "familybox") handleBoxConfirm();
    else if (mode === "celebration") { AE.sfx.confirm(); mode = "overworld"; AE.startMusic("overworld"); }
  }
  function pressB() {
    AE.unlock();
    if (mode === "overworld") { openPauseMenu(); return; }
    if (mode === "dialogue") { advanceDialogue(); return; }
    if (mode === "battle") { if (battle.phase === "message") advanceBattleMessage(); else if (battle.phase === "moves" || battle.phase === "bag") { AE.sfx.cancel(); battle.phase = "menu"; } else if (battle.phase === "party" && !battle.forcedSwap) { AE.sfx.cancel(); battle.phase = "menu"; } return; }
    if (mode === "pause") { AE.sfx.cancel(); if (pauseState.tab === "menu") mode = "overworld"; else { pauseState.tab = "menu"; pauseState.selectedPartyIdx = -1; } return; }
    if (mode === "familybox") { AE.sfx.cancel(); saveGame(true); mode = "overworld"; return; }
    if (mode === "celebration") { AE.sfx.cancel(); mode = "overworld"; AE.startMusic("overworld"); }
  }
  function pressStart() { AE.unlock(); if (mode === "title") pressA(); else if (mode === "overworld") openPauseMenu(); else if (mode === "pause") { AE.sfx.cancel(); mode = "overworld"; } }

  function startFreshGame() {
    state = createNewGameState(); lastZoneLabel = ""; mode = "overworld"; updateLocationDisplay(true); AE.startMusic("overworld"); saveGame(false);
    startDialogue([
      `Benvingut a MIKEMON, ${FD.config.playerName}!`,
      `Ja portes en GUILLEM (6 anys) a l'equip! Primer captura la VERA (8 anys) i en MIQUEL JR. (12 anys) aquí dins d'Aguilar 17 perquè els teus 3 fills siguin els primers!`,
      `Després surt, agafa la MOTO i reuneix els ${FD.familyRoster.length} Mikemon per Barcelona (Aguilar 17, Jaume Càncer, Dominics, Lluïsos...) i fins a VILADRAU!`,
      `A Viladrau t'esperen la Nené, en Pare Miquel, la Lynn, l'Ermita de l'Erola... i a Metro Maragall, el duel contra l'Inspector Víctor!`
    ], () => { state.flags.introShown = true; saveGame(false); });
  }

  const PAUSE_ITEMS = ["EQUIP", "MIKEDEX", "MAPA BCN", "MOTXILLA", "MOTO", "MISSIONS", "DESAR", "REINICIAR"];
  function openPauseMenu(startTab = "menu") { AE.sfx.confirm(); pauseState = { tab: startTab, cursor: 0, scroll: 0, selectedPartyIdx: -1, dexIndex: 0 }; mode = "pause"; }

  function handlePauseDir(dir) {
    if (pauseState.tab === "menu") { if (dir === "up") pauseState.cursor = (pauseState.cursor - 1 + PAUSE_ITEMS.length) % PAUSE_ITEMS.length; if (dir === "down") pauseState.cursor = (pauseState.cursor + 1) % PAUSE_ITEMS.length; }
    else if (pauseState.tab === "party") { if (dir === "up") pauseState.cursor = (pauseState.cursor - 1 + state.party.length) % state.party.length; if (dir === "down") pauseState.cursor = (pauseState.cursor + 1) % state.party.length; }
    else if (pauseState.tab === "familydex") {
      const n = FD.familyRoster.length;
      if (dir === "left") pauseState.dexIndex = (pauseState.dexIndex - 1 + n) % n;
      if (dir === "right") pauseState.dexIndex = (pauseState.dexIndex + 1) % n;
      if (dir === "up") pauseState.dexIndex = (pauseState.dexIndex - 5 + n) % n;
      if (dir === "down") pauseState.dexIndex = (pauseState.dexIndex + 5) % n;
    } else if (pauseState.tab === "bag") { const n = Math.max(1, Object.keys(state.bag).filter((k) => state.bag[k] > 0 && FD.items[k]).length); if (dir === "up") pauseState.cursor = (pauseState.cursor - 1 + n) % n; if (dir === "down") pauseState.cursor = (pauseState.cursor + 1) % n; }
    else if (pauseState.tab === "confirm_reset") pauseState.cursor = 1 - pauseState.cursor;
  }

  function handlePauseConfirm() {
    AE.sfx.confirm();
    if (pauseState.tab === "menu") {
      const c = PAUSE_ITEMS[pauseState.cursor];
      if (c === "EQUIP") { pauseState.tab = "party"; pauseState.cursor = 0; pauseState.selectedPartyIdx = -1; }
      else if (c === "MIKEDEX") { pauseState.tab = "familydex"; pauseState.dexIndex = 0; }
      else if (c === "MAPA BCN") pauseState.tab = "map";
      else if (c === "MOTXILLA") { pauseState.tab = "bag"; pauseState.cursor = 0; }
      else if (c === "MOTO") {
        if (!isOutdoorMap(state.mapId)) { mode = "overworld"; startDialogue(["No pots anar en moto ni en bici dins de casa o del bar, Miquel! Surt al carrer!"]); }
        else {
          const cur = state.vehicle || "foot"; state.vehicle = cur === "foot" ? "moto" : cur === "moto" ? "bike" : "foot";
          if (state.vehicle === "moto") AE.sfx.moto();
          saveGame(false); mode = "overworld";
          startDialogue([state.vehicle === "moto" ? "BRUUUM! En Miquel es posa el casc i surt en MOTO per Barcelona i Viladrau!" : state.vehicle === "bike" ? "En Miquel canvia a la BICI! A pedalar!" : "En Miquel aparca el vehicle i continua a peu."]);
        }
      }
      else if (c === "MISSIONS") pauseState.tab = "quests";
      else if (c === "DESAR") { saveGame(true); mode = "overworld"; startDialogue([`${FD.config.playerName} ha desat la partida correctament!`]); }
      else if (c === "REINICIAR") { pauseState.tab = "confirm_reset"; pauseState.cursor = 1; }
      else mode = "overworld";
      return;
    }
    if (pauseState.tab === "party") {
      if (pauseState.selectedPartyIdx < 0) pauseState.selectedPartyIdx = pauseState.cursor;
      else { const a = pauseState.selectedPartyIdx, b = pauseState.cursor; if (a !== b) { [state.party[a], state.party[b]] = [state.party[b], state.party[a]]; saveGame(false); } pauseState.selectedPartyIdx = -1; }
      return;
    }
    if (pauseState.tab === "bag") {
      const id = Object.keys(state.bag).filter((k) => state.bag[k] > 0 && FD.items[k])[pauseState.cursor], item = FD.items[id];
      if (item && item.kind !== "key" && item.kind !== "capture") {
        const t = state.party.find((m) => m.hp < m.maxHp) || state.party[0];
        if (t && (t.hp < t.maxHp || t.status)) { state.bag[id]--; t.hp = Math.min(t.maxHp, t.hp + (item.healAmount || 0)); if (item.kind === "cure") { t.status = null; t.statusTurns = 0; } AE.sfx.heal(); saveGame(false); } else AE.sfx.bump();
      } else AE.sfx.bump();
      return;
    }
    if (pauseState.tab === "confirm_reset") { if (pauseState.cursor === 0) { deleteSave(); startFreshGame(); } else pauseState.tab = "menu"; return; }
    if (pauseState.tab === "quests" || pauseState.tab === "familydex" || pauseState.tab === "map") pauseState.tab = "menu";
  }

  function handleBoxDir(dir) {
    if (dir === "left" || dir === "right") { boxState.side = boxState.side === "party" ? "box" : "party"; boxState.cursor = 0; return; }
    const l = boxState.side === "party" ? state.party : state.familyBox; if (!l.length) return;
    if (dir === "up") boxState.cursor = (boxState.cursor - 1 + l.length) % l.length;
    if (dir === "down") boxState.cursor = (boxState.cursor + 1) % l.length;
    if (boxState.side === "box") { if (boxState.cursor < boxState.scroll) boxState.scroll = boxState.cursor; if (boxState.cursor >= boxState.scroll + 6) boxState.scroll = boxState.cursor - 5; }
  }
  function handleBoxConfirm() {
    if (boxState.side === "party") {
      if (state.party.length <= 1) { AE.sfx.bump(); return; }
      state.familyBox.push(state.party.splice(boxState.cursor, 1)[0]); boxState.cursor = Math.min(boxState.cursor, state.party.length - 1); AE.sfx.confirm(); saveGame(false);
    } else {
      if (!state.familyBox.length || state.party.length >= MAX_PARTY) { AE.sfx.bump(); return; }
      state.party.push(state.familyBox.splice(boxState.cursor, 1)[0]); boxState.cursor = Math.max(0, Math.min(boxState.cursor, state.familyBox.length - 1));
      boxState.scroll = Math.max(0, Math.min(boxState.scroll, Math.max(0, state.familyBox.length - 6))); AE.sfx.confirm(); saveGame(false);
    }
  }

  function registerHitbox(x, y, w, h, onClick) { hitboxes.push({ x, y, w, h, onClick }); }
  function drawGbcBox(x, y, w, h, fill = "#f8f9f0", border = "#1c242b") { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.strokeStyle = "#8a99a6"; ctx.lineWidth = 1; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); }
  function drawHpBar(x, y, w, h, cur, max) { const r = Math.max(0, Math.min(1, cur / Math.max(1, max))); ctx.fillStyle = "#232a30"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#dce3e8"; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); ctx.fillStyle = r > 0.5 ? "#38b04a" : r > 0.22 ? "#e8a825" : "#d93b3b"; ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * r), h - 2); }
  function drawStatusBadge(x, y, k) { const s = STATUS_INFO[k]; if (!s) return; ctx.fillStyle = s.color; ctx.fillRect(x, y, 36, 12); ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.fillText(s.label, x + 3, y + 9); }
  function drawTypeBadge(x, y, type) { const lbl = type.replace("_", " "), w = Math.max(46, lbl.length * 6 + 8); ctx.fillStyle = FD.typeColors[type] || "#4a5568"; ctx.fillRect(x, y, w, 12); ctx.fillStyle = "#fff"; ctx.font = "bold 8px monospace"; ctx.fillText(lbl, x + 4, y + 9); }
  function wrapLines(text, max) { const lines = []; let cur = ""; String(text).split(" ").forEach((w) => { if ((cur + " " + w).trim().length <= max) cur = (cur + " " + w).trim(); else { if (cur) lines.push(cur); cur = w; } }); if (cur) lines.push(cur); return lines; }

  function renderTitle() {
    ctx.fillStyle = "#2b5876"; ctx.fillRect(0, 0, LOGICAL_W, 88); ctx.fillStyle = "#3e7fa6"; ctx.fillRect(0, 88, LOGICAL_W, 56);
    ctx.fillStyle = "#78c850"; ctx.fillRect(0, 144, LOGICAL_W, 144); ctx.fillStyle = "#d7d5c8"; ctx.fillRect(0, 166, LOGICAL_W, 24);
    drawGbcBox(18, 14, 284, 72, "#f8f9f0", "#1a252e"); ctx.textAlign = "center";
    ctx.fillStyle = "#1a252e"; ctx.font = "bold 22px monospace"; ctx.fillText(FD.config.gameTitle, LOGICAL_W / 2, 42);
    ctx.fillStyle = "#2a9d8f"; ctx.font = "bold 10px monospace"; ctx.fillText(`BARCELONA & VILADRAU · ${FD.familyRoster.length} MIKEMONS`, LOGICAL_W / 2, 59);
    ctx.fillStyle = "#5f6c7b"; ctx.font = "bold 9px monospace"; ctx.fillText("MIQUEL PAIRÓ · AGUILAR 17", LOGICAL_W / 2, 75);
    const bob = Math.sin(globalTime * 4.5) > 0 ? 0 : -2;
    [{ spriteKey: "player", type: "NORMES" }, ...FD.familyRoster.slice(0, 4)].forEach((u, i) => SE.drawBattleSprite(ctx, u, 20 + i * 58, 112 + (i % 2 === 0 ? bob : -bob), 48));
    const opts = hasSaveFile ? ["CONTINUAR PARTIDA", "NOVA PARTIDA"] : ["COMENÇAR AVENTURA"], boxY = 198, boxH = hasSaveFile ? 66 : 44;
    drawGbcBox(40, boxY, 240, boxH); ctx.textAlign = "left";
    opts.forEach((lbl, i) => {
      const oy = boxY + 26 + i * 24, sel = titleCursor === i;
      if (sel) { ctx.fillStyle = "#e1f3ef"; ctx.fillRect(48, oy - 15, 224, 20); }
      ctx.fillStyle = sel ? "#14524a" : "#222b33"; ctx.font = "bold 13px monospace"; ctx.fillText((sel ? "▶ " : "  ") + lbl, 56, oy);
      registerHitbox(44, oy - 16, 232, 22, () => { titleCursor = i; pressA(); });
    });
    ctx.textAlign = "center"; ctx.fillStyle = "#194022"; ctx.font = "bold 9px monospace"; ctx.fillText("TOCA LA PANTALLA O PREM A / ENTER", LOGICAL_W / 2, 278); ctx.textAlign = "left";
  }

  function renderOverworld() {
    const map = getMap();
    const px = moveAnim.active ? moveAnim.fromX + (moveAnim.toX - moveAnim.fromX) * moveAnim.progress : state.x;
    const py = moveAnim.active ? moveAnim.fromY + (moveAnim.toY - moveAnim.fromY) * moveAnim.progress : state.y;
    let camX = px * TILE_PX - (LOGICAL_W - TILE_PX) / 2, camY = py * TILE_PX - (LOGICAL_H - TILE_PX) / 2;
    const mw = map.width * TILE_PX, mh = map.height * TILE_PX;
    camX = mw <= LOGICAL_W ? -(LOGICAL_W - mw) / 2 : Math.max(0, Math.min(mw - LOGICAL_W, camX));
    camY = mh <= LOGICAL_H ? -(LOGICAL_H - mh) / 2 : Math.max(0, Math.min(mh - LOGICAL_H, camY));
    ctx.fillStyle = "#14191e"; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    const sc = Math.max(0, Math.floor(camX / TILE_PX) - 1), ec = Math.min(map.width - 1, Math.ceil((camX + LOGICAL_W) / TILE_PX) + 1);
    const sr = Math.max(0, Math.floor(camY / TILE_PX) - 1), er = Math.min(map.height - 1, Math.ceil((camY + LOGICAL_H) / TILE_PX) + 1);
    for (let y = sr; y <= er; y++) for (let x = sc; x <= ec; x++) ctx.drawImage(SE.getTileCanvas(map.tiles[y][x], animFrame), Math.round(x * TILE_PX - camX), Math.round(y * TILE_PX - camY), TILE_PX, TILE_PX);

    getActivePickups().forEach((p) => {
      const sx = Math.round(p.x * TILE_PX - camX), sy = Math.round(p.y * TILE_PX - camY), b = animFrame === 0 ? 0 : -2;
      ctx.fillStyle = "#d94e4e"; ctx.fillRect(sx + 8, sy + 10 + b, 16, 14); ctx.fillStyle = "#ffe66d"; ctx.fillRect(sx + 10, sy + 14 + b, 12, 4); ctx.fillStyle = "#ffffff"; ctx.fillRect(sx + 14, sy + 12 + b, 4, 8);
    });
    getActiveNpcs().forEach((npc) => {
      const sx = Math.round(npc.x * TILE_PX - camX), sy = Math.round(npc.y * TILE_PX - camY);
      SE.drawOverworldSprite(ctx, npc.spriteKey, sx, sy, npc.dir || "down", 0, 2);
      if (["recruit_talk", "recruit_spar", "recruit_item", "recruit_blessing", "mini_boss"].includes(npc.type) || (npc.type === "final_boss" && !state.flags.victorDefeated)) {
        const b = animFrame === 0 ? 0 : -2, isStar = npc.type === "recruit_blessing";
        ctx.fillStyle = isStar ? "#fff6cc" : "#fff9e6"; ctx.fillRect(sx + 10, sy - 14 + b, 12, 12);
        ctx.strokeStyle = isStar ? "#d4a017" : "#1c242b"; ctx.lineWidth = 1; ctx.strokeRect(sx + 10.5, sy - 13.5 + b, 11, 11);
        ctx.fillStyle = isStar ? "#d48806" : npc.type.includes("boss") ? "#d93b3b" : "#2a9d8f"; ctx.font = "bold 10px monospace";
        ctx.fillText(isStar ? "★" : "!", sx + (isStar ? 11 : 13), sy - 4 + b);
      }
    });
    SE.drawOverworldSprite(ctx, "player", Math.round(px * TILE_PX - camX), Math.round(py * TILE_PX - camY), state.dir, moveAnim.active ? (moveAnim.stepToggle === 0 ? 1 : 2) : 0, 2, isOutdoorMap(state.mapId) ? (state.vehicle || "foot") : "foot");

    if (mode === "overworld") {
      drawGbcBox(LOGICAL_W - 140, 6, 48, 24, "rgba(248,249,240,0.94)"); ctx.fillStyle = "#14524a"; ctx.font = "bold 9px monospace"; ctx.fillText("MAPA", LOGICAL_W - 129, 21);
      registerHitbox(LOGICAL_W - 140, 6, 48, 24, () => openPauseMenu("map"));
      drawGbcBox(LOGICAL_W - 88, 6, 82, 24, "rgba(248,249,240,0.94)"); ctx.fillStyle = "#1c242b"; ctx.font = "bold 9px monospace"; ctx.fillText(`MENÚ ${state.recruitedIds.length}/${FD.familyRoster.length}`, LOGICAL_W - 82, 21);
      registerHitbox(LOGICAL_W - 88, 6, 82, 24, () => openPauseMenu("menu"));
    }
    if (zoneBanner.timer > 0 && mode === "overworld") { drawGbcBox(8, 6, Math.min(168, zoneBanner.text.length * 6.5 + 16), 24, "#f8f9f0"); ctx.fillStyle = "#14524a"; ctx.font = "bold 9px monospace"; ctx.fillText(zoneBanner.text.slice(0, 23), 14, 21); }
  }

  function renderDialogue() {
    const full = dialogue.queue[dialogue.index] || "", lines = wrapLines(full.slice(0, Math.floor(dialogue.charCount)), 36);
    if (dialogue.speaker) SE.drawBattleSprite(ctx, dialogue.speaker, 14, 134, 60);
    drawGbcBox(8, 200, LOGICAL_W - 16, 80); ctx.fillStyle = "#1a2228"; ctx.font = "bold 12px monospace";
    lines.slice(0, 4).forEach((ln, i) => ctx.fillText(ln, 20, 222 + i * 16));
    if (dialogue.charCount >= full.length && animFrame === 0) { ctx.fillStyle = "#c83355"; ctx.fillText("▼", LOGICAL_W - 26, 270); }
    registerHitbox(0, 0, LOGICAL_W, LOGICAL_H, () => advanceDialogue());
  }

  function renderBattle() {
    const p = getActivePlayer(), e = battle.enemy;
    ctx.fillStyle = "#eef4e8"; ctx.fillRect(0, 0, LOGICAL_W, 192); ctx.fillStyle = "#dde8d5"; ctx.fillRect(0, 82, LOGICAL_W, 24); ctx.fillStyle = "#cddbc4"; ctx.fillRect(0, 152, LOGICAL_W, 40);
    ctx.fillStyle = "#a5bf99"; ctx.beginPath(); ctx.ellipse(244, 96, 48, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(76, 174, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
    const eShake = (battle.shakeTarget === "enemy" && battle.shakeTimer > 0) ? Math.sin(globalTime * 60) * 5 : 0;
    const pShake = (battle.shakeTarget === "player" && battle.shakeTimer > 0) ? Math.sin(globalTime * 60) * 5 : 0;
    const eLunge = (battle.lungeTarget === "enemy" && battle.lungeTimer > 0) ? -10 : 0;
    const pLunge = (battle.lungeTarget === "player" && battle.lungeTimer > 0) ? 10 : 0;
    const eCaff = e.status === "CAFF" ? Math.sin(globalTime * 45) * 1.5 : 0, pCaff = p.status === "CAFF" ? Math.sin(globalTime * 45) * 1.5 : 0;
    if (battle.ballAnim && battle.ballAnim.active) SE.drawMikeball(ctx, 244, 78, 15, battle.ballAnim.locked ? 0 : Math.sin(globalTime * 16) * 0.35, battle.ballAnim.locked);
    else if (e.hp > 0 || battle.shakeTimer > 0) SE.drawBattleSprite(ctx, e, Math.round(212 + eShake + eLunge + eCaff), 30, 64);
    if (p.hp > 0 || battle.shakeTimer > 0) SE.drawBattleSprite(ctx, p, Math.round(44 + pShake + pLunge + pCaff), 108, 64);

    drawGbcBox(8, 10, 166, 56, "#f8f9f0"); ctx.fillStyle = "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText(e.name.slice(0, 16), 16, 25); ctx.textAlign = "right"; ctx.fillText(`Nv${e.level}`, 166, 25); ctx.textAlign = "left";
    drawHpBar(16, 32, 148, 9, battle.enemyHpDraw, e.maxHp); drawTypeBadge(16, 46, e.type); if (e.status) drawStatusBadge(126, 46, e.status);

    drawGbcBox(144, 114, 168, 70, "#f8f9f0"); ctx.fillStyle = "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText(p.name.slice(0, 14), 152, 129); ctx.textAlign = "right"; ctx.fillText(`Nv${p.level}`, 304, 129); ctx.textAlign = "left";
    drawHpBar(152, 136, 150, 9, battle.playerHpDraw, p.maxHp); ctx.fillStyle = "#1c242b"; ctx.font = "bold 10px monospace"; ctx.fillText(`PS ${Math.max(0, Math.round(battle.playerHpDraw))}/${p.maxHp}`, 152, 158);
    if (p.status) drawStatusBadge(264, 148, p.status); else drawTypeBadge(242, 148, p.type);
    ctx.fillStyle = "#cfd8e3"; ctx.fillRect(152, 169, 150, 5); ctx.fillStyle = "#3b82f6"; ctx.fillRect(152, 169, Math.round(150 * Math.min(1, p.xp / Math.max(1, p.nextXp))), 5);

    ctx.fillStyle = "#1c242b"; ctx.fillRect(0, 192, LOGICAL_W, 96);
    if (battle.phase === "message") {
      drawGbcBox(4, 196, LOGICAL_W - 8, 88); const item = battle.msgQueue[0], text = item ? (typeof item === "string" ? item : item.text) : "";
      ctx.fillStyle = "#1a2228"; ctx.font = "bold 12px monospace"; wrapLines(text.slice(0, Math.floor(battle.msgChar)), 36).slice(0, 4).forEach((ln, i) => ctx.fillText(ln, 16, 218 + i * 16));
      if (battle.msgChar >= text.length && animFrame === 0) { ctx.fillStyle = "#c83355"; ctx.fillText("▼", LOGICAL_W - 22, 274); }
      registerHitbox(0, 192, LOGICAL_W, 96, () => advanceBattleMessage());
    } else if (battle.phase === "menu") {
      drawGbcBox(4, 196, 140, 88); ctx.fillStyle = "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText("Què farà", 14, 222); ctx.fillText(`${p.name}?`, 14, 240);
      if (battle.catchableFamilyId) { ctx.fillStyle = "#c83355"; ctx.font = "bold 9px monospace"; ctx.fillText(`Mikeballs: x${state.bag.mikeball || 0}`, 14, 266); }
      drawGbcBox(146, 196, 170, 88);
      ["LLUITAR", "EQUIP", "MOTXILLA", battle.catchableFamilyId ? "MIKEBALL" : "FUGIR"].forEach((lbl, i) => {
        const bx = 154 + (i % 2) * 78, by = 208 + Math.floor(i / 2) * 34, sel = battle.menuCursor === i, isBall = i === 3 && Boolean(battle.catchableFamilyId);
        ctx.fillStyle = sel ? (isBall ? "#ffd6de" : "#d6f2ec") : (isBall ? "#fff0f3" : "#f0f2e8"); ctx.fillRect(bx, by, 74, 28);
        ctx.strokeStyle = sel ? (isBall ? "#c83355" : "#1b6d63") : (isBall ? "#e07a90" : "#b8c0c8"); ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(bx, by, 74, 28);
        ctx.fillStyle = isBall ? "#a61c3c" : (sel ? "#0f3f39" : "#222b33"); ctx.font = "bold 10px monospace"; ctx.fillText((sel ? "▶" : " ") + lbl, bx + 4, by + 18);
        registerHitbox(bx, by, 74, 28, () => { battle.menuCursor = i; selectBattleMainAction(i); });
      });
    } else if (battle.phase === "moves") {
      drawGbcBox(4, 196, LOGICAL_W - 8, 88);
      p.moves.forEach((mv, i) => {
        const bx = 12 + (i % 2) * 148, by = 204 + Math.floor(i / 2) * 28, sel = battle.moveCursor === i;
        ctx.fillStyle = sel ? "#d6f2ec" : "#eff2e8"; ctx.fillRect(bx, by, 144, 24); ctx.strokeStyle = sel ? "#1b6d63" : "#bcc4cc"; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(bx, by, 144, 24);
        ctx.fillStyle = "#1c242b"; ctx.font = "bold 10px monospace"; ctx.fillText((sel ? "▶" : " ") + mv.name.slice(0, 16), bx + 4, by + 15);
        registerHitbox(bx, by, 144, 24, () => { battle.moveCursor = i; selectBattleMove(i); });
      });
      const cur = p.moves[battle.moveCursor];
      if (cur) { drawTypeBadge(12, 265, cur.type); ctx.fillStyle = "#2b3540"; ctx.font = "bold 9px monospace"; ctx.fillText(cur.power > 0 ? `POT ${cur.power}${cur.statusEffect ? " +" + STATUS_INFO[cur.statusEffect].label : ""}` : (cur.healPercent ? "CURA" : cur.selfStatus ? "MILLORA" : "ESTAT"), 96, 274); }
      ctx.fillStyle = "#c83355"; ctx.fillRect(250, 263, 56, 16); ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.fillText("ENRERE", 260, 274);
      registerHitbox(250, 263, 56, 16, () => { AE.sfx.cancel(); battle.phase = "menu"; });
    } else if (battle.phase === "party") {
      drawGbcBox(8, 12, LOGICAL_W - 16, LOGICAL_H - 24, "#f4f6ee"); ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText(battle.forcedSwap ? "TRIA EL SEGÜENT MIKEMON:" : "CANVIAR MIKEMON DE L'EQUIP:", 18, 32);
      state.party.forEach((m, i) => {
        const y = 42 + i * 36, sel = battle.partyCursor === i;
        ctx.fillStyle = sel ? "#d6f2ec" : (m.hp <= 0 ? "#eedede" : "#fff"); ctx.fillRect(16, y, LOGICAL_W - 32, 31); ctx.strokeStyle = sel ? "#1b6d63" : "#bcc4cc"; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(16, y, LOGICAL_W - 32, 31);
        ctx.fillStyle = "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText(`${sel ? "▶" : " "} ${m.name} Nv${m.level}${i === battle.playerIdx ? " (ACT)" : ""}`, 22, y + 13);
        drawHpBar(26, y + 18, 130, 8, m.hp, m.maxHp); ctx.font = "bold 9px monospace"; ctx.fillText(`${m.hp}/${m.maxHp}`, 164, y + 25);
        if (m.status) drawStatusBadge(250, y + 15, m.status); else drawTypeBadge(234, y + 15, m.type);
        registerHitbox(16, y, LOGICAL_W - 32, 31, () => { battle.partyCursor = i; selectBattlePartySwap(i); });
      });
      if (!battle.forcedSwap) { ctx.fillStyle = "#c83355"; ctx.fillRect(LOGICAL_W - 82, 250, 64, 18); ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace"; ctx.fillText("ENRERE", LOGICAL_W - 70, 263); registerHitbox(LOGICAL_W - 82, 250, 64, 18, () => { AE.sfx.cancel(); battle.phase = "menu"; }); }
    } else if (battle.phase === "bag") {
      drawGbcBox(8, 28, LOGICAL_W - 16, LOGICAL_H - 56, "#f4f6ee"); ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText("MOTXILLA (TOCA O PREM A)", 18, 48);
      const list = getUsableBagItems();
      if (!list.length) { ctx.fillStyle = "#5f6c7b"; ctx.font = "bold 11px monospace"; ctx.fillText("No queden berenars!", 24, 96); }
      else list.forEach((item, i) => {
        const y = 60 + i * 44, sel = battle.bagCursor === i;
        ctx.fillStyle = sel ? "#d6f2ec" : "#fff"; ctx.fillRect(18, y, LOGICAL_W - 36, 38); ctx.strokeStyle = sel ? "#1b6d63" : "#bcc4cc"; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(18, y, LOGICAL_W - 36, 38);
        ctx.fillStyle = "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText(`${sel ? "▶" : " "} ${item.name}  x${item.qty}`, 24, y + 15);
        ctx.fillStyle = "#52606d"; ctx.font = "9px monospace"; ctx.fillText(item.description.slice(0, 42), 26, y + 30);
        registerHitbox(18, y, LOGICAL_W - 36, 38, () => { battle.bagCursor = i; selectBattleBagItem(i); });
      });
      ctx.fillStyle = "#c83355"; ctx.fillRect(LOGICAL_W - 82, 232, 64, 18); ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace"; ctx.fillText("ENRERE", LOGICAL_W - 70, 245);
      registerHitbox(LOGICAL_W - 82, 232, 64, 18, () => { AE.sfx.cancel(); battle.phase = "menu"; });
    }
    if (battle.flashTimer > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, battle.flashTimer * 2)})`; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H); }
  }

  function drawBackButton() { ctx.fillStyle = "#c83355"; ctx.fillRect(LOGICAL_W - 82, 248, 64, 20); ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace"; ctx.fillText("ENRERE", LOGICAL_W - 70, 262); registerHitbox(LOGICAL_W - 82, 248, 64, 20, () => pressB()); }

  function renderPause() {
    ctx.fillStyle = "rgba(12, 20, 24, 0.55)"; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    if (pauseState.tab === "menu") {
      drawGbcBox(176, 10, 136, 232);
      PAUSE_ITEMS.forEach((lbl, i) => {
        const y = 22 + i * 26, sel = pauseState.cursor === i, text = lbl === "MOTO" ? (state.vehicle === "moto" ? "MOTO: ON" : state.vehicle === "bike" ? "BICI: ON" : "MOTO/BICI") : lbl;
        ctx.fillStyle = sel ? "#d6f2ec" : "transparent"; ctx.fillRect(184, y - 4, 120, 22);
        ctx.fillStyle = sel ? "#0f3f39" : "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText((sel ? "▶ " : "  ") + text, 188, y + 11);
        registerHitbox(184, y - 4, 120, 22, () => { pauseState.cursor = i; handlePauseConfirm(); });
      });
      drawGbcBox(10, 10, 158, 128); ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText(FD.config.playerName.toUpperCase(), 18, 28);
      ctx.fillStyle = "#5f6c7b"; ctx.font = "bold 8px monospace"; ctx.fillText("AGUILAR 17 · BCN & VILADRAU", 18, 41);
      ctx.fillStyle = "#c83355"; ctx.font = "bold 8px monospace"; ctx.fillText("BBQ·MOTO·BICI·LLUÏSOS", 18, 54);
      ctx.fillStyle = "#2b3540"; ctx.font = "bold 10px monospace";
      ctx.fillText(`Mikemon: ${state.recruitedIds.length}/${FD.familyRoster.length}`, 18, 72);
      ctx.fillText(`Victòries: ${state.stats.battlesWon || 0}`, 18, 89);
      ctx.fillText(`Tallat: ${(state.bag[FD.config.questItemId] || 0) > 0 ? "SÍ" : "NO"}`, 18, 106);
      ctx.fillText(`Cap Final: ${state.flags.victorDefeated ? "VENÇUT!" : "PENDENT"}`, 18, 123);
      return;
    }
    if (pauseState.tab === "party") {
      drawGbcBox(8, 8, LOGICAL_W - 16, LOGICAL_H - 16, "#f4f6ee"); ctx.fillStyle = "#14524a"; ctx.font = "bold 10px monospace";
      ctx.fillText(pauseState.selectedPartyIdx >= 0 ? "TOCA / PREM A PER CANVIAR POSICIÓ" : "EQUIP MIKEMON (TOCA PER ORDENAR)", 18, 28);
      state.party.forEach((m, i) => {
        const y = 38 + i * 36, sel = pauseState.cursor === i, picked = pauseState.selectedPartyIdx === i;
        ctx.fillStyle = picked ? "#ffe8a3" : sel ? "#d6f2ec" : "#fff"; ctx.fillRect(16, y, LOGICAL_W - 32, 31); ctx.strokeStyle = picked ? "#c98a00" : sel ? "#1b6d63" : "#bcc4cc"; ctx.lineWidth = (sel || picked) ? 2 : 1; ctx.strokeRect(16, y, LOGICAL_W - 32, 31);
        ctx.fillStyle = "#1c242b"; ctx.font = "bold 10px monospace"; ctx.fillText(`${i === 0 ? "★" : " "} ${m.name} Nv${m.level}`, 22, y + 13);
        drawHpBar(26, y + 18, 128, 8, m.hp, m.maxHp); ctx.fillText(`${m.hp}/${m.maxHp}`, 160, y + 25); drawTypeBadge(234, y + 15, m.type);
        registerHitbox(16, y, LOGICAL_W - 32, 31, () => { pauseState.cursor = i; handlePauseConfirm(); });
      });
      drawBackButton(); return;
    }
    if (pauseState.tab === "map") {
      drawGbcBox(8, 8, LOGICAL_W - 16, LOGICAL_H - 16, "#f4f6ee");
      const inViladrau = state.mapId === "viladrau" || state.mapId === "viladrau_house", mapObj = inViladrau ? MD.maps.viladrau : MD.maps.overworld, T = MD.T;
      ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText(inViladrau ? "MAPA DE VILADRAU · MONTSENY" : "MAPA DE BARCELONA · MIKEMON", 18, 25);
      const ox = inViladrau ? 40 : 28, oy = 32, cw = inViladrau ? 10 : 6, ch = inViladrau ? 10 : 5;
      ctx.fillStyle = "#1c242b"; ctx.fillRect(ox - 2, oy - 2, mapObj.width * cw + 4, mapObj.height * ch + 4);
      for (let y = 0; y < mapObj.height; y++) for (let x = 0; x < mapObj.width; x++) {
        const t = mapObj.tiles[y][x]; let col = "#78c850";
        if (t === T.WATER) col = "#3b8eea"; else if (t === T.SAND) col = "#f4d58d"; else if (t === T.ROAD || t === T.ROAD_LINE || t === T.CROSSWALK) col = "#464d56";
        else if (t === T.SIDEWALK || t === T.BENCH || t === T.LAMP || t === T.SIGN) col = "#d9d6ca"; else if (t === T.PATH_GRAVEL) col = "#e3cfa3";
        else if (t === T.TREE || t === T.HEDGE || t === T.PALM) col = "#2a7535"; else if (t === T.TALL_GRASS) col = "#4fa332";
        else if (t === T.ROOF_RED || t === T.WALL_BRICK) col = "#c45147"; else if (t === T.ROOF_BLUE || t === T.WALL_CAFE) col = "#2f6b94";
        else if (t === T.ROOF_SLATE || t === T.WALL_SHOP) col = "#b59a7a"; else if (t === T.SAGRADA_TOP || t === T.SAGRADA_BASE || t === T.ERMITA) col = "#e8b44c";
        else if (t === T.TIBIDABO) col = "#ffffff"; else if (t === T.CELEBRATION || t === T.STATION_ARCH) col = "#d93b55"; else if (t === T.DOOR) col = "#ffe66d";
        ctx.fillStyle = col; ctx.fillRect(ox + x * cw, oy + y * ch, cw, ch);
      }
      const labels = inViladrau ? [
        { x: 9, y: 4, txt: "CASA NENÉ i PARE", bg: "#a83c32", fg: "#fff" }, { x: 15, y: 6, txt: "ERMITA EROLA", bg: "#c98a00", fg: "#fff" },
        { x: 2, y: 8, txt: "PRAT GOSSOS", bg: "#2d6e2e", fg: "#fff" }, { x: 2, y: 12, txt: "FONT", bg: "#1b5ea8", fg: "#fff" },
        { x: 9, y: 18, txt: "↓ BARCELONA", bg: "#a61c3c", fg: "#fff" }
      ] : [
        { x: 17, y: 2, txt: "↑ VILADRAU", bg: "#a61c3c", fg: "#fff" }, { x: 2, y: 2, txt: "COLLSEROLA", bg: "#1d5b28", fg: "#fff" },
        { x: 14, y: 6, txt: "AGUILAR 17", bg: "#a83c32", fg: "#fff" }, { x: 27, y: 6, txt: "GUINARDÓ", bg: "#2d6e2e", fg: "#fff" },
        { x: 2, y: 17, txt: "LLUÏSOS", bg: "#2c4c6e", fg: "#fff" }, { x: 24, y: 17, txt: "JAUME CÀNCER", bg: "#a83c32", fg: "#fff" },
        { x: 15, y: 27, txt: "EIXAMPLE", bg: "#4a3f35", fg: "#fff" }, { x: 25, y: 27, txt: "SAGRADA F.", bg: "#9c621c", fg: "#fff" },
        { x: 34, y: 26, txt: "MARAGALL", bg: "#a61c3c", fg: "#fff" }, { x: 1, y: 26, txt: "C/ DOMINICS", bg: "#2c4c6e", fg: "#fff" },
        { x: 2, y: 32, txt: "MONTJUÏC", bg: "#1d5b28", fg: "#fff" }, { x: 15, y: 37, txt: "PLATJA BARCELONETA · MAR", bg: "#1b5ea8", fg: "#fff" }
      ];
      ctx.font = "bold 7px monospace";
      labels.forEach((lb) => { const lx = ox + lb.x * cw, ly = oy + lb.y * ch, w = lb.txt.length * 4.5 + 4; ctx.fillStyle = lb.bg; ctx.fillRect(lx, ly - 6, w, 9); ctx.fillStyle = lb.fg; ctx.fillText(lb.txt, lx + 2, ly + 1); });
      const dot = (gx, gy, col = "#00ff88") => { ctx.fillStyle = col; ctx.fillRect(ox + gx * cw, oy + gy * ch, cw, ch); ctx.strokeStyle = "#111"; ctx.lineWidth = 1; ctx.strokeRect(ox + gx * cw, oy + gy * ch, cw, ch); };
      (mapObj.npcs || []).forEach((npc) => { if (["recruit_talk", "recruit_spar", "recruit_item", "recruit_blessing"].includes(npc.type) && !state.recruitedIds.includes(npc.familyId)) dot(npc.x, npc.y, npc.type === "recruit_blessing" ? "#ffe066" : "#00ff88"); });
      if (!inViladrau) { if (!state.recruitedIds.includes("vera") || !state.recruitedIds.includes("miquel_jr")) dot(18, 8); if (!state.recruitedIds.includes("nuria") || !state.recruitedIds.includes("adria") || !state.recruitedIds.includes("max")) dot(6, 18); }
      else { if (!state.recruitedIds.includes("nene") || !state.recruitedIds.includes("pare_miquel")) dot(12, 7); }
      let px = state.x, py = state.y;
      if (state.mapId === "house") { px = 18; py = 8; } else if (state.mapId === "cafe") { px = 18; py = 19; } else if (state.mapId === "lluisos") { px = 6; py = 18; } else if (state.mapId === "viladrau_house") { px = 12; py = 7; }
      if (animFrame === 0) { ctx.fillStyle = "#ff2e4c"; ctx.beginPath(); ctx.arc(ox + px * cw + cw / 2, oy + py * ch + ch / 2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); }
      ctx.fillStyle = "#ff2e4c"; ctx.fillRect(18, 250, 7, 7); ctx.fillStyle = "#1c242b"; ctx.font = "bold 8px monospace"; ctx.fillText("TU", 28, 257);
      ctx.fillStyle = "#00c96b"; ctx.fillRect(52, 250, 7, 7); ctx.fillStyle = "#1c242b"; ctx.fillText("MIKEMON PER CAPTURAR", 62, 257);
      ctx.fillStyle = "#52606d"; ctx.fillText(`CAPTURATS: ${state.recruitedIds.length}/${FD.familyRoster.length}`, 18, 269);
      drawBackButton(); return;
    }
    if (pauseState.tab === "familydex") {
      drawGbcBox(8, 8, LOGICAL_W - 16, LOGICAL_H - 16, "#f4f6ee");
      const total = FD.familyRoster.length, entry = FD.familyRoster[pauseState.dexIndex], owned = state.recruitedIds.includes(entry.id);
      ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText(`MIKEDEX #${String(pauseState.dexIndex + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`, 18, 28);
      ctx.fillStyle = "#52606d"; ctx.font = "bold 9px monospace"; ctx.fillText(`CAPTURATS: ${state.recruitedIds.length}/${total}`, 196, 28);
      drawGbcBox(18, 38, 76, 76, "#ffffff"); SE.drawBattleSprite(ctx, entry, 24, 44, 64);
      ctx.fillStyle = "#1c242b"; ctx.font = "bold 13px monospace"; ctx.fillText(entry.name.slice(0, 15), 104, 52);
      ctx.fillStyle = "#52606d"; ctx.font = "bold 8px monospace"; ctx.fillText((entry.title || "").slice(0, 26), 104, 64);
      ctx.fillStyle = owned ? "#2a9d8f" : "#c83355"; ctx.font = "bold 9px monospace"; ctx.fillText(owned ? "★ CAPTURAT!" : "○ PER CAPTURAR", 104, 77);
      drawTypeBadge(104, 83, entry.type);
      ctx.fillStyle = "#485460"; ctx.font = "8px monospace"; ctx.fillText(`Lloc: ${(entry.recruitLocation || "").slice(0, 24)}`, 104, 108);
      ctx.fillStyle = "#1c242b"; ctx.font = "bold 10px monospace"; wrapLines(entry.bio || "", 38).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 18, 134 + i * 14));
      ctx.fillStyle = "#14524a"; ctx.fillText("ATACS CARACTERÍSTICS:", 18, 174);
      ctx.fillStyle = "#2b3540"; ctx.font = "10px monospace"; (entry.moves || []).slice(0, 4).forEach((mv, i) => ctx.fillText(`• ${mv.name.slice(0, 17)}`, 20 + (i % 2) * 144, 192 + Math.floor(i / 2) * 18));
      ctx.fillStyle = "#2a9d8f"; ctx.fillRect(18, 248, 58, 20); ctx.fillRect(82, 248, 58, 20); ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.fillText("◀ ANT.", 24, 261); ctx.fillText("SEG. ▶", 90, 261);
      registerHitbox(18, 248, 58, 20, () => handlePauseDir("left")); registerHitbox(82, 248, 58, 20, () => handlePauseDir("right"));
      const pm = SE.getPhotoMode(); ctx.fillStyle = "#3b7dd8"; ctx.fillRect(148, 248, 82, 20); ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.fillText(pm === "hd" ? "FOTO: HD" : "FOTO: GBA", 158, 261);
      registerHitbox(148, 248, 82, 20, () => { AE.sfx.confirm(); SE.setPhotoMode(pm === "hd" ? "gba" : "hd"); });
      drawBackButton(); return;
    }
    if (pauseState.tab === "bag") {
      drawGbcBox(8, 8, LOGICAL_W - 16, LOGICAL_H - 16, "#f4f6ee"); ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText("MOTXILLA (TOCA PER CURAR)", 18, 28);
      const keys = Object.keys(state.bag).filter((k) => state.bag[k] > 0 && FD.items[k]);
      if (!keys.length) { ctx.fillStyle = "#5f6c7b"; ctx.font = "11px monospace"; ctx.fillText("La motxilla és buida!", 24, 70); }
      else keys.slice(0, 5).forEach((k, i) => {
        const item = FD.items[k], y = 38 + i * 40, sel = pauseState.cursor === i;
        ctx.fillStyle = sel ? "#d6f2ec" : "#fff"; ctx.fillRect(18, y, LOGICAL_W - 36, 35); ctx.strokeStyle = sel ? "#1b6d63" : "#bcc4cc"; ctx.strokeRect(18, y, LOGICAL_W - 36, 35);
        ctx.fillStyle = "#1c242b"; ctx.font = "bold 11px monospace"; ctx.fillText(`${item.name}  x${state.bag[k]}`, 26, y + 14);
        ctx.fillStyle = "#52606d"; ctx.font = "9px monospace"; ctx.fillText(item.description.slice(0, 42), 26, y + 28);
        registerHitbox(18, y, LOGICAL_W - 36, 35, () => { pauseState.cursor = i; handlePauseConfirm(); });
      });
      drawBackButton(); return;
    }
    if (pauseState.tab === "quests") {
      drawGbcBox(8, 8, LOGICAL_W - 16, LOGICAL_H - 16, "#f4f6ee"); ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText(`OBJECTIU: FAMÍLIA (${state.recruitedIds.length}/${FD.familyRoster.length})`, 18, 28);
      [
        { done: state.recruitedIds.includes("guillem") && state.recruitedIds.includes("vera") && state.recruitedIds.includes("miquel_jr"), text: "Casa Pairó: Guillem, Vera i Miquel Jr." },
        { done: state.recruitedIds.includes("jon") && state.recruitedIds.includes("gloria") && state.recruitedIds.includes("adam") && state.recruitedIds.includes("avia_magda"), text: "Aguilar 17: Glòria, Adam, Jon i avis" },
        { done: state.recruitedIds.includes("nene") && state.recruitedIds.includes("pare_miquel") && state.recruitedIds.includes("lynn") && state.recruitedIds.includes("guifre"), text: "Viladrau: pares, Lynn i Ermita Erola" },
        { done: state.flags.gerardDefeated && state.recruitedIds.includes("gemma"), text: "Tallat del Bar i captura la Gemma" },
        { done: state.flags.victorDefeated, text: "Derrota l'Inspector Víctor (Maragall)" },
        { done: state.recruitedIds.length >= FD.familyRoster.length, text: `Captura tots ${FD.familyRoster.length} Mikemons (BCN+Viladrau)` }
      ].forEach((g, i) => {
        const y = 46 + i * 32; ctx.fillStyle = g.done ? "#e1f5e8" : "#fff"; ctx.fillRect(16, y - 13, LOGICAL_W - 32, 26); ctx.strokeStyle = g.done ? "#38b04a" : "#cfd8dc"; ctx.strokeRect(16, y - 13, LOGICAL_W - 32, 26);
        ctx.fillStyle = g.done ? "#1e7a34" : "#222b33"; ctx.font = "bold 10px monospace"; ctx.fillText(`${g.done ? "[✓]" : "[ ]"} ${g.text.slice(0, 38)}`, 22, y + 3);
      });
      drawBackButton(); return;
    }
    if (pauseState.tab === "confirm_reset") {
      drawGbcBox(28, 84, 264, 112, "#f8f9f0"); ctx.fillStyle = "#b8293d"; ctx.font = "bold 12px monospace"; ctx.fillText("ESBORRAR LA PARTIDA DESADA?", 46, 112);
      ctx.fillStyle = "#3b4550"; ctx.font = "10px monospace"; ctx.fillText("Començaràs de nou a Aguilar 17.", 54, 132);
      ["SÍ, REINICIA", "NO, CONSERVA"].forEach((lbl, i) => {
        const bx = 42 + i * 122, sel = pauseState.cursor === i; ctx.fillStyle = sel ? (i === 0 ? "#d93b3b" : "#2a9d8f") : "#e4e8ec"; ctx.fillRect(bx, 152, 114, 26);
        ctx.fillStyle = sel ? "#fff" : "#222b33"; ctx.font = "bold 10px monospace"; ctx.fillText(lbl, bx + 12, 169); registerHitbox(bx, 152, 114, 26, () => { pauseState.cursor = i; handlePauseConfirm(); });
      });
    }
  }

  function renderFamilyBox() {
    drawGbcBox(6, 6, LOGICAL_W - 12, LOGICAL_H - 12, "#eef5f2"); ctx.fillStyle = "#14524a"; ctx.font = "bold 11px monospace"; ctx.fillText("PC MIKEMON — CANVIAR EQUIP", 16, 26);
    ctx.fillStyle = boxState.side === "party" ? "#14524a" : "#6b7785"; ctx.font = "bold 10px monospace"; ctx.fillText(`EQUIP (${state.party.length}/${MAX_PARTY})`, 16, 44);
    state.party.forEach((m, i) => {
      const y = 52 + i * 30, sel = boxState.side === "party" && boxState.cursor === i;
      ctx.fillStyle = sel ? "#c9efe6" : "#fff"; ctx.fillRect(14, y, 138, 26); ctx.strokeStyle = sel ? "#14524a" : "#c0cad0"; ctx.strokeRect(14, y, 138, 26);
      ctx.fillStyle = "#1c242b"; ctx.font = "bold 10px monospace"; ctx.fillText(`${m.name.slice(0, 11)} N${m.level}`, 20, y + 16);
      registerHitbox(14, y, 138, 26, () => { boxState.side = "party"; boxState.cursor = i; handleBoxConfirm(); });
    });
    const maxScroll = Math.max(0, state.familyBox.length - 6);
    boxState.scroll = Math.max(0, Math.min(boxState.scroll || 0, maxScroll));
    ctx.fillStyle = boxState.side === "box" ? "#14524a" : "#6b7785"; ctx.fillText(`CAIXA (${state.familyBox.length})`, 164, 44);
    if (state.familyBox.length > 6) {
      ctx.fillStyle = "#2a9d8f"; ctx.fillRect(256, 33, 22, 14); ctx.fillRect(280, 33, 22, 14);
      ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.fillText("▲", 264, 43); ctx.fillText("▼", 288, 43);
      registerHitbox(256, 33, 22, 14, () => { AE.sfx.blip(); boxState.scroll = Math.max(0, boxState.scroll - 6); });
      registerHitbox(280, 33, 22, 14, () => { AE.sfx.blip(); boxState.scroll = Math.min(maxScroll, boxState.scroll + 6); });
    }
    if (!state.familyBox.length) { ctx.fillStyle = "#7a8694"; ctx.font = "9px monospace"; ctx.fillText("Els Mikemon", 166, 72); ctx.fillText("extra surten aquí!", 166, 86); }
    else state.familyBox.slice(boxState.scroll, boxState.scroll + 6).forEach((m, slot) => {
      const realIdx = boxState.scroll + slot, y = 52 + slot * 30, sel = boxState.side === "box" && boxState.cursor === realIdx;
      ctx.fillStyle = sel ? "#c9efe6" : "#fff"; ctx.fillRect(164, y, 138, 26); ctx.strokeStyle = sel ? "#14524a" : "#c0cad0"; ctx.strokeRect(164, y, 138, 26);
      ctx.fillStyle = "#1c242b"; ctx.font = "bold 10px monospace"; ctx.fillText(`${m.name.slice(0, 11)} N${m.level}`, 170, y + 16);
      registerHitbox(164, y, 138, 26, () => { boxState.side = "box"; boxState.cursor = realIdx; handleBoxConfirm(); });
    });
    ctx.fillStyle = "#485460"; ctx.font = "9px monospace"; ctx.fillText("TOCA O PREM A PER MOURE", 16, 260);
    drawBackButton();
  }

  function renderCelebration() {
    ctx.fillStyle = "#1b3a4b"; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    confetti.forEach((c) => { ctx.fillStyle = c.col; ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size); });
    drawGbcBox(14, 18, LOGICAL_W - 28, 250, "#fffdf5", "#f4b942"); ctx.textAlign = "center";
    ctx.fillStyle = "#c83355"; ctx.font = "bold 15px monospace"; ctx.fillText("VICTÒRIA A BARCELONA!", LOGICAL_W / 2, 46);
    ctx.fillStyle = "#14524a"; ctx.font = "bold 10px monospace"; ctx.fillText(FD.config.celebrationName.toUpperCase(), LOGICAL_W / 2, 64);
    const shown = state.party.slice(0, 4), sp = Math.min(68, Math.floor(250 / Math.max(1, shown.length))), sx = Math.round((LOGICAL_W - (shown.length - 1) * sp - 48) / 2);
    shown.forEach((m, i) => SE.drawBattleSprite(ctx, m, sx + i * sp, 80 + (Math.sin(globalTime * 6 + i) > 0 ? 0 : -3), 48));
    ctx.fillStyle = "#222b33"; ctx.font = "bold 11px monospace"; ctx.fillText(`${FD.config.playerName} ha salvat el barri!`, LOGICAL_W / 2, 158);
    ctx.font = "10px monospace"; ctx.fillText(`Mikemon Capturats: ${state.recruitedIds.length} / ${FD.familyRoster.length}`, LOGICAL_W / 2, 182); ctx.fillText(`Combats Guanyats: ${state.stats.battlesWon || 1}`, LOGICAL_W / 2, 198);
    ctx.fillStyle = "#2a9d8f"; ctx.fillRect(70, 218, 180, 32); ctx.fillStyle = "#fff"; ctx.font = "bold 11px monospace"; ctx.fillText("SEGUIR EXPLORANT", LOGICAL_W / 2, 238); ctx.textAlign = "left";
    registerHitbox(70, 218, 180, 32, () => pressA());
  }

  let lastTs = 0;
  function loop(ts) { const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016); lastTs = ts; update(dt); render(); requestAnimationFrame(loop); }
  function update(dt) {
    globalTime += dt; animFrame = Math.floor(globalTime * 2.4) % 2;
    if (walkCooldown > 0) walkCooldown -= dt; if (zoneBanner.timer > 0) zoneBanner.timer -= dt;
    if (saveToastTimer > 0) { saveToastTimer -= dt; if (saveToastTimer <= 0 && saveIndicator) saveIndicator.classList.remove("visible"); }
    if (fadeDir !== 0) { fadeAlpha += fadeDir * dt * 4.2; if (fadeDir === 1 && fadeAlpha >= 1) { fadeAlpha = 1; if (fadeCallback) fadeCallback(); fadeCallback = null; fadeDir = -1; } else if (fadeDir === -1 && fadeAlpha <= 0) { fadeAlpha = 0; fadeDir = 0; } }
    if (mode === "overworld") {
      if (moveAnim.active) {
        const v = isOutdoorMap(state.mapId) ? (state.vehicle || "foot") : "foot", stepDur = v === "moto" ? 0.068 : v === "bike" ? 0.095 : 0.155;
        moveAnim.progress += dt / stepDur;
        if (moveAnim.progress >= 1) { onFinishStep(); if (mode === "overworld" && heldDirs.length > 0) tryMove(heldDirs[0]); }
      } else if (heldDirs.length > 0) tryMove(heldDirs[0]);
    }
    if (mode === "dialogue") { const f = dialogue.queue[dialogue.index] || ""; if (dialogue.charCount < f.length) dialogue.charCount = Math.min(f.length, dialogue.charCount + dt * 52); }
    if (mode === "battle" && battle) {
      if (battle.flashTimer > 0) battle.flashTimer = Math.max(0, battle.flashTimer - dt);
      if (battle.shakeTimer > 0) battle.shakeTimer = Math.max(0, battle.shakeTimer - dt);
      if (battle.lungeTimer > 0) battle.lungeTimer = Math.max(0, battle.lungeTimer - dt);
      battle.playerHpDraw += (getActivePlayer().hp - battle.playerHpDraw) * Math.min(1, dt * 10);
      battle.enemyHpDraw += (battle.enemy.hp - battle.enemyHpDraw) * Math.min(1, dt * 10);
      if (battle.phase === "message" && battle.msgQueue.length > 0) { const it = battle.msgQueue[0], tx = typeof it === "string" ? it : it.text; if (battle.msgChar < tx.length) battle.msgChar = Math.min(tx.length, battle.msgChar + dt * 56); }
    }
    if (mode === "celebration") confetti.forEach((c) => { c.y += c.vy * dt; c.x += c.vx * dt; if (c.y > LOGICAL_H) { c.y = -6; c.x = Math.random() * LOGICAL_W; } });
  }
  function render() {
    hitboxes = []; ctx.setTransform(canvas.width / LOGICAL_W, 0, 0, canvas.height / LOGICAL_H, 0, 0); ctx.imageSmoothingEnabled = false;
    if (mode === "title") renderTitle(); else if (mode === "overworld") renderOverworld(); else if (mode === "dialogue") { renderOverworld(); renderDialogue(); }
    else if (mode === "battle") renderBattle(); else if (mode === "pause") { renderOverworld(); renderPause(); } else if (mode === "familybox") { renderOverworld(); renderFamilyBox(); } else if (mode === "celebration") renderCelebration();
    if (fadeAlpha > 0) { ctx.fillStyle = `rgba(12,16,20,${fadeAlpha})`; ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H); }
  }

  canvas.addEventListener("pointerdown", (ev) => {
    AE.unlock(); const r = canvas.getBoundingClientRect(), cx = ((ev.clientX - r.left) / r.width) * LOGICAL_W, cy = ((ev.clientY - r.top) / r.height) * LOGICAL_H;
    for (let i = hitboxes.length - 1; i >= 0; i--) { const b = hitboxes[i]; if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) { b.onClick(); return; } }
  });
  function bindButton(el, onDown, onUp) {
    if (!el) return;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.classList.add("active"); onDown(); });
    const end = (e) => { e.preventDefault(); el.classList.remove("active"); if (onUp) onUp(); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    el.addEventListener("pointerleave", () => { if (el.classList.contains("active")) { el.classList.remove("active"); if (onUp) onUp(); } });
  }
  ["up", "down", "left", "right"].forEach((d) => bindButton(document.getElementById(`btn-${d}`), () => pressDirection(d), () => releaseDirection(d)));
  bindButton(document.getElementById("btn-a"), () => pressA()); bindButton(document.getElementById("btn-b"), () => pressB());
  bindButton(document.getElementById("btn-start"), () => pressStart()); bindButton(document.getElementById("btn-select"), () => toggleAudioMute());

  function updateMuteUI() { if (!muteBtn) return; const m = AE.isMuted(); muteBtn.textContent = m ? "🔇 SILENCIAT" : "🔊 SO ACTIU"; muteBtn.classList.toggle("is-muted", m); }
  function toggleAudioMute() { AE.unlock(); AE.toggleMute(); updateMuteUI(); saveGame(false); }
  if (muteBtn) muteBtn.addEventListener("click", () => toggleAudioMute());

  const keyMap = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  window.addEventListener("keydown", (e) => {
    if (keyMap[e.code]) { e.preventDefault(); if (!e.repeat) pressDirection(keyMap[e.code]); return; }
    if (["KeyZ", "Enter", "Space"].includes(e.code)) { e.preventDefault(); if (!e.repeat) pressA(); }
    else if (["KeyX", "Escape", "Backspace"].includes(e.code)) { e.preventDefault(); if (!e.repeat) pressB(); }
    else if (e.code === "KeyM") { e.preventDefault(); toggleAudioMute(); }
  });
  window.addEventListener("keyup", (e) => { if (keyMap[e.code]) releaseDirection(keyMap[e.code]); });

  SE.preloadCustomSprites(); hasSaveFile = checkSaveExists(); titleCursor = 0; updateMuteUI();
  if (locationPill) locationPill.textContent = FD.config.neighborhoodName;
  requestAnimationFrame(loop);
})();
