/* ============================================================
   skills.js - 内政技能定义
   屯田/采矿/狩猎 三个采集技能，以及对应的动作列表
   ============================================================ */

var Skills = (function() {
  'use strict';

  // 技能定义
  var SKILL_DEFS = {
    farm: {
      name: '屯田',
      icon: '🌾',
      description: '种植粮食和砍伐木材，是发展的基础',
      category: 'gather'
    },
    mining: {
      name: '采矿',
      icon: '⛏️',
      description: '开采各种矿石，用于锻造装备',
      category: 'gather'
    },
    hunting: {
      name: '狩猎',
      icon: '🏹',
      description: '打猎获取皮革、药材等材料',
      category: 'gather'
    },
    forge: {
      name: '锻造',
      icon: '🔨',
      description: '锻造武器、铠甲、头盔',
      category: 'craft'
    },
    craft: {
      name: '工艺',
      icon: '🧵',
      description: '制作皮甲、饰品、旗帜',
      category: 'craft'
    },
    alchemy: {
      name: '炼药',
      icon: '⚗️',
      description: '炼制各种丹药和药水',
      category: 'craft'
    }
  };

  // 屯田动作列表
  var FARM_ACTIONS = [
    {
      id: 'grow_grain',
      name: '种植粮食',
      icon: '🌾',
      description: '在田间种植粮食作物',
      baseDuration: 3, // 秒
      levelReq: 1,
      skillXp: 3,
      playerXp: 1,
      rewards: { grain: 2 },
      // 等级加成：每级 +10% 产出
      levelBonus: { grain: 0.1 }
    },
    {
      id: 'chop_wood',
      name: '砍伐木材',
      icon: '🪓',
      description: '上山砍伐木材',
      baseDuration: 4,
      levelReq: 1,
      skillXp: 4,
      playerXp: 1,
      rewards: { wood: 2 },
      levelBonus: { wood: 0.1 }
    },
    {
      id: 'harvest',
      name: '丰收',
      icon: '🌻',
      description: '大规模收获，同时获得粮食和木材',
      baseDuration: 8,
      levelReq: 5,
      skillXp: 10,
      playerXp: 3,
      rewards: { grain: 5, wood: 3 },
      levelBonus: { grain: 0.12, wood: 0.1 }
    },
    {
      id: 'rice_farming',
      name: '水田种稻',
      icon: '🍚',
      description: '水田种植高产水稻',
      baseDuration: 12,
      levelReq: 10,
      skillXp: 18,
      playerXp: 5,
      rewards: { grain: 12, herb: 1 },
      levelBonus: { grain: 0.15, herb: 0.05 }
    },
    {
      id: 'lumber_camp',
      name: '伐木营',
      icon: '🏕️',
      description: '建立伐木营地，大量产出木材',
      baseDuration: 15,
      levelReq: 15,
      skillXp: 25,
      playerXp: 7,
      rewards: { wood: 15, grain: 3 },
      levelBonus: { wood: 0.15, grain: 0.08 }
    },
    {
      id: 'granary',
      name: '屯田大丰收',
      icon: '🏯',
      description: '组织大规模屯田，海量产出',
      baseDuration: 30,
      levelReq: 25,
      skillXp: 60,
      playerXp: 15,
      rewards: { grain: 40, wood: 20, feed: 5 },
      levelBonus: { grain: 0.2, wood: 0.15, feed: 0.1 }
    }
  ];

  // 采矿动作列表
  var MINING_ACTIONS = [
    {
      id: 'mine_iron',
      name: '开采铁矿',
      icon: '⛏️',
      description: '开采基础铁矿石',
      baseDuration: 5,
      levelReq: 1,
      skillXp: 5,
      playerXp: 2,
      rewards: { ironOre: 2 },
      levelBonus: { ironOre: 0.1 }
    },
    {
      id: 'mine_copper',
      name: '开采铜矿',
      icon: '🟤',
      description: '开采铜矿石',
      baseDuration: 6,
      levelReq: 3,
      skillXp: 7,
      playerXp: 2,
      rewards: { copperOre: 2, ironOre: 1 },
      levelBonus: { copperOre: 0.1, ironOre: 0.05 }
    },
    {
      id: 'mine_silver',
      name: '开采银矿',
      icon: '⚪',
      description: '开采珍贵的银矿石',
      baseDuration: 10,
      levelReq: 8,
      skillXp: 15,
      playerXp: 4,
      rewards: { silverOre: 2, ironOre: 3 },
      levelBonus: { silverOre: 0.1, ironOre: 0.08 }
    },
    {
      id: 'mine_gold',
      name: '开采金矿',
      icon: '🟡',
      description: '开采稀有的金矿石',
      baseDuration: 20,
      levelReq: 15,
      skillXp: 35,
      playerXp: 8,
      rewards: { goldOre: 2, silverOre: 3 },
      levelBonus: { goldOre: 0.12, silverOre: 0.08 }
    },
    {
      id: 'jade_mining',
      name: '采玉',
      icon: '💎',
      description: '深山中开采珍贵玉石',
      baseDuration: 25,
      levelReq: 20,
      skillXp: 50,
      playerXp: 12,
      rewards: { jade: 1, goldOre: 1, silverOre: 2 },
      levelBonus: { jade: 0.1, goldOre: 0.08, silverOre: 0.06 }
    },
    {
      id: 'deep_mine',
      name: '深层矿脉',
      icon: '🏔️',
      description: '深入矿脉开采，各种矿石都有产出',
      baseDuration: 40,
      levelReq: 30,
      skillXp: 90,
      playerXp: 20,
      rewards: { ironOre: 20, copperOre: 10, silverOre: 5, goldOre: 2, jade: 1 },
      levelBonus: { ironOre: 0.15, copperOre: 0.12, silverOre: 0.1, goldOre: 0.08, jade: 0.06 }
    }
  ];

  // 狩猎动作列表
  var HUNTING_ACTIONS = [
    {
      id: 'hunt_small',
      name: '捕猎野兔',
      icon: '🐇',
      description: '捕猎小型动物获取皮革',
      baseDuration: 4,
      levelReq: 1,
      skillXp: 4,
      playerXp: 1,
      rewards: { leather: 1, grain: 1 },
      levelBonus: { leather: 0.1 }
    },
    {
      id: 'gather_herb',
      name: '采集药材',
      icon: '🌿',
      description: '在山林中采集草药',
      baseDuration: 5,
      levelReq: 2,
      skillXp: 5,
      playerXp: 2,
      rewards: { herb: 2 },
      levelBonus: { herb: 0.1 }
    },
    {
      id: 'hunt_deer',
      name: '猎鹿',
      icon: '🦌',
      description: '猎取野鹿，获得皮革和兽筋',
      baseDuration: 8,
      levelReq: 5,
      skillXp: 10,
      playerXp: 3,
      rewards: { leather: 3, sinew: 1 },
      levelBonus: { leather: 0.1, sinew: 0.08 }
    },
    {
      id: 'tame_horse',
      name: '驯养野马',
      icon: '🐴',
      description: '驯服野马，获得坐骑饲料',
      baseDuration: 12,
      levelReq: 10,
      skillXp: 18,
      playerXp: 5,
      rewards: { feed: 5, leather: 2 },
      levelBonus: { feed: 0.12, leather: 0.08 }
    },
    {
      id: 'hunt_boar',
      name: '猎杀野猪',
      icon: '🐗',
      description: '组队猎杀凶猛野猪',
      baseDuration: 15,
      levelReq: 15,
      skillXp: 28,
      playerXp: 7,
      rewards: { leather: 6, sinew: 3, herb: 2 },
      levelBonus: { leather: 0.12, sinew: 0.1, herb: 0.08 }
    },
    {
      id: 'hunt_tiger',
      name: '打虎',
      icon: '🐅',
      description: '猎杀猛虎，获得珍贵材料',
      baseDuration: 30,
      levelReq: 25,
      skillXp: 70,
      playerXp: 15,
      rewards: { leather: 15, sinew: 8, herb: 5, feed: 3 },
      levelBonus: { leather: 0.15, sinew: 0.12, herb: 0.1, feed: 0.08 }
    }
  ];

  // 技能 → 动作列表 映射
  var SKILL_ACTIONS = {
    farm: FARM_ACTIONS,
    mining: MINING_ACTIONS,
    hunting: HUNTING_ACTIONS
  };

  // ---------- 对外接口 ----------

  function getSkillDef(skillName) {
    return SKILL_DEFS[skillName] || null;
  }

  function getAllSkillDefs() {
    return SKILL_DEFS;
  }

  // 获取某个技能的所有动作
  function getSkillActions(skillName) {
    return SKILL_ACTIONS[skillName] || [];
  }

  // 获取某个技能中已解锁的动作
  function getUnlockedActions(skillName) {
    var actions = getSkillActions(skillName);
    var skillLevel = State.getSkillLevel(skillName);
    return actions.filter(function(a) {
      return skillLevel >= a.levelReq;
    });
  }

  // 获取单个动作定义
  function getAction(skillName, actionId) {
    var actions = getSkillActions(skillName);
    for (var i = 0; i < actions.length; i++) {
      if (actions[i].id === actionId) return actions[i];
    }
    return null;
  }

  // 计算动作的实际产出（考虑技能等级加成）
  function calcActionRewards(action, skillLevel) {
    skillLevel = skillLevel || 1;
    var rewards = {};
    var bonus = action.levelBonus || {};

    for (var res in action.rewards) {
      if (action.rewards.hasOwnProperty(res)) {
        var base = action.rewards[res];
        var levelBonus = bonus[res] || 0;
        // 每级加成，向下取整
        rewards[res] = Math.floor(base * (1 + levelBonus * (skillLevel - 1)));
      }
    }

    return rewards;
  }

  // 计算动作实际耗时（考虑技能等级减少时间，每级 -1%，最多 -50%）
  function calcActionDuration(action, skillLevel) {
    skillLevel = skillLevel || 1;
    var reduction = Math.min(0.5, (skillLevel - 1) * 0.01);
    return Math.max(1, Math.floor(action.baseDuration * (1 - reduction) * 1000) / 1000);
  }

  return {
    getSkillDef: getSkillDef,
    getAllSkillDefs: getAllSkillDefs,
    getSkillActions: getSkillActions,
    getUnlockedActions: getUnlockedActions,
    getAction: getAction,
    calcActionRewards: calcActionRewards,
    calcActionDuration: calcActionDuration
  };
})();
