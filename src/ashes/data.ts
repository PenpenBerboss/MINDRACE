import type {
  AchievementDef,
  DialogueDef,
  EndingId,
  EquipmentItem,
  LevelDef,
  QuestDef,
  SaveData,
} from './types';

export const WORLD_ORDER: Array<{
  id: LevelDef['world'];
  number: number;
  title: string;
  tagline: string;
  accent: string;
}> = [
  { id: 'forgotten_lands', number: 1, title: 'Les Terres oubliées', tagline: 'Forêts automnales · Gardien des Racines', accent: '#f4c84d' },
  { id: 'depths_of_ash', number: 2, title: 'Les Profondeurs de Cendre', tagline: 'Grottes volcaniques · Ignar', accent: '#fb923c' },
  { id: 'sky_kingdom', number: 3, title: 'Le Royaume suspendu', tagline: 'Îles célestes · Vent & Dash aérien', accent: '#7dd3fc' },
  { id: 'whispering_forest', number: 4, title: 'La Forêt des Murmures', tagline: 'Spores lumineuses · Échos du passé', accent: '#5eead4' },
  { id: 'kings_ruins', number: 5, title: 'Les Ruines du Roi', tagline: 'Archives d’Aldric · Lune de sang', accent: '#f87171' },
  { id: 'shadow_realm', number: 6, title: 'Le Royaume des Ombres', tagline: 'Gravité altérée · Premier Gardien', accent: '#c084fc' },
  { id: 'heart_of_eternity', number: 7, title: "Le Cœur d'Éternité", tagline: 'Final · Le Roi Aldric & 3 fins', accent: '#fda4af' },
];

export const ENDINGS: Record<
  EndingId,
  {
    id: EndingId;
    title: string;
    subtitle: string;
    color: string;
    epilogue: string[];
  }
> = {
  destroy: {
    id: 'destroy',
    title: 'Fin I — Cendres Libres',
    subtitle: 'Détruire le Cœur d’Éternité',
    color: '#fb923c',
    epilogue: [
      'Kael abat son épée sur le cristal battant. Une onde d’or et de poussière traverse les sept royaumes.',
      'Les chaînes d’Aldric se brisent enfin. Le ciel retrouve son souffle naturel, mais la marque d’Éther s’efface lentement de la main de Kael… emportant une part de sa mémoire.',
      'Aetheria est libre. Son nom s’éteint dans les légendes, murmuré seulement par les arbres des Terres oubliées.',
    ],
  },
  restore: {
    id: 'restore',
    title: 'Fin II — La Couronne d’Éther',
    subtitle: 'Restaurer le Cœur d’Éternité',
    color: '#f4c84d',
    epilogue: [
      'Kael recueille les sept fragments et scelle à nouveau le Cœur. Aldric sourit avec tristesse avant de se dissoudre en lumière.',
      'Le royaume se fige dans une éternité dorée et prospère… mais le poids du trône repose désormais sur les épaules de Kael, gardien solitaire d’un monde qui ne peut plus changer.',
      'Les cloches des Ruines du Roi sonnent à nouveau. Le cycle du Serment continue.',
    ],
  },
  balance: {
    id: 'balance',
    title: 'Fin III — L’Aube Nouvelle',
    subtitle: 'Briser le cycle et forger un équilibre',
    color: '#5eead4',
    epilogue: [
      'Fort des vérités confiées par les Gardiens et de ses choix équilibrés, Kael refuse d’obéir autant à la peur qu’à l’orgueil.',
      'Il partage la flamme du Cœur avec la terre, les vents et les hommes. Aldric pose la main sur son épaule, enfin en paix.',
      'Aucun souverain ne sera plus jamais prisonnier du cristal. Les sept mondes s’unissent dans une aube véritable.',
    ],
  },
};

export const EQUIPMENT: EquipmentItem[] = [
  // Armes
  {
    id: 'sword_iron',
    slot: 'weapon',
    name: 'Lame du Serment',
    rarity: 'common',
    cost: 0,
    attackBonus: 0,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 0,
    bladeColor: '#e2e8f0',
    description: 'L’épée familiale de Kael. Étrangement tiède près des fragments d’Éther.',
  },
  {
    id: 'sword_sunleaf',
    slot: 'weapon',
    name: 'Tranchant d’Ambre',
    rarity: 'rare',
    cost: 90,
    attackBonus: 9,
    defenseBonus: 1,
    hpBonus: 0,
    aetherBonus: 12,
    bladeColor: '#f4c84d',
    description: 'Forgée par les anciens gardiens des Terres oubliées.',
  },
  {
    id: 'sword_emberfang',
    slot: 'weapon',
    name: 'Croc de Cendre',
    rarity: 'epic',
    cost: 200,
    attackBonus: 18,
    defenseBonus: 0,
    hpBonus: 12,
    aetherBonus: 18,
    bladeColor: '#fb923c',
    description: 'Trempée dans le souffle d’Ignar. Déchaîne des arcs de feu éclatants.',
  },
  {
    id: 'sword_aetherborn',
    slot: 'weapon',
    name: 'Relique d’Éternité',
    rarity: 'legendary',
    cost: 340,
    attackBonus: 30,
    defenseBonus: 4,
    hpBonus: 25,
    aetherBonus: 35,
    bladeColor: '#5eead4',
    description: 'Résonne à l’unisson du Cœur d’Éternité. Coups critiques redoutables.',
  },

  // Armures
  {
    id: 'armor_traveler',
    slot: 'armor',
    name: 'Écharpe du Voyageur',
    rarity: 'common',
    cost: 0,
    attackBonus: 0,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 0,
    cloakColor: '#5b82c4',
    description: 'Légère cape bleutée pour les sentiers d’automne et les esquives rapides.',
  },
  {
    id: 'armor_mossmail',
    slot: 'armor',
    name: 'Mailles des Racines',
    rarity: 'rare',
    cost: 105,
    attackBonus: 2,
    defenseBonus: 6,
    hpBonus: 28,
    aetherBonus: 0,
    cloakColor: '#4ade80',
    description: 'Tissée d’écorce vivante offerte par la mémoire du Gardien des Racines.',
  },
  {
    id: 'armor_obsidian',
    slot: 'armor',
    name: 'Manteau de Lune Sang',
    rarity: 'epic',
    cost: 230,
    attackBonus: 4,
    defenseBonus: 11,
    hpBonus: 60,
    aetherBonus: 20,
    cloakColor: '#e11d48',
    description: 'Armure royale forgée pour affronter le Royaume des Ombres.',
  },

  // Accessoires
  {
    id: 'acc_none',
    slot: 'accessory',
    name: 'Poignet nu',
    rarity: 'common',
    cost: 0,
    attackBonus: 0,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 0,
    description: 'Aucun talisman équipé.',
  },
  {
    id: 'acc_aether_shard',
    slot: 'accessory',
    name: 'Éclat d’Éther',
    rarity: 'rare',
    cost: 80,
    attackBonus: 3,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 30,
    description: 'Agrandit la réserve d’Éther pour lancer davantage de vagues magiques.',
  },
  {
    id: 'acc_gilded_ring',
    slot: 'accessory',
    name: 'Anneau d’Aldric',
    rarity: 'epic',
    cost: 165,
    attackBonus: 7,
    defenseBonus: 4,
    hpBonus: 20,
    aetherBonus: 15,
    description: 'Porte le sceau royal identique au médaillon secret de Kael.',
  },
  {
    id: 'acc_heart_amulet',
    slot: 'accessory',
    name: 'Écho du Cœur',
    rarity: 'legendary',
    cost: 300,
    attackBonus: 12,
    defenseBonus: 7,
    hpBonus: 45,
    aetherBonus: 40,
    description: 'Protège son porteur lorsque les ombres modifient la gravité.',
  },

  // Cosmétiques (zéro pay-to-win)
  {
    id: 'skin_classic',
    slot: 'skin',
    name: 'Voyageur d’Encre',
    rarity: 'common',
    cost: 0,
    attackBonus: 0,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 0,
    cloakColor: '#5b82c4',
    description: 'Tenue classique encre & écharpe cobalt.',
  },
  {
    id: 'skin_ashen',
    slot: 'skin',
    name: 'Serment Écarlate',
    rarity: 'epic',
    cost: 130,
    attackBonus: 0,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 0,
    cloakColor: '#dc2626',
    description: 'Écharpe cramoisie des chevaliers de Cendre.',
  },
  {
    id: 'skin_royal_gold',
    slot: 'skin',
    name: 'Souverain Doré',
    rarity: 'legendary',
    cost: 0,
    attackBonus: 0,
    defenseBonus: 0,
    hpBonus: 0,
    aetherBonus: 0,
    cloakColor: '#f4c84d',
    bladeColor: '#fef08a',
    description: 'Apparence cosmétique incluse dans l’aperçu gratuit du Passe.',
    premiumOnly: true,
  },
];

