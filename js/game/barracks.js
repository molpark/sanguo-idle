// ============================================================
// 征兵 & 兵营系统
// ============================================================
(function() {
  'use strict';

  // 兵营等级配置
  var BARRACKS_LEVELS = [
    { level: 1,  capacity: 500,   upgradeCost: null },
    { level: 2,  capacity: 1000,  upgradeCost: { wood: 200, coins: 2000 } },
    { level: 3,  capacity: 2000,  upgradeCost: { wood: 500, coins: 5000 } },
    { level: 4,  capacity: 3500,  upgradeCost: { wood: 1000, coins: 10000 } },
    { level: 5,  capacity: 5000,  upgradeCost: { wood: 2000, coins: 20000 } },
    { level: 6,  capacity: 7500,  upgradeCost: { wood: 4000, coins: 40000 } },
    { level: 7,  capacity: 10000, upgradeCost: { wood: 8000, coins: 80000 } },
    { level: 8,  capacity: 15000, upgradeCost: { wood: 15000, coins: 150000 } },
    { level: 9,  capacity: 20000, upgradeCost: { wood: 30000, coins: 300000 } },
    { level: 10, capacity: 30000, upgradeCost: { wood: 50000, coins: 500000 } }
  ];

  // 征兵配置
  var RECRUIT_CONFIG = {
    normal: {
      name: '普通征兵',
      icon: '⚔️',
      soldiersPerRecruit: 50,
      cost: { grain: 30, coins: 50 },
      duration: 10, // 秒
      unlockLevel: 1
    },
    large: {
      name: '大规模征兵',
      icon: '🏰',
      soldiersPerRecruit: 200,
      cost: { grain: 120, coins: 200 },
      duration: 30,
      unlockLevel: 10
    },
    elite: {
      name: '精锐训练',
      icon: '🛡️',
      soldiersPerRecruit: 20,
      cost: { grain: 50, coins: 100, ironOre: 10 },
      duration: 20,
      unlockLevel: 20,
      isElite: true
    }
  };

  // 获取兵营等级
  function getBarracksLevel() {
    var state = State.getState();
    return state.barracksLevel || 1;
  }

  // 获取士兵上限
  function getSoldierCapacity() {
    var level = getBarracksLevel();
    var cfg = BARRACKS_LEVELS[level - 1];
    return cfg ? cfg.capacity : 500;
  }

  // 获取升级消耗
  function getUpgradeCost() {
    var level = getBarracksLevel();
    if (level >= BARRACKS_LEVELS.length) return null;
    var cfg = BARRACKS_LEVELS[level]; // 下一级
    return cfg ? cfg.upgradeCost : null;
  }

  // 升级兵营
  function upgradeBarracks() {
    var cost = getUpgradeCost();
    if (!cost) return { success: false, message: '已达最高等级' };

    // 检查资源
    for (var res in cost) {
      if (cost.hasOwnProperty(res)) {
        if (Resources.getResource(res) < cost[res]) {
          return { success: false, message: '资源不足' };
        }
      }
    }

    // 扣除资源
    for (var res2 in cost) {
      if (cost.hasOwnProperty(res2)) {
        Resources.removeResource(res2, cost[res2]);
      }
    }

    var state = State.getState();
    state.barracksLevel = (state.barracksLevel || 1) + 1;

    if (window.Events) {
      Events.emit(Events.EVENT.BARRACKS_UPGRADED, {
        level: state.barracksLevel,
        capacity: getSoldierCapacity()
      });
    }

    if (window.UI && UI.addLog) {
      UI.addLog('🏰 兵营升级至 ' + state.barracksLevel + ' 级！士兵上限提升至 ' + getSoldierCapacity(), 'reward');
    }

    return { success: true, level: state.barracksLevel };
  }

  // 获取当前士兵数
  function getSoldiers() {
    return Resources.getResource('soldiers') || 0;
  }

  // 获取精锐士兵数
  function getEliteSoldiers() {
    return Resources.getResource('eliteSoldiers') || 0;
  }

  // 征兵
  function recruit(type) {
    var cfg = RECRUIT_CONFIG[type];
    if (!cfg) return { success: false, message: '征兵类型不存在' };

    var playerLevel = State.getPlayerLevel();
    if (playerLevel < cfg.unlockLevel) {
      return { success: false, message: '等级不足，需要 ' + cfg.unlockLevel + ' 级' };
    }

    // 检查资源
    for (var res in cfg.cost) {
      if (cfg.cost.hasOwnProperty(res)) {
        if (Resources.getResource(res) < cfg.cost[res]) {
          return { success: false, message: '资源不足' };
        }
      }
    }

    var capacity = getSoldierCapacity();
    var resName = cfg.isElite ? 'eliteSoldiers' : 'soldiers';
    var current = Resources.getResource(resName) || 0;

    if (current >= capacity) {
      return { success: false, message: '士兵已满' };
    }

    var amount = cfg.soldiersPerRecruit;
    if (current + amount > capacity) {
      amount = capacity - current;
    }

    // 扣除资源
    for (var res2 in cfg.cost) {
      if (cfg.cost.hasOwnProperty(res2)) {
        Resources.removeResource(res2, cfg.cost[res2]);
      }
    }

    Resources.addResource(resName, amount);

    if (window.UI && UI.addLog) {
      UI.addLog('⚔️ 招募了 ' + amount + ' 名' + (cfg.isElite ? '精锐' : '') + '士兵', 'reward');
    }

    return { success: true, amount: amount, type: type };
  }

  // 战斗消耗士兵（根据战斗损失比例）
  // lossRatio: 0~1，我方武将总HP损失比例
  function consumeSoldiers(lossRatio, isVictory) {
    var current = getSoldiers();
    if (current <= 0) return 0;

    // 基础消耗：损失比例 * 当前士兵数 * 系数
    // 胜利消耗少，失败消耗多
    var baseFactor = isVictory ? 0.1 : 0.3;
    var loss = Math.floor(current * lossRatio * baseFactor);

    // 最少消耗 1%
    var minLoss = Math.floor(current * 0.01);
    loss = Math.max(loss, minLoss);
    loss = Math.min(loss, current);

    if (loss > 0) {
      Resources.removeResource('soldiers', loss);
    }

    return loss;
  }

  // 获取士兵提供的 HP 加成
  function getSoldierHpBonus() {
    var soldiers = getSoldiers();
    var elite = getEliteSoldiers();
    // 普通士兵：每100兵 +1% HP
    // 精锐士兵：每100兵 +2% HP
    var bonus = (soldiers / 100) * 0.01 + (elite / 100) * 0.02;
    return Math.min(bonus, 1.0); // 最多 +100%
  }

  // 获取所有征兵类型
  function getRecruitTypes() {
    var result = [];
    var playerLevel = State.getPlayerLevel();
    for (var key in RECRUIT_CONFIG) {
      if (RECRUIT_CONFIG.hasOwnProperty(key)) {
        var cfg = RECRUIT_CONFIG[key];
        result.push({
          id: key,
          name: cfg.name,
          icon: cfg.icon,
          soldiers: cfg.soldiersPerRecruit,
          cost: cfg.cost,
          duration: cfg.duration,
          unlockLevel: cfg.unlockLevel,
          unlocked: playerLevel >= cfg.unlockLevel,
          isElite: cfg.isElite || false
        });
      }
    }
    return result;
  }

  // 获取兵营等级配置
  function getBarracksConfig() {
    return BARRACKS_LEVELS.slice();
  }

  // 暴露到全局
  window.Barracks = {
    getBarracksLevel: getBarracksLevel,
    getSoldierCapacity: getSoldierCapacity,
    getUpgradeCost: getUpgradeCost,
    upgradeBarracks: upgradeBarracks,
    getSoldiers: getSoldiers,
    getEliteSoldiers: getEliteSoldiers,
    recruit: recruit,
    consumeSoldiers: consumeSoldiers,
    getSoldierHpBonus: getSoldierHpBonus,
    getRecruitTypes: getRecruitTypes,
    getBarracksConfig: getBarracksConfig,
    RECRUIT_CONFIG: RECRUIT_CONFIG
  };

})();
