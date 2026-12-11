/* ============================================================
   resources.js - 资源管理系统
   所有资源的增删改查，触发事件通知 UI 刷新
   ============================================================ */

var Resources = (function() {
  'use strict';

  // 资源定义：显示名、图标、是否在顶部栏显示
  var RESOURCE_DEFS = {
    // 基础资源
    grain:    { name: '粮食', icon: '🌾', showInTop: true },
    wood:     { name: '木材', icon: '🪵', showInTop: true },
    ironOre:  { name: '铁矿', icon: '⛏️', showInTop: false },
    copperOre:{ name: '铜矿', icon: '🟤', showInTop: false },
    silverOre:{ name: '银矿', icon: '⚪', showInTop: false },
    goldOre:  { name: '金矿', icon: '🟡', showInTop: false },
    jade:     { name: '玉石', icon: '💎', showInTop: false },
    leather:  { name: '皮革', icon: '🟫', showInTop: false },
    sinew:    { name: '兽筋', icon: '🦴', showInTop: false },
    herb:     { name: '药材', icon: '🌿', showInTop: false },
    feed:     { name: '饲料', icon: '🌾', showInTop: false },

    // 加工材料
    ironBar:    { name: '铁锭', icon: '🔩', showInTop: false },
    copperBar:  { name: '铜锭', icon: '🟠', showInTop: false },
    steelBar:   { name: '钢锭', icon: '⚙️', showInTop: false },
    silverBar:  { name: '银锭', icon: '🥈', showInTop: false },
    goldBar:    { name: '金锭', icon: '🥇', showInTop: false },

    // 士兵
    soldiers:       { name: '士兵', icon: '⚔️', showInTop: false },
    eliteSoldiers:  { name: '精锐', icon: '🛡️', showInTop: false },

    // 消耗品
    hpPotion:     { name: 'HP药', icon: '❤️', showInTop: false },
    atkPotion:    { name: '攻击丹', icon: '⚔️', showInTop: false },
    defPotion:    { name: '防御丹', icon: '🛡️', showInTop: false },
    expPotion:    { name: '经验丹', icon: '⭐', showInTop: false },
    revivePotion: { name: '复活丹', icon: '💫', showInTop: false }
  };

  // ---------- 获取资源信息 ----------

  function getDef(resName) {
    return RESOURCE_DEFS[resName] || { name: resName, icon: '❓', showInTop: false };
  }

  function getAllDefs() {
    return RESOURCE_DEFS;
  }

  // ---------- 资源读写 ----------

  function getResource(resName) {
    var state = State.getState();
    if (resName === 'coins') return state.coins;
    if (resName === 'gems') return state.gems;
    return state.resources[resName] || 0;
  }

  function setResource(resName, amount) {
    var state = State.getState();
    if (resName === 'coins') {
      state.coins = amount;
    } else if (resName === 'gems') {
      state.gems = amount;
    } else {
      state.resources[resName] = amount;
    }
    Events.emit(Events.EVENT.RESOURCE_CHANGED, {
      type: resName,
      amount: 0,
      total: amount
    });
  }

  // 增加资源，返回实际增加量
  function addResource(resName, amount) {
    if (amount <= 0) return 0;

    var state = State.getState();
    var before = 0;

    if (resName === 'coins') {
      before = state.coins;
      state.coins += amount;
      state.stats.totalCoinsEarned += amount;
      if (window.Achievement) {
        Achievement.updateStat('totalCoinsEarned', state.stats.totalCoinsEarned);
      }
    } else if (resName === 'gems') {
      before = state.gems;
      state.gems += amount;
      if (window.Achievement) {
        Achievement.addStat('totalGemsEarned', amount);
      }
    } else {
      before = state.resources[resName] || 0;
      state.resources[resName] = before + amount;
    }

    Events.emit(Events.EVENT.RESOURCE_CHANGED, {
      type: resName,
      amount: amount,
      total: before + amount
    });

    return amount;
  }

  // 消耗资源，返回是否成功
  function spendResource(resName, amount) {
    if (amount <= 0) return true;

    var state = State.getState();
    var current = 0;

    if (resName === 'coins') {
      current = state.coins;
    } else if (resName === 'gems') {
      current = state.gems;
    } else {
      current = state.resources[resName] || 0;
    }

    if (current < amount) return false;

    if (resName === 'coins') {
      state.coins -= amount;
    } else if (resName === 'gems') {
      state.gems -= amount;
    } else {
      state.resources[resName] -= amount;
    }

    Events.emit(Events.EVENT.RESOURCE_CHANGED, {
      type: resName,
      amount: -amount,
      total: current - amount
    });

    return true;
  }

  // 批量检查资源是否足够
  function canAfford(costs) {
    for (var res in costs) {
      if (costs.hasOwnProperty(res)) {
        if (getResource(res) < costs[res]) return false;
      }
    }
    return true;
  }

  // 批量消耗资源
  function spendBatch(costs) {
    // 先检查
    if (!canAfford(costs)) return false;

    // 再扣除
    for (var res in costs) {
      if (costs.hasOwnProperty(res)) {
        spendResource(res, costs[res]);
      }
    }
    return true;
  }

  // 批量增加资源
  function addBatch(rewards) {
    var changes = {};
    for (var res in rewards) {
      if (rewards.hasOwnProperty(res)) {
        var added = addResource(res, rewards[res]);
        if (added > 0) changes[res] = added;
      }
    }
    // 批量事件（UI 可以合并刷新）
    Events.emit(Events.EVENT.RESOURCES_BATCH, changes);
    return changes;
  }

  // ---------- 飘字通知 ----------

  function showFloatText(text, x, y, type) {
    type = type || 'gain';
    Events.emit(Events.EVENT.SHOW_FLOAT_TEXT, {
      text: text,
      x: x,
      y: y,
      type: type
    });
  }

  // ---------- 格式化资源显示 ----------

  function formatResource(resName, amount) {
    var def = getDef(resName);
    return def.icon + ' ' + Utils.formatNumber(amount);
  }

  return {
    getDef: getDef,
    getAllDefs: getAllDefs,
    getResource: getResource,
    setResource: setResource,
    addResource: addResource,
    spendResource: spendResource,
    canAfford: canAfford,
    spendBatch: spendBatch,
    addBatch: addBatch,
    showFloatText: showFloatText,
    formatResource: formatResource
  };
})();