export function getEquipmentById(id: string): EquipmentItem | undefined {
  return EQUIPMENT.find((item) => item.id === id);
}

export function computePlayerStats(save: SaveData): {
  maxHp: number;
  maxAether: number;
  attack: number;
  defense: number;
  bladeColor: string;
  cloakColor: string;
  weaponUpgrade: number;
} {
  const weapon = getEquipmentById(save.equippedWeapon) ?? EQUIPMENT[0];
  const armor = getEquipmentById(save.equippedArmor) ?? EQUIPMENT[4];
  const acc = getEquipmentById(save.equippedAccessory) ?? EQUIPMENT[7];
  const skin = getEquipmentById(save.equippedSkin);

  const weaponUpgrade = save.weaponUpgradeLevels[weapon.id] ?? 1;
  const upgradeAttack = (weaponUpgrade - 1) * 5;

  const baseHp = 100 + (save.level - 1) * 14;
  const baseAether = 100 + (save.level - 1) * 8;
  const baseAttack = 18 + (save.level - 1) * 3.2;
  const baseDefense = (save.level - 1) * 1;

  return {
    maxHp: Math.round(baseHp + weapon.hpBonus + armor.hpBonus + acc.hpBonus),
    maxAether: Math.round(baseAether + weapon.aetherBonus + armor.aetherBonus + acc.aetherBonus),
    attack: Math.round(baseAttack + weapon.attackBonus + armor.attackBonus + acc.attackBonus + upgradeAttack),
    defense: Math.round(baseDefense + weapon.defenseBonus + armor.defenseBonus + acc.defenseBonus),
    bladeColor: skin?.bladeColor ?? weapon.bladeColor ?? '#e2e8f0',
    cloakColor: skin?.cloakColor ?? armor.cloakColor ?? '#5b82c4',
    weaponUpgrade,
  };
}

export function getWeaponUpgradeCost(currentLevel: number): number {
  return 40 + (currentLevel - 1) * 50;
}

