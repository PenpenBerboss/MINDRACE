import { audio } from './audio';
import { computePlayerStats } from './data';
import type { RenderContextState } from './renderer';
import type {
  BossKind,
  BossState,
  EnemyKind,
  EnemyState,
  FloatingTextState,
  GameSnapshot,
  InputState,
  LevelDef,
  ParticleState,
  PlayerState,
  ProjectileState,
  RuntimeBreakable,
  RuntimeCollectible,
  RuntimePlatform,
  RuntimeSwitch,
  SaveData,
} from './types';

const BASE_GRAVITY = 960;
const MAX_FALL = 520;
const MOVE_SPEED = 186;
const JUMP_VEL = -364;
const DOUBLE_JUMP_VEL = -340;
const DODGE_SPEED = 345;

interface EnemyTemplate {
  w: number;
  h: number;
  hp: number;
  damage: number;
  speed: number;
  xp: number;
  coins: number;
  flying?: boolean;
  ranged?: boolean;
}

const ENEMY_STATS: Record<EnemyKind, EnemyTemplate> = {
  bat: { w: 22, h: 18, hp: 30, damage: 10, speed: 82, xp: 14, coins: 6, flying: true },
  soldier: { w: 22, h: 30, hp: 48, damage: 12, speed: 56, xp: 18, coins: 9 },
  forest_spirit: { w: 24, h: 24, hp: 44, damage: 11, speed: 68, xp: 20, coins: 10 },
  mage: { w: 22, h: 32, hp: 48, damage: 14, speed: 24, xp: 24, coins: 12, ranged: true },
  armored_knight: { w: 28, h: 42, hp: 96, damage: 18, speed: 46, xp: 34, coins: 16 },
  fire_imp: { w: 22, h: 18, hp: 46, damage: 14, speed: 96, xp: 24, coins: 12, flying: true },
  lava_golem: { w: 30, h: 42, hp: 118, damage: 21, speed: 38, xp: 40, coins: 19 },
  ash_demon: { w: 24, h: 28, hp: 64, damage: 17, speed: 66, xp: 32, coins: 15, flying: true, ranged: true },
  ash_knight: { w: 24, h: 32, hp: 82, damage: 18, speed: 64, xp: 34, coins: 16 },
};

function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function createBoss(kind: BossKind): BossState {
  switch (kind) {
    case 'root_guardian':
      return {
        kind,
        name: 'GARDIEN DES RACINES',
        title: 'Protecteur des Forêts',
        x: 780,
        y: 242,
        vx: 0,
        vy: 0,
        w: 76,
        h: 98,
        facing: -1,
        hp: 400,
        maxHp: 400,
        phase: 1,
        action: 'roar',
        actionTimer: 1.4,
        cooldown: 1.0,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 1.9,
        defeated: false,
        homeX: 780,
        homeY: 242,
      };
    case 'ignar':
      return {
        kind,
        name: 'IGNAR',
        title: 'Le Dévoreur de Royaumes',
        x: 805,
        y: 162,
        vx: 0,
        vy: 0,
        w: 160,
        h: 164,
        facing: -1,
        hp: 620,
        maxHp: 620,
        phase: 1,
        action: 'roar',
        actionTimer: 1.6,
        cooldown: 1.2,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 2.1,
        defeated: false,
        homeX: 805,
        homeY: 162,
      };
    case 'aurelion':
      return {
        kind,
        name: 'AURELION',
        title: 'Le Gardien du Vent',
        x: 770,
        y: 195,
        vx: 0,
        vy: 0,
        w: 78,
        h: 90,
        facing: -1,
        hp: 580,
        maxHp: 580,
        phase: 1,
        action: 'roar',
        actionTimer: 1.4,
        cooldown: 1.1,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 1.9,
        defeated: false,
        homeX: 770,
        homeY: 195,
      };
    case 'whisper_queen':
      return {
        kind,
        name: 'REINE DES MURMURES',
        title: 'Souveraine des Échos',
        x: 760,
        y: 215,
        vx: 0,
        vy: 0,
        w: 72,
        h: 102,
        facing: -1,
        hp: 640,
        maxHp: 640,
        phase: 1,
        action: 'roar',
        actionTimer: 1.5,
        cooldown: 1.1,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 1.9,
        defeated: false,
        homeX: 760,
        homeY: 215,
      };
    case 'faceless_knight':
      return {
        kind,
        name: 'CHEVALIER SANS VISAGE',
        title: 'Ombre des Archives',
        x: 780,
        y: 252,
        vx: 0,
        vy: 0,
        w: 60,
        h: 88,
        facing: -1,
        hp: 680,
        maxHp: 680,
        phase: 1,
        action: 'roar',
        actionTimer: 1.4,
        cooldown: 1.0,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 1.9,
        defeated: false,
        homeX: 780,
        homeY: 252,
      };
    case 'first_guardian':
      return {
        kind,
        name: 'PREMIER GARDIEN',
        title: 'L’Aube Corrompue',
        x: 760,
        y: 224,
        vx: 0,
        vy: 0,
        w: 94,
        h: 116,
        facing: -1,
        hp: 760,
        maxHp: 760,
        phase: 1,
        action: 'roar',
        actionTimer: 1.5,
        cooldown: 1.05,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 2.0,
        defeated: false,
        homeX: 760,
        homeY: 224,
      };
    case 'aldric':
      return {
        kind,
        name: 'ROI ALDRIC',
        title: 'Prisonnier du Cœur d’Éternité',
        x: 780,
        y: 238,
        vx: 0,
        vy: 0,
        w: 68,
        h: 102,
        facing: -1,
        hp: 860,
        maxHp: 860,
        phase: 1,
        action: 'roar',
        actionTimer: 1.7,
        cooldown: 1.05,
        hurtTimer: 0,
        animTimer: 0,
        introActive: true,
        introTimer: 2.1,
        defeated: false,
        homeX: 780,
        homeY: 238,
      };
  }
}

