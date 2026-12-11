/* ============================================================
   equipment_data.js - 装备数据模板
   6个部位：武器、头盔、铠甲、坐骑、兵书、饰品
   5个品质：普通(白)→精良(绿)→稀有(蓝)→史诗(紫)→传说(橙)
   ============================================================ */

var EquipmentData = (function() {
  'use strict';

  // 品质定义
  var QUALITIES = {
    common:    { name: '普通', color: '#9ca3af', tier: 1, multiplier: 1.0 },
    fine:      { name: '精良', color: '#22c55e', tier: 2, multiplier: 1.3 },
    rare:      { name: '稀有', color: '#3b82f6', tier: 3, multiplier: 1.7 },
    epic:      { name: '史诗', color: '#a855f7', tier: 4, multiplier: 2.3 },
    legendary: { name: '传说', color: '#f59e0b', tier: 5, multiplier: 3.2 }
  };

  // 部位定义
  var SLOTS = {
    weapon:    { name: '武器', icon: '⚔️', mainStat: 'force' },
    helmet:    { name: '头盔', icon: '⛑️', mainStat: 'command' },
    armor:     { name: '铠甲', icon: '🛡️', mainStat: 'command' },
    mount:     { name: '坐骑', icon: '🐴', mainStat: 'agility' },
    book:      { name: '兵书', icon: '📖', mainStat: 'intellect' },
    accessory: { name: '饰品', icon: '💎', mainStat: 'all' }
  };

  // 装备模板
  // 格式: { id, name, slot, quality, levelReq, stats: {force, command, intellect, agility, hp, critRate, dodgeRate} }
  var EQUIPMENT = [
    // ===== 武器 =====
    { id: 'bronze_sword',   name: '铜剑',     slot: 'weapon', quality: 'common',    levelReq: 1,  stats: { force: 8 } },
    { id: 'iron_sword',     name: '铁剑',     slot: 'weapon', quality: 'fine',      levelReq: 5,  stats: { force: 15 } },
    { id: 'steel_sword',    name: '钢剑',     slot: 'weapon', quality: 'rare',      levelReq: 12, stats: { force: 28 } },
    { id: 'qinggang_sword', name: '青釭剑',   slot: 'weapon', quality: 'epic',      levelReq: 25, stats: { force: 55, critRate: 0.05 } },
    { id: 'guandao',        name: '青龙偃月刀', slot: 'weapon', quality: 'legendary', levelReq: 40, stats: { force: 100, critRate: 0.08 } },
    { id: 'fangtian_ji',    name: '方天画戟', slot: 'weapon', quality: 'legendary', levelReq: 45, stats: { force: 110, agility: 15 } },

    // 智力型武器（羽扇等）
    { id: 'feather_fan',    name: '羽扇',     slot: 'weapon', quality: 'fine',      levelReq: 5,  stats: { intellect: 12 } },
    { id: 'crane_fan',      name: '鹤羽扇',   slot: 'weapon', quality: 'rare',      levelReq: 15, stats: { intellect: 25 } },
    { id: 'peacock_fan',    name: '孔雀翎扇', slot: 'weapon', quality: 'epic',      levelReq: 30, stats: { intellect: 50, agility: 10 } },

    // ===== 头盔 =====
    { id: 'cloth_cap',      name: '布帽',     slot: 'helmet', quality: 'common',    levelReq: 1,  stats: { command: 5, hp: 20 } },
    { id: 'iron_helm',      name: '铁盔',     slot: 'helmet', quality: 'fine',      levelReq: 6,  stats: { command: 12, hp: 60 } },
    { id: 'silver_helm',    name: '银盔',     slot: 'helmet', quality: 'rare',      levelReq: 15, stats: { command: 22, hp: 150 } },
    { id: 'gold_crown',     name: '金冠',     slot: 'helmet', quality: 'epic',      levelReq: 28, stats: { command: 40, hp: 350, intellect: 10 } },
    { id: 'overlord_helm',  name: '霸王盔',   slot: 'helmet', quality: 'legendary', levelReq: 42, stats: { command: 75, hp: 700, force: 15 } },

    // ===== 铠甲 =====
    { id: 'leather_armor',  name: '皮甲',     slot: 'armor',  quality: 'common',    levelReq: 1,  stats: { command: 8, hp: 30 } },
    { id: 'bronze_armor',   name: '铜甲',     slot: 'armor',  quality: 'fine',      levelReq: 5,  stats: { command: 16, hp: 80 } },
    { id: 'iron_armor',     name: '铁甲',     slot: 'armor',  quality: 'rare',      levelReq: 14, stats: { command: 30, hp: 200 } },
    { id: 'silver_armor',   name: '银甲',     slot: 'armor',  quality: 'epic',      levelReq: 26, stats: { command: 55, hp: 450 } },
    { id: 'dragon_scale',   name: '龙鳞甲',   slot: 'armor',  quality: 'legendary', levelReq: 40, stats: { command: 100, hp: 900, dodgeRate: 0.03 } },

    // ===== 坐骑 =====
    { id: 'yellow_horse',   name: '黄骠马',   slot: 'mount',  quality: 'common',    levelReq: 1,  stats: { agility: 6 } },
    { id: 'brown_horse',    name: '棕马',     slot: 'mount',  quality: 'fine',      levelReq: 5,  stats: { agility: 12 } },
    { id: 'white_horse',    name: '白马',     slot: 'mount',  quality: 'rare',      levelReq: 12, stats: { agility: 22, dodgeRate: 0.03 } },
    { id: 'dilu',           name: '的卢',     slot: 'mount',  quality: 'epic',      levelReq: 25, stats: { agility: 45, dodgeRate: 0.06 } },
    { id: 'chitu',          name: '赤兔',     slot: 'mount',  quality: 'legendary', levelReq: 40, stats: { agility: 80, dodgeRate: 0.1, force: 10 } },

    // ===== 兵书 =====
    { id: 'sun_tzu',        name: '孙子兵法', slot: 'book',   quality: 'fine',      levelReq: 3,  stats: { intellect: 10, command: 5 } },
    { id: 'liu_tao',        name: '六韬',     slot: 'book',   quality: 'rare',      levelReq: 12, stats: { intellect: 22, command: 10 } },
    { id: 'san_lue',        name: '三略',     slot: 'book',   quality: 'rare',      levelReq: 15, stats: { intellect: 20, command: 12 } },
    { id: 'taiping',        name: '太平要术', slot: 'book',   quality: 'epic',      levelReq: 28, stats: { intellect: 50, hp: 100 } },
    { id: 'book_of_change', name: '易经',     slot: 'book',   quality: 'legendary', levelReq: 42, stats: { intellect: 85, command: 30, critRate: 0.05 } },

    // ===== 饰品 =====
    { id: 'bronze_seal',    name: '铜印',     slot: 'accessory', quality: 'common',  levelReq: 1,  stats: { force: 3, intellect: 3, command: 3 } },
    { id: 'jade_disk',      name: '玉璧',     slot: 'accessory', quality: 'fine',    levelReq: 8,  stats: { force: 8, intellect: 8, command: 8, agility: 5 } },
    { id: 'jade_pendant',   name: '玉佩',     slot: 'accessory', quality: 'rare',    levelReq: 18, stats: { force: 15, intellect: 15, command: 15, agility: 10, hp: 80 } },
    { id: 'imperial_seal',  name: '玉玺',     slot: 'accessory', quality: 'epic',    levelReq: 32, stats: { force: 30, intellect: 30, command: 30, agility: 20, hp: 200 } },
    { id: 'dilu_tear',      name: '的卢之泪', slot: 'accessory', quality: 'legendary', levelReq: 45, stats: { force: 55, intellect: 55, command: 55, agility: 40, hp: 500, critRate: 0.05, dodgeRate: 0.05 } }
  ];

  // 锻造配方：消耗材料制作装备
  var FORGE_RECIPES = [
    // 武器
    { id: 'forge_bronze_sword', resultId: 'bronze_sword', skill: 'forge', skillLevelReq: 1,
      materials: { ironOre: 5, wood: 3 } },
    { id: 'forge_iron_sword', resultId: 'iron_sword', skill: 'forge', skillLevelReq: 5,
      materials: { ironOre: 12, wood: 5, copperOre: 3 } },
    { id: 'forge_steel_sword', resultId: 'steel_sword', skill: 'forge', skillLevelReq: 12,
      materials: { ironOre: 25, steelBar: 5, wood: 10 } },
    { id: 'forge_feather_fan', resultId: 'feather_fan', skill: 'craft', skillLevelReq: 3,
      materials: { leather: 5, sinew: 3, wood: 2 } },
    { id: 'forge_crane_fan', resultId: 'crane_fan', skill: 'craft', skillLevelReq: 10,
      materials: { leather: 12, sinew: 8, jade: 2 } },

    // 头盔
    { id: 'forge_cloth_cap', resultId: 'cloth_cap', skill: 'craft', skillLevelReq: 1,
      materials: { leather: 3, wood: 2 } },
    { id: 'forge_iron_helm', resultId: 'iron_helm', skill: 'forge', skillLevelReq: 4,
      materials: { ironOre: 10, leather: 3 } },
    { id: 'forge_silver_helm', resultId: 'silver_helm', skill: 'forge', skillLevelReq: 14,
      materials: { silverOre: 8, ironOre: 15, leather: 5 } },

    // 铠甲
    { id: 'forge_leather_armor', resultId: 'leather_armor', skill: 'craft', skillLevelReq: 2,
      materials: { leather: 8, sinew: 4 } },
    { id: 'forge_iron_armor', resultId: 'iron_armor', skill: 'forge', skillLevelReq: 10,
      materials: { ironOre: 20, leather: 6, copperOre: 5 } },
    { id: 'forge_bronze_armor', resultId: 'bronze_armor', skill: 'forge', skillLevelReq: 6,
      materials: { copperOre: 12, leather: 5, ironOre: 5 } },

    // 坐骑（通过狩猎获得，这里只做饲料/训练道具）

    // 饰品
    { id: 'forge_bronze_seal', resultId: 'bronze_seal', skill: 'craft', skillLevelReq: 3,
      materials: { copperOre: 5, jade: 1 } },
    { id: 'forge_jade_disk', resultId: 'jade_disk', skill: 'craft', skillLevelReq: 8,
      materials: { jade: 5, silverOre: 3 } },
    { id: 'forge_jade_pendant', resultId: 'jade_pendant', skill: 'craft', skillLevelReq: 16,
      materials: { jade: 12, goldOre: 3, silverOre: 5 } }
  ];

  // 炼药配方
  var ALCHEMY_RECIPES = [
    { id: 'hp_potion_small',  name: '小回血丹', result: 'hpPotion', amount: 1, skill: 'alchemy', skillLevelReq: 1,
      materials: { herb: 3 }, duration: 5 },
    { id: 'hp_potion_mid',    name: '中回血丹', result: 'hpPotion', amount: 3, skill: 'alchemy', skillLevelReq: 8,
      materials: { herb: 10, grain: 5 }, duration: 8 },
    { id: 'atk_potion',       name: '攻击丹',   result: 'atkPotion', amount: 1, skill: 'alchemy', skillLevelReq: 5,
      materials: { herb: 8, sinew: 3 }, duration: 6 },
    { id: 'def_potion',       name: '防御丹',   result: 'defPotion', amount: 1, skill: 'alchemy', skillLevelReq: 6,
      materials: { herb: 8, leather: 3 }, duration: 6 },
    { id: 'exp_potion',       name: '经验丹',   result: 'expPotion', amount: 1, skill: 'alchemy', skillLevelReq: 12,
      materials: { herb: 20, jade: 2 }, duration: 12 },
    { id: 'revive_potion',    name: '复活丹',   result: 'revivePotion', amount: 1, skill: 'alchemy', skillLevelReq: 20,
      materials: { herb: 50, goldOre: 3, jade: 5 }, duration: 20 }
  ];

  // ---------- 对外接口 ----------

  function getEquipment(id) {
    for (var i = 0; i < EQUIPMENT.length; i++) {
      if (EQUIPMENT[i].id === id) return EQUIPMENT[i];
    }
    return null;
  }

  function getAllEquipment() {
    return EQUIPMENT;
  }

  function getEquipmentBySlot(slot) {
    return EQUIPMENT.filter(function(e) { return e.slot === slot; });
  }

  function getEquipmentByQuality(quality) {
    return EQUIPMENT.filter(function(e) { return e.quality === quality; });
  }

  function getQualityInfo(quality) {
    return QUALITIES[quality] || QUALITIES.common;
  }

  function getSlotInfo(slot) {
    return SLOTS[slot] || null;
  }

  function getAllQualities() { return QUALITIES; }
  function getAllSlots() { return SLOTS; }

  function getForgeRecipes() { return FORGE_RECIPES; }
  function getAlchemyRecipes() { return ALCHEMY_RECIPES; }

  function getForgeRecipe(id) {
    for (var i = 0; i < FORGE_RECIPES.length; i++) {
      if (FORGE_RECIPES[i].id === id) return FORGE_RECIPES[i];
    }
    return null;
  }

  return {
    getEquipment: getEquipment,
    getAllEquipment: getAllEquipment,
    getEquipmentBySlot: getEquipmentBySlot,
    getEquipmentByQuality: getEquipmentByQuality,
    getQualityInfo: getQualityInfo,
    getSlotInfo: getSlotInfo,
    getAllQualities: getAllQualities,
    getAllSlots: getAllSlots,
    getForgeRecipes: getForgeRecipes,
    getAlchemyRecipes: getAlchemyRecipes,
    getForgeRecipe: getForgeRecipe
  };
})();