export const DIALOGUES: Record<string, DialogueDef> = {
  // === MONDE 1 ===
  maren_intro: {
    id: 'maren_intro',
    speaker: 'Ancien Maren',
    title: 'Gardien de la Lanterne',
    lines: [
      'Kael… cette lueur bleue sur ton épée ! L’Éther s’est réveillé pour la première fois depuis la chute d’Aetheria.',
      'Franchis les Terres oubliées : apprends à sauter, frapper, et déclencher ta vague magique pour percer la brume.',
      'Au bout des ruines veille le Gardien des Racines. Il semble fou de chagrin, mais écoute bien ses paroles avant de juger…',
    ],
    choices: [
      {
        label: 'Je restaurerai la paix d’Aetheria.',
        effectText: '+1 Serment Restaurateur · +25 Or',
        oathDelta: 1,
        bonusCoins: 25,
        nextLine: 'Alors garde un cœur humble, jeune guerrier. L’automne n’a pas oublié les serments tenus.',
      },
      {
        label: 'Dis-moi ce qu’est devenu mon père.',
        effectText: '+1 Chercheur de vérité · +25 Or',
        oathDelta: -1,
        bonusCoins: 25,
        nextLine: 'Le nom d’Aldric brûle encore sur les pierres… Seuls les Gardiens détiennent la réponse.',
      },
    ],
  },
  root_intro: {
    id: 'root_intro',
    speaker: 'Gardien des Racines',
    title: 'Protecteur des Forêts',
    lines: [
      'Encore une lame brillante qui foule ma mousse… Montre-moi si ton Éther est né de la colère ou du devoir !',
    ],
  },
  root_victory: {
    id: 'root_victory',
    speaker: 'Gardien des Racines',
    title: 'Fragment I accordé',
    lines: [
      'Assez… Je m’incline, Kael. Mon écorce ne cède pas à la mort, elle reconnaît enfin l’héritier véritable.',
      'Prends le premier fragment du Cœur d’Éternité. Et souviens-toi de ceci avant de descendre vers la lave…',
      '« Celui que tu recherches n’est pas prisonnier des ténèbres. Il les commande. »',
    ],
    choices: [
      {
        label: 'Je te remercie de ton honneur.',
        effectText: '+1 Restaurateur · +50 Or',
        oathDelta: 1,
        bonusCoins: 50,
        nextLine: 'Va vers les Profondeurs de Cendre. Ignar t’y attend pour éprouver ta flamme.',
      },
      {
        label: 'Explique-moi cette trahison !',
        effectText: '+1 Vérité · +50 Or',
        oathDelta: -1,
        bonusCoins: 50,
        nextLine: 'Les racines n’oublient rien… Demande la vérité au dragon de cendre.',
      },
    ],
  },

  // === MONDE 2 ===
  ash_monk: {
    id: 'ash_monk',
    speaker: 'Moine de Cendre',
    title: 'Veilleur des Forges',
    lines: [
      'Frappe la rune ancienne en chemin : elle réveille les mécanismes oubliés et libère des trésors enfouis.',
      'Ignar le Dévoreur ne cherche pas ta mort… mais il réduira en cendres quiconque hésite devant sa porte.',
    ],
  },
  ignar_intro: {
    id: 'ignar_intro',
    speaker: 'Ignar',
    title: 'Le Dévoreur de Royaumes',
    lines: [
      'TE VOILÀ DONC, ENFANT D’ALDRIC… JE NE VEUX PAS TA PERTE. JE TESTE TA DÉTERMINATION !',
      'PROUVE-MOI QUE TU ES DIGNE DE FRANCHIR LA PORTE DU ROYAUME SOUTERRAIN !',
    ],
  },
  ignar_victory: {
    id: 'ignar_victory',
    speaker: 'Ignar',
    title: 'Fragment II accordé',
    lines: [
      'Bien joué… Ton courage dépasse la peur. Ce combat n’était qu’un sceau : j’ai protégé la porte vers les cieux et les abîmes pendant des siècles.',
      'Prends le deuxième fragment. Avant que mes braises s’apaisent, écoute ma dernière mise en garde :',
      '« Ton père avait raison de te cacher. »',
    ],
  },

  // === MONDE 3 ===
  sky_scout: {
    id: 'sky_scout',
    speaker: 'Lyra',
    title: 'Cartographe du Vent',
    lines: [
      'Bienvenue dans le Royaume suspendu ! Utilise ton **double saut** et ton **dash aérien** (Shift / Esquive en l’air) pour bondir d’île en île.',
      'Les colonnes de vent ascendant te soulèvent jusqu’aux temples cachés !',
    ],
  },
  aurelion_intro: {
    id: 'aurelion_intro',
    speaker: 'Aurelion',
    title: 'Le Gardien du Vent',
    lines: [
      'Des pas mortels osent troubler mes nuages ? Danse avec mes cyclones, Kael, si tes ailes d’Éther tiennent bon !',
    ],
  },
  aurelion_victory: {
    id: 'aurelion_victory',
    speaker: 'Aurelion',
    title: 'Fragment III accordé',
    lines: [
      'Le vent s’incline. Emporte le troisième fragment vers la Forêt des Murmures…',
      'Fais silence là-bas : les arbres imitent les voix de ceux que tu aimes.',
    ],
  },

  // === MONDE 4 ===
  whisper_echo: {
    id: 'whisper_echo',
    speaker: 'Voix dans les arbres',
    title: 'Écho de Maren & Ignar',
    lines: [
      '« Reviens… pourquoi creuser les secrets d’Aldric ? » — « Ton père avait raison… la lumière aussi peut mentir… »',
      'Les champignons lumineux te guident vers la Reine des Murmures. Choisis ce en quoi tu crois.',
    ],
    choices: [
      {
        label: 'Je crois au pardon.',
        effectText: '+2 Restaurateur · +75 Or',
        oathDelta: 2,
        bonusCoins: 75,
        nextLine: 'Les racines s’ouvrent doucement dans un frémissement bleu…',
      },
      {
        label: 'Je veux toute la vérité, même cruelle.',
        effectText: '+2 Vérité · +75 Or',
        oathDelta: -2,
        bonusCoins: 75,
        nextLine: 'Un rire cristallin résonne : les secrets du roi ne sont plus loin…',
      },
    ],
  },
  queen_intro: {
    id: 'queen_intro',
    speaker: 'Reine des Murmures',
    title: 'Souveraine des Échos',
    lines: [
      'Je connais chaque doute enfoui dans ton cœur, fils d’Aldric. Voyons si ta lame tranche plus net que mes murmures !',
    ],
  },
  queen_victory: {
    id: 'queen_victory',
    speaker: 'Reine des Murmures',
    title: 'Fragment IV accordé',
    lines: [
      'Tu refuses d’oublier… Prends le quatrième fragment. Les Ruines du Roi conservent les archives interdites d’Aldric.',
    ],
  },

  // === MONDE 5 ===
  archive_ghost: {
    id: 'archive_ghost',
    speaker: 'Archiviste Royal',
    title: 'Mémoire d’Aldric',
    lines: [
      'Ton père Aldric n’a pas fui sa couronne : il gardait les Archives Royales pour empêcher le Cœur d’être pillé.',
      'Le Chevalier sans Visage barre la cathédrale depuis la lune de sang. Frappe vite et esquive ses charges !',
    ],
  },
  faceless_intro: {
    id: 'faceless_intro',
    speaker: 'Chevalier sans Visage',
    title: 'Ombre des Archives',
    lines: [
      'Nul ne doit lire le dernier testament d’Aldric. Prépare-toi au jugement d’acier !',
    ],
  },
  faceless_victory: {
    id: 'faceless_victory',
    speaker: 'Chevalier sans Visage',
    title: 'Fragment V accordé',
    lines: [
      'Tu portes la même détermination que lui… Le cinquième fragment est tien. Pénètre maintenant dans le Royaume des Ombres.',
    ],
  },

  // === MONDE 6 ===
  shadow_echo: {
    id: 'shadow_echo',
    speaker: 'Écho Corrompu',
    title: 'Reflet inversé',
    lines: [
      'Ici la pesanteur cède sous la lune jaune. Bondis plus haut, mais prends garde : le Premier Gardien contrôle ce domaine !',
    ],
  },
  first_intro: {
    id: 'first_intro',
    speaker: 'Le Premier Gardien',
    title: 'L’Aube corrompue',
    lines: [
      'Six serments brisés… et un dernier insensé devant moi. Si tu veux voir ton père, arrache-moi le sixième fragment !',
    ],
  },
  first_victory: {
    id: 'first_victory',
    speaker: 'Le Premier Gardien',
    title: 'Fragment VI accordé',
    lines: [
      'Alors vas-y… Aldric t’attend au centre du Cœur d’Éternité. Il retient le monde seul depuis des siècles.',
    ],
  },

  // === MONDE 7 ===
  aldric_intro: {
    id: 'aldric_intro',
    speaker: 'Roi Aldric',
    title: 'Prisonnier du Cœur',
    lines: [
      'Kael… mon fils. Je ne pensais plus jamais croiser ton regard hors de ce cristal.',
      'Je maintiens Aetheria en vie au prix de ma propre âme. Si tu veux changer le destin du royaume, prouve que tu es prêt à porter la suite !',
    ],
  },
  aldric_final_choice: {
    id: 'aldric_final_choice',
    speaker: 'Le Cœur d’Éternité',
    title: 'Ultime décision',
    lines: [
      'Les sept fragments brûlent autour de toi. Aldric s’agenouille, épuisé. Le destin entier d’Aetheria dépend de ton serment final :',
    ],
    choices: [
      {
        label: 'Détruire le Cœur (Libérer le monde)',
        effectText: 'Fin I — Cendres Libres',
        oathDelta: -2,
        endingId: 'destroy',
      },
      {
        label: 'Restaurer le Cœur (Reprendre le pouvoir)',
        effectText: 'Fin II — La Couronne d’Éther',
        oathDelta: 2,
        endingId: 'restore',
      },
      {
        label: 'Briser le cycle (Nouvel équilibre)',
        effectText: 'Fin III — L’Aube Nouvelle',
        oathDelta: 0,
        endingId: 'balance',
      },
    ],
  },
};

