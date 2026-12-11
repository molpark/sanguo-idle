/* ============================================================
   recruit.js - 招贤馆招募系统
   普通招募、高级招募、十连保底、免费次数
   ============================================================ */

var Recruit = (function() {
  'use strict';

  // 招募配置
  var CONFIG = {
    normal: {
      name: '普通招募',
      costType: 'coins',
      costSingle: 100,
      costTen: 900, // 九折
      // 各稀有度概率
      rates: {
        N:   0.62,   // 62%
        R:   0.28,   // 28%
        SR:  0.08,   // 8%
        SSR: 0.015,  // 1.5%
        UR:  0.005   // 0.5%
      },
      freeCooldown: 6 * 3600 * 1000, // 6小时免费一次
      guarantee: 'SR', // 十连保底 SR
      pityCount: 30,   // 30连保底 SSR
      pityRarity: 'SSR'
    },
    premium: {
      name: '高级招募',
      costType: 'gems',
      costSingle: 100,
      costTen: 900,
      rates: {
        N:   0.0,    // 0%
        R:   0.58,   // 58%
        SR:  0.28,   // 28%
        SSR: 0.09,   // 9%
        UR:  0.05    // 5%
      },
      freeCooldown: 12 * 3600 * 1000, // 12小时免费一次
      guarantee: 'SR', // 十连保底 SR
      pityCount: 40,   // 40连保底 UR
      pityRarity: 'UR'
    }
  };

  // 招募状态（存在 state.recruit 里）
  function getRecruitState() {
    var state = State.getState();
    if (!state.recruit) {
      state.recruit = {
        normalFreeLastTime: 0,
        premiumFreeLastTime: 0,
        normalPityCount: 0,   // 普通招募保底计数
        premiumPityCount: 0   // 高级招募保底计数
      };
    }
    return state.recruit;
  }

  // ---------- 免费招募 ----------

  function canFreeRecruit(type) {
    var cfg = CONFIG[type];
    if (!cfg) return false;
    if (!cfg.freeCooldown) return false;

    var rs = getRecruitState();
    var lastKey = type + 'FreeLastTime';
    var lastTime = rs[lastKey] || 0;
    return Date.now() - lastTime >= cfg.freeCooldown;
  }

  function getFreeCooldownRemaining(type) {
    var cfg = CONFIG[type];
    if (!cfg || !cfg.freeCooldown) return 0;

    var rs = getRecruitState();
    var lastKey = type + 'FreeLastTime';
    var lastTime = rs[lastKey] || 0;
    var elapsed = Date.now() - lastTime;
    return Math.max(0, cfg.freeCooldown - elapsed);
  }

  // ---------- 单次招募 ----------

  function recruit(type, useFree) {
    var cfg = CONFIG[type];
    if (!cfg) return null;

    var rs = getRecruitState();

    // 检查免费
    if (useFree) {
      if (!canFreeRecruit(type)) return { success: false, reason: '免费招募冷却中' };
      rs[type + 'FreeLastTime'] = Date.now();
    } else {
      // 检查货币
      if (cfg.costType === 'coins') {
        if (!State.spendCoins(cfg.costSingle)) {
          return { success: false, reason: '铜钱不足' };
        }
      } else if (cfg.costType === 'gems') {
        if (!State.spendGems(cfg.costSingle)) {
          return { success: false, reason: '元宝不足' };
        }
      }
    }

    // 抽取稀有度
    var rarity = rollRarity(cfg.rates, type, rs);

    // 从该稀有度中随机选一个武将
    var generals = GeneralData.getGeneralsByRarity(rarity);
    if (generals.length === 0) {
      // 没有该稀有度武将，降级
      rarity = downgradeRarity(rarity);
      generals = GeneralData.getGeneralsByRarity(rarity);
    }

    var templateId = Utils.pickRandom(generals);
    var result = General.recruitGeneral(templateId);

    // 成就统计
    if (window.Achievement) {
      Achievement.addStat('totalRecruits', 1);
      if (result && result.type === 'duplicate') {
        Achievement.addStat('totalFragments', result.fragments);
      }
      // 任务统计
      Achievement.addQuestStat('recruits', 1);
    }

    return {
      success: true,
      type: type,
      rarity: rarity,
      templateId: templateId,
      result: result,
      isFree: !!useFree
    };
  }

  // ---------- 十连招募 ----------

  function recruitTen(type) {
    var cfg = CONFIG[type];
    if (!cfg) return null;

    // 检查货币
    if (cfg.costType === 'coins') {
      if (!State.spendCoins(cfg.costTen)) {
        return { success: false, reason: '铜钱不足' };
      }
    } else if (cfg.costType === 'gems') {
      if (!State.spendGems(cfg.costTen)) {
        return { success: false, reason: '元宝不足' };
      }
    }

    var rs = getRecruitState();
    var results = [];
    var hasGuarantee = false;

    for (var i = 0; i < 10; i++) {
      var rarity = rollRarity(cfg.rates, type, rs);
      var generals = GeneralData.getGeneralsByRarity(rarity);
      if (generals.length === 0) {
        rarity = downgradeRarity(rarity);
        generals = GeneralData.getGeneralsByRarity(rarity);
      }

      var templateId = Utils.pickRandom(generals);
      var result = General.recruitGeneral(templateId);

      results.push({
        rarity: rarity,
        templateId: templateId,
        result: result
      });

      // 检查保底稀有度
      if (cfg.guarantee && Utils.rarityIndex(rarity) >= Utils.rarityIndex(cfg.guarantee)) {
        hasGuarantee = true;
      }
    }

    // 十连保底：如果没有达到保底稀有度，最后一个替换为保底
    if (cfg.guarantee && !hasGuarantee) {
      var guaranteeRarity = cfg.guarantee;
      var guaranteeGenerals = GeneralData.getGeneralsByRarity(guaranteeRarity);
      if (guaranteeGenerals.length > 0) {
        var guaranteeId = Utils.pickRandom(guaranteeGenerals);
        var guaranteeResult = General.recruitGeneral(guaranteeId);
        results[9] = {
          rarity: guaranteeRarity,
          templateId: guaranteeId,
          result: guaranteeResult,
          isGuarantee: true
        };
      }
    }

    return {
      success: true,
      type: type,
      results: results
    };
  }

  // ---------- 稀有度抽取 ----------

  function rollRarity(rates, type, rs) {
    var cfg = CONFIG[type];
    var pityKey = type + 'PityCount';
    var pityCount = rs[pityKey] || 0;

    // 检查是否触发保底
    if (cfg && cfg.pityCount && cfg.pityRarity && pityCount >= cfg.pityCount - 1) {
      rs[pityKey] = 0; // 重置保底计数
      return cfg.pityRarity;
    }

    var r = Math.random();
    var acc = 0;
    var rarities = ['UR', 'SSR', 'SR', 'R', 'N']; // 从高到低

    for (var i = 0; i < rarities.length; i++) {
      var rarity = rarities[i];
      var rate = rates[rarity] || 0;
      acc += rate;
      if (r < acc) {
        // 抽到了保底稀有度或更高，重置计数
        if (cfg && cfg.pityRarity && Utils.rarityIndex(rarity) <= Utils.rarityIndex(cfg.pityRarity)) {
          rs[pityKey] = 0;
        } else {
          rs[pityKey] = pityCount + 1;
        }
        return rarity;
      }
    }

    // 没抽到，计数+1
    rs[pityKey] = pityCount + 1;
    return 'N';
  }

  function downgradeRarity(rarity) {
    var order = ['UR', 'SSR', 'SR', 'R', 'N'];
    var idx = order.indexOf(rarity);
    if (idx < order.length - 1) return order[idx + 1];
    return 'N';
  }

  // ---------- 配置获取 ----------

  function getConfig(type) {
    return CONFIG[type] || null;
  }

  function getAllConfigs() {
    return CONFIG;
  }

  return {
    getConfig: getConfig,
    getAllConfigs: getAllConfigs,
    getRecruitState: getRecruitState,

    canFreeRecruit: canFreeRecruit,
    getFreeCooldownRemaining: getFreeCooldownRemaining,

    recruit: recruit,
    recruitTen: recruitTen
  };
})();
