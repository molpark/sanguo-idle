/* ============================================================
   prestige.js - 转生/周目系统
   通关最终章后可转生，重置进度但保留永久加成
   ============================================================ */

var Prestige = (function() {
  'use strict';

  // 最大转生次数
  var MAX_PRESTIGE = 10;

  // 每次转生的全属性加成（叠加）
  var PRESTIGE_STAT_BONUS = 0.08; // 8%

  // 每次转生的元宝奖励
  var PRESTIGE_GEM_REWARD = 3000;

  // 每次转生的金币奖励
  var PRESTIGE_COIN_REWARD = 200000;

  // ---------- 检查是否可以转生 ----------

  function canPrestige() {
    var state = State.getState();

    // 已达最大转生次数
    if (state.prestigeLevel >= MAX_PRESTIGE) return false;

    // 必须通关第10章最终BOSS
    if (state.maxClearedZone < 10) return false;

    // 主帅等级 >= 100
    if (state.playerLevel < 100) return false;

    return true;
  }

  // ---------- 获取转生信息 ----------

  function getPrestigeInfo() {
    var state = State.getState();
    return {
      currentLevel: state.prestigeLevel || 0,
      maxLevel: MAX_PRESTIGE,
      canPrestige: canPrestige(),
      statBonus: getTotalStatBonus(),
      nextStatBonus: PRESTIGE_STAT_BONUS,
      gemReward: PRESTIGE_GEM_REWARD,
      coinReward: PRESTIGE_COIN_REWARD,
      requirements: {
        zone: 10,
        playerLevel: 100
      }
    };
  }

  // ---------- 获取总属性加成 ----------

  function getTotalStatBonus() {
    var level = State.getState().prestigeLevel || 0;
    return level * PRESTIGE_STAT_BONUS;
  }

  function getStatMultiplier() {
    return 1 + getTotalStatBonus();
  }

  // ---------- 执行转生 ----------

  function doPrestige() {
    if (!canPrestige()) return false;

    if (!confirm('确定要转生吗？\n\n转生后：\n• 重置主帅等级为1\n• 重置所有武将和装备\n• 重置资源和金币\n• 重置关卡进度\n\n保留：\n• 元宝（+奖励）\n• 成就和统计\n• 永久属性加成（+' + Math.floor(PRESTIGE_STAT_BONUS * 100) + '%）\n• 武将图鉴\n\n此操作不可撤销！')) {
      return false;
    }

    var state = State.getState();
    var oldPrestige = state.prestigeLevel || 0;
    var oldGems = state.gems;
    var oldStats = state.stats;
    var oldAchievements = state.achievements;
    var oldSettings = state.settings;
    var oldPlayerName = state.playerName;

    // 保存需要保留的数据
    var preservedGems = oldGems + PRESTIGE_GEM_REWARD;
    var preservedStats = oldStats;
    var preservedAchievements = oldAchievements;
    var preservedSettings = oldSettings;

    // 重置为初始状态
    State.reset();

    // 恢复保留的数据
    var newState = State.getState();
    newState.prestigeLevel = oldPrestige + 1;
    newState.gems = preservedGems;
    newState.coins = PRESTIGE_COIN_REWARD;
    newState.stats = preservedStats;
    newState.achievements = preservedAchievements;
    newState.settings = preservedSettings;
    newState.playerName = oldPlayerName;

    // 触发转生事件
    Events.emit(Events.EVENT.PRESTIGE, {
      newLevel: newState.prestigeLevel,
      gemReward: PRESTIGE_GEM_REWARD,
      coinReward: PRESTIGE_COIN_REWARD
    });

    // 添加日志
    if (window.UI && UI.addLog) {
      UI.addLog('🌟 恭喜完成第 ' + newState.prestigeLevel + ' 次转生！', 'system');
      UI.addLog('💎 获得元宝 x' + PRESTIGE_GEM_REWARD + '，💰 金币 x' + Utils.formatNumber(PRESTIGE_COIN_REWARD), 'reward');
      UI.addLog('⚡ 永久属性加成 +' + Math.floor(getTotalStatBonus() * 100) + '%', 'reward');
    }

    return true;
  }

  // ---------- 应用转生加成到武将属性 ----------
  // 在 General.calcStats 中调用

  // ---------- 对外接口 ----------

  return {
    canPrestige: canPrestige,
    getPrestigeInfo: getPrestigeInfo,
    getTotalStatBonus: getTotalStatBonus,
    getStatMultiplier: getStatMultiplier,
    doPrestige: doPrestige,
    MAX_PRESTIGE: MAX_PRESTIGE,
    PRESTIGE_STAT_BONUS: PRESTIGE_STAT_BONUS
  };

})();