export const LEVELS: LevelDef[] = [
  // ================= MONDE 1 : LES TERRES OUBLIÉES =================
  {
    id: 'w1-1',
    number: 1,
    world: 'forgotten_lands',
    worldLabel: 'Monde 1 · Les Terres oubliées',
    title: "Lisière d'Ambre",
    subtitle: 'Découverte · Déplacement, saut, épée & magie',
    objective: 'Rejoins le portail au bout de la forêt automnale.',
    width: 2150,
    height: 460,
    spawnX: 70,
    spawnY: 280,
    exitX: 2040,
    exitY: 248,
    platforms: [
      { id: 'p1', x: 0, y: 340, w: 390, h: 160, kind: 'moss', hasTree: 'autumn', hasRuin: true },
      { id: 'p2', x: 455, y: 310, w: 250, h: 190, kind: 'moss', hasTree: 'birch' },
      { id: 'p3', x: 765, y: 275, w: 200, h: 225, kind: 'stone', hasRuin: true },
      { id: 'p4', x: 1025, y: 325, w: 330, h: 175, kind: 'moss', hasTree: 'autumn' },
      { id: 'p5', x: 1125, y: 210, w: 130, h: 24, kind: 'bridge' },
      { id: 'p6', x: 1415, y: 285, w: 270, h: 215, kind: 'moss', hasTree: 'birch', hasRuin: true },
      { id: 'p7', x: 1745, y: 320, w: 405, h: 180, kind: 'moss', hasTree: 'autumn' },
    ],
    hazards: [
      { x: 1175, y: 313, w: 62, h: 12, kind: 'spikes' },
      { x: 1530, y: 273, w: 48, h: 12, kind: 'spikes' },
    ],
    collectibles: [
      { id: 'c1', x: 240, y: 308, kind: 'coin' },
      { id: 'c2', x: 275, y: 308, kind: 'coin' },
      { id: 'c3', x: 520, y: 278, kind: 'coin' },
      { id: 'c4', x: 558, y: 278, kind: 'coin' },
      { id: 'c5', x: 855, y: 242, kind: 'aether_orb' },
      { id: 'c6', x: 1190, y: 178, kind: 'chest', secret: true },
      { id: 'c7', x: 1615, y: 252, kind: 'apple' },
      { id: 'c8', x: 1935, y: 286, kind: 'chest' },
    ],
    breakables: [
      { id: 'b1', x: 325, y: 314, w: 24, h: 26, kind: 'crate', drop: 'coin' },
      { id: 'b2', x: 1060, y: 299, w: 24, h: 26, kind: 'barrel', drop: 'apple' },
      { id: 'b3', x: 1780, y: 294, w: 24, h: 26, kind: 'crate', drop: 'aether_orb' },
    ],
    enemies: [
      { id: 'e1', kind: 'bat', x: 590, y: 220, patrolMinX: 495, patrolMaxX: 705 },
      { id: 'e2', kind: 'soldier', x: 860, y: 240, patrolMinX: 780, patrolMaxX: 930 },
      { id: 'e3', kind: 'soldier', x: 1255, y: 290, patrolMinX: 1195, patrolMaxX: 1330 },
      { id: 'e4', kind: 'bat', x: 1390, y: 185, patrolMinX: 1290, patrolMaxX: 1520 },
      { id: 'e5', kind: 'forest_spirit', x: 1890, y: 288, patrolMinX: 1790, patrolMaxX: 1990 },
    ],
    npcs: [
      { id: 'npc_maren', name: 'Ancien Maren', role: 'Lanterne d’Ambre', x: 165, y: 340, dialogueId: 'maren_intro' },
    ],
    checkpoints: [{ id: 'cp1', x: 1055, y: 325 }],
  },
  {
    id: 'w1-2',
    number: 2,
    world: 'forgotten_lands',
    worldLabel: 'Monde 1 · Les Terres oubliées',
    title: 'Sanctuaire des Racines',
    subtitle: 'Boss · Le Gardien des Racines',
    objective: 'Prouve ta valeur face au Gardien pour recevoir le Fragment I.',
    width: 1080,
    height: 460,
    spawnX: 130,
    spawnY: 280,
    exitX: 980,
    exitY: 268,
    bossKind: 'root_guardian',
    bossIntroDialogueId: 'root_intro',
    bossVictoryDialogueId: 'root_victory',
    fragmentReward: true,
    platforms: [
      { id: 'arena', x: 0, y: 340, w: 1080, h: 160, kind: 'moss', hasTree: 'autumn', hasRuin: true },
      { id: 'l1', x: 140, y: 238, w: 130, h: 22, kind: 'bridge' },
      { id: 'l2', x: 475, y: 188, w: 135, h: 22, kind: 'bridge' },
      { id: 'l3', x: 810, y: 238, w: 130, h: 22, kind: 'bridge' },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 205, y: 205, kind: 'apple' },
      { id: 'c2', x: 540, y: 155, kind: 'aether_orb' },
    ],
    breakables: [
      { id: 'b1', x: 65, y: 314, w: 24, h: 26, kind: 'barrel', drop: 'apple' },
    ],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },

  // ================= MONDE 2 : LES PROFONDEURS DE CENDRE =================
  {
    id: 'w2-1',
    number: 3,
    world: 'depths_of_ash',
    worldLabel: 'Monde 2 · Les Profondeurs de Cendre',
    title: 'Porte de Basalte',
    subtitle: 'Grottes volcaniques · Mécanismes & lave',
    objective: 'Active la rune ancienne et traverse les rivières de lave.',
    width: 2350,
    height: 460,
    spawnX: 70,
    spawnY: 260,
    exitX: 2245,
    exitY: 228,
    platforms: [
      { id: 'p1', x: 0, y: 320, w: 330, h: 110, kind: 'volcanic', hasTorch: true },
      { id: 'p2', x: 410, y: 295, w: 220, h: 48, kind: 'volcanic', hasTorch: true },
      { id: 'p3', x: 710, y: 255, w: 240, h: 48, kind: 'volcanic', hasTorch: true },
      { id: 'p4', x: 1030, y: 300, w: 320, h: 60, kind: 'volcanic', hasTorch: true },
      { id: 'p5', x: 1435, y: 265, w: 130, h: 24, kind: 'moving', moveRangeX: 85, moveSpeed: 1.5 },
      { id: 'p6', x: 1710, y: 305, w: 260, h: 55, kind: 'volcanic', hasTorch: true },
      { id: 'p7', x: 2040, y: 300, w: 310, h: 130, kind: 'volcanic', hasTorch: true },
    ],
    hazards: [{ x: 0, y: 405, w: 2350, h: 80, kind: 'lava' }],
    switches: [
      { id: 'sw_ash_1', x: 1190, y: 300, rewardCoins: 45, spawnDrop: 'relic', label: 'Mécanisme ancien activé !' },
    ],
    collectibles: [
      { id: 'c1', x: 505, y: 262, kind: 'coin' },
      { id: 'c2', x: 830, y: 222, kind: 'aether_orb' },
      { id: 'c3', x: 1840, y: 270, kind: 'apple' },
      { id: 'c4', x: 2145, y: 266, kind: 'chest' },
    ],
    breakables: [
      { id: 'b1', x: 270, y: 294, w: 22, h: 26, kind: 'crystal', drop: 'aether_orb' },
      { id: 'b2', x: 1080, y: 274, w: 22, h: 26, kind: 'crystal', drop: 'coin' },
    ],
    enemies: [
      { id: 'e1', kind: 'fire_imp', x: 520, y: 220, patrolMinX: 390, patrolMaxX: 650 },
      { id: 'e2', kind: 'ash_knight', x: 825, y: 218, patrolMinX: 730, patrolMaxX: 930 },
      { id: 'e3', kind: 'lava_golem', x: 1190, y: 260, patrolMinX: 1070, patrolMaxX: 1320 },
      { id: 'e4', kind: 'ash_demon', x: 1490, y: 175, patrolMinX: 1360, patrolMaxX: 1640 },
      { id: 'e5', kind: 'ash_knight', x: 1845, y: 268, patrolMinX: 1745, patrolMaxX: 1945 },
    ],
    npcs: [
      { id: 'npc_monk', name: 'Moine de Cendre', role: 'Veilleur', x: 175, y: 320, dialogueId: 'ash_monk' },
    ],
    checkpoints: [{ id: 'cp1', x: 1060, y: 300 }],
  },
  {
    id: 'w2-2',
    number: 4,
    world: 'depths_of_ash',
    worldLabel: 'Monde 2 · Les Profondeurs de Cendre',
    title: "Gueule d'Ignar",
    subtitle: 'Boss · Ignar, le Dévoreur de Royaumes',
    objective: 'Survis à l’épreuve du dragon pour obtenir le Fragment II.',
    width: 1120,
    height: 460,
    spawnX: 155,
    spawnY: 220,
    exitX: 1020,
    exitY: 252,
    bossKind: 'ignar',
    bossIntroDialogueId: 'ignar_intro',
    bossVictoryDialogueId: 'ignar_victory',
    fragmentReward: true,
    platforms: [
      { id: 'left_stone', x: 65, y: 295, w: 325, h: 42, kind: 'volcanic', hasTorch: true },
      { id: 'mid_bridge', x: 425, y: 268, w: 220, h: 30, kind: 'volcanic', hasTorch: true },
      { id: 'upper_perch', x: 220, y: 185, w: 120, h: 20, kind: 'volcanic' },
      { id: 'destructible_pillar_1', x: 500, y: 175, w: 72, h: 24, kind: 'destructible' },
      { id: 'dragon_ledge', x: 685, y: 326, w: 435, h: 120, kind: 'volcanic', hasTorch: true },
    ],
    hazards: [{ x: 0, y: 402, w: 1120, h: 90, kind: 'lava' }],
    collectibles: [
      { id: 'c1', x: 280, y: 152, kind: 'apple' },
      { id: 'c2', x: 535, y: 142, kind: 'aether_orb' },
      { id: 'c3', x: 185, y: 262, kind: 'chest' },
    ],
    breakables: [
      { id: 'b1', x: 110, y: 269, w: 22, h: 26, kind: 'crystal', drop: 'aether_orb' },
    ],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },

  // ================= MONDE 3 : LE ROYAUME SUSPENDU =================
  {
    id: 'w3-1',
    number: 5,
    world: 'sky_kingdom',
    worldLabel: 'Monde 3 · Le Royaume suspendu',
    title: 'Îles de Brise-Clair',
    subtitle: 'Courants de vent · Dash aérien · Îles flottantes',
    objective: 'Surfe les vents ascendants et atteins le Clocher des Nuages.',
    width: 2400,
    height: 460,
    spawnX: 70,
    spawnY: 260,
    exitX: 2290,
    exitY: 165,
    platforms: [
      { id: 'p1', x: 0, y: 330, w: 320, h: 80, kind: 'sky', hasTree: 'bonsai' },
      { id: 'p2', x: 430, y: 260, w: 190, h: 36, kind: 'sky', hasTree: 'fern' },
      { id: 'p3', x: 740, y: 200, w: 210, h: 36, kind: 'sky', hasTree: 'bonsai' },
      { id: 'p4', x: 1050, y: 290, w: 260, h: 48, kind: 'sky', hasRuin: true },
      { id: 'p5', x: 1400, y: 225, w: 140, h: 24, kind: 'moving', moveRangeY: 72, moveSpeed: 1.45 },
      { id: 'p6', x: 1660, y: 265, w: 230, h: 44, kind: 'sky', hasTree: 'bonsai' },
      { id: 'p7', x: 2030, y: 235, w: 370, h: 70, kind: 'sky', hasTree: 'bonsai' },
    ],
    windZones: [
      { id: 'wind1', x: 330, y: 120, w: 85, h: 260, forceY: -1200 },
      { id: 'wind2', x: 635, y: 90, w: 90, h: 290, forceY: -1220 },
      { id: 'wind3', x: 1915, y: 100, w: 95, h: 280, forceY: -1240 },
    ],
    switches: [
      { id: 'sw_sky_1', x: 845, y: 200, rewardCoins: 55, spawnDrop: 'aether_orb', label: 'Brise ancienne libérée !' },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 372, y: 185, kind: 'coin' },
      { id: 'c2', x: 372, y: 225, kind: 'coin' },
      { id: 'c3', x: 680, y: 155, kind: 'aether_orb' },
      { id: 'c4', x: 1180, y: 256, kind: 'chest', secret: true },
      { id: 'c5', x: 1962, y: 145, kind: 'relic', secret: true },
      { id: 'c6', x: 2150, y: 200, kind: 'chest' },
    ],
    breakables: [
      { id: 'b1', x: 275, y: 304, w: 22, h: 26, kind: 'crystal', drop: 'aether_orb' },
      { id: 'b2', x: 1715, y: 239, w: 22, h: 26, kind: 'crate', drop: 'apple' },
    ],
    enemies: [
      { id: 'e1', kind: 'bat', x: 540, y: 175, patrolMinX: 420, patrolMaxX: 660 },
      { id: 'e2', kind: 'mage', x: 1210, y: 254, patrolMinX: 1140, patrolMaxX: 1280 },
      { id: 'e3', kind: 'ash_demon', x: 1490, y: 145, patrolMinX: 1350, patrolMaxX: 1650 },
      { id: 'e4', kind: 'forest_spirit', x: 1775, y: 234, patrolMinX: 1680, patrolMaxX: 1860 },
      { id: 'e5', kind: 'bat', x: 2080, y: 150, patrolMinX: 1960, patrolMaxX: 2220 },
    ],
    npcs: [
      { id: 'npc_lyra', name: 'Lyra', role: 'Cartographe', x: 175, y: 330, dialogueId: 'sky_scout' },
    ],
    checkpoints: [{ id: 'cp1', x: 1090, y: 290 }],
  },
  {
    id: 'w3-2',
    number: 6,
    world: 'sky_kingdom',
    worldLabel: 'Monde 3 · Le Royaume suspendu',
    title: 'Clocher des Nuages',
    subtitle: 'Boss · Aurelion, le Gardien du Vent',
    objective: 'Maîtrise le dash aérien face aux cyclones d’Aurelion.',
    width: 1080,
    height: 460,
    spawnX: 140,
    spawnY: 260,
    exitX: 980,
    exitY: 252,
    bossKind: 'aurelion',
    bossIntroDialogueId: 'aurelion_intro',
    bossVictoryDialogueId: 'aurelion_victory',
    fragmentReward: true,
    platforms: [
      { id: 'base', x: 50, y: 328, w: 980, h: 68, kind: 'sky', hasTree: 'bonsai' },
      { id: 'l1', x: 160, y: 228, w: 140, h: 22, kind: 'bridge' },
      { id: 'l2', x: 780, y: 228, w: 140, h: 22, kind: 'bridge' },
    ],
    windZones: [
      { id: 'wb1', x: 485, y: 110, w: 110, h: 220, forceY: -1080 },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 230, y: 192, kind: 'apple' },
      { id: 'c2', x: 540, y: 145, kind: 'aether_orb' },
    ],
    breakables: [],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },

  // ================= MONDE 4 : LA FORÊT DES MURMURES =================
  {
    id: 'w4-1',
    number: 7,
    world: 'whispering_forest',
    worldLabel: 'Monde 4 · La Forêt des Murmures',
    title: 'Clairière Bioluminescente',
    subtitle: 'Champignons géants · Voix & ronces',
    objective: 'Écoute les échos des arbres et rejoins la Reine des Murmures.',
    width: 2350,
    height: 460,
    spawnX: 70,
    spawnY: 280,
    exitX: 2240,
    exitY: 238,
    platforms: [
      { id: 'p1', x: 0, y: 340, w: 360, h: 160, kind: 'moss', hasTree: 'mushroom' },
      { id: 'p2', x: 430, y: 300, w: 280, h: 190, kind: 'moss', hasTree: 'mushroom' },
      { id: 'p3', x: 780, y: 265, w: 260, h: 225, kind: 'moss', hasRuin: true, hasTree: 'mushroom' },
      { id: 'p4', x: 1110, y: 320, w: 340, h: 170, kind: 'moss', hasTree: 'mushroom' },
      { id: 'p5', x: 1525, y: 270, w: 145, h: 24, kind: 'moving', moveRangeX: 85, moveSpeed: 1.4 },
      { id: 'p6', x: 1810, y: 310, w: 540, h: 180, kind: 'moss', hasTree: 'mushroom', hasRuin: true },
    ],
    hazards: [
      { x: 525, y: 288, w: 74, h: 12, kind: 'thorns' },
      { x: 1240, y: 308, w: 80, h: 12, kind: 'thorns' },
    ],
    switches: [
      { id: 'sw_wf_1', x: 910, y: 265, rewardCoins: 65, spawnDrop: 'relic', label: 'Les murmures s’apaisent…' },
    ],
    collectibles: [
      { id: 'c1', x: 645, y: 265, kind: 'coin' },
      { id: 'c2', x: 890, y: 225, kind: 'aether_orb' },
      { id: 'c3', x: 1595, y: 230, kind: 'chest', secret: true },
      { id: 'c4', x: 2080, y: 275, kind: 'apple' },
    ],
    breakables: [
      { id: 'b1', x: 295, y: 314, w: 24, h: 26, kind: 'crystal', drop: 'aether_orb' },
      { id: 'b2', x: 1150, y: 294, w: 24, h: 26, kind: 'barrel', drop: 'apple' },
    ],
    enemies: [
      { id: 'e1', kind: 'forest_spirit', x: 480, y: 268, patrolMinX: 440, patrolMaxX: 520 },
      { id: 'e2', kind: 'mage', x: 840, y: 230, patrolMinX: 795, patrolMaxX: 985 },
      { id: 'e3', kind: 'armored_knight', x: 1365, y: 280, patrolMinX: 1330, patrolMaxX: 1435 },
      { id: 'e4', kind: 'ash_demon', x: 1620, y: 180, patrolMinX: 1460, patrolMaxX: 1790 },
      { id: 'e5', kind: 'forest_spirit', x: 1960, y: 278, patrolMinX: 1840, patrolMaxX: 2140 },
    ],
    npcs: [
      { id: 'npc_echo', name: 'Arbre des Échos', role: 'Voix mêlées', x: 185, y: 340, dialogueId: 'whisper_echo' },
    ],
    checkpoints: [{ id: 'cp1', x: 1135, y: 320 }],
  },
  {
    id: 'w4-2',
    number: 8,
    world: 'whispering_forest',
    worldLabel: 'Monde 4 · La Forêt des Murmures',
    title: "Trône de l'Écho",
    subtitle: 'Boss · La Reine des Murmures',
    objective: 'Surmonte les illusions de spores pour gagner le Fragment IV.',
    width: 1080,
    height: 460,
    spawnX: 140,
    spawnY: 280,
    exitX: 980,
    exitY: 268,
    bossKind: 'whisper_queen',
    bossIntroDialogueId: 'queen_intro',
    bossVictoryDialogueId: 'queen_victory',
    fragmentReward: true,
    platforms: [
      { id: 'arena', x: 0, y: 340, w: 1080, h: 160, kind: 'moss', hasTree: 'mushroom' },
      { id: 'l1', x: 150, y: 242, w: 135, h: 22, kind: 'bridge' },
      { id: 'l2', x: 470, y: 195, w: 140, h: 22, kind: 'bridge' },
      { id: 'l3', x: 795, y: 242, w: 135, h: 22, kind: 'bridge' },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 215, y: 206, kind: 'apple' },
      { id: 'c2', x: 540, y: 160, kind: 'aether_orb' },
    ],
    breakables: [],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },

  // ================= MONDE 5 : LES RUINES DU ROI =================
  {
    id: 'w5-1',
    number: 9,
    world: 'kings_ruins',
    worldLabel: 'Monde 5 · Les Ruines du Roi',
    title: 'Remparts de la Lune de Sang',
    subtitle: 'Archives d’Aldric · Cathédrale en ruines',
    objective: 'Découvre la vérité sur Aldric et ouvre la porte du Chevalier.',
    width: 2400,
    height: 460,
    spawnX: 70,
    spawnY: 280,
    exitX: 2290,
    exitY: 240,
    platforms: [
      { id: 'p1', x: 0, y: 340, w: 350, h: 160, kind: 'stone', hasTorch: true, hasRuin: true },
      { id: 'p2', x: 425, y: 295, w: 260, h: 205, kind: 'stone', hasTorch: true },
      { id: 'p3', x: 760, y: 325, w: 310, h: 175, kind: 'stone', hasTorch: true, hasRuin: true },
      { id: 'p4', x: 1145, y: 260, w: 140, h: 24, kind: 'moving', moveRangeY: 60, moveSpeed: 1.5 },
      { id: 'p5', x: 1365, y: 310, w: 340, h: 190, kind: 'stone', hasTorch: true },
      { id: 'p6', x: 1785, y: 270, w: 210, h: 230, kind: 'stone', hasTorch: true, hasRuin: true },
      { id: 'p7', x: 2070, y: 312, w: 330, h: 188, kind: 'stone', hasTorch: true },
    ],
    hazards: [
      { x: 520, y: 283, w: 68, h: 12, kind: 'spikes' },
      { x: 1495, y: 298, w: 72, h: 12, kind: 'spikes' },
    ],
    switches: [
      { id: 'sw_kr_1', x: 1890, y: 270, rewardCoins: 80, spawnDrop: 'apple', label: 'Archive royale ouverte !' },
    ],
    collectibles: [
      { id: 'c1', x: 895, y: 290, kind: 'chest' },
      { id: 'c2', x: 1215, y: 175, kind: 'aether_orb' },
      { id: 'c3', x: 1645, y: 275, kind: 'relic', secret: true },
      { id: 'c4', x: 2195, y: 278, kind: 'chest' },
    ],
    breakables: [
      { id: 'b1', x: 280, y: 314, w: 24, h: 26, kind: 'crate', drop: 'coin' },
      { id: 'b2', x: 1410, y: 284, w: 24, h: 26, kind: 'barrel', drop: 'apple' },
    ],
    enemies: [
      { id: 'e1', kind: 'armored_knight', x: 605, y: 254, patrolMinX: 590, patrolMaxX: 675 },
      { id: 'e2', kind: 'mage', x: 960, y: 288, patrolMinX: 820, patrolMaxX: 1050 },
      { id: 'e3', kind: 'ash_knight', x: 1425, y: 276, patrolMinX: 1380, patrolMaxX: 1485 },
      { id: 'e4', kind: 'armored_knight', x: 1620, y: 268, patrolMinX: 1580, patrolMaxX: 1690 },
      { id: 'e5', kind: 'ash_demon', x: 1960, y: 190, patrolMinX: 1780, patrolMaxX: 2160 },
    ],
    npcs: [
      { id: 'npc_arch', name: 'Archiviste', role: 'Mémoire royale', x: 175, y: 340, dialogueId: 'archive_ghost' },
    ],
    checkpoints: [{ id: 'cp1', x: 795, y: 325 }],
  },
  {
    id: 'w5-2',
    number: 10,
    world: 'kings_ruins',
    worldLabel: 'Monde 5 · Les Ruines du Roi',
    title: 'Cathédrale Brisée',
    subtitle: 'Boss · Le Chevalier sans Visage',
    objective: 'Vaincs la garde royale pour réclamer le Fragment V.',
    width: 1080,
    height: 460,
    spawnX: 140,
    spawnY: 280,
    exitX: 980,
    exitY: 268,
    bossKind: 'faceless_knight',
    bossIntroDialogueId: 'faceless_intro',
    bossVictoryDialogueId: 'faceless_victory',
    fragmentReward: true,
    platforms: [
      { id: 'arena', x: 0, y: 340, w: 1080, h: 160, kind: 'stone', hasTorch: true, hasRuin: true },
      { id: 'l1', x: 160, y: 235, w: 140, h: 22, kind: 'bridge' },
      { id: 'l2', x: 780, y: 235, w: 140, h: 22, kind: 'bridge' },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 230, y: 200, kind: 'apple' },
      { id: 'c2', x: 540, y: 185, kind: 'aether_orb' },
    ],
    breakables: [],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },

  // ================= MONDE 6 : LE ROYAUME DES OMBRES =================
  {
    id: 'w6-1',
    number: 11,
    world: 'shadow_realm',
    worldLabel: 'Monde 6 · Le Royaume des Ombres',
    title: 'Passerelle sans Poids',
    subtitle: 'Gravité altérée · Échos corrompus',
    objective: 'Profite de la gravité légère pour atteindre le Beffroi.',
    width: 2350,
    height: 460,
    spawnX: 70,
    spawnY: 270,
    exitX: 2245,
    exitY: 190,
    gravityScale: 0.62,
    platforms: [
      { id: 'p1', x: 0, y: 340, w: 330, h: 150, kind: 'volcanic', hasTree: 'dead' },
      { id: 'p2', x: 460, y: 250, w: 220, h: 36, kind: 'volcanic', hasRuin: true },
      { id: 'p3', x: 820, y: 195, w: 210, h: 36, kind: 'volcanic' },
      { id: 'p4', x: 1180, y: 285, w: 270, h: 48, kind: 'volcanic', hasTree: 'dead' },
      { id: 'p5', x: 1580, y: 210, w: 180, h: 30, kind: 'moving', moveRangeY: 75, moveSpeed: 1.3 },
      { id: 'p6', x: 1900, y: 262, w: 450, h: 198, kind: 'volcanic', hasRuin: true, hasTree: 'dead' },
    ],
    hazards: [{ x: 1280, y: 273, w: 72, h: 12, kind: 'thorns' }],
    collectibles: [
      { id: 'c1', x: 570, y: 215, kind: 'aether_orb' },
      { id: 'c2', x: 925, y: 158, kind: 'relic', secret: true },
      { id: 'c3', x: 1670, y: 135, kind: 'chest' },
      { id: 'c4', x: 2060, y: 225, kind: 'apple' },
    ],
    breakables: [
      { id: 'b1', x: 265, y: 314, w: 22, h: 26, kind: 'crystal', drop: 'aether_orb' },
    ],
    enemies: [
      { id: 'e1', kind: 'ash_demon', x: 560, y: 165, patrolMinX: 430, patrolMaxX: 730 },
      { id: 'e2', kind: 'lava_golem', x: 1225, y: 245, patrolMinX: 1190, patrolMaxX: 1270 },
      { id: 'e3', kind: 'ash_demon', x: 1550, y: 135, patrolMinX: 1410, patrolMaxX: 1760 },
      { id: 'e4', kind: 'ash_knight', x: 2045, y: 228, patrolMinX: 1930, patrolMaxX: 2170 },
    ],
    npcs: [
      { id: 'npc_sh', name: 'Écho Corrompu', role: 'Reflet', x: 185, y: 340, dialogueId: 'shadow_echo' },
    ],
    checkpoints: [{ id: 'cp1', x: 1205, y: 285 }],
  },
  {
    id: 'w6-2',
    number: 12,
    world: 'shadow_realm',
    worldLabel: 'Monde 6 · Le Royaume des Ombres',
    title: "Beffroi de l'Abîme",
    subtitle: 'Boss · Le Premier Gardien',
    objective: 'Affronte l’ombre originelle en gravité réduite.',
    width: 1080,
    height: 460,
    spawnX: 140,
    spawnY: 260,
    exitX: 980,
    exitY: 268,
    gravityScale: 0.68,
    bossKind: 'first_guardian',
    bossIntroDialogueId: 'first_intro',
    bossVictoryDialogueId: 'first_victory',
    fragmentReward: true,
    platforms: [
      { id: 'arena', x: 0, y: 340, w: 1080, h: 160, kind: 'volcanic', hasRuin: true, hasTree: 'dead' },
      { id: 'l1', x: 150, y: 218, w: 135, h: 22, kind: 'bridge' },
      { id: 'l2', x: 470, y: 165, w: 140, h: 22, kind: 'bridge' },
      { id: 'l3', x: 795, y: 218, w: 135, h: 22, kind: 'bridge' },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 215, y: 182, kind: 'apple' },
      { id: 'c2', x: 540, y: 130, kind: 'aether_orb' },
    ],
    breakables: [],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },

  // ================= MONDE 7 : LE CŒUR D'ÉTERNITÉ =================
  {
    id: 'w7-1',
    number: 13,
    world: 'heart_of_eternity',
    worldLabel: "Monde 7 · Le Cœur d'Éternité",
    title: "Seuil de l'Éclipse",
    subtitle: 'Ascension finale · Courants & reliques',
    objective: 'Atteins la chambre d’Aldric au cœur du cristal.',
    width: 1900,
    height: 460,
    spawnX: 70,
    spawnY: 270,
    exitX: 1790,
    exitY: 212,
    gravityScale: 0.78,
    platforms: [
      { id: 'p1', x: 0, y: 335, w: 320, h: 150, kind: 'stone', hasTorch: true, hasRuin: true },
      { id: 'p2', x: 430, y: 270, w: 220, h: 42, kind: 'sky', hasTorch: true },
      { id: 'p3', x: 775, y: 225, w: 210, h: 42, kind: 'stone', hasTorch: true },
      { id: 'p4', x: 1120, y: 295, w: 260, h: 48, kind: 'sky', hasTorch: true },
      { id: 'p5', x: 1505, y: 285, w: 395, h: 185, kind: 'stone', hasTorch: true, hasRuin: true },
    ],
    windZones: [
      { id: 'we1', x: 330, y: 110, w: 85, h: 250, forceY: -1150 },
      { id: 'we2', x: 1395, y: 120, w: 95, h: 240, forceY: -1160 },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 540, y: 235, kind: 'apple' },
      { id: 'c2', x: 880, y: 190, kind: 'aether_orb' },
      { id: 'c3', x: 1250, y: 260, kind: 'chest' },
    ],
    breakables: [
      { id: 'b1', x: 260, y: 309, w: 22, h: 26, kind: 'crystal', drop: 'aether_orb' },
    ],
    enemies: [
      { id: 'e1', kind: 'ash_knight', x: 525, y: 236, patrolMinX: 445, patrolMaxX: 620 },
      { id: 'e2', kind: 'ash_demon', x: 880, y: 145, patrolMinX: 740, patrolMaxX: 1030 },
      { id: 'e3', kind: 'lava_golem', x: 1250, y: 254, patrolMinX: 1140, patrolMaxX: 1350 },
    ],
    npcs: [],
    checkpoints: [{ id: 'cp1', x: 1145, y: 295 }],
  },
  {
    id: 'w7-2',
    number: 14,
    world: 'heart_of_eternity',
    worldLabel: "Monde 7 · Le Cœur d'Éternité",
    title: "Cœur d'Éternité",
    subtitle: 'Boss final · Le Roi Aldric & 3 fins',
    objective: 'Affronte ton père et choisis le destin d’Aetheria.',
    width: 1100,
    height: 460,
    spawnX: 145,
    spawnY: 260,
    exitX: 995,
    exitY: 268,
    gravityScale: 0.82,
    bossKind: 'aldric',
    bossIntroDialogueId: 'aldric_intro',
    bossVictoryDialogueId: 'aldric_final_choice',
    fragmentReward: true,
    platforms: [
      { id: 'arena', x: 0, y: 340, w: 1100, h: 160, kind: 'stone', hasTorch: true, hasRuin: true },
      { id: 'l1', x: 145, y: 226, w: 145, h: 22, kind: 'bridge' },
      { id: 'l2', x: 475, y: 175, w: 150, h: 22, kind: 'bridge' },
      { id: 'l3', x: 810, y: 226, w: 145, h: 22, kind: 'bridge' },
    ],
    hazards: [],
    collectibles: [
      { id: 'c1', x: 215, y: 190, kind: 'apple' },
      { id: 'c2', x: 550, y: 140, kind: 'aether_orb' },
      { id: 'c3', x: 880, y: 190, kind: 'apple' },
    ],
    breakables: [],
    enemies: [],
    npcs: [],
    checkpoints: [],
  },
];

