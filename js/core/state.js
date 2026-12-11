/* ============================================================
   state.js - 全局状态管理
   唯一数据源 gameState，所有模块通过 State 访问和修改
   ============================================================ */

var State = (function() {
  'use strict';

  // 存档版本号，升级时做迁移
  var SAVE_VERSION = 1;

  // 默认初始状态
  function getDefaultState() {
    return {
      version: SAVE_VERSION,
      playerName: '主公',
      playerLevel: 1,
      playerXp: 0,
      coins: 100,
      gems: 10,
      lastSaveTime: Date.now(),
      playTime: 0, // 总游戏时长（秒）

      // 双线动作
      actions: {
        idle:   { skill: null, actionId: null, startTime: 0, endTime: 0, autoRepeat: false },
        battle: { zone: null, stage: null, startTime: 0, endTime: 0, autoRepeat: false }
      },

      // 技能等级
      skills: {
        farm: 1,
        mining: 1,
        hunting: 1,
        forge: 1,
        craft: 1,
        alchemy: 1
      },
      // 每个技能的当前 XP
      skillXp: {
        farm: 0,
        mining: 0,
        hunting: 0,
        forge: 0,
        craft: 0,
        alchemy: 0
      },

      // 资源
      resources: {
        grain: 50,
        wood: 30,
        ironOre: 0,
        copperOre: 0,
        silverOre: 0,
        goldOre: 0,
        jade: 0,
        leather: 0,
        sinew: 0,
        herb: 0,
        feed: 0,
        ironBar: 0,
        copperBar: 0,
        steelBar: 0,
        silverBar: 0,
        goldBar: 0,
        soldiers: 100,
        eliteSoldiers: 0,
        hpPotion: 5,
        atkPotion: 0,
        defPotion: 0,
        expPotion: 0,
        revivePotion: 0
      },

      // 装备背包
      inventory: [],

      // 武将
      ownedGenerals: [],
      generalFragments: {},
      formation: {
        frontRow: [null, null, null],
        backRow: [null, null, null],
        active: 'yulin'
      },

      // 进度
      currentZone: 0,
      currentStage: 0,
      maxClearedZone: 0,
      maxClearedStage: 0,
      firstClears: {},
      unlockedFormations: ['yulin'],
      prestigeLevel: 0,

      // 统计
      stats: {
        totalKills: 0,
        totalDamage: 0,
        totalCoinsEarned: 0,
        generalsRecruited: 0,
        equipmentCrafted: 0,
        bossesKilled: 0,
        maxPower: 0
      },

      // 成就/任务
      dailyQuests: {},
      dailyResetDate: '',
      achievements: {},

      // 兵营
      barracksLevel: 1,

      // 设置
      settings: {
        battleSpeed: 1,
        soundEnabled: true,
        musicEnabled: true,
        graphicsQuality: 'medium', // low / medium / high
        showPerfMonitor: false
      }
    };
  }

  // 当前游戏状态
  var gameState = getDefaultState();

  // ---------- 访问方法 ----------

  function getState() {
    return gameState;
  }

  // 直接设置整个 state（读档用）
  function setState(newState) {
    gameState = newState;
  }

  // 重置为初始状态
  function reset() {
    gameState = getDefaultState();
  }

  // ---------- 玩家等级 ----------

  function getPlayerLevel() {
    return gameState.playerLevel;
  }

  function getPlayerXp() {
    return gameState.playerXp;
  }

  // 升级所需声望
  function getPlayerXpNeeded(level) {
    level = level || gameState.playerLevel;
    return Utils.xpForLevel(level, 50, 1.6);
  }

  // 增加玩家声望，返回是否升级
  function addPlayerXp(amount) {
    if (amount <= 0) return { leveledUp: false, levels: 0 };

    gameState.playerXp += amount;
    var levelsGained = 0;

    while (true) {
      var needed = getPlayerXpNeeded(gameState.playerLevel);
      if (gameState.playerXp < needed) break;

      gameState.playerXp -= needed;
      gameState.playerLevel++;
      levelsGained++;

      // 触发升级事件
      Events.emit(Events.EVENT.PLAYER_LEVEL_UP, {
        level: gameState.playerLevel,
        levelsGained: levelsGained
      });
    }

    Events.emit(Events.EVENT.PLAYER_XP_CHANGED, {
      xp: gameState.playerXp,
      needed: getPlayerXpNeeded(),
      level: gameState.playerLevel
    });

    return { leveledUp: levelsGained > 0, levels: levelsGained };
  }

  // ---------- 货币 ----------

  function getCoins() { return gameState.coins; }
  function getGems()  { return gameState.gems; }

  function addCoins(amount) {
    if (amount <= 0) return;
    gameState.coins += amount;
    gameState.stats.totalCoinsEarned += amount;
    Events.emit(Events.EVENT.RESOURCE_CHANGED, { type: 'coins', amount: amount, total: gameState.coins });
  }

  function spendCoins(amount) {
    if (gameState.coins < amount) return false;
    gameState.coins -= amount;
    Events.emit(Events.EVENT.RESOURCE_CHANGED, { type: 'coins', amount: -amount, total: gameState.coins });
    return true;
  }

  function addGems(amount) {
    if (amount <= 0) return;
    gameState.gems += amount;
    Events.emit(Events.EVENT.RESOURCE_CHANGED, { type: 'gems', amount: amount, total: gameState.gems });
  }

  function spendGems(amount) {
    if (gameState.gems < amount) return false;
    gameState.gems -= amount;
    Events.emit(Events.EVENT.RESOURCE_CHANGED, { type: 'gems', amount: -amount, total: gameState.gems });
    return true;
  }

  // ---------- 技能 ----------

  function getSkillLevel(skillName) {
    return gameState.skills[skillName] || 1;
  }

  function setSkillLevel(skillName, level) {
    if (!gameState.skills.hasOwnProperty(skillName)) return false;
    gameState.skills[skillName] = Math.max(1, level);
    return true;
  }

  function getSkillXp(skillName) {
    return gameState.skillXp[skillName] || 0;
  }

  function getSkillXpNeeded(skillName, level) {
    level = level || getSkillLevel(skillName);
    return Utils.xpForLevel(level, 20, 1.4);
  }

  // 给技能加 XP，返回是否升级
  function addSkillXp(skillName, amount) {
    if (amount <= 0) return { leveledUp: false, levels: 0 };
    if (!gameState.skills.hasOwnProperty(skillName)) return { leveledUp: false, levels: 0 };

    gameState.skillXp[skillName] = (gameState.skillXp[skillName] || 0) + amount;
    var levelsGained = 0;

    while (true) {
      var needed = getSkillXpNeeded(skillName, gameState.skills[skillName]);
      if (gameState.skillXp[skillName] < needed) break;

      gameState.skillXp[skillName] -= needed;
      gameState.skills[skillName]++;
      levelsGained++;

      // 成就统计
      if (window.Achievement) {
        Achievement.updateStat(skillName + 'Level', gameState.skills[skillName]);
      }

      Events.emit(Events.EVENT.SKILL_LEVEL_UP, {
        skill: skillName,
        level: gameState.skills[skillName]
      });
    }

    Events.emit(Events.EVENT.SKILL_XP_CHANGED, {
      skill: skillName,
      xp: gameState.skillXp[skillName],
      needed: getSkillXpNeeded(skillName),
      level: gameState.skills[skillName]
    });

    return { leveledUp: levelsGained > 0, levels: levelsGained };
  }

  // ---------- 设置 ----------

  function getSetting(key) {
    return gameState.settings[key];
  }

  function setSetting(key, value) {
    gameState.settings[key] = value;
  }

  // ---------- 统计 ----------

  function incrementStat(statName, amount) {
    amount = amount || 1;
    if (gameState.stats.hasOwnProperty(statName)) {
      gameState.stats[statName] += amount;
    }
  }

  function getStat(statName) {
    return gameState.stats[statName] || 0;
  }

  return {
    SAVE_VERSION: SAVE_VERSION,
    getDefaultState: getDefaultState,
    getState: getState,
    setState: setState,
    reset: reset,

    // 玩家
    getPlayerLevel: getPlayerLevel,
    getPlayerXp: getPlayerXp,
    getPlayerXpNeeded: getPlayerXpNeeded,
    addPlayerXp: addPlayerXp,

    // 货币
    getCoins: getCoins,
    getGems: getGems,
    addCoins: addCoins,
    spendCoins: spendCoins,
    addGems: addGems,
    spendGems: spendGems,

    // 技能
    getSkillLevel: getSkillLevel,
    setSkillLevel: setSkillLevel,
    getSkillXp: getSkillXp,
    getSkillXpNeeded: getSkillXpNeeded,
    addSkillXp: addSkillXp,

    // 设置
    getSetting: getSetting,
    setSetting: setSetting,

    // 统计
    incrementStat: incrementStat,
    getStat: getStat
  };
})();
