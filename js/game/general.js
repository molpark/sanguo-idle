/* ============================================================
   general.js - 武将系统
   武将实例创建、升级、进阶、属性计算、碎片管理
   ============================================================ */

var General = (function() {
  'use strict';

  // 稀有度升级顺序
  var RARITY_ORDER = ['N', 'R', 'SR', 'SSR', 'UR'];

  // ---------- 创建武将实例 ----------

  function createGeneral(templateId, level) {
    var template = GeneralData.getGeneral(templateId);
    if (!template) return null;

    level = level || 1;

    var general = {
      uid: Utils.uid('gen'),
      templateId: templateId,
      level: level,
      xp: 0,
      rarity: template.rarity,   // 当前稀有度（进阶后会变）
      baseRarity: template.rarity, // 初始稀有度
      awakened: false,
      equipment: {
        weapon: null,
        helmet: null,
        armor: null,
        mount: null,
        book: null,
        accessory: null
      },
      skills: [
        { id: template.skill.id, name: template.skill.name, level: 1 } // 天生技能
      ],
      expPool: 0  // 经验池（用于升级）
    };

    return general;
  }

  // ---------- 获取武将模板 ----------

  function getTemplate(general) {
    return GeneralData.getGeneral(general.templateId);
  }

  // ---------- 等级上限 ----------

  function getMaxLevel() {
    // 武将等级上限 = 主帅等级 × 2
    return State.getPlayerLevel() * 2;
  }

  // 升级所需经验
  function getXpNeeded(level, rarity) {
    rarity = rarity || 'N';
    var rarityIdx = Utils.rarityIndex(rarity);
    var base = 50 + rarityIdx * 30; // 稀有度越高需要经验越多
    return Math.floor(base * Math.pow(level, 1.4));
  }

  // ---------- 升级 ----------

  function addXp(general, amount) {
    if (amount <= 0) return { leveledUp: false, levels: 0 };

    general.expPool += amount;
    var levelsGained = 0;
    var maxLevel = getMaxLevel();

    while (general.level < maxLevel) {
      var needed = getXpNeeded(general.level, general.rarity);
      if (general.expPool < needed) break;

      general.expPool -= needed;
      general.level++;
      levelsGained++;

      // 成就统计：最高等级
      if (window.Achievement && general.level > Achievement.getStat('maxGeneralLevel')) {
        Achievement.updateStat('maxGeneralLevel', general.level);
      }

      Events.emit(Events.EVENT.GENERAL_LEVEL_UP, {
        general: general,
        level: general.level,
        levelsGained: levelsGained
      });
    }

    return { leveledUp: levelsGained > 0, levels: levelsGained };
  }

  // ---------- 属性计算 ----------

  // 计算武将的五维属性（基础 + 等级成长 + 稀有度倍率 + 装备）
  function calcStats(general) {
    var template = getTemplate(general);
    if (!template) return null;

    var level = general.level;
    var rarityMult = GeneralData.getRarityMultiplier(general.rarity);
    var base = template.baseStats;
    var growth = template.growth;

    // 基础属性 = (基础值 + 成长值 × (等级-1)) × 稀有度倍率
    var force     = Math.floor((base.force     + growth.force     * (level - 1)) * rarityMult);
    var command   = Math.floor((base.command   + growth.command   * (level - 1)) * rarityMult);
    var intellect = Math.floor((base.intellect + growth.intellect * (level - 1)) * rarityMult);
    var agility   = Math.floor((base.agility   + growth.agility   * (level - 1)) * rarityMult);
    var politics  = Math.floor((base.politics  + growth.politics  * (level - 1)) * rarityMult);

    // 觉醒加成
    if (general.awakened) {
      force = Math.floor(force * AWAKEN_STAT_MULTIPLIER);
      command = Math.floor(command * AWAKEN_STAT_MULTIPLIER);
      intellect = Math.floor(intellect * AWAKEN_STAT_MULTIPLIER);
      agility = Math.floor(agility * AWAKEN_STAT_MULTIPLIER);
      politics = Math.floor(politics * AWAKEN_STAT_MULTIPLIER);
    }

    // 转生加成
    if (window.Prestige) {
      var prestigeMult = Prestige.getStatMultiplier();
      if (prestigeMult > 1) {
        force = Math.floor(force * prestigeMult);
        command = Math.floor(command * prestigeMult);
        intellect = Math.floor(intellect * prestigeMult);
        agility = Math.floor(agility * prestigeMult);
        politics = Math.floor(politics * prestigeMult);
      }
    }

    // 装备属性加成
    var equipStats = calcEquipStats(general);
    force += equipStats.force;
    command += equipStats.command;
    intellect += equipStats.intellect;
    agility += equipStats.agility;

    return {
      force: force,
      command: command,
      intellect: intellect,
      agility: agility,
      politics: politics,
      // 衍生属性
      maxHp: calcMaxHp(command, level) + equipStats.hp,
      attack: calcAttack(force, intellect, template.mainStat),
      defense: Math.floor(command * 0.8),
      critRate: calcCritRate(agility) + equipStats.critRate,
      dodgeRate: calcDodgeRate(agility) + equipStats.dodgeRate
    };
  }

  // 计算装备属性加成（不依赖 Equipment 模块，直接读 general.equipment）
  function calcEquipStats(general) {
    var stats = {
      force: 0, command: 0, intellect: 0, agility: 0,
      hp: 0, critRate: 0, dodgeRate: 0
    };

    if (!general.equipment) return stats;

    var slots = ['weapon', 'helmet', 'armor', 'mount', 'book', 'accessory'];
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var eq = general.equipment[slot];
      if (!eq || !eq.templateId) continue;

      var template = null;
      if (typeof EquipmentData !== 'undefined') {
        template = EquipmentData.getEquipment(eq.templateId);
      }
      if (!template) continue;

      var levelMult = 1 + ((eq.level || 1) - 1) * 0.1;

      for (var stat in template.stats) {
        if (template.stats.hasOwnProperty(stat) && stats.hasOwnProperty(stat)) {
          if (stat === 'critRate' || stat === 'dodgeRate') {
            stats[stat] += template.stats[stat] * levelMult;
          } else {
            stats[stat] += Math.floor(template.stats[stat] * levelMult);
          }
        }
      }
    }

    return stats;
  }

  // 最大HP = 统率 × 10 + 等级 × 20
  function calcMaxHp(command, level) {
    return Math.floor(command * 10 + level * 20);
  }

  // 攻击力 = 主属性决定
  function calcAttack(force, intellect, mainStat) {
    if (mainStat === 'intellect') {
      return Math.floor(intellect * 1.2); // 智力型以智力为攻击
    }
    return Math.floor(force * 1.0); // 其他以武力为攻击
  }

  // 暴击率 = 敏捷 × 0.1% + 基础5%
  function calcCritRate(agility) {
    return Math.min(0.8, 0.05 + agility * 0.001);
  }

  // 闪避率 = 敏捷 × 0.08% + 基础3%
  function calcDodgeRate(agility) {
    return Math.min(0.5, 0.03 + agility * 0.0008);
  }

  // ---------- 战力计算 ----------

  function calcPower(general) {
    var stats = calcStats(general);
    if (!stats) return 0;

    // 战力 = 攻击 × 2 + 防御 × 1.5 + HP × 0.3 + 敏捷 × 1 + 暴击率 × 100
    var power = stats.attack * 2 +
                stats.defense * 1.5 +
                stats.maxHp * 0.3 +
                stats.agility * 1 +
                stats.critRate * 200;

    return Math.floor(power);
  }

  // ---------- 进阶（升星/升稀有度） ----------

  function canAdvance(general) {
    // UR 是最高级
    if (general.rarity === 'UR') return false;
    // 需要达到一定等级
    var requiredLevel = getAdvanceLevelReq(general.rarity);
    if (general.level < requiredLevel) return false;
    // 需要足够碎片
    var fragmentsNeeded = GeneralData.getFragmentsForAdvance(general.rarity);
    var currentFragments = getFragments(general.templateId);
    return currentFragments >= fragmentsNeeded;
  }

  function getAdvanceLevelReq(rarity) {
    var reqs = { 'N': 10, 'R': 20, 'SR': 35, 'SSR': 50, 'UR': 99 };
    return reqs[rarity] || 99;
  }

  function advance(general) {
    if (!canAdvance(general)) return false;

    var fragmentsNeeded = GeneralData.getFragmentsForAdvance(general.rarity);
    if (!spendFragments(general.templateId, fragmentsNeeded)) return false;

    // 提升稀有度
    var currentIdx = RARITY_ORDER.indexOf(general.rarity);
    if (currentIdx < RARITY_ORDER.length - 1) {
      general.rarity = RARITY_ORDER[currentIdx + 1];
    }

    Events.emit(Events.EVENT.GENERAL_ADVANCED, {
      general: general,
      newRarity: general.rarity
    });

    // 成就/任务统计
    if (window.Achievement) {
      Achievement.addStat('totalAdvances', 1);
      Achievement.addQuestStat('advances', 1);
    }

    return true;
  }

  // ---------- 觉醒系统 ----------

  // 觉醒所需碎片数量（按初始稀有度）
  var AWAKEN_FRAGMENTS = {
    'SSR': 200,
    'UR': 300
  };

  // 觉醒所需元宝数量
  var AWAKEN_COINS = {
    'SSR': 5000,
    'UR': 10000
  };

  // 觉醒属性加成倍率
  var AWAKEN_STAT_MULTIPLIER = 1.35;

  // 检查是否可以觉醒
  function canAwaken(general) {
    if (!general) return false;
    if (general.awakened) return false;
    if (general.rarity !== 'UR') return false; // 必须 UR 稀有度

    var maxLevel = getMaxLevel();
    if (general.level < maxLevel) return false; // 必须满级

    // 检查碎片
    var baseRarity = general.baseRarity || general.rarity;
    var fragmentsNeeded = AWAKEN_FRAGMENTS[baseRarity] || 300;
    var currentFragments = getFragments(general.templateId);
    if (currentFragments < fragmentsNeeded) return false;

    // 检查元宝
    var coinsNeeded = AWAKEN_COINS[baseRarity] || 10000;
    if (window.State && State.getCoins() < coinsNeeded) return false;

    return true;
  }

  // 获取觉醒所需材料信息
  function getAwakenRequirements(general) {
    if (!general) return null;
    var baseRarity = general.baseRarity || general.rarity;
    return {
      fragments: AWAKEN_FRAGMENTS[baseRarity] || 300,
      coins: AWAKEN_COINS[baseRarity] || 10000,
      level: getMaxLevel(),
      rarity: 'UR'
    };
  }

  // 执行觉醒
  function awaken(general) {
    if (!canAwaken(general)) return false;

    var baseRarity = general.baseRarity || general.rarity;
    var fragmentsNeeded = AWAKEN_FRAGMENTS[baseRarity] || 300;
    var coinsNeeded = AWAKEN_COINS[baseRarity] || 10000;

    // 消耗材料
    if (!spendFragments(general.templateId, fragmentsNeeded)) return false;

    if (window.State) {
      if (!State.spendCoins(coinsNeeded)) {
        // 回退碎片
        addFragments(general.templateId, fragmentsNeeded);
        return false;
      }
    }

    // 标记觉醒
    general.awakened = true;

    // 触发事件
    Events.emit(Events.EVENT.GENERAL_AWAKENED, {
      general: general
    });

    // 成就统计
    if (window.Achievement) {
      Achievement.addStat('totalAwakens', 1);
    }

    return true;
  }

  // 获取觉醒属性加成倍率
  function getAwakenMultiplier(general) {
    if (general && general.awakened) {
      return AWAKEN_STAT_MULTIPLIER;
    }
    return 1.0;
  }

  // ---------- 碎片管理 ----------

  function getFragments(templateId) {
    var state = State.getState();
    return state.generalFragments[templateId] || 0;
  }

  function addFragments(templateId, amount) {
    if (amount <= 0) return;
    var state = State.getState();
    state.generalFragments[templateId] = (state.generalFragments[templateId] || 0) + amount;
  }

  function spendFragments(templateId, amount) {
    if (amount <= 0) return true;
    var state = State.getState();
    var current = state.generalFragments[templateId] || 0;
    if (current < amount) return false;
    state.generalFragments[templateId] = current - amount;
    return true;
  }

  // 碎片合成武将
  function summonFromFragments(templateId) {
    var template = GeneralData.getGeneral(templateId);
    if (!template) return null;

    var needed = GeneralData.getFragmentsForSummon(template.rarity);
    if (!spendFragments(templateId, needed)) return null;

    // 检查是否已拥有
    if (isOwned(templateId)) {
      // 已拥有则转化为碎片的一半（用于进阶）
      addFragments(templateId, Math.floor(needed / 2));
      return null;
    }

    var general = createGeneral(templateId, 1);
    addGeneral(general);
    return general;
  }

  // ---------- 武将管理 ----------

  function getAllGenerals() {
    var state = State.getState();
    return state.ownedGenerals;
  }

  function getGeneralByUid(uid) {
    var state = State.getState();
    for (var i = 0; i < state.ownedGenerals.length; i++) {
      if (state.ownedGenerals[i].uid === uid) return state.ownedGenerals[i];
    }
    return null;
  }

  function isOwned(templateId) {
    var state = State.getState();
    for (var i = 0; i < state.ownedGenerals.length; i++) {
      if (state.ownedGenerals[i].templateId === templateId) return true;
    }
    return false;
  }

  function addGeneral(general) {
    if (!general) return false;
    var state = State.getState();
    state.ownedGenerals.push(general);
    State.incrementStat('generalsRecruited', 1);

    // 成就统计
    if (window.Achievement) {
      Achievement.addStat('totalGenerals', 1);
      if (general.rarity === 'SR') Achievement.addStat('srCount', 1);
      if (general.rarity === 'SSR') Achievement.addStat('ssrCount', 1);
      if (general.rarity === 'UR') Achievement.addStat('urCount', 1);
    }

    Events.emit(Events.EVENT.GENERAL_RECRUITED, { general: general });

    return true;
  }

  // 招募获得武将（可能重复，重复转碎片）
  function recruitGeneral(templateId) {
    var template = GeneralData.getGeneral(templateId);
    if (!template) return null;

    if (isOwned(templateId)) {
      // 重复获得 → 转化为碎片
      var fragmentAmount = {
        'N': 3, 'R': 5, 'SR': 10, 'SSR': 20, 'UR': 40
      };
      var amount = fragmentAmount[template.rarity] || 5;
      addFragments(templateId, amount);
      return { type: 'duplicate', templateId: templateId, fragments: amount };
    }

    var general = createGeneral(templateId, 1);
    addGeneral(general);
    return { type: 'new', general: general };
  }

  // ---------- 排序工具 ----------

  function sortGenerals(generals, sortBy) {
    var list = generals.slice();
    sortBy = sortBy || 'power';

    list.sort(function(a, b) {
      // 先按稀有度
      var rarityDiff = Utils.rarityIndex(b.rarity) - Utils.rarityIndex(a.rarity);
      if (rarityDiff !== 0) return rarityDiff;

      // 再按排序方式
      switch (sortBy) {
        case 'level':
          return b.level - a.level;
        case 'power':
        default:
          return calcPower(b) - calcPower(a);
      }
    });

    return list;
  }

  return {
    // 创建
    createGeneral: createGeneral,
    getTemplate: getTemplate,

    // 升级
    getMaxLevel: getMaxLevel,
    getXpNeeded: getXpNeeded,
    addXp: addXp,

    // 属性
    calcStats: calcStats,
    calcPower: calcPower,

    // 进阶
    canAdvance: canAdvance,
    getAdvanceLevelReq: getAdvanceLevelReq,
    advance: advance,

    // 觉醒
    canAwaken: canAwaken,
    getAwakenRequirements: getAwakenRequirements,
    awaken: awaken,
    getAwakenMultiplier: getAwakenMultiplier,

    // 碎片
    getFragments: getFragments,
    addFragments: addFragments,
    spendFragments: spendFragments,
    summonFromFragments: summonFromFragments,

    // 管理
    getAllGenerals: getAllGenerals,
    getGeneral: getGeneralByUid,
    getGeneralByUid: getGeneralByUid,
    isOwned: isOwned,
    addGeneral: addGeneral,
    recruitGeneral: recruitGeneral,
    sortGenerals: sortGenerals
  };
})();
