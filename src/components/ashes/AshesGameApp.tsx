import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../../ashes/audio';
import {
  ACHIEVEMENTS,
  computePlayerStats,
  DIALOGUES,
  ENDINGS,
  EQUIPMENT,
  evaluateAchievements,
  getWeaponUpgradeCost,
  LEVELS,
  QUESTS,
  WORLD_ORDER,
} from '../../ashes/data';
import { AshesGameEngine } from '../../ashes/engine';
import { renderAshesFrame } from '../../ashes/renderer';
import { addXpToSave, loadSave, persistSave, xpNeededForLevel } from '../../ashes/save';
import type {
  DialogueChoice,
  DialogueDef,
  EndingId,
  EquipmentItem,
  GameScreen,
  GameSnapshot,
  InputState,
  LevelDef,
  SaveData,
} from '../../ashes/types';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function computeVirtualViewport(cssW: number, cssH: number, isPortraitStage: boolean): { vw: number; vh: number } {
  const safeW = Math.max(240, cssW);
  const safeH = Math.max(200, cssH);
  const aspect = safeW / safeH;

  if (isPortraitStage) {
    // Crisp, readable side-scrolling field width on vertical phones — zero clipping!
    const vw = safeW < 420 ? 430 : 480;
    return { vw, vh: Math.round(vw / aspect) };
  }

  if (aspect < 1.0) {
    // Portrait menu background preview
    const vw = 440;
    return { vw, vh: Math.round(vw / aspect) };
  }

  // Panoramic view on landscape phone, tablet & desktop
  const vh = safeH <= 460 ? 340 : 360;
  const vw = Math.max(460, Math.round(vh * aspect));
  return { vw, vh: Math.round(vw / aspect) };
}