export class AshesGameEngine {
  level: LevelDef;
  player: PlayerState;
  platforms: RuntimePlatform[] = [];
  breakables: RuntimeBreakable[] = [];
  collectibles: RuntimeCollectible[] = [];
  switches: RuntimeSwitch[] = [];
  enemies: EnemyState[] = [];
  boss: BossState | null = null;
  projectiles: ProjectileState[] = [];
  particles: ParticleState[] = [];
  floatingTexts: FloatingTextState[] = [];

  cameraX = 0;
  cameraY = 0;
  shakeTimer = 0;
  shakeIntensity = 0;
  hitstopTimer = 0;
  time = 0;
  elapsedSec = 0;

  runCoins = 0;
  runXp = 0;
  runApplesCollected = 0;
  applesRemaining = 3;
  chestsOpened = 0;
  secretsFound = 0;
  relicsFound = 0;
  enemiesKilled = 0;
  comboHits = 0;
  comboTimer = 0;
  maxComboRun = 0;
  inWindZone = false;
  checkpointReached = false;
  spawnX = 0;
  spawnY = 0;

  stageCleared = false;
  playerDead = false;
  nearbyNpcId: string | null = null;
  hitLabel: string | null = null;
  hitLabelTimer = 0;
  pendingBossIntroDialogue = false;
  pendingBossVictoryDialogue = false;
  pendingInteractDialogueId: string | null = null;

  private stats: ReturnType<typeof computePlayerStats>;
  private projCounter = 0;
  private vw = 640;
  private vh = 360;

  constructor(level: LevelDef, save: SaveData) {
    this.level = level;
    this.stats = computePlayerStats(save);
    this.applesRemaining = Math.max(0, save.apples);
    this.spawnX = level.spawnX;
    this.spawnY = level.spawnY;

    this.player = {
      x: level.spawnX,
      y: level.spawnY,
      vx: 0,
      vy: 0,
      w: 18,
      h: 28,
      facing: 1,
      grounded: false,
      onWall: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 2,
      airDashLeft: 1,
      hp: this.stats.maxHp,
      maxHp: this.stats.maxHp,
      aether: this.stats.maxAether,
      maxAether: this.stats.maxAether,
      invulnTimer: 0,
      hurtTimer: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      attackTimer: 0,
      attackDuration: 0.2,
      attackKind: 'light',
      attackCooldown: 0,
      comboStep: 0,
      comboResetTimer: 0,
      attackHitIds: new Set<string>(),
      animTimer: 0,
      afterimages: [],
      state: 'idle',
    };

    this.platforms = level.platforms.map((def) => ({
      def,
      x: def.x,
      y: def.y,
      dx: 0,
      dy: 0,
      hp: def.kind === 'destructible' ? 60 : 9999,
      broken: false,
    }));

    this.breakables = level.breakables.map((def) => ({
      def,
      hp: 25,
      broken: false,
      hurtTimer: 0,
    }));

    this.collectibles = level.collectibles.map((def, i) => ({
      def,
      collected: false,
      bobOffset: i * 0.7,
    }));

    this.switches = (level.switches ?? []).map((def) => ({
      def,
      activated: false,
    }));

    this.enemies = level.enemies.map((sp) => {
      const t = ENEMY_STATS[sp.kind];
      return {
        id: sp.id,
        kind: sp.kind,
        x: sp.x,
        y: sp.y,
        vx: t.speed * 0.65,
        vy: 0,
        w: t.w,
        h: t.h,
        facing: -1,
        hp: t.hp,
        maxHp: t.hp,
        damage: t.damage,
        patrolMinX: sp.patrolMinX,
        patrolMaxX: sp.patrolMaxX,
        baseY: sp.y,
        attackTimer: 1.4,
        telegraphTimer: 0,
        hurtTimer: 0,
        animTimer: Math.random() * 5,
        dead: false,
        xpReward: t.xp,
        coinReward: t.coins,
      };
    });

    if (level.bossKind) {
      this.boss = createBoss(level.bossKind);
      audio.playBossRoar();
    }
  }

  refreshGear(save: SaveData) {
    this.stats = computePlayerStats(save);
    this.player.maxHp = this.stats.maxHp;
    this.player.maxAether = this.stats.maxAether;
    this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    this.player.aether = Math.min(this.player.aether, this.player.maxAether);
  }

  setViewport(vw: number, vh: number) {
    this.vw = vw;
    this.vh = vh;
  }

  respawnAtCheckpoint() {
    this.player.x = this.spawnX;
    this.player.y = this.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hp = this.player.maxHp;
    this.player.aether = Math.max(this.player.aether, Math.round(this.player.maxAether * 0.65));
    this.player.invulnTimer = 1.4;
    this.player.state = 'idle';
    this.playerDead = false;
    this.projectiles = [];
    this.spawnBurst(this.player.x + 9, this.player.y + 14, '#7dd3fc', 14);
  }

