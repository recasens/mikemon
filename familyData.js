window.FAMILY_DATA = (function () {
  function makeMember(cfg) {
    const typeMoves = {
      CAFEÏNA: [
        { name: "Cafè de Família", type: "CAFEÏNA", power: 54, accuracy: 95, flavor: "serveix un cafè ben carregat que desperta tothom!" },
        { name: "Dosi d'Energia", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.28, flavor: "agafa energia extra per continuar el dia!" },
        { name: "Xerrada Llarga", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 40, flavor: "explica una anècdota familiar interminable!" },
        { name: "Abraçada Càlida", type: "BERENAR", power: 44, accuracy: 96, drainRatio: 0.4, flavor: "dóna una abraçada plena d'estima i recupera forces!" }
      ],
      CAOS: [
        { name: "Cursa Boja", type: "CAOS", power: 54, accuracy: 95, flavor: "corre amunt i avall sense parar!" },
        { name: "Rialla Contagiosa", type: "ACUDIT", power: 44, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "fa riure tant que el rival perd la concentració!" },
        { name: "Remolí Familiar", type: "CAOS", power: 60, accuracy: 90, flavor: "munta un sarau divertidíssim en tres segons!" },
        { name: "Galeta Ràpida", type: "BERENAR", power: 38, accuracy: 96, drainRatio: 0.45, flavor: "agafa una galeta al vol i recupera PS!" }
      ],
      BERENAR: [
        { name: "Pa amb Xocolata", type: "BERENAR", power: 52, accuracy: 95, flavor: "treu el millor berenar de la motxilla!" },
        { name: "Ulls Irresistibles", type: "BERENAR", power: 0, accuracy: 95, statusEffect: "GUILT", statusChance: 100, flavor: "posa una cara tan tendra que desarma tothom!" },
        { name: "Berenar Secret", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.46, cureStatus: true, flavor: "comparteix menjar casolà i recupera forces!" },
        { name: "Festa de Diumenge", type: "CAOS", power: 56, accuracy: 92, flavor: "porta l'alegria d'un dinar familiar!" }
      ],
      ACUDIT: [
        { name: "Acudit de Sobretaula", type: "ACUDIT", power: 54, accuracy: 95, flavor: "deixa anar un acudit clàssic de dinar de Nadal!" },
        { name: "Broma Inesperada", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "descol·loca completament el rival!" },
        { name: "Complicitat", type: "BERENAR", power: 48, accuracy: 95, drainRatio: 0.35, flavor: "pica l'ullet i suma forces amb l'equip!" },
        { name: "Cop d'Enginy", type: "ACUDIT", power: 60, accuracy: 92, flavor: "respon amb una frase brillant impossible de superar!" }
      ],
      NORMES: [
        { name: "Consell Savi", type: "NORMES", power: 56, accuracy: 96, statusEffect: "GUILT", statusChance: 40, flavor: "dóna un consell ple de seny i experiència!" },
        { name: "Organització Pro", type: "NORMES", power: 62, accuracy: 92, flavor: "posa ordre a tota la família en un tres i no res!" },
        { name: "Tupper Casolà", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.46, cureStatus: true, flavor: "obre un tupper fet amb amor que ho cura tot!" },
        { name: "Bona Educació", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 35, flavor: "somriu educadament i descol·loca el rival!" }
      ],
      RONDINA: [
        { name: "Història Rebel", type: "RONDINA", power: 58, accuracy: 92, flavor: "explica una batallita que deixa tothom bocabadat!" },
        { name: "Desaparició Ninja", type: "CAOS", power: 48, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "s'esmuny entre la multitud de Barcelona!" },
        { name: "Mirada Misteriosa", type: "RONDINA", power: 52, accuracy: 94, statusEffect: "GUILT", statusChance: 40, flavor: "llança una mirada plena de misteri!" },
        { name: "Cop Sorpresa", type: "CAOS", power: 62, accuracy: 88, flavor: "apareix quan menys t'ho esperes!" }
      ]
    };
    const baseByLv = (lv) => ({ hp: 32 + lv * 2, atk: 12 + Math.round(lv * 0.7), def: 11 + Math.round(lv * 0.6), spd: 12 + Math.round(lv * 0.6) });
    const lv = cfg.startLevel || 6;
    return {
      id: cfg.id, name: cfg.name, title: cfg.title, branch: cfg.branch || "Família",
      type: cfg.type || "BERENAR", starter: Boolean(cfg.starter), recruitMethod: cfg.recruitMethod || "talk",
      requiredItem: cfg.requiredItem || undefined, wildZones: cfg.wildZones || undefined,
      peacefulJoin: Boolean(cfg.peacefulJoin), recruitLocation: cfg.recruitLocation || "Barcelona",
      spriteKey: cfg.spriteKey || cfg.id, spritePath: cfg.spritePath || "", startLevel: lv,
      baseStats: cfg.baseStats || baseByLv(lv), bio: cfg.bio,
      dialogue: cfg.dialogue || {
        beforeJoin: [
          `${cfg.name.toUpperCase()}: Ei Miquel! Quina alegria veure't per ${cfg.recruitLocation}!`,
          `Vinga, llança una Mikeball i apunta'm a la Mikedex familiar per la Barbacoa d'Aguilar 17!`
        ],
        afterJoin: `${cfg.name} s'ha unit a la teva Mikedex familiar!`
      },
      moves: cfg.moves || typeMoves[cfg.type || "BERENAR"]
    };
  }

  const familyRoster = [
    makeMember({
      id: "guillem", name: "Guillem", title: "Fill Petit (6 anys)", branch: "Casa Pairó",
      type: "CAOS", starter: true, recruitMethod: "starter", recruitLocation: "Aguilar 17",
      startLevel: 5, baseStats: { hp: 34, atk: 14, def: 10, spd: 16 },
      bio: "6 anys d'energia pura! Puja les costes d'Aguilar 17 corrent sense cansar-se.",
      moves: [
        { name: "Cursa Boja", type: "CAOS", power: 45, accuracy: 95, flavor: "corre pel passadís d'Aguilar 17 a tota velocitat!" },
        { name: "Per Què? x100", type: "ACUDIT", power: 0, accuracy: 95, statusEffect: "CONF", statusChance: 100, flavor: "pregunta 'I per què?' cent vegades seguides!" },
        { name: "Pluja de LEGO", type: "CAOS", power: 56, accuracy: 90, flavor: "escampa peces de LEGO just on toca trepitjar!" },
        { name: "Galeta Ràpida", type: "BERENAR", power: 38, accuracy: 95, drainRatio: 0.45, flavor: "mossega una galeta en ple combat i recupera forces!" }
      ]
    }),
    makeMember({
      id: "vera", name: "Vera", title: "Filla (8 anys)", branch: "Casa Pairó",
      type: "BERENAR", recruitLocation: "Aguilar 17 (casa)",
      startLevel: 5, baseStats: { hp: 37, atk: 15, def: 12, spd: 15 },
      bio: "8 anys! Imparable entre tombarelles i purpurina. Sempre a punt amb en Guillem i en Miquel Jr.!",
      dialogue: {
        beforeJoin: [
          "VERA: Papa! Quina sort que hagis agafat en Guillem! Abans de sortir d'Aguilar 17 m'has d'agafar a mi i a en Miquel Jr.!",
          "L'Inspector Víctor ha tallat el Metro Maragall abans de la teva Barbacoa Familiar!",
          "Captura'm amb una Mikeball i els tres fills t'acompanyarem a rescatar tota la família!"
        ],
        afterJoin: "La VERA (8 anys) s'ha unit al teu equip de Mikemon!"
      },
      moves: [
        { name: "Roda Gimnàstica", type: "CAOS", power: 54, accuracy: 94, flavor: "fa tres tombarelles seguides pel menjador d'Aguilar 17!" },
        { name: "Si Us Plau Papa", type: "BERENAR", power: 0, accuracy: 95, statusEffect: "GUILT", statusChance: 100, flavor: "posa uns ulls irresistibles que desarmen tothom!" },
        { name: "Pols Purpurina", type: "BERENAR", power: 48, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "omple de purpurina brillant fins i tot el rival!" },
        { name: "Berenar Secret", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.48, cureStatus: true, flavor: "treu un entrepà de xocolata de la motxilla!" }
      ]
    }),
    makeMember({
      id: "miquel_jr", name: "Miquel Jr.", title: "Fill Gran (12 anys)", branch: "Casa Pairó",
      type: "ACUDIT", recruitMethod: "spar", recruitLocation: "Aguilar 17 (casa)",
      startLevel: 5, baseStats: { hp: 40, atk: 15, def: 12, spd: 14 },
      bio: "12 anys! Campió de la consola, rei dels mems i crac de la pilota. El germà gran de la colla d'Aguilar 17!",
      dialogue: {
        beforeSpar: [
          "MIQUEL JR.: Ei papa! No pensaràs sortir d'Aguilar 17 sense el teu fill gran, oi?",
          "Vinga, fes-me un duel ràpid aquí a casa i llança'm una Mikeball per completar el trio dels teus fills!"
        ],
        afterSpar: [
          "MIQUEL JR.: Uau, papa! No t'has rovellat gens, eh! Bona jugada!",
          "Ara ja tens en Guillem, la Vera i a mi! Sortim cap a Barcelona i Viladrau a buscar la mama i tota la família!"
        ],
        afterJoin: "En MIQUEL JR. (12 anys) s'ha unit al teu equip de Mikemon!"
      },
      moves: [
        { name: "Combo Consola", type: "CAOS", power: 60, accuracy: 92, flavor: "encaixa un combo perfecte de 12 botons!" },
        { name: "Quina Vergonya", type: "ACUDIT", power: 48, accuracy: 95, statusEffect: "GUILT", statusChance: 45, flavor: "gira els ulls com un preadolescent professional!" },
        { name: "Mem de 12 Anys", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "deixa anar una expressió que cap adult entén!" },
        { name: "Xut a l'Escaire", type: "BERENAR", power: 56, accuracy: 94, flavor: "xuta la pilota amb precisió d'estadi!" }
      ]
    }),
    makeMember({
      id: "gemma", name: "Gemma", title: "Dona d'en Miquel", branch: "Casa Pairó",
      type: "CAFEÏNA", recruitMethod: "item", requiredItem: "tallat_civada", recruitLocation: "Passeig Maragall",
      startLevel: 7, baseStats: { hp: 48, atk: 18, def: 15, spd: 14 },
      bio: "La dona d'en Miquel i veritable mestra Mikemon d'Aguilar 17. Coordina tota la casa sense despentinar-se.",
      dialogue: {
        needItem: [
          "GEMMA: Miquel! Deixa el cigarret un segon! L'Inspector Víctor ha tallat el pas just abans de la Barbacoa!",
          "Ara mateix li cantaria les quaranta, però sense el meu cafè no puc!",
          "Em pots portar un TALLAT DE CIVADA ben calent del Bar Font d'en Fargues?"
        ],
        giveItem: [
          "GEMMA: Oh, gràcies amor! Un TALLAT DE CIVADA perfecte i ben calent!",
          "*Glop revitalitzant* Ara sí! Llança'm la Mikeball i anem a posar ordre al Metro Maragall!"
        ],
        afterJoin: "La GEMMA s'ha unit al teu equip! La família Pairó és imparable!"
      },
      moves: [
        { name: "Tallat Doble", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.30, flavor: "es pren un cafè boníssim! Velocitat i Atac al màxim!" },
        { name: "Mirada de Mare", type: "NORMES", power: 60, accuracy: 96, statusEffect: "GUILT", statusChance: 50, flavor: "només aixeca una cella i tothom fa cas a l'instant!" },
        { name: "Agenda Familiar", type: "CAFEÏNA", power: 68, accuracy: 92, flavor: "organitza escola, extraescolars i barbacoa sense fallar!" },
        { name: "Cop de Bossa", type: "CAFEÏNA", power: 56, accuracy: 95, statusEffect: "CONF", statusChance: 35, flavor: "treu de la bossa tot el necessari per sobreviure 48h!" }
      ]
    }),
    makeMember({
      id: "gloria", name: "Tieta Glòria", title: "Tieta Paterna (viu a dalt)", branch: "Branca Paterna",
      type: "CAFEÏNA", recruitLocation: "Aguilar 17 (dalt)",
      startLevel: 6, baseStats: { hp: 45, atk: 15, def: 15, spd: 13 },
      bio: "La tieta paterna d'en Miquel! Viu amb l'Adam i en Jon al pis de dalt d'Aguilar 17, la casa històrica de l'Àvia Magda i l'Avi Miquel.",
      dialogue: {
        beforeJoin: [
          "TIETA GLÒRIA: Bon dia, Miquel! Que bona pinta fa la teva barbacoa—i no fumis tant mentre vigiles les brases, eh!",
          "Des del pis de dalt d'Aguilar 17 —la casa de sempre de l'Àvia Magda i l'Avi Miquel— l'Adam, en Jon i jo hem vist tota la família repartida!",
          "Agafa la moto, puja fins a Viladrau a veure la Nené, en Pare Miquel i la Lynn, i captura'ns a tots!"
        ],
        afterJoin: "La TIETA GLÒRIA s'ha unit al teu equip de Mikemon!"
      },
      moves: [
        { name: "Tupper de la Tieta", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.48, cureStatus: true, flavor: "baixa un tupper casolà des del pis de dalt!" },
        { name: "Cafè de Veïns", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.25, flavor: "convida a un cafè boníssim al replà d'Aguilar 17!" },
        { name: "Consell de Tieta", type: "NORMES", power: 56, accuracy: 96, statusEffect: "GUILT", statusChance: 45, flavor: "dóna un consell ple d'estima impossible de rebatre!" },
        { name: "Xafarderia BCN", type: "ACUDIT", power: 50, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "sap tot el que passa a La Font d'en Fargues!" }
      ]
    }),
    makeMember({
      id: "adam", name: "Adam", title: "Marit de la Glòria (dalt)", branch: "Branca Paterna",
      type: "NORMES", recruitLocation: "Aguilar 17 (dalt)",
      startLevel: 6, baseStats: { hp: 44, atk: 16, def: 15, spd: 13 },
      bio: "El marit de la Tieta Glòria i pare d'en Jon! Viuen al pis de dalt d'Aguilar 17, la històrica casa dels avis Magda i Miquel.",
      dialogue: {
        beforeJoin: [
          "ADAM: Eeei Miquel! Aquí amb la Glòria i en Jon fent guàrdia davant d'Aguilar 17, la casa de tota la vida dels avis!",
          "M'apunto a salvar la Barbacoa Familiar! A veure si m'atrapes amb una Mikeball!"
        ],
        afterJoin: "L'ADAM s'ha unit al teu equip de Mikemon!"
      },
      moves: [
        { name: "Arregla-ho Tot", type: "NORMES", power: 56, accuracy: 95, flavor: "soluciona l'embolic en dos minuts amb una eina multiusos!" },
        { name: "Bon Veïnatge", type: "BERENAR", power: 46, accuracy: 95, drainRatio: 0.40, flavor: "reparteix bon rotllo des del pis de dalt!" },
        { name: "Norma del Replà", type: "NORMES", power: 60, accuracy: 94, statusEffect: "GUILT", statusChance: 40, flavor: "recorda les bones maneres de La Font d'en Fargues!" },
        { name: "Acudit de Barri", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "deixa anar un comentari brillant que despista el rival!" }
      ]
    }),
    makeMember({
      id: "jon", name: "Jon", title: "Cosí (fill de Glòria i Adam)", branch: "Branca Paterna",
      type: "CAOS", recruitLocation: "Aguilar 17 (dalt)",
      startLevel: 6, baseStats: { hp: 40, atk: 16, def: 12, spd: 16 },
      bio: "El cosí d'en Miquel, fill de la Tieta Glòria i l'Adam! Viu a dalt a la històrica casa dels avis d'Aguilar 17.",
      dialogue: {
        beforeJoin: [
          "JON: Ei cosí! Aquí amb la mama Glòria i l'Adam hem vist que l'Inspector Víctor ha precintat el Metro Maragall!",
          "No pensis marxar sense el teu cosí! Llança'm la Mikeball i anem a per totes!"
        ],
        afterJoin: "En JON (cosí d'en Miquel) s'ha unit al teu equip de Mikemon!"
      },
      moves: [
        { name: "Sprint d'Aguilar", type: "CAOS", power: 52, accuracy: 95, flavor: "baixa les escales d'Aguilar 17 de tres en tres!" },
        { name: "Broma Familiar", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "deixa anar una broma que descol·loca tothom!" },
        { name: "Xoc de Punys", type: "BERENAR", power: 56, accuracy: 94, flavor: "fa un xoc de punys carregat d'energia Pairó!" },
        { name: "Entrepà Exprés", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.44, cureStatus: true, flavor: "agafa forces en temps rècord i torna a tope!" }
      ]
    }),
    makeMember({
      id: "nene", name: "Nené", title: "Mare d'en Miquel (Roser)", branch: "Viladrau",
      type: "BERENAR", recruitLocation: "Viladrau (Casa Pares)",
      startLevel: 8, baseStats: { hp: 52, atk: 17, def: 16, spd: 14 },
      bio: "La Nené (Roser), mare d'en Miquel! Viu amb en Pare Miquel i la gossa Lynn a la casa de Viladrau dels avis Roser i Manel.",
      dialogue: {
        beforeJoin: [
          "NENÉ: Miquel, fill meu! Quina alegria que hagis pujat en moto fins a Viladrau, a la casa de sempre dels avis Roser i Manel!",
          "La Lynn no ha parat de moure la cua en sentir-te! I recordem tant en Plank i en Darwin corrent pel jardí...",
          "Ja has menjat bé? Deixa una mica el tabac, eh! Captura la teva mare amb la Mikeball que baixem a la Barbacoa!"
        ],
        afterJoin: "La NENÉ (mare d'en Miquel) s'ha unit al teu equip des de Viladrau!"
      },
      moves: [
        { name: "Escudella Montseny", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.55, cureStatus: true, flavor: "serveix un plat calent de Viladrau que ressuscita tothom!" },
        { name: "Aire de Viladrau", type: "CAFEÏNA", power: 58, accuracy: 95, flavor: "porta tota la força pura de la muntanya del Montseny!" },
        { name: "Consell de Mare", type: "NORMES", power: 62, accuracy: 96, statusEffect: "GUILT", statusChance: 45, flavor: "diu 'Agafa una jaqueta que refresca!' amb saviesa infal·lible!" },
        { name: "Castanyes Calentes", type: "BERENAR", power: 64, accuracy: 92, flavor: "reparteix castanyes de Viladrau acabades de torrar!" }
      ]
    }),
    makeMember({
      id: "pare_miquel", name: "Pare Miquel", title: "Pare d'en Miquel", branch: "Viladrau",
      type: "NORMES", recruitLocation: "Viladrau (Casa Pares)",
      startLevel: 8, baseStats: { hp: 54, atk: 18, def: 17, spd: 13 },
      bio: "El pare d'en Miquel! Viu a Viladrau amb la Nené i la gossa Lynn a la casa històrica dels avis materns, entre boscos del Montseny.",
      dialogue: {
        beforeJoin: [
          "PARE MIQUEL: Home, Miquel! La Lynn ja t'ha sentit pujar en moto abans que arribessis a la casa!",
          "Aquí a la casa de Viladrau de l'Àvia Roser i l'Avi Manel estem com reis. A veure si captures el teu pare!"
        ],
        afterJoin: "En PARE MIQUEL s'ha unit al teu equip des de Viladrau!"
      },
      moves: [
        { name: "Passeig pel Bosc", type: "NORMES", power: 62, accuracy: 95, flavor: "coneix cada drecera de Viladrau i del Montseny!" },
        { name: "Saviesa Pairó", type: "ACUDIT", power: 54, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "explica una història clàssica de la família!" },
        { name: "Aigua de Font", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.5, cureStatus: true, flavor: "omple la cantimplora a la font fresca de Viladrau!" },
        { name: "Cop de Bastó", type: "NORMES", power: 66, accuracy: 92, flavor: "dóna un cop ferm amb el bastó d'excursió!" }
      ]
    }),
    makeMember({
      id: "lynn", name: "Lynn", title: "Gossa (Nené i Pare Miquel)", branch: "Viladrau",
      type: "CAOS", recruitLocation: "Viladrau (Casa Pares)",
      startLevel: 6, baseStats: { hp: 42, atk: 16, def: 13, spd: 17 },
      bio: "La Lynn! La gossa estimadíssima de la Nené i en Pare Miquel a Viladrau, sempre corrent pel Montseny i vigilant la casa.",
      dialogue: {
        beforeJoin: [
          "LYNN: *Bup! Bup!* La Lynn corre a rebre en Miquel movent la cua com una boja davant la casa de Viladrau!",
          "Sembla que vol venir amb tu cap a la Barbacoa d'Aguilar 17 (i tastar una botifarra)! Llança-li una Mikeball!"
        ],
        afterJoin: "La LYNN (la gossa de Viladrau) s'ha unit al teu equip amb una llepada!"
      },
      moves: [
        { name: "Lladruc Feliç", type: "CAOS", power: 54, accuracy: 96, flavor: "borda amb alegria i fa saltar tothom d'emoció!" },
        { name: "Cua a 1000 RPM", type: "ACUDIT", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 45, flavor: "mou la cua tan fort que crea un remolí de fulles!" },
        { name: "Cursa pel Montseny", type: "CAOS", power: 62, accuracy: 92, flavor: "surt disparada pels camins de Viladrau!" },
        { name: "Llepada Curativa", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.45, cureStatus: true, flavor: "fa una llepada plena d'amor que ho cura tot!" }
      ]
    }),
    makeMember({
      id: "plank", name: "Plank", title: "Gos estimat · Sempre al cor", branch: "Viladrau",
      type: "BERENAR", recruitMethod: "blessing", peacefulJoin: true, recruitLocation: "Viladrau (Prat dels Gossos)",
      startLevel: 7, baseStats: { hp: 46, atk: 16, def: 15, spd: 16 },
      bio: "En Plank! Un dels gossos inoblidables de la Nené i en Pare Miquel, sempre present als passejos i records de Viladrau.",
      dialogue: {
        beforeJoin: [
          "Entre les flors del prat de Viladrau brilla un record tendre i fidel...",
          "És en PLANK, l'estimat gos de la Nené i en Pare Miquel, corrent lliure per sempre pel Montseny!",
          "Sense cap combat, en Plank mou la cua amb estima i s'il·lumina per sempre a la Mikedex!"
        ],
        afterJoin: "★ En PLANK brilla per sempre a la teva Mikedex familiar!"
      },
      moves: [
        { name: "Salt d'Alegria", type: "CAOS", power: 58, accuracy: 100, flavor: "salta feliç entre els pins del Montseny!" },
        { name: "Companyia Fidel", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.55, cureStatus: true, flavor: "omple l'equip d'escalf i fidelitat!" },
        { name: "Bup del Record", type: "ACUDIT", power: 54, accuracy: 100, flavor: "fa un lladruc dolç que arrenca un somriure!" },
        { name: "Brisa del Prat", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.3, flavor: "dóna ales a tot l'equip!" }
      ]
    }),
    makeMember({
      id: "darwin", name: "Darwin", title: "Gos estimat · Sempre al cor", branch: "Viladrau",
      type: "NORMES", recruitMethod: "blessing", peacefulJoin: true, recruitLocation: "Viladrau (Prat dels Gossos)",
      startLevel: 7, baseStats: { hp: 46, atk: 16, def: 16, spd: 15 },
      bio: "En Darwin! Un altre gos inoblidable de la Nené i en Pare Miquel, recordat amb tot l'amor de la família a Viladrau.",
      dialogue: {
        beforeJoin: [
          "Al costat d'en Plank, al prat tranquil de Viladrau, hi resplendeix una altra petjada inoblidable...",
          "És en DARWIN, l'estimat gos de la Nené i en Pare Miquel, sempre al cor de tota la família!",
          "Amb un somriure ple de tendresa, en Darwin s'uneix pacíficament a la teva Mikedex!"
        ],
        afterJoin: "★ En DARWIN brilla per sempre a la teva Mikedex familiar!"
      },
      moves: [
        { name: "Mirada Noble", type: "NORMES", power: 58, accuracy: 100, flavor: "protegeix tota la família amb noblesa!" },
        { name: "Calor de Casa", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.55, cureStatus: true, flavor: "recorda les tardes a la vora del foc a Viladrau!" },
        { name: "Petjada Eterna", type: "ACUDIT", power: 54, accuracy: 100, flavor: "deixa una empremta d'estima inesborrable!" },
        { name: "Ànima del Bosc", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.3, flavor: "encomana serenor i força a l'equip!" }
      ]
    }),
    makeMember({
      id: "nuria", name: "Núria", title: "Germana · Viu a Londres", branch: "Germana Núria",
      type: "CAFEÏNA", recruitLocation: "Lluïsos (de Londres!)",
      startLevel: 7, bio: "La germana d'en Miquel! Viu a Londres amb l'Adrià, l'Aleu (5 anys) i en Quim (2 anys), i han volat per la Barbacoa!",
      dialogue: {
        beforeJoin: [
          "NÚRIA: Ei germà! Acabem d'aterrar de Londres amb l'Adrià, l'Aleu i en Quim per no perdre'ns la teva Barbacoa!",
          "Ens hem trobat als Lluïsos de Gràcia mentre l'Aleu i en Quim juguen per Parc Güell!",
          "Atrapa'm amb una Mikeball i després busca els teus nebots londinencs per l'herba alta de Parc Güell!"
        ],
        afterJoin: "La NÚRIA (germana d'en Miquel, vinguda de Londres) s'ha unit a la Mikedex!"
      }
    }),
    makeMember({
      id: "adria", name: "Adrià", title: "Cunyat · Viu a Londres", branch: "Germana Núria",
      type: "ACUDIT", recruitLocation: "Lluïsos (de Londres!)",
      startLevel: 7, bio: "El cunyat d'en Miquel! Viu a Londres amb la Núria, l'Aleu i en Quim — i és el cervell secret darrere de MIKEMON!",
      dialogue: {
        beforeJoin: [
          "ADRIÀ: Eeei Miquel! Sorpreeesa des de Londres! Aquest joc l'he fet muntar especialment per a tu amb tota la família!",
          "Hem agafat el vol de Londres cap a Barcelona només per veure't capturar tots els Mikemons!"
        ],
        afterJoin: "L'ADRIÀ (cunyat de Londres i creador de MIKEMON) s'ha unit al teu equip!"
      },
      moves: [
        { name: "Codi Mikemon", type: "ACUDIT", power: 62, accuracy: 95, flavor: "programa un atac especial des de Londres per a en Miquel!" },
        { name: "Broma de Cunyat", type: "ACUDIT", power: 52, accuracy: 95, statusEffect: "CONF", statusChance: 50, flavor: "deixa anar un acudit de cunyat de màxim nivell!" },
        { name: "Doble Criança", type: "CAOS", power: 58, accuracy: 94, flavor: "fa malabars amb l'Aleu i en Quim alhora!" },
        { name: "Te de Londres", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.35, flavor: "es pren un te ben carregat i puja l'energia al màxim!" }
      ]
    }),
    makeMember({ id: "aleu", name: "Aleu", title: "Nebot (5 anys · Londres)", branch: "Germana Núria", type: "CAOS", recruitMethod: "wild", wildZones: ["parc_guell"], recruitLocation: "Parc Güell (de Londres)", startLevel: 5, bio: "5 anys! Viu a Londres amb la Núria, l'Adrià i en Quim. Quan baixa a Barcelona és un cicló d'energia a Parc Güell!" }),
    makeMember({ id: "quim", name: "Quim", title: "Nebot (2 anys · Londres)", branch: "Germana Núria", type: "BERENAR", recruitMethod: "wild", wildZones: ["parc_guell"], recruitLocation: "Parc Güell (de Londres)", startLevel: 4, bio: "2 anys! El petit londinenc de la Núria i l'Adrià. Tota la família de Barcelona se'l menja a petons!" }),
    makeMember({
      id: "erola", name: "Erola", title: "Germana · Viu a Nova York", branch: "Germana Erola",
      type: "BERENAR", recruitLocation: "Viladrau (de Nova York!)",
      startLevel: 7, bio: "La germana d'en Miquel! Supermare soltera i valenta que viu a Nova York amb en Magí (1 any), amb en Guifré sempre al cor.",
      dialogue: {
        beforeJoin: [
          "EROLA: Miquel! Acabem de creuar l'Atlàntic des de Nova York amb en Magí per pujar a Viladrau i venir a la Barbacoa!",
          "Acosta't també un momentet a l'Ermita de l'Erola aquí al costat, on brilla en Guifré. Vinga, captura'm!"
        ],
        afterJoin: "L'EROLA (germana d'en Miquel, vinguda de Nova York) s'ha unit a la Mikedex!"
      }
    }),
    makeMember({
      id: "magi", name: "Magí", title: "Nebot (1 any · Nova York)", branch: "Germana Erola",
      type: "BERENAR", recruitLocation: "Viladrau (de Nova York!)",
      startLevel: 4, bio: "1 anyet! El fill petit de l'Erola, un solet de Nova York ple de rialles que enamora tot Viladrau!",
      dialogue: {
        beforeJoin: ["MAGÍ: *Gaga! Acabat d'arribar de Nova York, riu feliç i allarga les manetes cap al seu tiet Miquel!*", "A veure si el captures suavet amb una Mikeball!"],
        afterJoin: "En MAGÍ (1 any, des de Nova York) s'ha unit al teu equip amb una riallada!"
      }
    }),
    makeMember({
      id: "guifre", name: "Guifré", title: "Estrella 2023 (fill de l'Erola)", branch: "Germana Erola",
      type: "BERENAR", recruitMethod: "blessing", peacefulJoin: true, recruitLocation: "Ermita de l'Erola (Viladrau)",
      startLevel: 8, baseStats: { hp: 50, atk: 16, def: 16, spd: 18 },
      bio: "Fill de l'Erola (2023). L'estrella més bonica i lluminosa de la família, sempre present a l'Ermita de l'Erola de Viladrau.",
      dialogue: {
        beforeJoin: [
          "Una llum daurada i serena brilla sobre l'Ermita de l'Erola, a tocar de Viladrau...",
          "És en GUIFRÉ, l'estrella de l'Erola i germà gran d'en Magí (2023).",
          "Sense necessitat de cap combat, la seva llum abraça en Miquel i s'il·lumina per sempre a la Mikedex!"
        ],
        afterJoin: "★ GUIFRÉ brilla per sempre a la teva Mikedex des de l'Ermita de l'Erola!"
      },
      moves: [
        { name: "Llum de l'Ermita", type: "BERENAR", power: 60, accuracy: 100, flavor: "il·lumina l'Ermita de l'Erola i el Montseny amb una claror càlida!" },
        { name: "Abraçada Eterna", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.6, cureStatus: true, flavor: "omple de pau i força el cor de tot l'equip!" },
        { name: "Brisa del Montseny", type: "ACUDIT", power: 54, accuracy: 100, flavor: "porta una brisa suau plena d'amor familiar!" },
        { name: "Cor de Família", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", healPercent: 0.35, flavor: "dóna ales i coratge a tota la família!" }
      ]
    }),
    makeMember({
      id: "avia_magda", name: "Àvia Magda", title: "Àvia Paterna · Aguilar 17", branch: "Branca Paterna",
      type: "BERENAR", recruitLocation: "Aguilar 17 (casa històrica)", startLevel: 8,
      bio: "L'àvia paterna d'en Miquel! La casa d'Aguilar 17 (on ara viuen a dalt la Glòria, l'Adam i en Jon) va ser casa seva tota la vida.",
      dialogue: {
        beforeJoin: [
          "ÀVIA MAGDA: Miquel, nét meu! Que maco veure Aguilar 17 tan ple de vida, amb vosaltres a baix i la Glòria, l'Adam i en Jon a dalt!",
          "Tots quatre fills i tots els néts units a la casa de tota la vida! Vinga, guarda l'àvia Magda a la Mikedex!"
        ],
        afterJoin: "L'ÀVIA MAGDA s'ha unit a la teva Mikedex des d'Aguilar 17!"
      }
    }),
    makeMember({
      id: "avi_miquel", name: "Avi Miquel", title: "Avi Patern · Aguilar 17", branch: "Branca Paterna",
      type: "NORMES", recruitLocation: "Aguilar 17 (casa històrica)", startLevel: 8,
      bio: "L'avi patern d'en Miquel! Va viure amb l'Àvia Magda a la casa d'Aguilar 17 i va iniciar la saga dels Miquels.",
      dialogue: {
        beforeJoin: [
          "AVI MIQUEL: Home, Miquel! Tres generacions de Miquels cuidant aquesta casa històrica d'Aguilar 17!",
          "Llança la Mikeball i endavant amb aquesta aventura familiar!"
        ],
        afterJoin: "L'AVI MIQUEL s'ha unit a la teva Mikedex des d'Aguilar 17!"
      }
    }),
    makeMember({ id: "eli", name: "Tieta Eli", title: "Tieta Paterna", branch: "Branca Paterna", type: "CAFEÏNA", recruitLocation: "L'Eixample", startLevel: 7, bio: "Tieta paterna d'en Miquel! Mare d'en Max i la Georgina, sempre forta i propera." }),
    makeMember({
      id: "david", name: "Tió David", title: "Marit de l'Eli · Sempre al cor", branch: "Branca Paterna",
      type: "ACUDIT", recruitMethod: "blessing", peacefulJoin: true, recruitLocation: "Mirador Collserola",
      startLevel: 8, baseStats: { hp: 52, atk: 17, def: 16, spd: 16 },
      bio: "El marit estimat de la Tieta Eli i pare d'en Max i la Georgina. Sempre present en el nostre record.",
      dialogue: {
        beforeJoin: [
          "Al Mirador de Collserola, amb vistes a tota Barcelona, se sent un somriure càlid i inoblidable...",
          "TIÓ DAVID: Ei Miquel! Cuida molt l'Eli, en Max, la Marteta i la Georgina, i gaudiu d'aquesta barbacoa!",
          "En Tió David s'uneix amb tota la seva estima a la Mikedex familiar!"
        ],
        afterJoin: "★ TIÓ DAVID s'ha unit per sempre a la teva Mikedex!"
      }
    }),
    makeMember({ id: "max", name: "Max", title: "Cosí (fill d'Eli i David)", branch: "Branca Paterna", type: "CAOS", recruitLocation: "Lluïsos de Gràcia", startLevel: 7, bio: "Cosí d'en Miquel, fill de l'Eli i en David, promès amb la Marteta!" }),
    makeMember({ id: "marteta", name: "Marteta", title: "Promesa d'en Max", branch: "Branca Paterna", type: "BERENAR", recruitLocation: "L'Eixample", startLevel: 6, bio: "La promesa d'en Max! Sempre amb un somriure radiant passejant per l'Eixample." }),
    makeMember({ id: "georgina", name: "Georgina", title: "Cosina (filla d'Eli i David)", branch: "Branca Paterna", type: "CAFEÏNA", recruitLocation: "Sagrada Família", startLevel: 7, bio: "Cosina d'en Miquel, filla de l'Eli i en David i germana d'en Max!" }),
    makeMember({ id: "tieta_magda", name: "Tieta Magda", title: "Tieta Paterna", branch: "Branca Paterna", type: "NORMES", recruitLocation: "L'Eixample", startLevel: 7, bio: "Tieta paterna d'en Miquel, casada amb en Rafa i mare d'en Jordi!" }),
    makeMember({ id: "rafa", name: "Rafa", title: "Marit de la Tieta Magda", branch: "Branca Paterna", type: "ACUDIT", recruitLocation: "L'Eixample", startLevel: 7, bio: "El marit de la Tieta Magda i pare d'en Jordi! Sempre a punt per una bona conversa." }),
    makeMember({ id: "jordi", name: "Jordi", title: "Cosí (fill de Magda i Rafa)", branch: "Branca Paterna", type: "CAOS", recruitLocation: "Platja Barceloneta", startLevel: 7, bio: "Cosí d'en Miquel, fill de la Tieta Magda i en Rafa! Gaudeix de la Barceloneta amb l'Ester." }),
    makeMember({ id: "ester", name: "Ester", title: "Nòvia d'en Jordi", branch: "Branca Paterna", type: "BERENAR", recruitLocation: "Platja Barceloneta", startLevel: 6, bio: "La nòvia d'en Jordi! Encantada de formar part de la colla Mikemon a la Barceloneta." }),
    makeMember({
      id: "avia_roser", name: "Àvia Roser", title: "Àvia Materna · Viladrau", branch: "Branca Materna",
      type: "BERENAR", recruitLocation: "Viladrau (Casa històrica)", startLevel: 8,
      bio: "L'àvia materna d'en Miquel! Va viure a la mateixa casa de Viladrau on ara viuen la Nené i en Pare Miquel.",
      dialogue: {
        beforeJoin: [
          "ÀVIA ROSER: Miquel, estimat! Quina alegria que la nostra casa de Viladrau continuï plena de vida amb la Nené, en Miquel i tots els néts!",
          "Guarda l'Àvia Roser a la Mikedex i gaudiu d'aquest gran dinar familiar!"
        ],
        afterJoin: "L'ÀVIA ROSER s'ha unit a la teva Mikedex des de la casa de Viladrau!"
      }
    }),
    makeMember({
      id: "avi_manel", name: "Avi Manel", title: "Avi Matern · Viladrau", branch: "Branca Materna",
      type: "NORMES", recruitLocation: "Viladrau (Casa històrica)", startLevel: 8,
      bio: "L'avi matern d'en Miquel! Va viure amb l'Àvia Roser a la mateixa casa de Viladrau on ara viuen la Nené i en Pare Miquel.",
      dialogue: {
        beforeJoin: [
          "AVI MANEL: Benvingut a Viladrau, Miquel! Que bonic veure que la casa on vam viure amb l'Àvia Roser segueix sent el refugi de tota la família!",
          "Llança la Mikeball i cap a salvar la Barbacoa!"
        ],
        afterJoin: "L'AVI MANEL s'ha unit a la teva Mikedex des de la casa de Viladrau!"
      }
    }),
    makeMember({
      id: "terry", name: "Tieta Terry", title: "Tieta Materna · C/ Dominics", branch: "Branca Terry",
      type: "BERENAR", recruitLocation: "Carrer dels Dominics", startLevel: 7,
      bio: "La Tieta Terry, amb el cor més dolç! Viu a Carrer dels Dominics cuidada amb molt d'amor per en Pablo i la família.",
      dialogue: {
        beforeJoin: ["TIETA TERRY: Oh, quina cara tan bonica i coneguda! Que bé que hagis vingut a saludar-me a Carrer dels Dominics amb en Pablo!", "Sempre que veig la família se m'omple el cor d'alegria! Guarda'm amb estima a la Mikedex!"],
        afterJoin: "La TIETA TERRY s'ha unit amb un somriure etern a la teva Mikedex!"
      },
      moves: [
        { name: "Somriure Etern", type: "BERENAR", power: 54, accuracy: 100, flavor: "regala un somriure dolç que emociona tothom!" },
        { name: "Abraçada d'en Pablo", type: "BERENAR", power: 0, accuracy: 100, healPercent: 0.5, cureStatus: true, flavor: "rep tot l'escalf de la família i recupera forces!" },
        { name: "Música del Cor", type: "ACUDIT", power: 52, accuracy: 96, flavor: "taral·leja una cançó antiga que porta records preciosos!" },
        { name: "Llum Serena", type: "CAFEÏNA", power: 56, accuracy: 95, flavor: "irradia tendresa per tot Carrer dels Dominics!" }
      ]
    }),
    makeMember({
      id: "pablo", name: "Pablo", title: "Marit de la Terry · C/ Dominics", branch: "Branca Terry",
      type: "NORMES", recruitLocation: "Carrer dels Dominics", startLevel: 7,
      bio: "El marit inseparable de la Tieta Terry a Carrer dels Dominics, pare de la Paula, en Pere i en Martí. Un exemple d'amor.",
      dialogue: {
        beforeJoin: ["PABLO: Ei Miquel! Benvingut a Carrer dels Dominics! Aquí amb la Terry, en Pere, la Mar i tota la família del carrer!", "Llança la Mikeball i ens apuntem a la teva Barbacoa d'Aguilar 17!"],
        afterJoin: "En PABLO s'ha unit a la teva Mikedex des de Carrer dels Dominics!"
      }
    }),
    makeMember({
      id: "paula", name: "Paula", title: "Cosina · Viu a Luxemburg", branch: "Branca Terry",
      type: "CAFEÏNA", recruitLocation: "Parc Güell (de Luxemburg!)", startLevel: 7,
      bio: "Cosina d'en Miquel (filla de Terry i Pablo)! Viu a Luxemburg amb en Luis i els seus fills Bernat, Pau i Vega.",
      dialogue: {
        beforeJoin: ["PAULA: Miquel! Hem baixat expressament des de Luxemburg amb en Luis, en Bernat, en Pau i la Vega per la Barbacoa!", "Captura'm amb una Mikeball i busca els nens jugant per l'herba de Parc Güell!"],
        afterJoin: "La PAULA (vinguda de Luxemburg) s'ha unit a la teva Mikedex!"
      }
    }),
    makeMember({
      id: "luis", name: "Luis", title: "Marit de la Paula · Luxemburg", branch: "Branca Terry",
      type: "ACUDIT", recruitLocation: "Parc Güell (de Luxemburg!)", startLevel: 7,
      bio: "El marit de la Paula! Viuen a Luxemburg i han vingut amb en Bernat, en Pau i la Vega a gaudir de Barcelona.",
      dialogue: {
        beforeJoin: ["LUIS: Eeei Miquel! Des de Luxemburg directe a Parc Güell i a la teva Barbacoa d'Aguilar 17!", "Vinga, prova d'atrapar-me amb una Mikeball!"],
        afterJoin: "En LUIS (vingut de Luxemburg) s'ha unit a la teva Mikedex!"
      }
    }),
    makeMember({ id: "bernat", name: "Bernat", title: "Fill de Paula i Luis · Luxemburg", branch: "Branca Terry", type: "CAOS", recruitMethod: "wild", wildZones: ["parc_guell"], recruitLocation: "Parc Güell (de Luxemburg)", startLevel: 5, bio: "Fill de la Paula i en Luis! Viu a Luxemburg i ha vingut a jugar a fet i amagar per l'herba alta de Parc Güell." }),
    makeMember({ id: "pau", name: "Pau", title: "Fill de Paula i Luis · Luxemburg", branch: "Branca Terry", type: "BERENAR", recruitMethod: "wild", wildZones: ["parc_guell"], recruitLocation: "Parc Güell (de Luxemburg)", startLevel: 5, bio: "Fill de la Paula i en Luis! Viu a Luxemburg i corre com un llamp amb en Bernat i la Vega a Parc Güell." }),
    makeMember({ id: "vega", name: "Vega", title: "Filla de Paula i Luis · Luxemburg", branch: "Branca Terry", type: "ACUDIT", recruitMethod: "wild", wildZones: ["parc_guell"], recruitLocation: "Parc Güell (de Luxemburg)", startLevel: 5, bio: "Filla de la Paula i en Luis! Viu a Luxemburg i omple de gràcia i alegria els camins de Parc Güell." }),
    makeMember({ id: "pere", name: "Pere", title: "Cosí · Carrer dels Dominics", branch: "Branca Terry", type: "NORMES", recruitMethod: "wild", wildZones: ["dominics"], recruitLocation: "C/ Dominics (jardí)", startLevel: 7, bio: "Cosí d'en Miquel (fill de Terry i Pablo)! Viu a Carrer dels Dominics amb la Isabel i la Teresa." }),
    makeMember({ id: "isabel", name: "Isabel", title: "Dona d'en Pere · C/ Dominics", branch: "Branca Terry", type: "CAFEÏNA", recruitMethod: "wild", wildZones: ["dominics"], recruitLocation: "C/ Dominics (jardí)", startLevel: 6, bio: "La dona d'en Pere i mare de la Teresa! Viuen a Carrer dels Dominics ben a prop de la Terry i en Pablo." }),
    makeMember({ id: "teresa", name: "Teresa", title: "Filla de Pere i Isabel · Dominics", branch: "Branca Terry", type: "BERENAR", recruitMethod: "wild", wildZones: ["dominics"], recruitLocation: "C/ Dominics (jardí)", startLevel: 5, bio: "La filla d'en Pere i la Isabel! Sempre animada jugant per Carrer dels Dominics." }),
    makeMember({ id: "marti", name: "Martí", title: "Cosí (fill de Terry i Pablo)", branch: "Branca Terry", type: "ACUDIT", recruitMethod: "wild", wildZones: ["guinardo"], recruitLocation: "Parc Guinardó (herba)", startLevel: 7, bio: "Cosí d'en Miquel, fill de la Terry i en Pablo, casat amb la Blanca i pare d'en Lluís!" }),
    makeMember({ id: "blanca", name: "Blanca", title: "Dona d'en Martí", branch: "Branca Terry", type: "CAFEÏNA", recruitMethod: "wild", wildZones: ["guinardo"], recruitLocation: "Parc Guinardó (herba)", startLevel: 6, bio: "La dona d'en Martí i mare d'en Lluís! De passeig pel Parc del Guinardó." }),
    makeMember({ id: "lluis", name: "Lluís", title: "Fill de Martí i Blanca", branch: "Branca Terry", type: "CAOS", recruitMethod: "wild", wildZones: ["guinardo"], recruitLocation: "Parc Guinardó (herba)", startLevel: 5, bio: "El fill d'en Martí i la Blanca! Molta energia pels camins del Guinardó." }),
    makeMember({ id: "carmen", name: "Tieta Carmen", title: "Tieta Materna · Molt Rara", branch: "Branca Carmen", type: "RONDINA", recruitMethod: "wild", wildZones: ["montjuic"], recruitLocation: "Montjuïc (Rar!)", startLevel: 7, bio: "Tieta materna molt esmunyedissa que fa temps que va per lliure. Un Mikemon rar de trobar a Montjuïc!" }),
    makeMember({
      id: "mar", name: "Mar", title: "Cosina · Carrer dels Dominics", branch: "Branca Carmen",
      type: "CAFEÏNA", recruitLocation: "Carrer dels Dominics", startLevel: 7,
      bio: "Cosina d'en Miquel! Viu a Carrer dels Dominics amb en Javin, l'Iu (i la Paty) i en Jan.",
      dialogue: {
        beforeJoin: ["MAR: Ei Miquel! Que bé veure't per Carrer dels Dominics! En Javin, l'Iu, la Paty, en Jan i jo ens apuntem a la Barbacoa!", "Atrapa'm amb una Mikeball i busca els nois al jardí de Carrer dels Dominics!"],
        afterJoin: "La MAR s'ha unit a la teva Mikedex des de Carrer dels Dominics!"
      }
    }),
    makeMember({
      id: "javin", name: "Javin", title: "Marit de la Mar · C/ Dominics", branch: "Branca Carmen",
      type: "ACUDIT", recruitLocation: "Carrer dels Dominics", startLevel: 7,
      bio: "El marit de la Mar i pare de l'Iu i en Jan! Viuen a Carrer dels Dominics sempre amb bon humor.",
      dialogue: {
        beforeJoin: ["JAVIN: Eeei Miquel! Aquí a Carrer dels Dominics a punt per pujar cap a Aguilar 17 a menjar botifarres!", "Vinga, llança una Mikeball!"],
        afterJoin: "En JAVIN s'ha unit a la teva Mikedex des de Carrer dels Dominics!"
      }
    }),
    makeMember({ id: "iu", name: "Iu", title: "Fill de Mar i Javin · Dominics", branch: "Branca Carmen", type: "CAOS", recruitMethod: "wild", wildZones: ["dominics"], recruitLocation: "C/ Dominics (jardí)", startLevel: 6, bio: "Fill de la Mar i en Javin a Carrer dels Dominics, germà d'en Jan i parella de la Paty!" }),
    makeMember({ id: "paty", name: "Paty", title: "Nòvia de l'Iu · C/ Dominics", branch: "Branca Carmen", type: "BERENAR", recruitMethod: "wild", wildZones: ["dominics"], recruitLocation: "C/ Dominics (jardí)", startLevel: 6, bio: "La nòvia de l'Iu a Carrer dels Dominics! Sempre a punt per apuntar-se a la barbacoa familiar." }),
    makeMember({ id: "jan", name: "Jan", title: "Fill de Mar i Javin · Dominics", branch: "Branca Carmen", type: "CAOS", recruitMethod: "wild", wildZones: ["dominics"], recruitLocation: "C/ Dominics (jardí)", startLevel: 5, bio: "Fill de la Mar i en Javin a Carrer dels Dominics i germà petit de l'Iu! Pura vitalitat." }),
    makeMember({ id: "manolo", name: "Manolo", title: "Cosí · Llegendari Rebel", branch: "Branca Carmen", type: "RONDINA", recruitMethod: "wild", wildZones: ["montjuic"], recruitLocation: "Montjuïc (Llegendari!)", startLevel: 8, baseStats: { hp: 52, atk: 18, def: 15, spd: 16 }, bio: "Fill de la Carmen. El Mikemon més rebel i misteriós de la família — ha viscut mil històries dures i és tot un repte capturar-lo!" }),
    makeMember({
      id: "isa", name: "Tieta Isa", title: "Tieta Materna · Jaume Càncer", branch: "Branca Isa",
      type: "CAFEÏNA", recruitLocation: "Carrer de Jaume Càncer", startLevel: 7,
      bio: "Tieta materna d'en Miquel! Viu a Carrer de Jaume Càncer amb en Coro, la Roser, la Júlia, en Manel i tots els néts!",
      dialogue: {
        beforeJoin: ["TIETA ISA: Miquel! Aquí a Carrer de Jaume Càncer hi som tots: en Coro, la Roser, la Júlia, en Manel i els quatre nens!", "Captura'm amb una Mikeball i passa pel jardí d'aquí davant on juguen l'Ona, la Maia, en Nil i la Gina!"],
        afterJoin: "La TIETA ISA s'ha unit a la teva Mikedex des de Carrer de Jaume Càncer!"
      }
    }),
    makeMember({
      id: "coro", name: "Coro", title: "Marit de la Isa · Jaume Càncer", branch: "Branca Isa",
      type: "ACUDIT", recruitLocation: "Carrer de Jaume Càncer", startLevel: 7,
      bio: "El marit de la Tieta Isa! Viu a Carrer de Jaume Càncer envoltat de les seves filles Roser i Júlia i tots els néts.",
      dialogue: {
        beforeJoin: ["CORO: Home, Miquel! Que a prop som d'Aguilar 17 des de Carrer de Jaume Càncer!", "Llança la Mikeball que ja olorem les botifarres des d'aquí!"],
        afterJoin: "En CORO s'ha unit a la teva Mikedex des de Carrer de Jaume Càncer!"
      }
    }),
    makeMember({
      id: "roser_cosina", name: "Roser", title: "Cosina · Carrer Jaume Càncer", branch: "Branca Isa",
      type: "NORMES", recruitLocation: "Carrer de Jaume Càncer", startLevel: 7,
      bio: "Cosina d'en Miquel! Supermare de l'Ona i la Maia a Carrer de Jaume Càncer, imparable portant-ho tot endavant!",
      dialogue: {
        beforeJoin: ["ROSER: Ei Miquel! Aquí a Carrer de Jaume Càncer amb la mama Isa, en Coro, la Júlia i en Manel!", "Atrapa'm i busca l'Ona i la Maia jugant pel jardí d'aquí al davant!"],
        afterJoin: "La ROSER s'ha unit a la teva Mikedex des de Carrer de Jaume Càncer!"
      }
    }),
    makeMember({ id: "ona", name: "Ona", title: "Filla de la Roser · Jaume Càncer", branch: "Branca Isa", type: "BERENAR", recruitMethod: "wild", wildZones: ["jaume_cancer"], recruitLocation: "C/ Jaume Càncer (jardí)", startLevel: 5, bio: "Filla de la cosina Roser i germana de la Maia! Saltejant pel jardí de Carrer de Jaume Càncer." }),
    makeMember({ id: "maia", name: "Maia", title: "Filla de la Roser · Jaume Càncer", branch: "Branca Isa", type: "CAOS", recruitMethod: "wild", wildZones: ["jaume_cancer"], recruitLocation: "C/ Jaume Càncer (jardí)", startLevel: 5, bio: "Filla de la cosina Roser i germana de l'Ona! Plena d'energia a Carrer de Jaume Càncer." }),
    makeMember({
      id: "julia", name: "Júlia", title: "Cosina · Carrer Jaume Càncer", branch: "Branca Isa",
      type: "CAFEÏNA", recruitLocation: "Carrer de Jaume Càncer", startLevel: 7,
      bio: "Cosina d'en Miquel! Viu a Carrer de Jaume Càncer amb en Manel, en Nil i la Gina.",
      dialogue: {
        beforeJoin: ["JÚLIA: Miquel! Tota la branca de Carrer de Jaume Càncer estem a punt per la Barbacoa d'Aguilar 17!", "Captura'm amb una Mikeball i troba en Nil i la Gina al jardí d'aquí davant!"],
        afterJoin: "La JÚLIA s'ha unit a la teva Mikedex des de Carrer de Jaume Càncer!"
      }
    }),
    makeMember({
      id: "manel_julia", name: "Manel", title: "Marit de la Júlia · Jaume Càncer", branch: "Branca Isa",
      type: "ACUDIT", recruitLocation: "Carrer de Jaume Càncer", startLevel: 7,
      bio: "El marit de la Júlia i pare d'en Nil i la Gina! Viuen tots junts a Carrer de Jaume Càncer.",
      dialogue: {
        beforeJoin: ["MANEL: Ei Miquel! A Carrer de Jaume Càncer ja tenim gana de Barbacoa Familiar!", "Vinga, llança una Mikeball i anem cap a Maragall!"],
        afterJoin: "En MANEL s'ha unit a la teva Mikedex des de Carrer de Jaume Càncer!"
      }
    }),
    makeMember({ id: "nil", name: "Nil", title: "Fill de Júlia i Manel · J. Càncer", branch: "Branca Isa", type: "CAOS", recruitMethod: "wild", wildZones: ["jaume_cancer"], recruitLocation: "C/ Jaume Càncer (jardí)", startLevel: 5, bio: "Fill de la Júlia i en Manel! Jugant amb la Gina, l'Ona i la Maia a Carrer de Jaume Càncer." }),
    makeMember({ id: "gina", name: "Gina", title: "Filla de Júlia i Manel · J. Càncer", branch: "Branca Isa", type: "BERENAR", recruitMethod: "wild", wildZones: ["jaume_cancer"], recruitLocation: "C/ Jaume Càncer (jardí)", startLevel: 5, bio: "Filla de la Júlia i en Manel! Plena d'alegria a Carrer de Jaume Càncer." })
  ];

  return {
    config: {
      gameTitle: "MIKEMON", subtitle: "BARCELONA & VILADRAU", playerName: "Miquel Pairó", playerShortName: "Miquel",
      neighborhoodName: "La Font d'en Fargues", cityName: "Barcelona", houseName: "Aguilar 17",
      parkName: "Parc del Guinardó", cafeName: "Bar Font d'en Fargues", stationName: "Metro Maragall",
      highStreetName: "Passeig Maragall", celebrationName: "Barbacoa Familiar a Aguilar 17",
      questItemId: "tallat_civada", saveKey: "mikemon_bcn_pairo_v4"
    },
    typeChart: {
      CAFEÏNA: { NORMES: 1.5, RONDINA: 1.25, CAOS: 0.65 },
      CAOS:    { CAFEÏNA: 1.5, RONDINA: 1.5, BERENAR: 0.65 },
      BERENAR: { CAOS: 1.5, RONDINA: 1.5, NORMES: 0.65 },
      ACUDIT:  { NORMES: 1.5, BERENAR: 1.5, CAOS: 0.65 },
      NORMES:  { BERENAR: 1.5, CAFEÏNA: 0.65, ACUDIT: 0.65 },
      RONDINA: { CAFEÏNA: 1.25, CAOS: 0.65, BERENAR: 0.65 }
    },
    typeColors: { CAFEÏNA: "#8b4513", CAOS: "#d9534f", BERENAR: "#e08e26", ACUDIT: "#3b7dd8", NORMES: "#5f6c7b", RONDINA: "#6c5b7b" },
    items: {
      mikeball: { id: "mikeball", name: "Mikeball", kind: "capture", description: "Llança-la en combat per capturar un Mikemon familiar!" },
      botifarra: { id: "botifarra", name: "Botifarra a la Brasa", kind: "heal", healAmount: 30, description: "Cuinada per en Miquel a la barbacoa! Recupera 30 PS." },
      galetes: { id: "galetes", name: "Paquet de Galetes", kind: "heal", healAmount: 22, description: "Recupera 22 PS amb galetes d'emergència." },
      cafe_llet: { id: "cafe_llet", name: "Cafè amb Llet", kind: "cure", healAmount: 14, description: "Cura 14 PS i treu Confós o Remordiment." },
      tallat_civada: { id: "tallat_civada", name: "Tallat de Civada", kind: "key", description: "Cafè ben calent del Bar Font d'en Fargues per a la Gemma!" }
    },
    familyRoster,
    wildEnemies: [
      { id: "gavina", name: "Gavina de BCN", type: "RONDINA", spriteKey: "seagull", spritePath: "", minLevel: 3, maxLevel: 6, xpYield: 26, baseStats: { hp: 26, atk: 12, def: 9, spd: 14 }, introText: "Una Gavina de Barcelona baixa en picat mirant les botifarres de la barbacoa!", moves: [{ name: "Robar Patata", type: "CAOS", power: 40, accuracy: 95, flavor: "et pispa una patata brava directa de la mà!" }, { name: "Xiscle a les 5h", type: "RONDINA", power: 30, accuracy: 90, statusEffect: "CONF", statusChance: 40, flavor: "crida a 110 decibels des del terrat!" }, { name: "Atac en Picat", type: "RONDINA", power: 50, accuracy: 85, flavor: "es llança dramàticament des del fanal!" }] },
      { id: "furgoneta", name: "Furgoneta 2a Fila", type: "NORMES", spriteKey: "delivery_van", spritePath: "", minLevel: 4, maxLevel: 6, xpYield: 30, baseStats: { hp: 34, atk: 12, def: 14, spd: 8 }, introText: "Una Furgoneta en Doble Fila bloqueja el pas de la moto per Aguilar!", moves: [{ name: "Intermitents", type: "NORMES", power: 36, accuracy: 95, statusEffect: "CONF", statusChance: 35, flavor: "posa els quatre intermitents com si fos màgia!" }, { name: "Deixat al Portal", type: "NORMES", power: 44, accuracy: 90, statusEffect: "GUILT", statusChance: 35, flavor: "marca el paquet com a 'Lliurat al veí'!" }, { name: "Pitada Brutal", type: "RONDINA", power: 48, accuracy: 90, flavor: "fa sonar el clàxon sense cap motiu!" }] },
      { id: "guineu", name: "Guineu Montseny", type: "CAOS", spriteKey: "rogue_fox", spritePath: "", minLevel: 3, maxLevel: 6, xpYield: 28, baseStats: { hp: 28, atk: 13, def: 10, spd: 15 }, introText: "Una Guineu baixada de Collserola i el Montseny segueix l'olor de la barbacoa!", moves: [{ name: "Assalt Brossa", type: "CAOS", power: 44, accuracy: 95, flavor: "escampa pots de iogurt per tota la vorera!" }, { name: "Crit de les 3h", type: "RONDINA", power: 32, accuracy: 90, statusEffect: "CONF", statusChance: 45, flavor: "deixa anar un udol misteriós de matinada!" }, { name: "Mirada Fixa", type: "CAOS", power: 38, accuracy: 100, flavor: "es nega rotundament a apartar-se del pas!" }] },
      { id: "autocobrament", name: "Caixa Autocobr.", type: "NORMES", spriteKey: "self_checkout", spritePath: "", minLevel: 4, maxLevel: 7, xpYield: 32, baseStats: { hp: 32, atk: 13, def: 13, spd: 9 }, introText: "Una Caixa d'Autocobrament encén el llum vermell enfadada!", moves: [{ name: "Article Inesperat", type: "NORMES", power: 46, accuracy: 95, statusEffect: "CONF", statusChance: 40, flavor: "crida 'ARTICLE INESPERAT A LA ZONA DE BOSSES!'" }, { name: "Avisar Personal", type: "NORMES", power: 38, accuracy: 95, statusEffect: "GUILT", statusChance: 40, flavor: "fa pampallugues amb 9 persones fent cua!" }, { name: "Targeta Denegada", type: "RONDINA", power: 50, accuracy: 88, flavor: "fa un BEEP fortíssim perquè ho senti tot el súper!" }] }
    ],
    miniBoss: {
      id: "gerard", name: "Gerard el Colador", title: "Tirà de l'Exprés", type: "CAFEÏNA", spriteKey: "gerald", spritePath: "", level: 7, xpYield: 70, baseStats: { hp: 62, atk: 15, def: 13, spd: 14 },
      dialogueBefore: ["GERARD: Perdona! Estic demanant 11 cafès d'autor amb escuma de civada!", "Ningú més tindrà cafè fins que atenguin el meu grup! A la cua!"],
      dialogueAfter: ["GERARD: Val, val! Quedeu-vos el bar! Ja baixaré cap a l'Eixample!", "CAMBRERA LAIA: Ets un heroi, Miquel! Pren aquest TALLAT DE CIVADA convidat per a la Gemma!"],
      moves: [{ name: "Cop de Colze", type: "RONDINA", power: 50, accuracy: 95, flavor: "es cola directament al davant de la barra!" }, { name: "Triple Exprés", type: "CAFEÏNA", power: 0, accuracy: 100, selfStatus: "CAFF", flavor: "es beu tres cafès de cop! Està vibrant!" }, { name: "Xapa de Torrat", type: "CAFEÏNA", power: 54, accuracy: 90, statusEffect: "CONF", statusChance: 35, flavor: "fa una conferència sobre grans d'especialitat!" }, { name: "Últim Croissant", type: "BERENAR", power: 46, accuracy: 95, statusEffect: "GUILT", statusChance: 35, flavor: "compra l'últim croissant just davant dels teus nassos!" }]
    },
    finalBoss: {
      id: "inspector_victor", name: "Inspector Víctor", title: "Senyor de les Normes", type: "NORMES", spriteKey: "warden_victor", spritePath: "", level: 9, xpYield: 150, baseStats: { hp: 96, atk: 17, def: 15, spd: 14 },
      dialogueBefore: ["INSPECTOR VÍCTOR: ALTO! L'ordenança 42-B prohibeix les Barbaqües Familiars sense permís de fum!", "Miquel Pairó, has aparcat la moto 2 mil·límetres fora de la zona de motos d'Aguilar 17!", "Ningú—ni la família de Barcelona ni els que baixen de Viladrau ni els Lluïsos—no passarà per Metro Maragall fins que em derroti!"],
      dialogueAfter: ["INSPECTOR VÍCTOR: Impossible! La meva carpeta... les meves ordenances plastificades... derrotades per la família Pairó!", "D'acord! Aixeco el precinte! Aneu a encendre les brases de la Barbacoa Familiar a Aguilar 17!"],
      moves: [{ name: "Multa Zona Moto", type: "NORMES", power: 58, accuracy: 95, flavor: "t'enganxa una sanció de 70€ directa al casc!" }, { name: "Paperassa Triple", type: "NORMES", power: 48, accuracy: 92, statusEffect: "CONF", statusChance: 45, flavor: "t'enterra en formularis municipals per triplicat!" }, { name: "Norma Estricta", type: "RONDINA", power: 52, accuracy: 95, statusEffect: "GUILT", statusChance: 40, flavor: "llegeix l'article 99 amb mirada severa!" }, { name: "Cep a la Moto", type: "NORMES", power: 68, accuracy: 86, flavor: "posa un cep groc a tot el que troba en 10 metres!" }]
    }
  };
})();