export const QUESTS: QuestDef[] = [
  { id: 'q_frag1', title: 'Fragment des Racines', description: 'Éprouver son cœur face au Gardien des Racines.', kind: 'main', target: 1, rewardCoins: 70, rewardXp: 90 },
  { id: 'q_ignar', title: 'L’Épreuve de Cendre', description: 'Gagner la reconnaissance d’Ignar le Dévoreur.', kind: 'main', target: 1, rewardCoins: 140, rewardXp: 180 },
  { id: 'q_sky', title: 'Maître des Vents', description: 'Vaincre Aurelion dans le Royaume suspendu.', kind: 'main', target: 1, rewardCoins: 180, rewardXp: 210 },
  { id: 'q_endings', title: 'Destin d’Aetheria', description: 'Atteindre au moins une des 3 fins face à Aldric.', kind: 'main', target: 1, rewardCoins: 400, rewardXp: 450 },
  { id: 'q_chests', title: 'Chasseur de Reliques', description: 'Ouvrir 5 coffres cachés à travers les mondes.', kind: 'side', target: 5, rewardCoins: 130, rewardXp: 140 },
  { id: 'q_daily_slay', title: 'Patrouille du jour', description: 'Vaincre 12 ennemis corrompus.', kind: 'daily', target: 12, rewardCoins: 80, rewardXp: 95 },
  { id: 'q_weekly_boss', title: 'Défi hebdomadaire', description: 'Terrasser n’importe quel Gardien Boss.', kind: 'weekly', target: 1, rewardCoins: 190, rewardXp: 220 },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_first_step', title: 'Première étincelle', description: 'Terminer la Lisière d’Ambre.' },
  { id: 'ach_root', title: 'Écorce apaisée', description: 'Recevoir le Fragment du Gardien des Racines.' },
  { id: 'ach_ignar', title: 'Flamme éprouvée', description: 'Obtenir la bénédiction d’Ignar.' },
  { id: 'ach_combo', title: 'Danseur d’Éther', description: 'Réussir un combo de 8 coups consécutifs.', secret: true },
  { id: 'ach_secret_finder', title: 'Voix secrètes', description: 'Trouver votre premier trésor caché.', secret: true },
  { id: 'ach_all_endings', title: 'Tisseur du Cycle', description: 'Débloquer les 3 fins d’Aetheria.', secret: true },
  { id: 'ach_arsenal', title: 'Maître Forgeron', description: 'Posséder 6 équipements ou apparences.' },
];

export function evaluateAchievements(save: SaveData): SaveData {
  const unlocked = new Set(save.unlockedAchievements);
  if (save.levelRecords['w1-1']?.completed) unlocked.add('ach_first_step');
  if (save.bossesDefeated.includes('root_guardian')) unlocked.add('ach_root');
  if (save.bossesDefeated.includes('ignar')) unlocked.add('ach_ignar');
  if (save.maxComboBest >= 8) unlocked.add('ach_combo');
  if (save.secretsFoundTotal >= 1) unlocked.add('ach_secret_finder');
  if (save.unlockedEndings.length >= 3) unlocked.add('ach_all_endings');
  if (save.ownedEquipment.length >= 6) unlocked.add('ach_arsenal');
  return { ...save, unlockedAchievements: Array.from(unlocked) };
}