  private addShake(intensity: number, duration: number) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 2.2 + Math.random() * 2.8,
        color,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        gravity: 250,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, crit = false) {
    this.floatingTexts.push({
      x,
      y,
      vy: crit ? -68 : -44,
      text,
      color,
      life: crit ? 0.95 : 0.72,
      maxLife: crit ? 0.95 : 0.72,
      crit,
    });
  }

  private triggerHitLabel(label: string) {
    this.hitLabel = label;
    this.hitLabelTimer = 0.95;
  }

  private incrementCombo() {
    this.comboHits += 1;
    this.comboTimer = 2.6;
    if (this.comboHits > this.maxComboRun) this.maxComboRun = this.comboHits;
    if (this.comboHits === 5) this.triggerHitLabel('ENCHAÎNEMENT x5 !');
    if (this.comboHits === 10) {
      this.triggerHitLabel('MAÎTRE D’ÉTHER x10 !');
      this.player.aether = Math.min(this.player.maxAether, this.player.aether + 20);
    }
  }

  private hurtPlayer(rawDmg: number, knockDir: number) {
    const p = this.player;
    if (p.invulnTimer > 0 || this.playerDead || this.stageCleared) return;
    const dmg = Math.max(4, Math.round(rawDmg - this.stats.defense * 0.65));
    p.hp = Math.max(0, p.hp - dmg);
    p.invulnTimer = 0.95;
    p.hurtTimer = 0.24;
    p.vx = knockDir * 175;
    p.vy = -195;
    p.grounded = false;
    this.comboHits = 0;
    this.comboTimer = 0;
    this.addShake(5.5, 0.22);
    this.hitstopTimer = 0.04;
    audio.playPlayerHurt();
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 10);
    this.spawnText(p.x + p.w / 2, p.y - 6, `-${dmg}`, '#fca5a5');
    if (p.hp <= 0) {
      this.playerDead = true;
      p.state = 'dead';
    }
  }

  private fireProjectile(
    fromPlayer: boolean,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    kind: ProjectileState['kind'],
    life: number,
  ) {
    this.projCounter += 1;
    this.projectiles.push({
      id: `pr_${this.projCounter}`,
      fromPlayer,
      x,
      y,
      vx,
      vy,
      radius,
      damage,
      kind,
      life,
      maxLife: life,
      hitIds: new Set<string>(),
    });
  }

  step(dtRaw: number, input: InputState) {
    const dt = Math.min(0.05, Math.max(0, dtRaw));
    const gravity = BASE_GRAVITY * (this.level.gravityScale ?? 1);
    this.time += dt;
    this.pendingBossIntroDialogue = false;
    this.pendingBossVictoryDialogue = false;
    this.pendingInteractDialogueId = null;

    if (this.hitLabelTimer > 0) {
      this.hitLabelTimer -= dt;
      if (this.hitLabelTimer <= 0) this.hitLabel = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboHits = 0;
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.playerDead || this.stageCleared) {
      this.updateParticles(dt);
      this.updateFloatingText(dt);
      return;
    }

    this.elapsedSec += dt;

    // 1. Moving platforms
    for (const plat of this.platforms) {
      plat.dx = 0;
      plat.dy = 0;
      if (plat.broken || plat.def.kind !== 'moving') continue;
      const spd = plat.def.moveSpeed ?? 1.2;
      const nx = plat.def.x + (plat.def.moveRangeX ? Math.sin(this.time * spd) * plat.def.moveRangeX : 0);
      const ny = plat.def.y + (plat.def.moveRangeY ? Math.sin(this.time * spd) * plat.def.moveRangeY : 0);
      plat.dx = nx - plat.x;
      plat.dy = ny - plat.y;
      plat.x = nx;
      plat.y = ny;
    }

    // 2. Boss intro letterbox pause
    const b = this.boss;
    if (b && b.introActive) {
      b.introTimer -= dt;
      b.animTimer += dt;
      if (b.introTimer <= 0) {
        b.introActive = false;
        this.pendingBossIntroDialogue = true;
      }
      this.updateCamera(dt);
      this.updateParticles(dt);
      return;
    }

    // 3. Player timers & Aether regen
    const p = this.player;
    p.animTimer += dt;
    p.aether = Math.min(p.maxAether, p.aether + 7 * dt);
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.hurtTimer > 0) p.hurtTimer -= dt;
    if (p.dodgeCooldown > 0) p.dodgeCooldown -= dt;
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }
    p.afterimages = p.afterimages
      .map((a) => ({ ...a, life: a.life - dt * 4 }))
      .filter((a) => a.life > 0);

    // 4. Heal with apple
    if (input.healPressed && this.applesRemaining > 0 && p.hp < p.maxHp) {
      this.applesRemaining -= 1;
      const heal = Math.round(p.maxHp * 0.44);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      audio.playHeal();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#4ade80', 12);
      this.spawnText(p.x + p.w / 2, p.y - 8, `+${heal} PV`, '#4ade80');
    }

    // 5. NPC proximity check
    this.nearbyNpcId = null;
    for (const npc of this.level.npcs) {
      const dist = Math.hypot(npc.x - (p.x + p.w / 2), npc.y - (p.y + p.h));
      if (dist < 52) {
        this.nearbyNpcId = npc.id;
        if (input.interactPressed) {
          this.pendingInteractDialogueId = npc.dialogueId;
        }
      }
    }

    // 6. Ground Dodge & AIR DASH!
    if (input.dodgePressed && p.dodgeCooldown <= 0 && p.dodgeTimer <= 0) {
      const canAirDash = !p.grounded && p.airDashLeft > 0;
      if (p.grounded || canAirDash) {
        if (canAirDash) {
          p.airDashLeft -= 1;
          this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#7dd3fc', 12, 110);
          this.triggerHitLabel('DASH AÉRIEN');
        }
        p.dodgeTimer = 0.22;
        p.dodgeCooldown = 0.48;
        p.invulnTimer = Math.max(p.invulnTimer, 0.28);
        p.vx = p.facing * DODGE_SPEED;
        p.vy = 0; // crisp hangtime during air dash!
        audio.playDodge();
      }
    }

    // 7. Horizontal movement & facing
    if (p.dodgeTimer > 0) {
      p.dodgeTimer -= dt;
      p.afterimages.push({ x: p.x, y: p.y, facing: p.facing, life: 1 });
    } else if (p.hurtTimer <= 0) {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) p.facing = dir as 1 | -1;
      const targetVx = dir * MOVE_SPEED;
      const accel = p.grounded ? 18 : 12;
      p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
      if (Math.abs(p.vx) < 3 && dir === 0) p.vx = 0;
    }

    // 8. Jump buffer + Coyote time + Double Jump + Wall Jump
    if (input.jumpPressed) p.jumpBufferTimer = 0.12;
    else if (p.jumpBufferTimer > 0) p.jumpBufferTimer -= dt;

    if (p.grounded) {
      p.coyoteTimer = 0.11;
      p.jumpsLeft = 2;
      p.airDashLeft = 1;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer -= dt;
    }

    if (p.jumpBufferTimer > 0 && p.dodgeTimer <= 0) {
      if (p.coyoteTimer > 0) {
        p.vy = JUMP_VEL * (this.level.gravityScale ? 0.92 : 1);
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = 1;
        audio.playJump(false);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#f5eedc', 6, 75);
      } else if (p.onWall !== 0) {
        p.vy = JUMP_VEL * 0.95;
        p.vx = -p.onWall * MOVE_SPEED * 1.15;
        p.facing = (-p.onWall) as 1 | -1;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = 1;
        p.airDashLeft = 1;
        audio.playJump(false);
      } else if (p.jumpsLeft > 0) {
        p.vy = DOUBLE_JUMP_VEL * (this.level.gravityScale ? 0.9 : 1);
        p.jumpBufferTimer = 0;
        p.jumpsLeft -= 1;
        audio.playJump(true);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#7dd3fc', 10, 105);
      }
    }

    if (!input.jumpHeld && p.vy < -150) {
      p.vy += gravity * 1.3 * dt;
    }

    // 9. Attacks
    if (p.attackCooldown <= 0 && p.dodgeTimer <= 0 && p.hurtTimer <= 0) {
      if (input.specialPressed && p.aether >= 30) {
        p.aether -= 30;
        p.attackKind = 'special';
        p.attackDuration = 0.28;
        p.attackTimer = 0.28;
        p.attackCooldown = 0.36;
        p.attackHitIds.clear();
        audio.playSpecial();
        this.addShake(4, 0.14);
        this.fireProjectile(
          true,
          p.x + p.w / 2 + p.facing * 20,
          p.y + p.h / 2,
          p.facing * 320,
          0,
          20,
          Math.round(this.stats.attack * 1.65),
          'aether_wave',
          1.35,
        );
      } else if (input.heavyPressed) {
        p.attackKind = 'heavy';
        p.attackDuration = 0.32;
        p.attackTimer = 0.32;
        p.attackCooldown = 0.4;
        p.attackHitIds.clear();
        p.vx += p.facing * 60;
        audio.playSlash(true);
      } else if (input.attackPressed) {
        p.attackKind = p.grounded ? 'light' : 'aerial';
        p.attackDuration = 0.19;
        p.attackTimer = 0.19;
        p.attackCooldown = 0.2;
        p.comboStep = (p.comboStep % 3) + 1;
        p.comboResetTimer = 0.85;
        p.attackHitIds.clear();
        if (!p.grounded) p.vy = Math.min(p.vy, -45);
        audio.playSlash(p.comboStep === 3);
      }
    }

    if (p.attackTimer > 0) {
      p.attackTimer -= dt;
      this.resolvePlayerMeleeHits();
    }

    // 10. Wind Updraft Zones (World 3 & World 7!)
    this.inWindZone = false;
    if (this.level.windZones) {
      for (const wz of this.level.windZones) {
        if (overlaps(p.x, p.y, p.w, p.h, wz.x, wz.y, wz.w, wz.h)) {
          this.inWindZone = true;
          p.vy += wz.forceY * dt;
          p.vy = Math.max(-290, p.vy);
          p.airDashLeft = 1;
          p.jumpsLeft = Math.max(p.jumpsLeft, 1);
        }
      }
    }

    // 11. Physics & Collisions
    if (p.dodgeTimer <= 0) {
      p.vy = Math.min(MAX_FALL * (this.level.gravityScale ? 0.85 : 1), p.vy + gravity * dt);
    }
    p.onWall = 0;

    p.x += p.vx * dt;
    p.x = Math.max(0, Math.min(this.level.width - p.w, p.x));
    for (const plat of this.platforms) {
      if (plat.broken || plat.def.kind === 'bridge' || plat.def.kind === 'destructible' || plat.def.kind === 'sky') continue;
      if (overlaps(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.def.w, plat.def.h)) {
        if (p.vx > 0 && p.x + p.w - p.vx * dt <= plat.x + 8) {
          p.x = plat.x - p.w;
          p.onWall = 1;
          p.vx = 0;
        } else if (p.vx < 0 && p.x - p.vx * dt >= plat.x + plat.def.w - 8) {
          p.x = plat.x + plat.def.w;
          p.onWall = -1;
          p.vx = 0;
        }
      }
    }

    if (p.onWall !== 0 && p.vy > 110 && !p.grounded) p.vy = 110;

    const wasGrounded = p.grounded;
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.grounded = false;

    for (const plat of this.platforms) {
      if (plat.broken) continue;
      const isOneWay =
        plat.def.kind === 'bridge' ||
        plat.def.kind === 'moving' ||
        plat.def.kind === 'destructible' ||
        plat.def.kind === 'sky';

      if (overlaps(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.def.w, plat.def.h)) {
        if (p.vy >= 0 && prevBottom <= plat.y + 12) {
          p.y = plat.y - p.h;
          if (!wasGrounded && p.vy > 200) {
            audio.playLand();
            this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#d6d3d1', 5, 60);
          }
          p.vy = 0;
          p.grounded = true;
          p.x += plat.dx;
          p.y += plat.dy;
        } else if (!isOneWay && p.vy < 0 && p.y - p.vy * dt >= plat.y + plat.def.h - 10) {
          p.y = plat.y + plat.def.h;
          p.vy = 0;
        }
      }
    }

    if (p.dodgeTimer > 0) p.state = 'dodge';
    else if (p.hurtTimer > 0) p.state = 'hurt';
    else if (p.attackTimer > 0) p.state = 'attack';
    else if (!p.grounded) p.state = p.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(p.vx) > 12) p.state = 'run';
    else p.state = 'idle';

    if (p.y > this.level.height + 65) {
      this.hurtPlayer(26, 0);
      if (!this.playerDead) {
        p.x = this.spawnX;
        p.y = this.spawnY;
        p.vx = 0;
        p.vy = 0;
      }
    }

    // 12. Hazards
    for (const haz of this.level.hazards) {
      if (overlaps(p.x + 2, p.y + 2, p.w - 4, p.h - 2, haz.x, haz.y + 2, haz.w, haz.h)) {
        if (haz.kind === 'lava') {
          this.hurtPlayer(30, -p.facing);
          if (!this.playerDead) p.vy = -340;
        } else {
          this.hurtPlayer(16, -p.facing);
        }
      }
    }

    // 13. Checkpoints
    for (const cp of this.level.checkpoints) {
      if (!this.checkpointReached && Math.abs(p.x - cp.x) < 30 && Math.abs(p.y + p.h - cp.y) < 44) {
        this.checkpointReached = true;
        this.spawnX = cp.x;
        this.spawnY = cp.y - p.h - 4;
        this.spawnBurst(cp.x + 6, cp.y - 24, '#7dd3fc', 16);
        this.spawnText(cp.x + 6, cp.y - 42, 'RELAIS ACTIVÉ', '#7dd3fc');
        audio.playChest();
      }
    }

    // 14. Collectibles
    for (const col of this.collectibles) {
      if (col.collected) continue;
      if (overlaps(p.x - 4, p.y - 4, p.w + 8, p.h + 8, col.def.x - 10, col.def.y - 12, 20, 22)) {
        col.collected = true;
        if (col.def.secret) {
          this.secretsFound += 1;
          this.triggerHitLabel('SECRET DÉCOUVERT');
        }
        if (col.def.kind === 'coin') {
          this.runCoins += 5;
          audio.playCoin();
          this.spawnBurst(col.def.x, col.def.y, '#f4c84d', 6, 80);
        } else if (col.def.kind === 'apple') {
          this.applesRemaining += 1;
          this.runApplesCollected += 1;
          audio.playHeal();
          this.spawnText(col.def.x, col.def.y - 10, '+1 POMME', '#4ade80');
        } else if (col.def.kind === 'aether_orb') {
          p.aether = Math.min(p.maxAether, p.aether + 42);
          audio.playCoin();
          this.spawnBurst(col.def.x, col.def.y, '#7dd3fc', 10);
          this.spawnText(col.def.x, col.def.y - 10, '+42 ÉTHER', '#7dd3fc');
        } else if (col.def.kind === 'relic') {
          this.relicsFound += 1;
          this.runCoins += 60;
          this.runXp += 65;
          audio.playChest();
          this.spawnBurst(col.def.x, col.def.y, '#e879f9', 18);
          this.spawnText(col.def.x, col.def.y - 14, 'RELIQUE !', '#f0abfc', true);
        } else if (col.def.kind === 'chest') {
          this.chestsOpened += 1;
          this.runCoins += 35;
          this.applesRemaining += 1;
          this.runXp += 35;
          audio.playChest();
          this.spawnBurst(col.def.x, col.def.y - 6, '#f4c84d', 16);
          this.spawnText(col.def.x, col.def.y - 18, '+35 OR · +1 POMME', '#fde047', true);
        }
      }
    }

    for (const br of this.breakables) {
      if (br.hurtTimer > 0) br.hurtTimer -= dt;
    }

    this.updateEnemies(dt);
    if (this.boss && !this.boss.defeated) this.updateBoss(dt, this.boss);
    this.updateProjectiles(dt);

    // 15. Exit Portal
    const portalLocked = Boolean(this.boss && !this.boss.defeated);
    if (
      !portalLocked &&
      overlaps(p.x, p.y, p.w, p.h, this.level.exitX - 18, this.level.exitY - 54, 36, 54)
    ) {
      this.stageCleared = true;
      p.state = 'victory';
      audio.playVictory();
      this.spawnBurst(this.level.exitX, this.level.exitY - 24, '#c4b5fd', 24);
    }

    this.updateParticles(dt);
    this.updateFloatingText(dt);
    this.updateCamera(dt);
  }

  private resolvePlayerMeleeHits() {
    const p = this.player;
    const reach = p.attackKind === 'heavy' ? 48 : p.attackKind === 'special' ? 50 : 40;
    const hx = p.facing === 1 ? p.x + p.w - 4 : p.x - reach + 4;
    const hy = p.y - 6;
    const hw = reach;
    const hh = p.h + 12;

    const isHeavy = p.attackKind === 'heavy';
    const isCrit = Math.random() < (isHeavy ? 0.34 : p.comboStep === 3 ? 0.25 : 0.14);
    let baseDmg = this.stats.attack * (isHeavy ? 1.55 : p.comboStep === 3 ? 1.32 : 1.0);
    if (isCrit) baseDmg *= 1.55;
    const dmg = Math.round(baseDmg);

    // Interactive Rune Switches!
    for (const sw of this.switches) {
      if (sw.activated || p.attackHitIds.has(sw.def.id)) continue;
      if (overlaps(hx, hy, hw, hh, sw.def.x - 14, sw.def.y - 28, 28, 28)) {
        p.attackHitIds.add(sw.def.id);
        sw.activated = true;
        this.runCoins += sw.def.rewardCoins;
        this.secretsFound += 1;
        audio.playChest();
        this.spawnBurst(sw.def.x, sw.def.y - 16, '#5eead4', 18);
        this.spawnText(sw.def.x, sw.def.y - 34, sw.def.label, '#5eead4', true);
        if (sw.def.spawnDrop) {
          this.collectibles.push({
            def: {
              id: `swdrop_${sw.def.id}`,
              x: sw.def.x + 28,
              y: sw.def.y - 18,
              kind: sw.def.spawnDrop,
              secret: true,
            },
            collected: false,
            bobOffset: 0,
          });
        }
      }
    }

    for (const e of this.enemies) {
      if (e.dead || p.attackHitIds.has(e.id)) continue;
      if (overlaps(hx, hy, hw, hh, e.x, e.y, e.w, e.h)) {
        p.attackHitIds.add(e.id);
        this.damageEnemy(e, dmg, isCrit, p.facing);
      }
    }

    const b = this.boss;
    if (b && !b.defeated && !b.introActive && !p.attackHitIds.has('boss')) {
      if (overlaps(hx, hy, hw, hh, b.x, b.y, b.w, b.h)) {
        p.attackHitIds.add('boss');
        this.damageBoss(b, dmg, isCrit);
      }
    }

    for (const br of this.breakables) {
      if (br.broken || p.attackHitIds.has(br.def.id)) continue;
      if (overlaps(hx, hy, hw, hh, br.def.x, br.def.y, br.def.w, br.def.h)) {
        p.attackHitIds.add(br.def.id);
        br.hp -= dmg;
        br.hurtTimer = 0.12;
        audio.playBreak();
        this.spawnBurst(br.def.x + br.def.w / 2, br.def.y + br.def.h / 2, '#f4c84d', 6);
        if (br.hp <= 0) {
          br.broken = true;
          this.collectibles.push({
            def: {
              id: `drop_${br.def.id}`,
              x: br.def.x + br.def.w / 2,
              y: br.def.y + br.def.h / 2 - 4,
              kind: br.def.drop,
            },
            collected: false,
            bobOffset: Math.random() * 5,
          });
        }
      }
    }

    if (isHeavy) {
      for (const plat of this.platforms) {
        if (plat.broken || plat.def.kind !== 'destructible' || p.attackHitIds.has(plat.def.id)) continue;
        if (overlaps(hx, hy, hw, hh, plat.x, plat.y, plat.def.w, plat.def.h)) {
          p.attackHitIds.add(plat.def.id);
          plat.hp -= 35;
          audio.playBreak();
          this.spawnBurst(plat.x + plat.def.w / 2, plat.y + 12, '#fb923c', 10);
          if (plat.hp <= 0) {
            plat.broken = true;
            this.addShake(6, 0.25);
          }
        }
      }
    }
  }

  private damageEnemy(e: EnemyState, dmg: number, isCrit: boolean, dir: number) {
    e.hp -= dmg;
    e.hurtTimer = 0.16;
    e.vx = dir * 110;
    this.incrementCombo();
    this.hitstopTimer = isCrit ? 0.055 : 0.032;
    this.addShake(isCrit ? 4 : 2.2, 0.11);
    audio.playHit(isCrit);
    this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, isCrit ? '#f4c84d' : '#fb923c', isCrit ? 12 : 7);
    this.spawnText(e.x + e.w / 2, e.y - 6, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? '#fde047' : '#ffffff', isCrit);
    if (isCrit) this.triggerHitLabel('CRITIQUE !');

    if (e.hp <= 0) {
      e.dead = true;
      this.enemiesKilled += 1;
      const bonus = Math.min(12, Math.floor(this.comboHits / 2));
      this.runXp += e.xpReward;
      this.runCoins += e.coinReward + bonus;
      this.player.aether = Math.min(this.player.maxAether, this.player.aether + 10);
      this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#fb923c', 14);
      this.spawnText(e.x + e.w / 2, e.y - 16, `+${e.coinReward + bonus}g`, '#f4c84d');
    }
  }

  private damageBoss(b: BossState, dmg: number, isCrit: boolean) {
    b.hp = Math.max(0, b.hp - dmg);
    b.hurtTimer = 0.14;
    this.incrementCombo();
    this.hitstopTimer = isCrit ? 0.06 : 0.035;
    this.addShake(isCrit ? 5 : 2.8, 0.13);
    audio.playHit(isCrit);
    this.spawnBurst(b.x + b.w / 2, b.y + b.h * 0.45, isCrit ? '#fef08a' : '#fb923c', 10);
    this.spawnText(
      b.x + b.w / 2 + (Math.random() * 24 - 12),
      b.y + 12,
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? '#fde047' : '#fed7aa',
      isCrit,
    );

    const pct = b.hp / b.maxHp;
    const prevPhase = b.phase;
    if (pct <= 0.34) b.phase = 3;
    else if (pct <= 0.67) b.phase = 2;
    if (b.phase !== prevPhase && b.hp > 0) {
      audio.playBossRoar();
      this.addShake(8, 0.4);
      b.action = 'roar';
      b.actionTimer = 0.8;
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#f4c84d', 26, 185);
      this.triggerHitLabel(`PHASE ${b.phase}`);
    }

    if (b.hp <= 0) {
      b.defeated = true;
      this.runXp += b.kind === 'aldric' ? 320 : b.kind === 'ignar' ? 240 : 160;
      this.runCoins += b.kind === 'aldric' ? 250 : b.kind === 'ignar' ? 160 : 100;
      audio.playExplosion();
      this.addShake(11, 0.55);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#fde047', 42, 220);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#e11d48', 32, 175);
      this.pendingBossVictoryDialogue = true;
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const t = ENEMY_STATS[e.kind];
      e.animTimer += dt;
      if (e.hurtTimer > 0) e.hurtTimer -= dt;
      if (e.telegraphTimer > 0) e.telegraphTimer -= dt;

      const dx = p.x + p.w / 2 - (e.x + e.w / 2);
      const dy = p.y + p.h / 2 - (e.y + e.h / 2);
      const dist = Math.hypot(dx, dy);

      if (t.flying) {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(this.time * 3.4 + e.animTimer) * 14;
        if (e.x < e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(t.speed * 0.85);
        } else if (e.x > e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -Math.abs(t.speed * 0.85);
        }
        e.facing = dx >= 0 ? 1 : -1;
      } else {
        const desiredVx = e.facing * t.speed * 0.85;
        if (e.hurtTimer <= 0) e.vx += (desiredVx - e.vx) * Math.min(1, 6 * dt);
        e.x += e.vx * dt;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.facing = -1;
        }
      }

      if (t.ranged && dist < 320) {
        e.facing = dx >= 0 ? 1 : -1;
        e.attackTimer -= dt;
        if (e.attackTimer < 0.4 && e.attackTimer > 0) e.telegraphTimer = 0.4;
        if (e.attackTimer <= 0) {
          e.attackTimer = 2.35;
          const len = Math.max(1, dist);
          this.fireProjectile(
            false,
            e.x + e.w / 2,
            e.y + e.h / 2 - 4,
            (dx / len) * 165,
            (dy / len) * 125,
            7,
            e.damage,
            'fire_orb',
            2.6,
          );
        }
      }

      if (overlaps(p.x + 2, p.y + 2, p.w - 4, p.h - 4, e.x + 2, e.y + 2, e.w - 4, e.h - 4)) {
        this.hurtPlayer(e.damage, dx >= 0 ? 1 : -1);
      }
    }
  }

  private updateBoss(dt: number, b: BossState) {
    const p = this.player;
    b.animTimer += dt;
    if (b.hurtTimer > 0) b.hurtTimer -= dt;

    const dx = p.x + p.w / 2 - (b.x + b.w / 2);
    b.facing = dx >= 0 ? 1 : -1;

    if (b.kind === 'ignar') {
      b.facing = -1;
      b.y = b.homeY + Math.sin(this.time * 2.2) * 5;
      if (b.action === 'roar') {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = 0.85; }
      } else if (b.action === 'idle') {
        b.cooldown -= dt;
        if (b.cooldown <= 0) { b.action = 'telegraph'; b.actionTimer = b.phase === 3 ? 0.55 : 0.72; }
      } else if (b.action === 'telegraph') {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) {
          const r = Math.random();
          if (b.phase >= 2 && r < 0.36) {
            b.action = 'meteor'; b.actionTimer = 0.75;
            const count = b.phase === 3 ? 4 : 3;
            for (let i = 0; i < count; i++) {
              this.fireProjectile(false, 140 + Math.random() * 540, -20 - i * 40, -18, 215, 11, 20, 'meteor', 2.8);
            }
            audio.playBossRoar();
          } else if (r < 0.7) {
            b.action = 'fire_breath'; b.actionTimer = 0.85;
            const shots = b.phase === 3 ? 4 : b.phase === 2 ? 3 : 2;
            for (let i = 0; i < shots; i++) {
              this.fireProjectile(false, b.x + 18, b.y + 52 + i * 16, -225 - i * 18, (i - shots / 2) * 28, 10, 18, 'flame_breath', 3.2);
            }
            audio.playSpecial();
          } else {
            b.action = 'orb_volley'; b.actionTimer = 0.75;
            const aimX = p.x - (b.x + 24); const aimY = p.y - (b.y + 62);
            const len = Math.max(1, Math.hypot(aimX, aimY));
            this.fireProjectile(false, b.x + 20, b.y + 62, (aimX / len) * 205, (aimY / len) * 205, 9, 19, 'fire_orb', 3.5);
            this.fireProjectile(false, b.x + 12, b.y + b.h - 24, -195, 0, 14, 18, 'shockwave', 2.6);
            audio.playExplosion();
          }
        }
      } else {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = b.phase === 3 ? 0.9 : b.phase === 2 ? 1.2 : 1.5; }
      }
    } else if (b.kind === 'aurelion' || b.kind === 'whisper_queen') {
      // Hovering ranged guardians firing wind blades or hypnotic spore rings
      b.y = b.homeY + Math.sin(this.time * 2.8) * 18;
      if (b.action === 'roar') {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = 0.75; }
      } else if (b.action === 'idle') {
        b.cooldown -= dt;
        const targetX = b.kind === 'aurelion' ? 540 + Math.cos(this.time * 1.1) * 260 : 540 + Math.sin(this.time * 0.9) * 280;
        b.x += (targetX - b.x) * Math.min(1, 2.2 * dt);
        if (b.cooldown <= 0) { b.action = 'telegraph'; b.actionTimer = 0.65; }
      } else if (b.action === 'telegraph') {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) {
          b.action = 'orb_volley';
          b.actionTimer = 0.7;
          const count = b.phase === 3 ? 5 : b.phase === 2 ? 4 : 3;
          const baseA = Math.atan2(p.y - b.y, p.x - b.x);
          for (let i = 0; i < count; i++) {
            const a = baseA + (i - (count - 1) / 2) * 0.24;
            this.fireProjectile(
              false,
              b.x + b.w / 2,
              b.y + b.h * 0.45,
              Math.cos(a) * (b.phase === 3 ? 215 : 185),
              Math.sin(a) * (b.phase === 3 ? 215 : 185),
              9,
              17,
              b.kind === 'aurelion' ? 'wind_blade' : 'spore_orb',
              3.4,
            );
          }
          audio.playSpecial();
        }
      } else {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = b.phase === 3 ? 0.9 : 1.25; }
      }
    } else {
      // Ground melee/slam titans: Root Guardian, Faceless Knight, First Guardian, King Aldric!
      const speed = b.kind === 'faceless_knight' ? 92 : b.kind === 'aldric' ? 86 : 64;
      if (b.action === 'roar') {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = 0.7; }
      } else if (b.action === 'idle') {
        b.cooldown -= dt;
        b.x = Math.max(60, Math.min(960, b.x + Math.sign(dx) * (speed * (b.phase >= 2 ? 1.25 : 1)) * dt));
        if (b.cooldown <= 0) { b.action = 'telegraph'; b.actionTimer = b.phase === 3 ? 0.5 : 0.68; }
      } else if (b.action === 'telegraph') {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) {
          const r = Math.random();
          if (r < 0.48) {
            b.action = 'slam'; b.actionTimer = 0.75;
            b.vx = b.facing * 125; b.vy = -290;
          } else if (r < 0.8) {
            b.action = 'charge'; b.actionTimer = 0.52;
            b.vx = b.facing * (b.kind === 'faceless_knight' ? 300 : 255);
          } else {
            b.action = 'orb_volley'; b.actionTimer = 0.6;
            const aimX = p.x - (b.x + b.w / 2); const aimY = p.y - (b.y + 30);
            const len = Math.max(1, Math.hypot(aimX, aimY));
            this.fireProjectile(false, b.x + b.w / 2, b.y + 32, (aimX / len) * 215, (aimY / len) * 195, 10, 19, b.kind === 'root_guardian' ? 'spore_orb' : 'fire_orb', 3.0);
            audio.playSpecial();
          }
        }
      } else if (b.action === 'slam') {
        b.actionTimer -= dt;
        b.vy += BASE_GRAVITY * dt;
        b.x = Math.max(40, Math.min(970, b.x + b.vx * dt));
        b.y += b.vy * dt;
        if (b.y >= b.homeY) {
          b.y = b.homeY; b.vy = 0;
          audio.playExplosion();
          this.addShake(7, 0.25);
          this.spawnBurst(b.x + b.w / 2, b.y + b.h, '#f4c84d', 18);
          this.fireProjectile(false, b.x + b.w / 2, b.y + b.h - 8, -210, 0, 14, 18, 'shockwave', 1.9);
          this.fireProjectile(false, b.x + b.w / 2, b.y + b.h - 8, 210, 0, 14, 18, 'shockwave', 1.9);
          b.action = 'idle'; b.cooldown = b.phase === 3 ? 0.85 : 1.25;
        }
      } else if (b.action === 'charge') {
        b.actionTimer -= dt;
        b.x = Math.max(40, Math.min(970, b.x + b.vx * dt));
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = 0.95; }
      } else {
        b.actionTimer -= dt;
        if (b.actionTimer <= 0) { b.action = 'idle'; b.cooldown = 1.0; }
      }
    }

    if (overlaps(p.x + 4, p.y + 4, p.w - 8, p.h - 8, b.x + 14, b.y + 18, b.w - 28, b.h - 22)) {
      this.hurtPlayer(b.kind === 'aldric' || b.kind === 'ignar' ? 22 : 18, -1);
    }
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (const pr of this.projectiles) {
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.fromPlayer) {
        for (const e of this.enemies) {
          if (e.dead || pr.hitIds.has(e.id)) continue;
          if (overlaps(pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, e.x, e.y, e.w, e.h)) {
            pr.hitIds.add(e.id);
            this.damageEnemy(e, pr.damage, true, pr.vx >= 0 ? 1 : -1);
          }
        }
        const b = this.boss;
        if (b && !b.defeated && !b.introActive && !pr.hitIds.has('boss')) {
          if (overlaps(pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, b.x, b.y, b.w, b.h)) {
            pr.hitIds.add('boss');
            this.damageBoss(b, pr.damage, true);
          }
        }
      } else {
        if (pr.kind === 'meteor') {
          for (const plat of this.platforms) {
            if (plat.broken || plat.def.kind !== 'destructible') continue;
            if (overlaps(pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, plat.x, plat.y, plat.def.w, plat.def.h)) {
              plat.hp -= 35; pr.life = 0; audio.playExplosion(); this.spawnBurst(pr.x, pr.y, '#fb923c', 12);
              if (plat.hp <= 0) plat.broken = true;
            }
          }
        }
        if (overlaps(pr.x - pr.radius + 2, pr.y - pr.radius + 2, pr.radius * 2 - 4, pr.radius * 2 - 4, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) {
          pr.life = 0;
          this.hurtPlayer(pr.damage, pr.vx >= 0 ? 1 : -1);
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  private updateFloatingText(dt: number) {
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private updateCamera(dt: number) {
    let targetX = this.player.x + this.player.w / 2 - this.vw * 0.42;
    let targetY = this.player.y + this.player.h / 2 - this.vh * 0.58;

    if (this.boss && !this.boss.defeated && this.level.width <= 1150) {
      const midX = (this.player.x + this.boss.x + this.boss.w * 0.45) * 0.5;
      // Keep both Kael and boss readable even on narrower portrait mobile screens
      const bias = this.vw < 540 ? 0.62 : 0.48;
      targetX = this.player.x * (1 - bias) + midX * bias - this.vw * 0.46;
      targetY = this.level.height - this.vh;
    }

    if (this.vw >= this.level.width) {
      targetX = (this.level.width - this.vw) * 0.5;
    } else {
      targetX = Math.max(0, Math.min(this.level.width - this.vw, targetX));
    }

    if (this.vh >= this.level.height) {
      // Keep floor/lava flush with the bottom edge; fill upper area with sky & moon
      targetY = this.level.height - this.vh;
    } else {
      targetY = Math.max(0, Math.min(this.level.height - this.vh, targetY));
    }

    this.cameraX += (targetX - this.cameraX) * Math.min(1, 7.5 * dt);
    this.cameraY += (targetY - this.cameraY) * Math.min(1, 6.5 * dt);
  }

  getRenderState(): RenderContextState {
    const sx = this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
    const sy = this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
    return {
      level: this.level,
      player: this.player,
      platforms: this.platforms,
      breakables: this.breakables,
      collectibles: this.collectibles,
      switches: this.switches,
      enemies: this.enemies,
      boss: this.boss,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      checkpointReached: this.checkpointReached,
      nearbyNpcId: this.nearbyNpcId,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX: sx,
      shakeY: sy,
      time: this.time,
      bladeColor: this.stats.bladeColor,
      cloakColor: this.stats.cloakColor,
    };
  }

  getSnapshot(): GameSnapshot {
    const chestsTotal = this.level.collectibles.filter((c) => c.kind === 'chest').length;
    const nearbyNpc = this.level.npcs.find((n) => n.id === this.nearbyNpcId) ?? null;
    return {
      levelId: this.level.id,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      aether: Math.floor(this.player.aether),
      maxAether: this.player.maxAether,
      coins: this.runCoins,
      runCoins: this.runCoins,
      apples: this.applesRemaining,
      chestsOpened: this.chestsOpened,
      chestsTotal,
      enemiesKilled: this.enemiesKilled,
      enemiesTotal: this.enemies.length,
      elapsedSec: this.elapsedSec,
      comboStep: this.player.comboStep,
      comboHits: this.comboHits,
      boss: this.boss
        ? {
            name: this.boss.name,
            title: this.boss.title,
            hp: Math.ceil(this.boss.hp),
            maxHp: this.boss.maxHp,
            phase: this.boss.phase,
            introActive: this.boss.introActive,
          }
        : null,
      nearbyNpc,
      checkpointReached: this.checkpointReached,
      stageCleared: this.stageCleared,
      playerDead: this.playerDead,
      hitLabel: this.hitLabel,
      inWindZone: this.inWindZone,
      lowGravity: (this.level.gravityScale ?? 1) < 0.9,
    };
  }
}
