window.MAP_DATA = (function () {
  const T = {
    GRASS: 0, TALL_GRASS: 1, SIDEWALK: 2, ROAD: 3, ROAD_LINE: 4, CROSSWALK: 5,
    TREE: 6, HEDGE: 7, WATER: 8, FLOWER: 9, WALL_BRICK: 10, ROOF_RED: 11,
    WALL_CAFE: 12, ROOF_BLUE: 13, WALL_SHOP: 14, ROOF_SLATE: 15, DOOR: 16,
    WINDOW: 17, FENCE: 18, BENCH: 19, SIGN: 20, LAMP: 21, PATH_GRAVEL: 22,
    STATION_ARCH: 23, CELEBRATION: 24, BBQ: 25, BIKE: 26, MOTO: 27,
    SAND: 28, PALM: 29,
    FLOOR_WOOD: 30, FLOOR_CHECK: 31, WALL_INT: 32, RUG: 33, COUNTER: 34,
    KETTLE: 35, SOFA: 36, TABLE: 37, ESPRESSO: 38, LAPTOP: 39, EXIT_MAT: 40,
    BOOKSHELF: 41, PLANT: 42,
    SAGRADA_TOP: 43, SAGRADA_BASE: 44, TIBIDABO: 45, COURT: 46, HOOP: 47, ERMITA: 48
  };

  const WALKABLE = new Set([
    T.GRASS, T.TALL_GRASS, T.SIDEWALK, T.ROAD, T.ROAD_LINE, T.CROSSWALK,
    T.FLOWER, T.PATH_GRAVEL, T.DOOR, T.CELEBRATION, T.STATION_ARCH, T.SAND,
    T.FLOOR_WOOD, T.FLOOR_CHECK, T.RUG, T.EXIT_MAT, T.COURT
  ]);

  function makeGrid(w, h, fill) { return Array.from({ length: h }, () => Array(w).fill(fill)); }
  function fillRect(g, x, y, w, h, tile) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < g.length && i >= 0 && i < g[0].length) g[j][i] = tile;
  }
  function borderRect(g, x, y, w, h, tile) {
    for (let i = x; i < x + w; i++) { g[y][i] = tile; g[y + h - 1][i] = tile; }
    for (let j = y; j < y + h; j++) { g[j][x] = tile; g[j][x + w - 1] = tile; }
  }

  function buildOverworld() {
    const W = 44, H = 40, g = makeGrid(W, H, T.GRASS);
    fillRect(g, 0, 0, W, 2, T.TREE);
    for (let y = 0; y < H; y++) { g[y][0] = T.TREE; g[y][W - 1] = T.TREE; }
    g[1][5] = T.TIBIDABO; g[1][6] = T.TIBIDABO; g[1][7] = T.TIBIDABO;
    fillRect(g, 2, 2, 40, 1, T.PATH_GRAVEL);
    g[0][19] = T.ROAD; g[0][20] = T.ROAD;
    g[1][19] = T.STATION_ARCH; g[1][20] = T.STATION_ARCH;
    g[2][21] = T.SIGN;
    g[3][2] = T.TREE; g[3][3] = T.TREE; g[3][9] = T.TREE; g[3][10] = T.TREE;

    fillRect(g, 1, 13, 42, 2, T.ROAD); fillRect(g, 1, 12, 42, 1, T.SIDEWALK); fillRect(g, 1, 15, 42, 1, T.SIDEWALK);
    for (let x = 2; x < 42; x += 2) g[13][x] = T.ROAD_LINE;

    fillRect(g, 1, 22, 42, 2, T.ROAD); fillRect(g, 1, 21, 42, 1, T.SIDEWALK); fillRect(g, 1, 24, 42, 1, T.SIDEWALK);
    for (let x = 2; x < 42; x += 2) g[22][x] = T.ROAD_LINE;

    fillRect(g, 6, 32, 36, 2, T.ROAD); fillRect(g, 6, 31, 36, 1, T.SIDEWALK); fillRect(g, 6, 34, 36, 1, T.SIDEWALK);
    for (let x = 7; x < 41; x += 2) g[32][x] = T.ROAD_LINE;

    fillRect(g, 12, 3, 2, 31, T.ROAD); fillRect(g, 11, 3, 1, 31, T.SIDEWALK); fillRect(g, 14, 3, 1, 31, T.SIDEWALK);
    for (let y = 4; y < 32; y += 2) g[y][12] = T.ROAD_LINE;

    fillRect(g, 23, 13, 2, 21, T.ROAD); fillRect(g, 22, 15, 1, 19, T.SIDEWALK); fillRect(g, 25, 15, 1, 19, T.SIDEWALK);
    for (let y = 16; y < 32; y += 2) g[y][23] = T.ROAD_LINE;

    fillRect(g, 33, 3, 2, 31, T.ROAD); fillRect(g, 32, 3, 1, 31, T.SIDEWALK); fillRect(g, 35, 3, 1, 31, T.SIDEWALK);
    for (let y = 4; y < 32; y += 2) g[y][33] = T.ROAD_LINE;

    [[12,13],[23,13],[33,13],[12,22],[23,22],[33,22],[12,32],[23,32],[33,32]].forEach(([ix, iy]) => fillRect(g, ix, iy, 2, 2, T.ROAD));
    [18, 28, 38].forEach((x) => {
      g[13][x] = T.CROSSWALK; g[14][x] = T.CROSSWALK; g[22][x] = T.CROSSWALK; g[23][x] = T.CROSSWALK; g[32][x] = T.CROSSWALK; g[33][x] = T.CROSSWALK;
    });
    g[13][7] = T.CROSSWALK; g[14][7] = T.CROSSWALK; g[22][7] = T.CROSSWALK; g[23][7] = T.CROSSWALK;
    g[18][12] = T.CROSSWALK; g[18][13] = T.CROSSWALK; g[27][23] = T.CROSSWALK; g[27][24] = T.CROSSWALK; g[18][33] = T.CROSSWALK; g[18][34] = T.CROSSWALK;

    fillRect(g, 2, 5, 8, 1, T.PATH_GRAVEL); fillRect(g, 6, 3, 1, 9, T.PATH_GRAVEL);
    fillRect(g, 2, 7, 3, 4, T.TALL_GRASS); fillRect(g, 8, 7, 2, 4, T.TALL_GRASS);
    g[4][3] = T.FLOWER; g[4][4] = T.FLOWER; g[4][8] = T.FLOWER; g[6][8] = T.BENCH; g[10][5] = T.SIGN; g[11][10] = T.LAMP;

    fillRect(g, 15, 3, 10, 9, T.GRASS); fillRect(g, 15, 11, 10, 1, T.FENCE);
    g[11][18] = T.SIDEWALK; g[11][19] = T.SIDEWALK; fillRect(g, 18, 9, 2, 4, T.SIDEWALK);
    fillRect(g, 15, 4, 7, 2, T.ROOF_RED); fillRect(g, 15, 6, 7, 3, T.WALL_BRICK);
    g[7][16] = T.WINDOW; g[7][20] = T.WINDOW; g[8][18] = T.DOOR;
    g[9][15] = T.FLOWER; g[9][16] = T.FLOWER; g[9][21] = T.FLOWER; g[9][22] = T.FLOWER;
    g[4][23] = T.TREE; g[5][23] = T.HEDGE; g[6][23] = T.HEDGE;
    g[10][16] = T.BBQ; g[10][17] = T.SIGN; g[10][20] = T.BIKE; g[12][17] = T.MOTO; g[12][24] = T.LAMP;

    fillRect(g, 26, 3, 16, 9, T.GRASS); fillRect(g, 26, 8, 15, 1, T.PATH_GRAVEL); fillRect(g, 31, 3, 1, 9, T.PATH_GRAVEL);
    fillRect(g, 27, 4, 3, 3, T.TALL_GRASS); fillRect(g, 36, 4, 5, 3, T.TALL_GRASS); fillRect(g, 27, 9, 3, 2, T.TALL_GRASS); fillRect(g, 37, 9, 4, 2, T.TALL_GRASS);
    fillRect(g, 33, 5, 2, 2, T.WATER);
    g[7][28] = T.BENCH; g[7][29] = T.BENCH; g[7][35] = T.FLOWER; g[7][36] = T.FLOWER; g[10][35] = T.FLOWER;
    g[3][33] = T.TREE; g[3][34] = T.TREE; g[11][26] = T.SIGN; g[11][32] = T.LAMP;

    fillRect(g, 1, 15, 10, 7, T.SIDEWALK); fillRect(g, 3, 15, 7, 2, T.ROOF_SLATE); fillRect(g, 3, 17, 7, 2, T.WALL_CAFE);
    g[17][4] = T.WINDOW; g[17][8] = T.WINDOW; g[18][6] = T.DOOR; g[19][5] = T.SIGN;
    g[20][2] = T.BENCH; g[20][3] = T.BENCH; g[20][9] = T.BENCH; g[20][10] = T.BENCH; g[16][2] = T.TREE; g[16][10] = T.TREE; g[21][2] = T.LAMP;

    fillRect(g, 15, 15, 7, 7, T.SIDEWALK); fillRect(g, 15, 15, 7, 2, T.ROOF_BLUE); fillRect(g, 15, 17, 7, 3, T.WALL_CAFE);
    g[18][16] = T.WINDOW; g[18][20] = T.WINDOW; g[19][18] = T.DOOR;
    g[20][15] = T.BENCH; g[20][16] = T.BENCH; g[20][17] = T.SIGN; g[20][20] = T.BENCH; g[20][21] = T.BENCH;

    // Carrer de Jaume Càncer (x:25..32, y:15..21) — Isa, Coro, Roser, Júlia, Manel i els seus fills
    fillRect(g, 25, 15, 8, 7, T.SIDEWALK);
    fillRect(g, 26, 16, 6, 1, T.ROOF_RED);
    fillRect(g, 26, 17, 6, 1, T.WALL_BRICK);
    g[17][27] = T.WINDOW; g[17][29] = T.WINDOW; g[17][31] = T.WINDOW;
    g[18][26] = T.SIGN;
    fillRect(g, 26, 19, 6, 2, T.TALL_GRASS);
    g[15][26] = T.FLOWER; g[15][31] = T.FLOWER;

    fillRect(g, 15, 24, 7, 7, T.SIDEWALK); fillRect(g, 16, 25, 5, 5, T.WALL_SHOP); fillRect(g, 16, 25, 5, 1, T.ROOF_RED);
    fillRect(g, 17, 27, 3, 2, T.GRASS); g[27][18] = T.FLOWER; g[28][18] = T.FLOWER;
    g[25][16] = T.SIDEWALK; g[25][20] = T.SIDEWALK; g[29][16] = T.SIDEWALK; g[29][20] = T.SIDEWALK;
    g[26][17] = T.WINDOW; g[26][19] = T.WINDOW; g[30][18] = T.SIGN;

    fillRect(g, 25, 24, 7, 7, T.SIDEWALK); fillRect(g, 26, 25, 5, 5, T.PATH_GRAVEL);
    fillRect(g, 27, 25, 4, 2, T.SAGRADA_TOP); fillRect(g, 27, 27, 4, 2, T.SAGRADA_BASE);
    g[29][25] = T.WATER; g[30][25] = T.WATER; g[25][25] = T.FLOWER; g[26][25] = T.FLOWER; g[29][28] = T.SIGN; g[30][29] = T.BENCH; g[30][30] = T.BENCH;

    fillRect(g, 35, 15, 8, 16, T.SIDEWALK); fillRect(g, 36, 16, 6, 2, T.ROOF_SLATE); fillRect(g, 36, 18, 6, 1, T.WALL_SHOP);
    g[18][37] = T.WINDOW; g[18][39] = T.WINDOW; g[18][41] = T.WINDOW; g[19][36] = T.SIGN; g[19][41] = T.LAMP;

    fillRect(g, 35, 24, 8, 1, T.FENCE); fillRect(g, 35, 24, 1, 8, T.FENCE); fillRect(g, 35, 31, 8, 1, T.FENCE); fillRect(g, 42, 24, 1, 8, T.FENCE);
    g[24][38] = T.STATION_ARCH; g[24][39] = T.STATION_ARCH; fillRect(g, 36, 25, 6, 6, T.PATH_GRAVEL); fillRect(g, 37, 27, 4, 2, T.CELEBRATION);
    g[26][36] = T.FLOWER; g[26][41] = T.FLOWER; g[29][36] = T.BENCH; g[29][41] = T.BENCH;

    // Carrer dels Dominics (y:24..29) & Montjuïc (y:30..36)
    fillRect(g, 1, 24, 10, 13, T.GRASS);
    fillRect(g, 1, 24, 10, 1, T.SIDEWALK);
    fillRect(g, 2, 25, 8, 1, T.ROOF_BLUE);
    fillRect(g, 2, 26, 8, 1, T.WALL_BRICK);
    g[26][3] = T.WINDOW; g[26][6] = T.WINDOW; g[26][8] = T.WINDOW;
    fillRect(g, 1, 27, 10, 1, T.SIDEWALK);
    g[27][3] = T.SIGN;
    fillRect(g, 5, 28, 2, 4, T.PATH_GRAVEL);
    fillRect(g, 2, 28, 3, 2, T.TALL_GRASS); fillRect(g, 7, 28, 3, 2, T.TALL_GRASS);
    fillRect(g, 2, 30, 3, 2, T.TALL_GRASS); fillRect(g, 7, 30, 3, 2, T.TALL_GRASS);
    fillRect(g, 1, 32, 5, 5, T.TREE); g[31][5] = T.SIGN; g[32][8] = T.FLOWER; g[32][9] = T.FLOWER;

    fillRect(g, 6, 34, 37, 1, T.SIDEWALK); fillRect(g, 6, 35, 37, 2, T.SAND);
    [8, 14, 20, 26, 32, 38].forEach((px) => { g[34][px] = T.PALM; });
    g[35][11] = T.BENCH; g[35][23] = T.SIGN; g[35][35] = T.BENCH;
    fillRect(g, 0, 37, W, 3, T.WATER); fillRect(g, 40, 36, 4, 1, T.WATER); fillRect(g, 0, 36, 3, 1, T.WATER);
    return g;
  }

  function buildViladrau() {
    const W = 24, H = 20, g = makeGrid(W, H, T.GRASS);
    borderRect(g, 0, 0, W, H, T.TREE); fillRect(g, 1, 1, W - 2, 1, T.TREE);
    g[19][11] = T.ROAD; g[19][12] = T.ROAD; g[18][11] = T.STATION_ARCH; g[18][12] = T.STATION_ARCH;
    fillRect(g, 11, 8, 2, 10, T.PATH_GRAVEL); fillRect(g, 3, 9, 18, 1, T.PATH_GRAVEL); fillRect(g, 18, 5, 2, 5, T.PATH_GRAVEL);
    fillRect(g, 9, 3, 7, 2, T.ROOF_RED); fillRect(g, 9, 5, 7, 3, T.WALL_BRICK);
    g[6][10] = T.WINDOW; g[6][14] = T.WINDOW; g[7][12] = T.DOOR; g[8][10] = T.FLOWER; g[8][14] = T.FLOWER; g[8][13] = T.SIGN;
    // Ermita de l'Erola (nord-est de Viladrau)
    fillRect(g, 17, 4, 5, 4, T.PATH_GRAVEL);
    g[3][18] = T.FLOWER; g[3][19] = T.ERMITA; g[3][20] = T.FLOWER;
    g[4][17] = T.FLOWER; g[4][21] = T.FLOWER; g[7][17] = T.FLOWER; g[7][21] = T.FLOWER; g[5][21] = T.SIGN;
    fillRect(g, 3, 10, 3, 2, T.WATER); g[10][6] = T.BENCH; g[11][6] = T.SIGN; g[6][3] = T.FLOWER; g[6][6] = T.FLOWER;
    fillRect(g, 2, 13, 5, 4, T.TALL_GRASS); fillRect(g, 16, 12, 5, 5, T.TALL_GRASS);
    g[17][10] = T.SIGN; g[12][14] = T.BENCH; g[12][15] = T.FLOWER;
    return g;
  }

  function buildHouse() {
    const g = makeGrid(12, 10, T.FLOOR_WOOD); borderRect(g, 0, 0, 12, 10, T.WALL_INT); fillRect(g, 1, 1, 10, 1, T.WALL_INT);
    g[1][3] = T.WINDOW; g[1][8] = T.WINDOW; fillRect(g, 4, 4, 4, 3, T.RUG);
    g[2][2] = T.COUNTER; g[2][3] = T.KETTLE; g[2][4] = T.COUNTER; g[3][7] = T.SOFA; g[3][8] = T.SOFA;
    g[2][10] = T.LAPTOP; g[2][9] = T.BOOKSHELF; g[7][1] = T.PLANT; g[7][10] = T.PLANT; g[8][5] = T.EXIT_MAT; g[8][6] = T.EXIT_MAT;
    return g;
  }
  function buildCafe() {
    const g = makeGrid(14, 12, T.FLOOR_CHECK); borderRect(g, 0, 0, 14, 12, T.WALL_INT); fillRect(g, 1, 1, 12, 1, T.WALL_INT);
    g[1][3] = T.WINDOW; g[1][10] = T.WINDOW; fillRect(g, 3, 3, 8, 1, T.COUNTER); g[3][6] = T.ESPRESSO; g[3][7] = T.ESPRESSO;
    g[6][2] = T.TABLE; g[6][3] = T.TABLE; g[8][2] = T.TABLE; g[8][3] = T.TABLE; g[6][10] = T.TABLE; g[6][11] = T.TABLE; g[8][10] = T.TABLE; g[8][11] = T.TABLE;
    g[9][1] = T.PLANT; g[9][12] = T.PLANT; g[10][6] = T.EXIT_MAT; g[10][7] = T.EXIT_MAT;
    return g;
  }
  function buildLluisos() {
    const g = makeGrid(14, 12, T.COURT); borderRect(g, 0, 0, 14, 12, T.WALL_INT); fillRect(g, 1, 1, 12, 1, T.WALL_INT);
    g[1][3] = T.WINDOW; g[1][10] = T.WINDOW; g[2][6] = T.HOOP; g[2][7] = T.HOOP;
    fillRect(g, 1, 4, 2, 4, T.COUNTER); g[5][1] = T.ESPRESSO; g[4][12] = T.BENCH; g[5][12] = T.BENCH; g[6][12] = T.BENCH;
    g[9][1] = T.PLANT; g[9][12] = T.PLANT; g[10][6] = T.EXIT_MAT; g[10][7] = T.EXIT_MAT;
    return g;
  }

  function getOverworldZone(x, y) {
    if (y <= 2) return "Collserola · Cap a Viladrau";
    if (y >= 34) return "Platja Barceloneta";
    if (x <= 11 && y <= 12) return "Parc Güell · Collserola";
    if (x <= 11 && y <= 22) return "Lluïsos de Gràcia";
    if (x <= 11 && y >= 23 && y <= 29) return "Carrer dels Dominics";
    if (x <= 11 && y >= 30) return "Montjuïc";
    if (x >= 14 && x <= 25 && y <= 13) return "Aguilar 17 · Font d'en Fargues";
    if (x >= 26 && y <= 13) return "Parc del Guinardó";
    if (x >= 14 && x <= 22 && y <= 22) return "Bar Font d'en Fargues";
    if (x >= 25 && x <= 32 && y >= 15 && y <= 21) return "Carrer de Jaume Càncer";
    if (x >= 25 && x <= 32 && y >= 24 && y <= 31) return "Sagrada Família";
    if (x >= 14 && x <= 32 && y >= 22) return "L'Eixample";
    if (x >= 35 && y >= 24) return "Metro Maragall";
    if (x >= 33) return "Passeig Maragall";
    return "Barcelona";
  }

  function getWildZone(mapId, x, y) {
    if (mapId === "viladrau") return "viladrau";
    if (x <= 12 && y <= 14) return "parc_guell";
    if (x <= 12 && y >= 24 && y <= 29) return "dominics";
    if (x <= 12 && y >= 30) return "montjuic";
    if (x >= 25 && x <= 32 && y >= 15 && y <= 21) return "jaume_cancer";
    return "guinardo";
  }

  const maps = {
    overworld: {
      id: "overworld", name: "Barcelona", width: 44, height: 40, tiles: buildOverworld(), hasEncounters: true,
      warps: [
        { x: 18, y: 8, toMap: "house", toX: 5, toY: 7, dir: "up" },
        { x: 18, y: 19, toMap: "cafe", toX: 6, toY: 9, dir: "up" },
        { x: 6, y: 18, toMap: "lluisos", toX: 6, toY: 9, dir: "up" },
        { x: 19, y: 1, toMap: "viladrau", toX: 11, toY: 17, dir: "up" },
        { x: 20, y: 1, toMap: "viladrau", toX: 12, toY: 17, dir: "up" }
      ],
      interactables: [
        { x: 16, y: 10, type: "bbq", label: "Barbacoa" },
        { x: 20, y: 10, type: "bike", label: "Bicicleta" },
        { x: 17, y: 12, type: "moto", label: "Moto" }
      ],
      signs: [
        { x: 21, y: 2, text: () => "↑ CARRETERA DE VILADRAU (MONTSENY) — Visita la casa de la Nené i en Pare Miquel (antiga casa de l'Àvia Roser i l'Avi Manel), la gossa Lynn, l'Erola i en Magí (de NY), i l'Ermita de l'Erola!" },
        { x: 17, y: 10, text: () => "CARRER D'AGUILAR, 17 — Casa històrica de l'Àvia Magda i l'Avi Miquel! A dalt hi viuen la Tieta Glòria, l'Adam i en Jon, i a baix en Miquel i família. Al jardí tens la Barbacoa, la bici i la MOTO!" },
        { x: 26, y: 11, text: () => "PARC DEL GUINARDÓ — A l'herba alta hi passegen en Martí, la Blanca i en Lluís! Just al sud tens Carrer de Jaume Càncer!" },
        { x: 17, y: 20, text: () => "BAR FONT D'EN FARGUES — Dins hi ha en Gerard el Colador bloquejant el Tallat de Civada de la Gemma!" },
        { x: 26, y: 18, text: () => "CARRER DE JAUME CÀNCER — Aquí viuen la Tieta Isa, en Coro, la Roser, la Júlia i en Manel! Al jardí d'aquí davant hi juguen l'Ona, la Maia, en Nil i la Gina!" },
        { x: 5, y: 19, text: () => "PLAÇA DEL NORD — LLUÏSOS DE GRÀCIA (1855). Entra a veure la Núria i l'Adrià (vinguts de Londres!), en Max i la colla!" },
        { x: 18, y: 30, text: () => "L'EIXAMPLE — Illes amb xamfrans! Per aquí passegen la Tieta Eli, la Marteta, la Tieta Magda i en Rafa." },
        { x: 28, y: 29, text: () => "BASÍLICA DE LA SAGRADA FAMÍLIA — Aquí t'espera la Georgina!" },
        { x: 36, y: 19, text: () => "PASSEIG MARAGALL -> La Gemma espera el seu Tallat de Civada; al sud, l'Inspector Víctor!" },
        { x: 5, y: 10, text: () => "PARC GÜELL / COLLSEROLA — Al mirador brilla en Tió David; aquí han vingut la Paula i en Luis (de Luxemburg) i a l'herba juguen l'Aleu i en Quim (de Londres) i en Bernat, en Pau i la Vega!" },
        { x: 3, y: 27, text: () => "CARRER DELS DOMINICS — Aquí viuen la Tieta Terry, en Pablo, la Mar i en Javin! Al jardí del costat hi trobaràs en Pere, la Isabel, la Teresa, l'Iu, la Paty i en Jan!" },
        { x: 5, y: 31, text: () => "MONTJUÏC — A l'herba alta s'amaguen els Mikemons més rars: la Tieta Carmen i el llegendari rebel Manolo!" },
        { x: 23, y: 35, text: () => "PLATJA DE LA BARCELONETA — En Jordi i l'Ester gaudeixen del sol vora el mar!" }
      ],
      pickups: [
        { id: "pickup_park_botifarra", x: 39, y: 7, itemId: "botifarra", qty: 2 },
        { id: "pickup_bar_llet", x: 14, y: 20, itemId: "cafe_llet", qty: 2 },
        { id: "pickup_maragall_galetes", x: 41, y: 20, itemId: "galetes", qty: 2 },
        { id: "pickup_platja_botifarra", x: 18, y: 35, itemId: "botifarra", qty: 2 },
        { id: "pickup_montjuic_balls", x: 9, y: 31, itemId: "mikeball", qty: 10 }
      ],
      npcs: [
        { id: "npc_avia_magda", familyId: "avia_magda", name: "Àvia Magda", spriteKey: "avia_magda", x: 15, y: 12, dir: "down", type: "recruit_talk" },
        { id: "npc_avi_miquel", familyId: "avi_miquel", name: "Avi Miquel", spriteKey: "avi_miquel", x: 16, y: 12, dir: "down", type: "recruit_talk" },
        { id: "npc_jon", familyId: "jon", name: "Jon", spriteKey: "jon", x: 20, y: 12, dir: "down", type: "recruit_talk" },
        { id: "npc_gloria", familyId: "gloria", name: "Tieta Glòria", spriteKey: "gloria", x: 21, y: 12, dir: "down", type: "recruit_talk" },
        { id: "npc_adam", familyId: "adam", name: "Adam", spriteKey: "adam", x: 22, y: 12, dir: "down", type: "recruit_talk" },
        { id: "npc_david", familyId: "david", name: "Tió David", spriteKey: "david", x: 6, y: 4, dir: "down", type: "recruit_blessing" },
        { id: "npc_paula", familyId: "paula", name: "Paula", spriteKey: "paula", x: 7, y: 5, dir: "down", type: "recruit_talk" },
        { id: "npc_luis", familyId: "luis", name: "Luis", spriteKey: "luis", x: 8, y: 5, dir: "down", type: "recruit_talk" },
        { id: "npc_isa", familyId: "isa", name: "Tieta Isa", spriteKey: "isa", x: 27, y: 18, dir: "down", type: "recruit_talk" },
        { id: "npc_coro", familyId: "coro", name: "Coro", spriteKey: "coro", x: 28, y: 18, dir: "down", type: "recruit_talk" },
        { id: "npc_roser_cosina", familyId: "roser_cosina", name: "Roser", spriteKey: "roser_cosina", x: 29, y: 18, dir: "down", type: "recruit_talk" },
        { id: "npc_julia", familyId: "julia", name: "Júlia", spriteKey: "julia", x: 30, y: 18, dir: "down", type: "recruit_talk" },
        { id: "npc_manel_julia", familyId: "manel_julia", name: "Manel", spriteKey: "manel_julia", x: 31, y: 18, dir: "down", type: "recruit_talk" },
        { id: "npc_eli", familyId: "eli", name: "Tieta Eli", spriteKey: "eli", x: 17, y: 24, dir: "down", type: "recruit_talk" },
        { id: "npc_marteta", familyId: "marteta", name: "Marteta", spriteKey: "marteta", x: 19, y: 24, dir: "down", type: "recruit_talk" },
        { id: "npc_tieta_magda", familyId: "tieta_magda", name: "Tieta Magda", spriteKey: "tieta_magda", x: 17, y: 30, dir: "down", type: "recruit_talk" },
        { id: "npc_rafa", familyId: "rafa", name: "Rafa", spriteKey: "rafa", x: 19, y: 30, dir: "down", type: "recruit_talk" },
        { id: "npc_georgina", familyId: "georgina", name: "Georgina", spriteKey: "georgina", x: 26, y: 29, dir: "down", type: "recruit_talk" },
        { id: "npc_gemma", familyId: "gemma", name: "Gemma", spriteKey: "gemma", x: 37, y: 20, dir: "down", type: "recruit_item" },
        { id: "npc_victor", bossId: "inspector_victor", name: "Inspector Víctor", spriteKey: "warden_victor", x: 38, y: 24, dir: "up", type: "final_boss" },
        { id: "npc_celebration", name: "Trofeu de Celebració", spriteKey: "trophy", x: 39, y: 28, dir: "down", type: "celebration" },
        { id: "npc_terry", familyId: "terry", name: "Tieta Terry", spriteKey: "terry", x: 5, y: 27, dir: "down", type: "recruit_talk" },
        { id: "npc_pablo", familyId: "pablo", name: "Pablo", spriteKey: "pablo", x: 6, y: 27, dir: "down", type: "recruit_talk" },
        { id: "npc_mar", familyId: "mar", name: "Mar", spriteKey: "mar", x: 8, y: 27, dir: "down", type: "recruit_talk" },
        { id: "npc_javin", familyId: "javin", name: "Javin", spriteKey: "javin", x: 9, y: 27, dir: "down", type: "recruit_talk" },
        { id: "npc_jordi", familyId: "jordi", name: "Jordi", spriteKey: "jordi", x: 12, y: 35, dir: "down", type: "recruit_talk" },
        { id: "npc_ester", familyId: "ester", name: "Ester", spriteKey: "ester", x: 13, y: 35, dir: "down", type: "recruit_talk" }
      ]
    },
    viladrau: {
      id: "viladrau", name: "Viladrau (Montseny)", width: 24, height: 20, tiles: buildViladrau(), hasEncounters: true,
      warps: [
        { x: 12, y: 7, toMap: "viladrau_house", toX: 5, toY: 7, dir: "up" },
        { x: 11, y: 18, toMap: "overworld", toX: 19, toY: 2, dir: "down" },
        { x: 12, y: 18, toMap: "overworld", toX: 20, toY: 2, dir: "down" }
      ],
      interactables: [],
      signs: [
        { x: 13, y: 8, text: () => "CASA DE LA NENÉ I EN PARE MIQUEL — La casa històrica de l'Àvia Roser i l'Avi Manel a Viladrau! Entra a saludar els pares, la gossa Lynn i descansar!" },
        { x: 21, y: 5, text: () => "ERMITA DE L'EROLA (VILADRAU) — Un racó de pau al Montseny on brilla per sempre en Guifré (2023), l'estrella de l'Erola i de tota la família." },
        { x: 6, y: 11, text: () => "FONT DE VILADRAU — Aigua fresca del Montseny! Al prat del nord hi brillen els records d'en Plank i en Darwin, els gossos de la casa." },
        { x: 10, y: 17, text: () => "↓ CAP A BARCELONA — Carretera directa en moto fins a Collserola i Carrer d'Aguilar, 17!" }
      ],
      pickups: [
        { id: "pickup_viladrau_balls", x: 4, y: 14, itemId: "mikeball", qty: 10 },
        { id: "pickup_viladrau_botifarra", x: 20, y: 14, itemId: "botifarra", qty: 2 }
      ],
      npcs: [
        { id: "npc_lynn", familyId: "lynn", name: "Lynn", spriteKey: "lynn", x: 11, y: 8, dir: "down", type: "recruit_talk" },
        { id: "npc_plank", familyId: "plank", name: "Plank", spriteKey: "plank", x: 4, y: 7, dir: "down", type: "recruit_blessing" },
        { id: "npc_darwin", familyId: "darwin", name: "Darwin", spriteKey: "darwin", x: 5, y: 7, dir: "down", type: "recruit_blessing" },
        { id: "npc_erola", familyId: "erola", name: "Erola", spriteKey: "erola", x: 8, y: 9, dir: "down", type: "recruit_talk" },
        { id: "npc_magi", familyId: "magi", name: "Magí", spriteKey: "magi", x: 9, y: 9, dir: "down", type: "recruit_talk" },
        { id: "npc_guifre", familyId: "guifre", name: "Guifré", spriteKey: "guifre", x: 19, y: 5, dir: "down", type: "recruit_blessing" },
        { id: "npc_avia_roser", familyId: "avia_roser", name: "Àvia Roser", spriteKey: "avia_roser", x: 15, y: 10, dir: "down", type: "recruit_talk" },
        { id: "npc_avi_manel", familyId: "avi_manel", name: "Avi Manel", spriteKey: "avi_manel", x: 16, y: 10, dir: "down", type: "recruit_talk" }
      ]
    },
    viladrau_house: {
      id: "viladrau_house", name: "Casa dels Pares (Viladrau)", width: 12, height: 10, tiles: buildHouse(), hasEncounters: false,
      warps: [{ x: 5, y: 8, toMap: "viladrau", toX: 12, toY: 8, dir: "down" }, { x: 6, y: 8, toMap: "viladrau", toX: 12, toY: 8, dir: "down" }],
      interactables: [{ x: 3, y: 2, type: "heal", label: "Cuina de Viladrau" }, { x: 7, y: 3, type: "heal", label: "Sofà" }, { x: 8, y: 3, type: "heal", label: "Sofà" }, { x: 10, y: 2, type: "family_box", label: "PC Mikemon" }],
      signs: [{ x: 9, y: 2, text: () => "Fotos de l'Àvia Roser, l'Avi Manel, la Lynn, en Plank i en Darwin al saló de Viladrau! La cuina de la Nené cura al 100% i recarrega 20 Mikeballs." }],
      pickups: [],
      npcs: [
        { id: "npc_nene", familyId: "nene", name: "Nené", spriteKey: "nene", x: 4, y: 5, dir: "down", type: "recruit_talk" },
        { id: "npc_pare_miquel", familyId: "pare_miquel", name: "Pare Miquel", spriteKey: "pare_miquel", x: 7, y: 5, dir: "down", type: "recruit_talk" }
      ]
    },
    house: {
      id: "house", name: "Aguilar 17 (Casa Pairó)", width: 12, height: 10, tiles: buildHouse(), hasEncounters: false,
      warps: [{ x: 5, y: 8, toMap: "overworld", toX: 18, toY: 9, dir: "down" }, { x: 6, y: 8, toMap: "overworld", toX: 18, toY: 9, dir: "down" }],
      interactables: [{ x: 3, y: 2, type: "heal", label: "Cuina" }, { x: 7, y: 3, type: "heal", label: "Sofà" }, { x: 8, y: 3, type: "heal", label: "Sofà" }, { x: 10, y: 2, type: "family_box", label: "PC Mikemon" }],
      signs: [{ x: 9, y: 2, text: () => "Prestatgeria d'Aguilar 17 — la històrica casa de l'Àvia Magda i l'Avi Miquel, ara plena de receptes d'en Miquel i fotos de tota la família!" }],
      pickups: [],
      npcs: [
        { id: "npc_vera", familyId: "vera", name: "Vera", spriteKey: "vera", x: 3, y: 5, dir: "right", type: "recruit_talk" },
        { id: "npc_miquel_jr", familyId: "miquel_jr", name: "Miquel Jr.", spriteKey: "miquel_jr", x: 8, y: 5, dir: "left", type: "recruit_spar" }
      ]
    },
    cafe: {
      id: "cafe", name: "Bar Font d'en Fargues", width: 14, height: 12, tiles: buildCafe(), hasEncounters: false,
      warps: [{ x: 6, y: 10, toMap: "overworld", toX: 18, toY: 20, dir: "down" }, { x: 7, y: 10, toMap: "overworld", toX: 18, toY: 20, dir: "down" }],
      interactables: [], signs: [], pickups: [],
      npcs: [
        { id: "npc_barista", name: "Cambrera Laia", spriteKey: "barista", x: 6, y: 2, dir: "down", type: "barista" },
        { id: "npc_gerard", bossId: "gerard", name: "Gerard el Colador", spriteKey: "gerald", x: 6, y: 4, dir: "down", type: "mini_boss" },
        { id: "npc_lluisos_bar", name: "Colla dels Lluïsos", spriteKey: "walker", x: 3, y: 7, dir: "right", type: "chat", lines: ["COLLA DELS LLUÏSOS: Eeei Miquel! Als Lluïsos de Gràcia (a l'oest) t'esperen la Núria i l'Adrià, acabats d'arribar de Londres, amb en Max!", "I just a l'est, a Carrer de Jaume Càncer, hi tens tota la família de la Tieta Isa!"] }
      ]
    },
    lluisos: {
      id: "lluisos", name: "Lluïsos de Gràcia", width: 14, height: 12, tiles: buildLluisos(), hasEncounters: false,
      warps: [{ x: 6, y: 10, toMap: "overworld", toX: 6, toY: 19, dir: "down" }, { x: 7, y: 10, toMap: "overworld", toX: 6, toY: 19, dir: "down" }],
      interactables: [], signs: [], pickups: [],
      npcs: [
        { id: "npc_nuria", familyId: "nuria", name: "Núria", spriteKey: "nuria", x: 9, y: 5, dir: "down", type: "recruit_talk" },
        { id: "npc_adria", familyId: "adria", name: "Adrià", spriteKey: "adria", x: 10, y: 5, dir: "down", type: "recruit_talk" },
        { id: "npc_max", familyId: "max", name: "Max", spriteKey: "max", x: 8, y: 7, dir: "left", type: "recruit_talk" },
        { id: "npc_lluisos_amic1", name: "Amics dels Lluïsos", spriteKey: "walker", x: 5, y: 5, dir: "down", type: "chat", lines: ["AMICS DELS LLUÏSOS: Eeei Miquel! Benvingut a la pista coberta dels Lluïsos de Gràcia!", "Quan derrotis l'Inspector Víctor a Metro Maragall, pugem tota la colla cap a Aguilar 17 a menjar botifarres!"] },
        { id: "npc_lluisos_amic2", name: "Equip Lluïsos", spriteKey: "barista", x: 3, y: 5, dir: "right", type: "chat", lines: ["EQUIP LLUÏSOS: Has pujat ja en moto fins a VILADRAU (per l'arc del nord de Collserola)?", "Allà t'esperen la Nené, en Pare Miquel, la Lynn, l'Erola i en Magí (de Nova York), l'Ermita de l'Erola amb en Guifré i els avis Roser i Manel!"] }
      ]
    }
  };
  return { T, WALKABLE, maps, getOverworldZone, getWildZone };
})();
