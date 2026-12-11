/* ============================================================
   equipment.js - 装备系统
   装备背包、穿戴/卸下、属性加成、锻造产出
   ============================================================ */

var Equipment = (function() {
  'use strict';

  // ---------- 装备背包 ----------

  function getInventory() {
    return State.getState().inventory || [];
  }

  function addEquipment(templateId) {
    var template = EquipmentData.getEquipment(templateId);
    if (!template) return null;

    var item = {
      uid: Utils.uid('eq'),
      templateId: templateId,
      level: 1,
      obtainedAt: Date.now()
    };

    State.getState().inventory.push(item);

    // 成就统计
    if (window.Achievement) {
      Achievement.addStat('totalEquipment', 1);
      var rarity = template.rarity || 'common';
      if (rarity === 'rare') Achievement.addStat('rareEquipCount', 1);
      if (rarity === 'epic') Achievement.addStat('epicEquipCount', 1);
      if (rarity === 'legendary') Achievement.addStat('legendaryEquipCount', 1);
    }

    Events.emit(Events.EVENT.EQUIPMENT_CHANGED, { action: 'add', item: item });
    return item;
  }

  function removeFromInventory(uid) {
    var inv = getInventory();
    var idx = -1;
    for (var i = 0; i < inv.length; i++) {
      if (inv[i].uid === uid) { idx = i; break; }
    }
    if (idx < 0) return null;
    return inv.splice(idx, 1)[0];
  }

  function getByUid(uid) {
    var inv = getInventory();
    for (var i = 0; i < inv.length; i++) {
      if (inv[i].uid === uid) return inv[i];
    }
    return null;
  }

  function getInventoryBySlot(slot) {
    return getInventory().filter(function(item) {
      var t = EquipmentData.getEquipment(item.templateId);
      return t && t.slot === slot;
    });
  }

  // ---------- 武将装备 ----------
  // gen.equipment[slot] = { uid, templateId, level } 或 null

  function getEquipped(generalUid) {
    var gen = General.getGeneral(generalUid);
    if (!gen) return null;
    if (!gen.equipment) {
      gen.equipment = {
        weapon: null, helmet: null, armor: null,
        mount: null, book: null, accessory: null
      };
    }
    return gen.equipment;
  }

  function getEquippedItem(generalUid, slot) {
    var equipped = getEquipped(generalUid);
    if (!equipped) return null;
    return equipped[slot];
  }

  function equipItem(generalUid, equipmentUid) {
    var gen = General.getGeneral(generalUid);
    var item = getByUid(equipmentUid);
    if (!gen || !item) return false;

    var template = EquipmentData.getEquipment(item.templateId);
    if (!template) return false;

    if (gen.level < template.levelReq) {
      UI.addLog('⚠️ 武将等级不足，需要 Lv.' + template.levelReq, 'system');
      return false;
    }

    var equipped = getEquipped(generalUid);
    var slot = template.slot;

    // 先卸下当前装备
    if (equipped[slot]) {
      unequipItem(generalUid, slot, true);
    }

    // 从背包移除
    removeFromInventory(equipmentUid);

    // 装备上
    equipped[slot] = {
      uid: item.uid,
      templateId: item.templateId,
      level: item.level
    };

    Events.emit(Events.EVENT.EQUIPMENT_CHANGED, {
      action: 'equip', generalUid: generalUid, slot: slot, item: equipped[slot]
    });

    UI.addLog('✅ ' + General.getTemplate(gen).name + ' 装备了 ' + template.name, 'system');
    return true;
  }

  function unequipItem(generalUid, slot, silent) {
    var gen = General.getGeneral(generalUid);
    if (!gen) return false;

    var equipped = getEquipped(generalUid);
    var eqData = equipped[slot];
    if (!eqData) return false;

    var template = EquipmentData.getEquipment(eqData.templateId);

    // 放回背包
    State.getState().inventory.push({
      uid: eqData.uid,
      templateId: eqData.templateId,
      level: eqData.level,
      obtainedAt: Date.now()
    });

    equipped[slot] = null;

    Events.emit(Events.EVENT.EQUIPMENT_CHANGED, {
      action: 'unequip', generalUid: generalUid, slot: slot
    });

    if (!silent && template) {
      UI.addLog('📦 ' + General.getTemplate(gen).name + ' 卸下了 ' + template.name, 'system');
    }

    return true;
  }

  // ---------- 计算装备加成 ----------

  function calcEquipmentStats(generalUid) {
    var stats = {
      force: 0, command: 0, intellect: 0, agility: 0,
      hp: 0, critRate: 0, dodgeRate: 0
    };

    var equipped = getEquipped(generalUid);
    if (!equipped) return stats;

    var slots = ['weapon', 'helmet', 'armor', 'mount', 'book', 'accessory'];
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var eqData = equipped[slot];
      if (!eqData) continue;

      var template = EquipmentData.getEquipment(eqData.templateId);
      if (!template) continue;

      var levelMult = 1 + (eqData.level - 1) * 0.1;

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

  // ---------- 锻造产出 ----------

  function craftItem(recipeId) {
    var recipe = EquipmentData.getForgeRecipe(recipeId);
    if (!recipe) return false;

    var skillLevel = State.getSkillLevel(recipe.skill);
    if (skillLevel < recipe.skillLevelReq) {
      UI.addLog('⚠️ ' + (recipe.skill === 'forge' ? '锻造' : '工艺') + '等级不足', 'system');
      return false;
    }

    for (var mat in recipe.materials) {
      if (recipe.materials.hasOwnProperty(mat)) {
        if (Resources.getResource(mat) < recipe.materials[mat]) {
          UI.addLog('⚠️ 材料不足', 'system');
          return false;
        }
      }
    }

    for (var mat2 in recipe.materials) {
      if (recipe.materials.hasOwnProperty(mat2)) {
        Resources.spendResource(mat2, recipe.materials[mat2]);
      }
    }

    var item = addEquipment(recipe.resultId);
    if (item) {
      var template = EquipmentData.getEquipment(recipe.resultId);
      UI.addLog('🔨 锻造成功：' + template.name, 'reward');
      State.addSkillXp(recipe.skill, 10 + recipe.skillLevelReq * 2);
    }

    return !!item;
  }

  // ---------- 炼药产出 ----------

  function craftPotion(recipeId) {
    var recipes = EquipmentData.getAlchemyRecipes();
    var recipe = null;
    for (var i = 0; i < recipes.length; i++) {
      if (recipes[i].id === recipeId) { recipe = recipes[i]; break; }
    }
    if (!recipe) return false;

    var skillLevel = State.getSkillLevel('alchemy');
    if (skillLevel < recipe.skillLevelReq) {
      UI.addLog('⚠️ 炼药等级不足', 'system');
      return false;
    }

    for (var mat in recipe.materials) {
      if (recipe.materials.hasOwnProperty(mat)) {
        if (Resources.getResource(mat) < recipe.materials[mat]) {
          UI.addLog('⚠️ 材料不足', 'system');
          return false;
        }
      }
    }

    for (var mat2 in recipe.materials) {
      if (recipe.materials.hasOwnProperty(mat2)) {
        Resources.spendResource(mat2, recipe.materials[mat2]);
      }
    }

    Resources.addResource(recipe.result, recipe.amount);
    UI.addLog('⚗️ 炼药成功：' + recipe.name + ' ×' + recipe.amount, 'reward');
    State.addSkillXp('alchemy', 8 + recipe.skillLevelReq * 2);

    return true;
  }

  // ---------- 装备强化 ----------

  var MAX_ENHANCE_LEVEL = 10;

  // 获取强化成功率（level = 当前等级，强化到 level+1）
  // +1~+3: 100% / +4~+6: 80% / +7~+8: 50% / +9: 30%
  function getEnhanceRate(level) {
    if (level <= 3) return 1.0;
    if (level <= 6) return 0.8;
    if (level <= 8) return 0.5;
    return 0.3;
  }

  // 获取强化消耗
  function getEnhanceCost(templateId, level) {
    var template = EquipmentData.getEquipment(templateId);
    if (!template) return null;

    var rarityMult = { common: 1, fine: 2, rare: 4, epic: 8, legendary: 20 };
    var quality = template.quality || template.rarity || 'common';
    var mult = rarityMult[quality] || 1;

    var coinsCost = Math.floor(100 * Math.pow(1.5, level) * mult);
    var ironCost = Math.floor(5 * (level + 1) * mult);

    return { coins: coinsCost, iron: ironCost };
  }

  // 强化装备
  function enhanceEquipment(uid) {
    var item = getByUid(uid);
    if (!item) return { success: false, message: '装备不存在' };

    if (item.level >= MAX_ENHANCE_LEVEL) {
      return { success: false, message: '已达最高等级' };
    }

    var cost = getEnhanceCost(item.templateId, item.level);
    if (!cost) return { success: false, message: '装备模板错误' };

    // 检查资源
    if (State.getState().coins < cost.coins) {
      return { success: false, message: '铜钱不足' };
    }
    if (Resources.getResource('iron') < cost.iron) {
      return { success: false, message: '铁矿不足' };
    }

    // 扣除资源
    State.spendCoins(cost.coins);
    Resources.spendResource('iron', cost.iron);

    // 判定成功率
    var rate = getEnhanceRate(item.level);
    var success = Math.random() < rate;

    if (success) {
      item.level++;
      Events.emit(Events.EVENT.EQUIPMENT_CHANGED, { action: 'enhance', item: item, success: true });
      if (window.UI && UI.addLog) {
        UI.addLog('✨ 强化成功！' + EquipmentData.getEquipment(item.templateId).name + ' +' + item.level, 'reward');
      }
      return { success: true, level: item.level };
    } else {
      Events.emit(Events.EVENT.EQUIPMENT_CHANGED, { action: 'enhance', item: item, success: false });
      if (window.UI && UI.addLog) {
        UI.addLog('💔 强化失败，' + EquipmentData.getEquipment(item.templateId).name + ' 等级不变', 'warning');
      }
      return { success: false, message: '强化失败', level: item.level };
    }
  }

  // 计算强化后的属性加成
  function getEnhancedStats(item) {
    var template = EquipmentData.getEquipment(item.templateId);
    if (!template) return {};

    var level = item.level || 1;
    var mult = 1 + (level - 1) * 0.1; // 每级+10%
    var stats = {};

    for (var key in template.stats) {
      if (template.stats.hasOwnProperty(key)) {
        var val = template.stats[key];
        if (typeof val === 'number') {
          stats[key] = Math.floor(val * mult);
        } else {
          stats[key] = val; // 百分比属性直接用原值
        }
      }
    }

    return stats;
  }

  return {
    getInventory: getInventory,
    addEquipment: addEquipment,
    getByUid: getByUid,
    getInventoryBySlot: getInventoryBySlot,

    getEquipped: getEquipped,
    getEquippedItem: getEquippedItem,
    equipItem: equipItem,
    unequipItem: unequipItem,
    calcEquipmentStats: calcEquipmentStats,

    craftItem: craftItem,
    craftPotion: craftPotion,

    // 强化
    MAX_ENHANCE_LEVEL: MAX_ENHANCE_LEVEL,
    getEnhanceRate: getEnhanceRate,
    getEnhanceCost: getEnhanceCost,
    enhanceEquipment: enhanceEquipment,
    getEnhancedStats: getEnhancedStats
  };
})();