export function AshesGameApp() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<AshesGameEngine | null>(null);
  const screenRef = useRef<GameScreen>('title');
  const saveRef = useRef<SaveData>(loadSave());
  const viewportRef = useRef<{ vw: number; vh: number; cssW: number; cssH: number; dpr: number }>({
    vw: 640,
    vh: 360,
    cssW: 640,
    cssH: 360,
    dpr: 2,
  });

  const [save, setSave] = useState<SaveData>(() => saveRef.current);
  const [screen, setScreen] = useState<GameScreen>('title');
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth * 1.02 : false,
  );
  const [activeLevel, setActiveLevel] = useState<LevelDef>(LEVELS[0]);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<DialogueDef | null>(null);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [choiceReply, setChoiceReply] = useState<string | null>(null);
  const [activeEnding, setActiveEnding] = useState<EndingId | null>(null);
  const [characterTab, setCharacterTab] = useState<'gear' | 'cosmetics' | 'quests' | 'achievements'>('gear');
  const [victoryMeta, setVictoryMeta] = useState<{
    stars: 1 | 2 | 3;
    coinsEarned: number;
    xpEarned: number;
    leveledUp: boolean;
    nextLevelId: string | null;
    timeSec: number;
    chestsOpened: number;
    chestsTotal: number;
    secretsFound: number;
    maxCombo: number;
    fragmentWon: boolean;
  } | null>(null);
  const [showTouchPad, setShowTouchPad] = useState(true);
  const [musicUnlocked, setMusicUnlocked] = useState(false);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpPressed: false,
    jumpHeld: false,
    attackPressed: false,
    heavyPressed: false,
    dodgePressed: false,
    specialPressed: false,
    healPressed: false,
    interactPressed: false,
  });

  const inPlayView = screen === 'playing' || screen === 'paused' || screen === 'dialogue';
  const portraitPlayLayout = isPortrait && inPlayView;

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = evaluateAchievements(updater(prev));
      saveRef.current = next;
      persistSave(next);
      engineRef.current?.refreshGear(next);
      return next;
    });
  }, []);

  useEffect(() => {
    screenRef.current = screen;
    // Keep continuous scene music softly ducked on pause/dialogue instead of cutting it off!
    audio.setDucked(screen === 'paused' || screen === 'dialogue');
  }, [screen]);

  useEffect(() => {
    audio.configure(save.audioEnabled, save.musicVolume, save.sfxVolume);
  }, [save.audioEnabled, save.musicVolume, save.sfxVolume]);

  // Global mobile audio unlock + continuous resume on tab return
  useEffect(() => {
    const unlockNow = () => {
      audio.unlock();
      setMusicUnlocked(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        audio.resumeIfNeeded();
      }
    };
    window.addEventListener('pointerdown', unlockNow, { passive: true });
    window.addEventListener('touchstart', unlockNow, { passive: true });
    window.addEventListener('keydown', unlockNow, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlockNow);
      window.removeEventListener('touchstart', unlockNow);
      window.removeEventListener('keydown', unlockNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Track window orientation for portrait handheld deck vs full-bleed landscape
  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth * 1.02);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  // Keep canvas resolution & engine viewport perfectly matched to the real stage box
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvasEl = canvasRef.current;
    if (!stageEl || !canvasEl) return;

    const applySize = () => {
      const rect = stageEl.getBoundingClientRect();
      const cssW = Math.max(200, Math.floor(rect.width));
      const cssH = Math.max(180, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { vw, vh } = computeVirtualViewport(cssW, cssH, portraitPlayLayout);

      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));
      if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
        canvasEl.width = targetW;
        canvasEl.height = targetH;
      }

      viewportRef.current = { vw, vh, cssW, cssH, dpr };
      engineRef.current?.setViewport(vw, vh);
    };

    applySize();
    const ro = new ResizeObserver(applySize);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [portraitPlayLayout]);

  const startStage = useCallback((lvl: LevelDef) => {
    audio.unlock();
    setMusicUnlocked(true);
    audio.playUiClick();
    const eng = new AshesGameEngine(lvl, saveRef.current);
    const { vw, vh } = viewportRef.current;
    eng.setViewport(vw, vh);
    // Start camera nicely framed on spawn with ground flush at bottom on tall viewports
    eng.cameraX = Math.max(0, Math.min(Math.max(0, lvl.width - vw), lvl.spawnX - vw * 0.35));
    eng.cameraY = vh >= lvl.height ? lvl.height - vh : Math.max(0, lvl.height - vh);
    engineRef.current = eng;
    setActiveLevel(lvl);
    setVictoryMeta(null);
    setActiveEnding(null);
    setSnapshot(eng.getSnapshot());
    setScreen('playing');
    audio.setDucked(false);
    audio.startMusic(lvl.world, Boolean(lvl.bossKind));
  }, []);

  const openDialogue = useCallback((dialogueId: string) => {
    const def = DIALOGUES[dialogueId];
    if (!def) return;
    setActiveDialogue(def);
    setDialogueIndex(0);
    setChoiceReply(null);
    setScreen('dialogue');
  }, []);

  const finishStage = useCallback(
    (eng: AshesGameEngine) => {
      const lvl = eng.level;
      const chestsTotal = lvl.collectibles.filter((c) => c.kind === 'chest').length;
      const stars: 1 | 2 | 3 =
        eng.chestsOpened >= chestsTotal && eng.player.hp >= eng.player.maxHp * 0.45
          ? 3
          : eng.chestsOpened >= Math.min(1, chestsTotal) || eng.enemiesKilled >= Math.ceil(eng.enemies.length * 0.6)
            ? 2
            : 1;

      const idx = LEVELS.findIndex((l) => l.id === lvl.id);
      const nextLevel = idx >= 0 && idx < LEVELS.length - 1 ? LEVELS[idx + 1] : null;
      const xpEarned = eng.runXp + (lvl.bossKind ? 120 : 65);
      const coinsEarned = eng.runCoins + 25;
      const fragmentWon = Boolean(lvl.fragmentReward && eng.boss?.defeated);

      let leveledUpFlag = false;
      updateSave((prev) => {
        const unlocked = new Set(prev.unlockedLevels);
        if (nextLevel) unlocked.add(nextLevel.id);

        const prevRec = prev.levelRecords[lvl.id];
        const bestTimeSec =
          prevRec?.bestTimeSec != null ? Math.min(prevRec.bestTimeSec, eng.elapsedSec) : eng.elapsedSec;

        const bosses = new Set(prev.bossesDefeated);
        if (lvl.bossKind && eng.boss?.defeated) {
          bosses.add(lvl.bossKind);
        }

        const withRewards: SaveData = {
          ...prev,
          coins: prev.coins + coinsEarned,
          apples: Math.max(prev.apples, eng.applesRemaining),
          relics: prev.relics + eng.relicsFound,
          unlockedLevels: Array.from(unlocked),
          enemiesDefeatedTotal: prev.enemiesDefeatedTotal + eng.enemiesKilled,
          chestsOpenedTotal: prev.chestsOpenedTotal + eng.chestsOpened,
          secretsFoundTotal: prev.secretsFoundTotal + eng.secretsFound,
          maxComboBest: Math.max(prev.maxComboBest, eng.maxComboRun),
          bossesDefeated: Array.from(bosses),
          weeklyBossDone: prev.weeklyBossDone || Boolean(lvl.bossKind && eng.boss?.defeated),
          dailyChallengeDone: prev.dailyChallengeDone || prev.enemiesDefeatedTotal + eng.enemiesKilled >= 12,
          levelRecords: {
            ...prev.levelRecords,
            [lvl.id]: {
              completed: true,
              stars: Math.max(prevRec?.stars ?? 0, stars) as 0 | 1 | 2 | 3,
              bestTimeSec,
              chestsOpened: Math.max(prevRec?.chestsOpened ?? 0, eng.chestsOpened),
            },
          },
        };
        const { next, leveledUp } = addXpToSave(withRewards, xpEarned);
        leveledUpFlag = leveledUp;
        if (leveledUp) audio.playLevelUp();
        return next;
      });

      setVictoryMeta({
        stars,
        coinsEarned,
        xpEarned,
        leveledUp: leveledUpFlag,
        nextLevelId: nextLevel?.id ?? null,
        timeSec: eng.elapsedSec,
        chestsOpened: eng.chestsOpened,
        chestsTotal,
        secretsFound: eng.secretsFound,
        maxCombo: eng.maxComboRun,
        fragmentWon,
      });
      setScreen('victory');
    },
    [updateSave],
  );

  // Main live rendering loop using real stage aspect & DPR — zero stretching or cropping!
  useEffect(() => {
    const titlePreviewEngine = new AshesGameEngine(LEVELS[0], saveRef.current);
    titlePreviewEngine.player.x = 128;
    titlePreviewEngine.player.y = 312;

    let rafId = 0;
    let lastTs = performance.now();
    let hudTick = 0;

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const currentScreen = screenRef.current;
      const { vw, vh } = viewportRef.current;

      if (ctx && canvas && canvas.width > 0 && canvas.height > 0) {
        const scaleX = canvas.width / Math.max(1, vw);
        const scaleY = canvas.height / Math.max(1, vh);

        if (
          currentScreen === 'title' ||
          currentScreen === 'world_map' ||
          currentScreen === 'character' ||
          currentScreen === 'codex' ||
          currentScreen === 'ending'
        ) {
          titlePreviewEngine.time += dt;
          titlePreviewEngine.setViewport(vw, vh);
          titlePreviewEngine.cameraX = 0;
          titlePreviewEngine.cameraY = LEVELS[0].height - vh;
          renderAshesFrame(ctx, titlePreviewEngine.getRenderState(), vw, vh, scaleX, scaleY);
        } else if (engineRef.current) {
          const eng = engineRef.current;
          eng.setViewport(vw, vh);
          if (currentScreen === 'playing') {
            const inp = inputRef.current;
            eng.step(dt, inp);
            inp.jumpPressed = false;
            inp.attackPressed = false;
            inp.heavyPressed = false;
            inp.dodgePressed = false;
            inp.specialPressed = false;
            inp.healPressed = false;
            inp.interactPressed = false;

            if (eng.pendingBossIntroDialogue && eng.level.bossIntroDialogueId) {
              openDialogue(eng.level.bossIntroDialogueId);
            } else if (eng.pendingBossVictoryDialogue && eng.level.bossVictoryDialogueId) {
              openDialogue(eng.level.bossVictoryDialogueId);
            } else if (eng.pendingInteractDialogueId) {
              openDialogue(eng.pendingInteractDialogueId);
            } else if (eng.stageCleared) {
              finishStage(eng);
            } else if (eng.playerDead) {
              setScreen('game_over');
            }
          }

          renderAshesFrame(ctx, eng.getRenderState(), vw, vh, scaleX, scaleY);

          hudTick += dt;
          if (hudTick >= 0.06) {
            hudTick = 0;
            setSnapshot(eng.getSnapshot());
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [finishStage, openDialogue]);

  // Keyboard bindings (QWERTY + AZERTY)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.repeat &&
        ['Space', 'KeyW', 'ArrowUp', 'KeyJ', 'KeyZ', 'KeyK', 'KeyX', 'KeyL', 'KeyC', 'ShiftLeft', 'KeyH', 'KeyE'].includes(
          e.code,
        )
      ) {
        return;
      }
      const inp = inputRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') inp.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inp.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ' || e.code === 'Space') {
        if (screenRef.current === 'playing') e.preventDefault();
        inp.up = true;
        inp.jumpPressed = true;
        inp.jumpHeld = true;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inp.down = true;
      if (e.code === 'KeyJ') inp.attackPressed = true;
      if (e.code === 'KeyK' || e.code === 'KeyX') inp.heavyPressed = true;
      if (e.code === 'KeyL' || e.code === 'KeyC') inp.specialPressed = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inp.dodgePressed = true;
      if (e.code === 'KeyH') inp.healPressed = true;
      if (e.code === 'KeyE') inp.interactPressed = true;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screenRef.current === 'playing') setScreen('paused');
        else if (screenRef.current === 'paused') setScreen('playing');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') inp.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inp.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ' || e.code === 'Space') {
        inp.up = false;
        inp.jumpHeld = false;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inp.down = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const highestUnlockedLevel = useMemo(() => {
    const unlocked = LEVELS.filter((l) => save.unlockedLevels.includes(l.id));
    return unlocked[unlocked.length - 1] ?? LEVELS[0];
  }, [save.unlockedLevels]);

  const stats = useMemo(() => computePlayerStats(save), [save]);
  const xpNeeded = xpNeededForLevel(save.level);

  const handleEquipOrBuy = (item: EquipmentItem) => {
    audio.playUiClick();
    if (item.premiumOnly && !save.premiumPassPreview) {
      updateSave((prev) => ({ ...prev, premiumPassPreview: true }));
      return;
    }
    const owned = save.ownedEquipment.includes(item.id) || (item.premiumOnly && save.premiumPassPreview);
    if (!owned) {
      if (save.coins < item.cost) return;
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - item.cost,
        ownedEquipment: [...prev.ownedEquipment, item.id],
        ...(item.slot === 'weapon'
          ? { equippedWeapon: item.id, weaponUpgradeLevels: { ...prev.weaponUpgradeLevels, [item.id]: 1 } }
          : {}),
        ...(item.slot === 'armor' ? { equippedArmor: item.id } : {}),
        ...(item.slot === 'accessory' ? { equippedAccessory: item.id } : {}),
        ...(item.slot === 'skin' ? { equippedSkin: item.id } : {}),
      }));
      audio.playChest();
      return;
    }
    updateSave((prev) => ({
      ...prev,
      ...(item.slot === 'weapon' ? { equippedWeapon: item.id } : {}),
      ...(item.slot === 'armor' ? { equippedArmor: item.id } : {}),
      ...(item.slot === 'accessory' ? { equippedAccessory: item.id } : {}),
      ...(item.slot === 'skin' ? { equippedSkin: item.id } : {}),
    }));
  };

  const handleUpgradeWeapon = (weaponId: string) => {
    const cur = save.weaponUpgradeLevels[weaponId] ?? 1;
    const cost = getWeaponUpgradeCost(cur);
    if (save.coins < cost || cur >= 8) return;
    audio.playLevelUp();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      weaponUpgradeLevels: { ...prev.weaponUpgradeLevels, [weaponId]: cur + 1 },
    }));
  };

  const handleDialogueAdvance = () => {
    if (!activeDialogue) return;
    audio.playUiClick();
    if (choiceReply) {
      setActiveDialogue(null);
      setChoiceReply(null);
      setScreen('playing');
      return;
    }
    if (dialogueIndex + 1 < activeDialogue.lines.length) {
      setDialogueIndex((i) => i + 1);
      return;
    }
    if (!activeDialogue.choices || activeDialogue.choices.length === 0) {
      setActiveDialogue(null);
      setScreen('playing');
    }
  };

  const handleDialogueChoice = (choice: DialogueChoice) => {
    if (!activeDialogue) return;
    audio.playUiClick();
    const eng = engineRef.current;
    const isEnding = Boolean(choice.endingId);

    updateSave((prev) => {
      const nextEndings = choice.endingId
        ? Array.from(new Set([...prev.unlockedEndings, choice.endingId]))
        : prev.unlockedEndings;
      const nextBosses =
        isEnding && eng?.level.bossKind && eng.boss?.defeated
          ? Array.from(new Set([...prev.bossesDefeated, eng.level.bossKind]))
          : prev.bossesDefeated;
      const prevRec = eng ? prev.levelRecords[eng.level.id] : undefined;

      return {
        ...prev,
        oathAffinity: prev.oathAffinity + choice.oathDelta,
        coins: prev.coins + (choice.bonusCoins ?? 0),
        completedDialogues: Array.from(new Set([...prev.completedDialogues, activeDialogue.id])),
        unlockedEndings: nextEndings,
        bossesDefeated: nextBosses,
        maxComboBest: Math.max(prev.maxComboBest, eng?.maxComboRun ?? 0),
        ...(isEnding && eng
          ? {
              levelRecords: {
                ...prev.levelRecords,
                [eng.level.id]: {
                  completed: true,
                  stars: Math.max(prevRec?.stars ?? 0, 3) as 0 | 1 | 2 | 3,
                  bestTimeSec:
                    prevRec?.bestTimeSec != null ? Math.min(prevRec.bestTimeSec, eng.elapsedSec) : eng.elapsedSec,
                  chestsOpened: Math.max(prevRec?.chestsOpened ?? 0, eng.chestsOpened),
                },
              },
            }
          : {}),
      };
    });

    if (choice.endingId) {
      audio.playLevelUp();
      setActiveDialogue(null);
      setChoiceReply(null);
      setActiveEnding(choice.endingId);
      setScreen('ending');
      return;
    }

    if (choice.nextLine) {
      setChoiceReply(choice.nextLine);
    } else {
      setActiveDialogue(null);
      setScreen('playing');
    }
  };

  const toggleSound = () => {
    audio.unlock();
    setMusicUnlocked(true);
    updateSave((prev) => {
      const nextEnabled = !prev.audioEnabled;
      if (nextEnabled) {
        if (inPlayView) {
          audio.startMusic(activeLevel.world, Boolean(activeLevel.bossKind));
        } else {
          audio.startTitleMusic();
        }
      }
      return { ...prev, audioEnabled: nextEnabled };
    });
  };

  // Track whether jump is currently triggered by the D-pad vs the right-side SAUT button
  const dpadJumpRef = useRef(false);

  // Smooth slide-able D-pad handler so left thumb glides seamlessly between Left & Right!
  const handleDpadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    inputRef.current.left = relX < 0.42;
    inputRef.current.right = relX > 0.58;
    inputRef.current.down = relY > 0.58 && relX >= 0.3 && relX <= 0.7;
    const wantJump = relY < 0.38 && relX >= 0.25 && relX <= 0.75;
    if (wantJump && !dpadJumpRef.current) {
      inputRef.current.jumpPressed = true;
      inputRef.current.jumpHeld = true;
    } else if (!wantJump && dpadJumpRef.current) {
      inputRef.current.jumpHeld = false;
    }
    dpadJumpRef.current = wantJump;
  };

  const releaseDpad = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.down = false;
    if (dpadJumpRef.current) {
      inputRef.current.jumpHeld = false;
      dpadJumpRef.current = false;
    }
  };

  const bindTouchHold = (key: 'left' | 'right' | 'down' | 'jumpHeld') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      audio.unlock();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
      inputRef.current[key] = true;
      if (key === 'jumpHeld') inputRef.current.jumpPressed = true;
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      inputRef.current[key] = false;
    },
  });

  const tapAction = (
    key: 'attackPressed' | 'heavyPressed' | 'dodgePressed' | 'specialPressed' | 'healPressed' | 'interactPressed',
  ) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      audio.unlock();
      inputRef.current[key] = true;
    },
  });

  const slotLabel = (slot: EquipmentItem['slot']) => {
    switch (slot) {
      case 'weapon':
        return 'ARME';
      case 'armor':
        return 'ARMURE';
      case 'accessory':
        return 'TALISMAN';
      case 'skin':
        return 'APPARENCE';
    }
  };

  const endingData = activeEnding ? ENDINGS[activeEnding] : null;

  const renderDpad = (className: string) => (
    <div
      className={className}
      onPointerDown={(e) => {
        audio.unlock();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        handleDpadPointer(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1 || e.pointerType === 'touch') {
          handleDpadPointer(e);
        }
      }}
      onPointerUp={releaseDpad}
      onPointerCancel={releaseDpad}
    >
      <div />
      <button type="button" className="ashes-pad-btn" aria-label="Sauter" tabIndex={-1}>
        <span className="material-symbols-outlined">keyboard_arrow_up</span>
      </button>
      <div />
      <button type="button" className="ashes-pad-btn" aria-label="Gauche" tabIndex={-1}>
        <span className="material-symbols-outlined">keyboard_arrow_left</span>
      </button>
      <button type="button" className="ashes-pad-btn" aria-label="Bas" tabIndex={-1}>
        <span className="material-symbols-outlined">keyboard_arrow_down</span>
      </button>
      <button type="button" className="ashes-pad-btn" aria-label="Droite" tabIndex={-1}>
        <span className="material-symbols-outlined">keyboard_arrow_right</span>
      </button>
    </div>
  );

  const renderActionButtons = (className: string) => (
    <div className={className}>
      <button type="button" className="ashes-pad-btn ashes-pad-special" aria-label="Vague d'Éther" {...tapAction('specialPressed')}>
        ÉTHER
      </button>
      <button type="button" className="ashes-pad-btn ashes-pad-dash" aria-label="Dash aérien" {...tapAction('dodgePressed')}>
        DASH
      </button>
      <button type="button" className="ashes-pad-btn ashes-pad-heal" aria-label="Soin (Pomme)" {...tapAction('healPressed')}>
        SOIN
      </button>
      <button type="button" className="ashes-pad-btn" aria-label="Attaque lourde" {...tapAction('heavyPressed')}>
        LOURD
      </button>
      <button type="button" className="ashes-pad-btn ashes-pad-attack" aria-label="Épée" {...tapAction('attackPressed')}>
        ÉPÉE
      </button>
      <button type="button" className="ashes-pad-btn ashes-pad-jump" aria-label="Sauter" {...bindTouchHold('jumpHeld')}>
        SAUT
      </button>
    </div>
  );

  return (
    <div className="ashes-root">
      {/* ================= SCÈNE PRINCIPALE ADAPTATIVE ================= */}
      <div ref={stageRef} className={`ashes-stage ${portraitPlayLayout ? 'ashes-stage-portrait' : ''}`}>
        <canvas ref={canvasRef} className="ashes-canvas" />

        {/* ================= HUD EN JEU (sur la scène) ================= */}
        {inPlayView && snapshot && (
          <>
            <div className="ashes-hud-top-left">
              <div className="ashes-hud-hero-row">
                <div className="ashes-portrait-badge" aria-hidden="true">
                  <svg viewBox="0 0 40 40" width="34" height="34">
                    <path d="M10 17 L8 6 L18 13 Z M22 13 L32 6 L30 17 Z" fill="#130e17" />
                    <circle cx="20" cy="21" r="12" fill="#130e17" />
                    <ellipse cx="20" cy="24" rx="9.5" ry="7.2" fill="#f5eedc" />
                    <ellipse cx="16.5" cy="20" rx="3.4" ry="4.8" fill="#f5eedc" stroke="#130e17" strokeWidth="1.2" />
                    <ellipse cx="23.5" cy="20" rx="3.4" ry="4.8" fill="#f5eedc" stroke="#130e17" strokeWidth="1.2" />
                    <path d="M17.2 20 L19.2 18.8 A2.1 2.1 0 1 1 17.2 20 Z" fill="#130e17" />
                    <path d="M24.2 20 L26.2 18.8 A2.1 2.1 0 1 1 24.2 20 Z" fill="#130e17" />
                    <path d="M14.5 26 Q20 31.5 25.5 26 Z" fill="#130e17" />
                  </svg>
                </div>
                <div className="ashes-life-card" title="Pommes de soin (H)">
                  {snapshot.apples}
                </div>
                <div className="ashes-coin-dots" aria-label={`Coffres ${snapshot.chestsOpened}/${snapshot.chestsTotal}`}>
                  {Array.from({ length: Math.max(3, snapshot.chestsTotal) }).map((_, i) => (
                    <span
                      key={i}
                      className={`ashes-coin-dot ${i < snapshot.chestsOpened || (i === 0 && snapshot.runCoins > 0) ? 'is-lit' : ''}`}
                    />
                  ))}
                </div>
              </div>
              <div className="ashes-bar-wrap">
                <div
                  className="ashes-bar-fill-hp"
                  style={{ width: `${Math.max(0, Math.min(100, (snapshot.hp / Math.max(1, snapshot.maxHp)) * 100))}%` }}
                />
                <div className="ashes-bar-label">
                  {snapshot.hp}/{snapshot.maxHp} PV
                </div>
              </div>
              <div className="ashes-bar-wrap" style={{ height: 12 }}>
                <div
                  className="ashes-bar-fill-aether"
                  style={{ width: `${Math.max(0, Math.min(100, (snapshot.aether / Math.max(1, snapshot.maxAether)) * 100))}%` }}
                />
                <div className="ashes-bar-label" style={{ fontSize: '0.58rem' }}>
                  ÉTHER {snapshot.aether}
                </div>
              </div>
              <div className="ashes-hud-metrics">
                <span>{save.coins + snapshot.runCoins} Or</span>
                <span>
                  Coffres {snapshot.chestsOpened}/{snapshot.chestsTotal}
                </span>
                {!snapshot.boss && (
                  <span>
                    {snapshot.enemiesKilled}/{snapshot.enemiesTotal}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                {snapshot.comboHits >= 2 && (
                  <div
                    className="ashes-pixel-font"
                    style={{
                      color: '#130e17',
                      background: '#f4c84d',
                      border: '2px solid #130e17',
                      borderRadius: 6,
                      padding: '1px 6px',
                      fontSize: '0.72rem',
                      boxShadow: '2px 2px 0 #130e17',
                    }}
                  >
                    COMBO ×{snapshot.comboHits}
                  </div>
                )}
                {snapshot.inWindZone && (
                  <div
                    className="ashes-mono"
                    style={{
                      color: '#e0f2fe',
                      background: 'rgba(14, 116, 144, 0.86)',
                      border: '1.5px solid #130e17',
                      borderRadius: 6,
                      padding: '1px 6px',
                      fontSize: '0.62rem',
                    }}
                  >
                    Vent ascendant
                  </div>
                )}
                {snapshot.lowGravity && (
                  <div
                    className="ashes-mono"
                    style={{
                      color: '#f3e8ff',
                      background: 'rgba(107, 33, 168, 0.86)',
                      border: '1.5px solid #130e17',
                      borderRadius: 6,
                      padding: '1px 6px',
                      fontSize: '0.62rem',
                    }}
                  >
                    Gravité légère
                  </div>
                )}
              </div>
              {snapshot.hitLabel && (
                <div className="ashes-pixel-font" style={{ color: '#f4c84d', fontSize: '0.84rem', textShadow: '0 2px 0 #130e17' }}>
                  {snapshot.hitLabel}
                </div>
              )}
            </div>

            {snapshot.boss && snapshot.boss.hp > 0 && (
              <div className={`ashes-boss-hud ${portraitPlayLayout ? 'ashes-boss-hud-portrait' : ''}`}>
                <div
                  className="ashes-pixel-font"
                  style={{ fontSize: '0.8rem', color: '#fef3c7', textShadow: '0 2px 4px #000', marginBottom: 2 }}
                >
                  {snapshot.boss.name} · P{snapshot.boss.phase}
                </div>
                <div className="ashes-boss-bar">
                  <div
                    className="ashes-boss-fill"
                    style={{ width: `${Math.max(0, (snapshot.boss.hp / snapshot.boss.maxHp) * 100)}%` }}
                  />
                  <div className="ashes-bar-label">
                    {snapshot.boss.hp}/{snapshot.boss.maxHp}
                  </div>
                </div>
              </div>
            )}

            <div className="ashes-hud-top-right">
              <button
                type="button"
                className="ashes-icon-btn"
                title={save.audioEnabled ? 'Couper la musique' : 'Activer la musique'}
                onClick={toggleSound}
              >
                <span className="material-symbols-outlined">
                  {save.audioEnabled && musicUnlocked ? 'music_note' : save.audioEnabled ? 'volume_up' : 'volume_off'}
                </span>
              </button>
              {!portraitPlayLayout && (
                <button
                  type="button"
                  className="ashes-icon-btn"
                  title="Afficher / masquer les touches tactiles"
                  onClick={() => setShowTouchPad((v) => !v)}
                >
                  <span className="material-symbols-outlined">sports_esports</span>
                </button>
              )}
              <button
                type="button"
                className="ashes-icon-btn"
                title="Pause"
                onClick={() => setScreen(screen === 'paused' ? 'playing' : 'paused')}
              >
                <span className="material-symbols-outlined">pause</span>
              </button>
            </div>

            {/* Bouton contextuel PNJ */}
            {screen === 'playing' && snapshot.nearbyNpc && (
              <div
                style={{
                  position: 'absolute',
                  bottom: portraitPlayLayout ? 16 : 98,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 14,
                }}
              >
                <button
                  type="button"
                  className="ashes-btn ashes-btn-primary"
                  onClick={() => openDialogue(snapshot.nearbyNpc!.dialogueId)}
                >
                  Parler à {snapshot.nearbyNpc.name}
                </button>
              </div>
            )}

            {/* Commandes flottantes en Paysage Mobile / Tablette */}
            {screen === 'playing' && !portraitPlayLayout && showTouchPad && (
              <>
                {renderDpad('ashes-touch-left')}
                {renderActionButtons('ashes-touch-right')}
              </>
            )}
          </>
        )}
      </div>

      {/* ================= DECK DE COMMANDES EN PORTRAIT MOBILE (aucun obstacle sur la scène !) ================= */}
      {portraitPlayLayout && snapshot && (
        <div className="ashes-deck">
          <div className="ashes-deck-info">
            <span className="ashes-pixel-font" style={{ color: '#f4c84d', whiteSpace: 'nowrap' }}>
              {activeLevel.title}
            </span>
            <span className="ashes-mono" style={{ fontSize: '0.62rem', color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeLevel.bossKind ? 'Défends & esquive !' : 'Épée · Double saut · Dash'}
            </span>
          </div>
          <div className="ashes-deck-controls">
            {renderDpad('ashes-dpad-glide')}
            {renderActionButtons('ashes-action-deck')}
          </div>
        </div>
      )}

      {/* ================= ÉCRAN TITRE ================= */}
      {screen === 'title' && (
        <div className="ashes-overlay ashes-scrim">
          <div style={{ position: 'absolute', top: 'max(12px, env(safe-area-inset-top))', right: 'max(12px, env(safe-area-inset-right))' }}>
            <button
              type="button"
              className="ashes-icon-btn"
              title={save.audioEnabled ? 'Couper la musique' : 'Activer la musique'}
              onClick={toggleSound}
            >
              <span className="material-symbols-outlined">{save.audioEnabled ? 'music_note' : 'volume_off'}</span>
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, maxWidth: 560, padding: '0 8px' }}>
            <div
              className="ashes-pixel-font"
              style={{ color: '#f4c84d', fontSize: '0.84rem', letterSpacing: '0.16em', textTransform: 'uppercase' }}
            >
              Royaume d’Aetheria · 7 Mondes
            </div>
            <h1 className="ashes-title-logo">Ashes of the Oath</h1>
            <p
              style={{
                textAlign: 'center',
                color: '#f5eedc',
                fontSize: '0.9rem',
                maxWidth: 420,
                margin: 0,
                lineHeight: 1.48,
              }}
            >
              Sept Gardiens protègent les fragments du Cœur d’Éternité. Éveille l’Éther de Kael, traverse les îles célestes, les forêts de murmures et les ruines du roi Aldric.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 }}>
              <button type="button" className="ashes-btn ashes-btn-primary" onClick={() => startStage(highestUnlockedLevel)}>
                {save.levelRecords['w1-1']?.completed ? 'Continuer' : 'Jouer'}
              </button>
              <button type="button" className="ashes-btn" onClick={() => { audio.playUiClick(); setScreen('world_map'); }}>
                Carte des mondes
              </button>
              <button type="button" className="ashes-btn" onClick={() => { audio.playUiClick(); setScreen('character'); }}>
                Forge &amp; Quêtes
              </button>
              <button type="button" className="ashes-btn ashes-btn-ghost" onClick={() => { audio.playUiClick(); setScreen('codex'); }}>
                Chronique
              </button>
            </div>
            <div className="ashes-mono" style={{ fontSize: '0.72rem', color: '#e2e8f0', marginTop: 4, textAlign: 'center' }}>
              Niv.{save.level} · {save.coins} Or · {save.bossesDefeated.length}/7 Fragments
              {save.unlockedEndings.length > 0 ? ` · Fins ${save.unlockedEndings.length}/3` : ''}
            </div>
          </div>
        </div>
      )}

      {/* ================= CARTE DES 7 MONDES ================= */}
      {screen === 'world_map' && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div>
                <h2 className="ashes-pixel-font" style={{ margin: 0, fontSize: '1.4rem', color: '#fef3c7' }}>
                  Carte d’Aetheria
                </h2>
                <div className="ashes-mono" style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                  Niv.{save.level} · {save.coins} Or · {save.bossesDefeated.length}/7 Fragments · Fins {save.unlockedEndings.length}/3
                </div>
              </div>
              <button type="button" className="ashes-btn ashes-btn-ghost" onClick={() => setScreen('title')}>
                Retour
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {WORLD_ORDER.map((world) => {
                const worldLevels = LEVELS.filter((l) => l.world === world.id);
                return (
                  <div key={world.id}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        flexWrap: 'wrap',
                        gap: 6,
                        marginBottom: 8,
                      }}
                    >
                      <div className="ashes-pixel-font" style={{ color: world.accent, fontSize: '1rem' }}>
                        Monde {world.number} — {world.title}
                      </div>
                      <span className="ashes-mono" style={{ fontSize: '0.68rem', color: '#cbd5e1' }}>
                        {world.tagline}
                      </span>
                    </div>
                    <div className="ashes-grid-2">
                      {worldLevels.map((lvl) => {
                        const unlocked = save.unlockedLevels.includes(lvl.id);
                        const rec = save.levelRecords[lvl.id];
                        const chestsTotal = lvl.collectibles.filter((c) => c.kind === 'chest').length;
                        return (
                          <div
                            key={lvl.id}
                            className={`ashes-card ${!unlocked ? 'ashes-card-locked' : ''}`}
                            style={{ borderColor: unlocked && lvl.bossKind ? world.accent : '#130e17' }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                              <strong className="ashes-pixel-font" style={{ color: lvl.bossKind ? world.accent : '#fef3c7' }}>
                                {lvl.number}. {lvl.title}
                              </strong>
                              <span className="ashes-mono" style={{ fontSize: '0.72rem', color: '#facc15', whiteSpace: 'nowrap' }}>
                                {rec?.completed
                                  ? `${'★'.repeat(rec.stars)}${'☆'.repeat(3 - rec.stars)}`
                                  : lvl.bossKind
                                    ? 'BOSS'
                                    : ''}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#e2e8f0' }}>{lvl.subtitle}</div>
                            <div className="ashes-mono" style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
                              {rec?.bestTimeSec ? `Record ${formatTime(rec.bestTimeSec)}` : 'Inexploré'}
                              {chestsTotal > 0 ? ` · Coffres ${rec?.chestsOpened ?? 0}/${chestsTotal}` : ''}
                              {lvl.gravityScale && lvl.gravityScale < 0.8 ? ' · Gravité légère' : ''}
                            </div>
                            <button
                              type="button"
                              className={`ashes-btn ${lvl.bossKind && unlocked ? 'ashes-btn-primary' : ''}`}
                              disabled={!unlocked}
                              onClick={() => startStage(lvl)}
                            >
                              {unlocked ? (rec?.completed ? 'Rejouer' : 'Entrer') : 'Verrouillé'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= PERSONNAGE, FORGE, QUÊTES & SUCCÈS ================= */}
      {screen === 'character' && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div>
                <h2 className="ashes-pixel-font" style={{ margin: 0, fontSize: '1.4rem', color: '#fef3c7' }}>
                  Kael — Niv.{save.level}
                </h2>
                <div className="ashes-mono" style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
                  PV {stats.maxHp} · Éther {stats.maxAether} · ATQ {stats.attack} · DÉF {stats.defense} · {save.coins} Or
                </div>
              </div>
              <button type="button" className="ashes-btn ashes-btn-ghost" onClick={() => setScreen('title')}>
                Fermer
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div className="ashes-mono" style={{ fontSize: '0.68rem', color: '#cbd5e1', marginBottom: 4 }}>
                XP {save.xp}/{xpNeeded} · Serment :{' '}
                {save.oathAffinity >= 0
                  ? `Restaurateur (+${save.oathAffinity})`
                  : `Chercheur de vérité (${save.oathAffinity})`}{' '}
                · Record combo ×{save.maxComboBest}
              </div>
              <div style={{ height: 8, background: '#1e1628', border: '2px solid #130e17', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, (save.xp / xpNeeded) * 100)}%`, height: '100%', background: '#5eead4' }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {(['gear', 'cosmetics', 'quests', 'achievements'] as const).map((tab) => (
                <button
                  type="button"
                  key={tab}
                  className={`ashes-btn ${characterTab === tab ? 'ashes-btn-primary' : 'ashes-btn-ghost'}`}
                  onClick={() => setCharacterTab(tab)}
                >
                  {tab === 'gear' ? 'Forge' : tab === 'cosmetics' ? 'Apparences' : tab === 'quests' ? 'Quêtes' : 'Succès'}
                </button>
              ))}
            </div>

            {characterTab === 'gear' && (
              <div className="ashes-grid-2">
                {EQUIPMENT.filter((e) => e.slot !== 'skin').map((item) => {
                  const owned = save.ownedEquipment.includes(item.id);
                  const equipped =
                    save.equippedWeapon === item.id ||
                    save.equippedArmor === item.id ||
                    save.equippedAccessory === item.id;
                  const upg = save.weaponUpgradeLevels[item.id] ?? 1;
                  const upgCost = getWeaponUpgradeCost(upg);
                  return (
                    <div key={item.id} className="ashes-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                        <strong
                          className="ashes-pixel-font"
                          style={{
                            color:
                              item.rarity === 'legendary'
                                ? '#fde047'
                                : item.rarity === 'epic'
                                  ? '#fb923c'
                                  : item.rarity === 'rare'
                                    ? '#5eead4'
                                    : '#f8fafc',
                          }}
                        >
                          {item.name}
                        </strong>
                        <span className="ashes-mono" style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                          {slotLabel(item.slot)}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{item.description}</div>
                      <div className="ashes-mono" style={{ fontSize: '0.7rem', color: '#fde68a' }}>
                        {item.attackBonus > 0 ? `+${item.attackBonus} ATQ ` : ''}
                        {item.defenseBonus > 0 ? `+${item.defenseBonus} DÉF ` : ''}
                        {item.hpBonus > 0 ? `+${item.hpBonus} PV ` : ''}
                        {item.aetherBonus > 0 ? `+${item.aetherBonus} Éther ` : ''}
                        {item.slot === 'weapon' && owned ? `· Forge +${upg}` : ''}
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className={`ashes-btn ${equipped ? '' : 'ashes-btn-primary'}`}
                          disabled={!owned && save.coins < item.cost}
                          onClick={() => handleEquipOrBuy(item)}
                        >
                          {equipped ? 'Équipé' : owned ? 'Équiper' : `Acheter ${item.cost} Or`}
                        </button>
                        {item.slot === 'weapon' && owned && upg < 8 && (
                          <button
                            type="button"
                            className="ashes-btn ashes-btn-ghost"
                            disabled={save.coins < upgCost}
                            onClick={() => handleUpgradeWeapon(item.id)}
                          >
                            Forger {upgCost} Or
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {characterTab === 'cosmetics' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="ashes-card">
                  <strong className="ashes-pixel-font" style={{ color: '#fde047' }}>
                    Passe du Serment — Aperçu cosmétique gratuit
                  </strong>
                  <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                    Les 7 mondes et les 3 fins sont intégralement gratuits. Les apparences cosmétiques ne modifient jamais la puissance du personnage.
                  </div>
                  <button
                    type="button"
                    className={`ashes-btn ${save.premiumPassPreview ? '' : 'ashes-btn-primary'}`}
                    onClick={() => updateSave((prev) => ({ ...prev, premiumPassPreview: !prev.premiumPassPreview }))}
                  >
                    {save.premiumPassPreview ? 'Aperçu actif' : 'Activer l’aperçu gratuit'}
                  </button>
                </div>
                <div className="ashes-grid-2">
                  {EQUIPMENT.filter((e) => e.slot === 'skin').map((skin) => {
                    const owned = save.ownedEquipment.includes(skin.id) || (skin.premiumOnly && save.premiumPassPreview);
                    const equipped = save.equippedSkin === skin.id;
                    return (
                      <div key={skin.id} className="ashes-card">
                        <strong className="ashes-pixel-font">{skin.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{skin.description}</div>
                        <button
                          type="button"
                          className={`ashes-btn ${equipped ? '' : 'ashes-btn-primary'}`}
                          disabled={!owned && !skin.premiumOnly && save.coins < skin.cost}
                          onClick={() => handleEquipOrBuy(skin)}
                        >
                          {equipped ? 'Équipé' : owned ? 'Équiper' : skin.premiumOnly ? 'Débloquer (aperçu)' : `Acheter ${skin.cost} Or`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {characterTab === 'quests' && (
              <div className="ashes-grid-2">
                {QUESTS.map((q) => {
                  let done = false;
                  let progress = 0;
                  if (q.id === 'q_frag1') {
                    done = save.bossesDefeated.includes('root_guardian');
                    progress = done ? 1 : 0;
                  } else if (q.id === 'q_ignar') {
                    done = save.bossesDefeated.includes('ignar');
                    progress = done ? 1 : 0;
                  } else if (q.id === 'q_sky') {
                    done = save.bossesDefeated.includes('aurelion');
                    progress = done ? 1 : 0;
                  } else if (q.id === 'q_endings') {
                    done = save.unlockedEndings.length > 0;
                    progress = Math.min(q.target, save.unlockedEndings.length);
                  } else if (q.id === 'q_chests') {
                    progress = Math.min(q.target, save.chestsOpenedTotal);
                    done = progress >= q.target;
                  } else if (q.id === 'q_daily_slay') {
                    progress = Math.min(q.target, save.enemiesDefeatedTotal);
                    done = progress >= q.target;
                  } else if (q.id === 'q_weekly_boss') {
                    done = save.weeklyBossDone;
                    progress = done ? 1 : 0;
                  }
                  const kindLabel =
                    q.kind === 'main' ? 'QUÊTE' : q.kind === 'side' ? 'ANNEXE' : q.kind === 'daily' ? 'JOUR' : 'HEBDO';
                  return (
                    <div key={q.id} className="ashes-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <strong className="ashes-pixel-font" style={{ color: done ? '#4ade80' : '#fef3c7' }}>
                          {q.title}
                        </strong>
                        <span className="ashes-mono" style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                          {kindLabel}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{q.description}</div>
                      <div className="ashes-mono" style={{ fontSize: '0.7rem', color: done ? '#4ade80' : '#fde047' }}>
                        {done ? 'Accomplie' : `${progress}/${q.target}`} · {q.rewardCoins} Or · {q.rewardXp} XP
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {characterTab === 'achievements' && (
              <div className="ashes-grid-2">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = save.unlockedAchievements.includes(ach.id);
                  return (
                    <div key={ach.id} className={`ashes-card ${!unlocked ? 'ashes-card-locked' : ''}`}>
                      <strong className="ashes-pixel-font" style={{ color: unlocked ? '#fde047' : '#cbd5e1' }}>
                        {ach.secret && !unlocked ? '??? Succès secret' : ach.title}
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                        {ach.secret && !unlocked ? 'Explore hors des sentiers battus pour découvrir ce secret.' : ach.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= CHRONIQUE D'AETHERIA ================= */}
      {screen === 'codex' && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel ashes-panel-narrow">
            <h2 className="ashes-pixel-font" style={{ marginTop: 0, color: '#fef3c7' }}>
              Chronique d’Aetheria
            </h2>
            <p style={{ fontSize: '0.88rem', color: '#f5eedc', lineHeight: 1.55 }}>
              Autrefois, sept Gardiens protégeaient le Cœur d’Éternité. Lorsque la relique se brisa, le royaume se divisa entre forêts d’automne, grottes de cendre, îles suspendues et ombres sans poids.
            </p>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.55 }}>
              Kael découvre que son père Aldric n’a peut-être jamais été victime des ténèbres… Recueille les sept fragments pour choisir entre libérer le monde, reprendre la couronne ou briser le cycle.
            </p>
            <div className="ashes-mono" style={{ fontSize: '0.72rem', color: '#fde047', marginBottom: 14, lineHeight: 1.8 }}>
              Reliques : {save.relics} · Secrets : {save.secretsFoundTotal}
              <br />
              Fragments : {save.bossesDefeated.length}/7 · Fins débloquées : {save.unlockedEndings.length}/3
              <br />
              Record combo : ×{save.maxComboBest}
            </div>
            <button type="button" className="ashes-btn ashes-btn-primary" onClick={() => setScreen('title')}>
              Retour
            </button>
          </div>
        </div>
      )}

      {/* ================= DIALOGUES & CHOIX ================= */}
      {screen === 'dialogue' && activeDialogue && (
        <div
          className="ashes-overlay"
          style={{ justifyContent: 'flex-end', paddingBottom: portraitPlayLayout ? 18 : 26, background: 'rgba(6, 4, 10, 0.35)' }}
        >
          <div className="ashes-panel" style={{ maxWidth: 650 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <div>
                <strong className="ashes-pixel-font" style={{ color: '#fde047', fontSize: '1.1rem' }}>
                  {activeDialogue.speaker}
                </strong>
                <span style={{ color: '#cbd5e1', fontSize: '0.78rem', marginLeft: 8 }}>{activeDialogue.title}</span>
              </div>
              {!activeDialogue.choices?.some((c) => c.endingId) && (
                <button
                  type="button"
                  className="ashes-btn ashes-btn-ghost"
                  style={{ minHeight: 34, padding: '4px 10px' }}
                  onClick={() => {
                    setActiveDialogue(null);
                    setChoiceReply(null);
                    setScreen('playing');
                  }}
                >
                  Passer
                </button>
              )}
            </div>
            <p style={{ margin: '8px 0 12px', fontSize: '0.92rem', lineHeight: 1.5, color: '#f8fafc' }}>
              {choiceReply ?? activeDialogue.lines[dialogueIndex]}
            </p>
            {!choiceReply && dialogueIndex === activeDialogue.lines.length - 1 && activeDialogue.choices ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeDialogue.choices.map((ch, idx) => (
                  <button
                    type="button"
                    key={idx}
                    className="ashes-btn ashes-btn-primary"
                    style={{ justifyContent: 'space-between', whiteSpace: 'normal', textAlign: 'left' }}
                    onClick={() => handleDialogueChoice(ch)}
                  >
                    <span>{ch.label}</span>
                    <span className="ashes-mono" style={{ fontSize: '0.68rem', opacity: 0.8 }}>
                      {ch.effectText}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" className="ashes-btn ashes-btn-primary" onClick={handleDialogueAdvance}>
                {choiceReply || dialogueIndex + 1 >= activeDialogue.lines.length ? 'Continuer' : 'Suivant'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================= PAUSE ================= */}
      {screen === 'paused' && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel ashes-panel-narrow" style={{ textAlign: 'center' }}>
            <h2 className="ashes-pixel-font" style={{ marginTop: 0, color: '#fef3c7' }}>
              Pause
            </h2>
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginBottom: 14 }}>
              {activeLevel.title} · {activeLevel.objective}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button type="button" className="ashes-btn ashes-btn-primary" onClick={() => setScreen('playing')}>
                Reprendre
              </button>
              <button type="button" className="ashes-btn" onClick={() => startStage(activeLevel)}>
                Recommencer le niveau
              </button>
              <button type="button" className="ashes-btn" onClick={() => setScreen('world_map')}>
                Carte des mondes
              </button>
              <button
                type="button"
                className="ashes-btn ashes-btn-ghost"
                onClick={() => {
                  audio.setDucked(false);
                  audio.startTitleMusic();
                  setScreen('title');
                }}
              >
                Écran titre
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= VICTOIRE DE NIVEAU ================= */}
      {screen === 'victory' && victoryMeta && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel ashes-panel-narrow" style={{ textAlign: 'center' }}>
            <h2 className="ashes-pixel-font" style={{ marginTop: 0, fontSize: '1.8rem', color: '#fde047' }}>
              {victoryMeta.fragmentWon ? 'Fragment obtenu !' : 'Niveau réussi'}
            </h2>
            <div style={{ fontSize: '1.5rem', color: '#facc15', letterSpacing: '0.18em', marginBottom: 10 }}>
              {'★'.repeat(victoryMeta.stars)}
              {'☆'.repeat(3 - victoryMeta.stars)}
            </div>
            <div className="ashes-mono" style={{ fontSize: '0.8rem', color: '#f5eedc', lineHeight: 1.85, marginBottom: 14 }}>
              Temps : {formatTime(victoryMeta.timeSec)}
              <br />
              Or gagné : +{victoryMeta.coinsEarned} Or
              <br />
              XP gagnée : +{victoryMeta.xpEarned}
              {victoryMeta.leveledUp ? ' · NIVEAU SUP. !' : ''}
              <br />
              Coffres : {victoryMeta.chestsOpened}/{victoryMeta.chestsTotal} · Secrets : {victoryMeta.secretsFound}
              <br />
              Meilleur combo : ×{Math.max(1, victoryMeta.maxCombo)}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              {victoryMeta.nextLevelId && (
                <button
                  type="button"
                  className="ashes-btn ashes-btn-primary"
                  onClick={() => {
                    const nxt = LEVELS.find((l) => l.id === victoryMeta.nextLevelId);
                    if (nxt) startStage(nxt);
                  }}
                >
                  Niveau suivant
                </button>
              )}
              <button type="button" className="ashes-btn" onClick={() => setScreen('character')}>
                Forge &amp; Quêtes
              </button>
              <button type="button" className="ashes-btn ashes-btn-ghost" onClick={() => setScreen('world_map')}>
                Carte des mondes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DÉFAITE ================= */}
      {screen === 'game_over' && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel ashes-panel-narrow" style={{ textAlign: 'center' }}>
            <h2 className="ashes-pixel-font" style={{ marginTop: 0, fontSize: '1.75rem', color: '#f87171' }}>
              Tombé en cendres
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: '0.86rem', marginBottom: 14 }}>
              L’Éther brûle encore dans ta lame. Relève-toi et poursuis le Serment.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                className="ashes-btn ashes-btn-primary"
                onClick={() => {
                  engineRef.current?.respawnAtCheckpoint();
                  setScreen('playing');
                }}
              >
                Reprendre au point de contrôle
              </button>
              <button type="button" className="ashes-btn" onClick={() => startStage(activeLevel)}>
                Recommencer le niveau
              </button>
              <button type="button" className="ashes-btn ashes-btn-ghost" onClick={() => setScreen('world_map')}>
                Carte des mondes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ÉCRAN DE FIN (3 FINS DISTINCTES) ================= */}
      {screen === 'ending' && endingData && (
        <div className="ashes-overlay ashes-scrim">
          <div className="ashes-panel" style={{ maxWidth: 580, textAlign: 'center', borderColor: endingData.color }}>
            <div
              className="ashes-mono"
              style={{ fontSize: '0.7rem', letterSpacing: '0.16em', color: endingData.color, textTransform: 'uppercase' }}
            >
              Épilogue d’Aetheria · Fins débloquées {save.unlockedEndings.length}/3
            </div>
            <h2 className="ashes-pixel-font" style={{ margin: '8px 0 4px', fontSize: '1.85rem', color: endingData.color }}>
              {endingData.title}
            </h2>
            <div className="ashes-pixel-font" style={{ fontSize: '0.92rem', color: '#f5eedc', marginBottom: 12 }}>
              {endingData.subtitle}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              {endingData.epilogue.map((line, i) => (
                <p key={i} style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55, color: '#f1f5f9' }}>
                  {line}
                </p>
              ))}
            </div>
            <div className="ashes-mono" style={{ fontSize: '0.72rem', color: '#fde047', marginBottom: 14 }}>
              Fragments : {save.bossesDefeated.length}/7 · Secrets : {save.secretsFoundTotal} · Combo max : ×{save.maxComboBest}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                className="ashes-btn ashes-btn-primary"
                onClick={() => {
                  const finalStage = LEVELS.find((l) => l.id === 'w7-2');
                  if (finalStage) startStage(finalStage);
                }}
              >
                Rejouer le choix final
              </button>
              <button type="button" className="ashes-btn" onClick={() => setScreen('world_map')}>
                Carte des mondes
              </button>
              <button
                type="button"
                className="ashes-btn ashes-btn-ghost"
                onClick={() => {
                  audio.setDucked(false);
                  audio.startTitleMusic();
                  setScreen('title');
                }}
              >
                Écran titre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
