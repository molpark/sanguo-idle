// ============================================================
// 阵型系统 - 阵型定义与效果
// ============================================================
(function() {
  'use strict';

  // 阵型定义
  // bonus: 全体属性加成百分比
  // desc: 阵型描述
  // unlocked: 是否默认解锁
  var FORMATIONS = [
    {
      id: 'yulin',
      name: '鱼鳞阵',
      icon: '🐟',
      desc: '均衡阵型，全体攻防速小幅提升。',
      unlocked: true,
      unlockLevel: 1,
      bonus: {
        atk: 0.05,
        def: 0.05,
        hp: 0.05
      }
    },
    {
      id: 'heyi',
      name: '鹤翼阵',
      icon: '🦅',
      desc: '攻击阵型，大幅提升攻击与暴击，但防御下降。',
      unlocked: false,
      unlockLevel: 10,
      bonus: {
        atk: 0.15,
        critRate: 0.05,
        agility: 0.05,
        def: -0.10
      }
    },
    {
      id: 'zhuixing',
      name: '锥形阵',
      icon: '🔺',
      desc: '防御阵型，大幅提升生命与防御，但攻击下降。',
      unlocked: false,
      unlockLevel: 15,
      bonus: {
        hp: 0.20,
        def: 0.15,
        dodgeRate: 0.03,
        atk: -0.08
      }
    },
    {
      id: 'changshe',
      name: '长蛇阵',
      icon: '🐍',
      desc: '速度阵型，大幅提升敏捷与闪避，适合先手控制。',
      unlocked: false,
      unlockLevel: 25,
      bonus: {
        agility: 0.20,
        dodgeRate: 0.06,
        critRate: 0.03,
        hp: -0.05
      }
    },
    {
      id: 'fangyuan',
      name: '方圆阵',
      icon: '⬜',
      desc: '极致防御，防御与生命大幅提升，攻击大幅下降。',
      unlocked: false,
      unlockLevel: 35,
      bonus: {
        def: 0.25,
        hp: 0.15,
        atk: -0.15
      }
    },
    {
      id: 'yanxing',
      name: '雁行阵',
      icon: '🦢',
      desc: '远程输出阵型，智力与技能触发率提升。',
      unlocked: false,
      unlockLevel: 30,
      bonus: {
        intellect: 0.15,
        critRate: 0.04,
        agility: 0.05,
        def: -0.05
      }
    }
  ];

  // 获取所有阵型
  function getAllFormations() {
    return FORMATIONS;
  }

  function getFormation(id) {
    for (var i = 0; i < FORMATIONS.length; i++) {
      if (FORMATIONS[i].id === id) return FORMATIONS[i];
    }
    return null;
  }

  // 获取当前阵型
  function getCurrentFormation() {
    var state = State.getState();
    var fid = state.formation.active || 'yulin';
    return getFormation(fid) || FORMATIONS[0];
  }

  // 设置当前阵型
  function setFormation(id) {
    var f = getFormation(id);
    if (!f) return false;

    // 检查是否解锁
    if (!isUnlocked(id)) return false;

    State.getState().formation.active = id;
    Events.emit(Events.EVENT.FORMATION_CHANGED, { formationId: id });
    return true;
  }

  // 检查阵型是否解锁
  function isUnlocked(id) {
    var f = getFormation(id);
    if (!f) return false;
    if (f.unlocked) return true;

    var playerLevel = State.getPlayerLevel();
    return playerLevel >= f.unlockLevel;
  }

  // 获取已解锁的阵型列表
  function getUnlockedFormations() {
    var result = [];
    for (var i = 0; i < FORMATIONS.length; i++) {
      if (isUnlocked(FORMATIONS[i].id)) {
        result.push(FORMATIONS[i]);
      }
    }
    return result;
  }

  // 获取当前阵型的属性加成
  function getCurrentBonus() {
    var f = getCurrentFormation();
    return f ? f.bonus || {} : {};
  }

  // ============================================================
  // 上阵人数解锁（随主帅等级）
  // ============================================================
  // 解锁等级配置：等级 -> 最大上阵人数
  var SLOT_UNLOCK_LEVELS = [
    { level: 1,  slots: 3 },  // 开局：前排3人
    { level: 5,  slots: 4 },  // 5级：+后排1
    { level: 10, slots: 5 },  // 10级：+后排2
    { level: 15, slots: 6 }   // 15级：全部6人
  ];

  // 获取当前最大上阵人数
  function getMaxSlots() {
    var playerLevel = State.getPlayerLevel();
    var max = 3;
    for (var i = 0; i < SLOT_UNLOCK_LEVELS.length; i++) {
      if (playerLevel >= SLOT_UNLOCK_LEVELS[i].level) {
        max = SLOT_UNLOCK_LEVELS[i].slots;
      }
    }
    return max;
  }

  // 获取下一次解锁的等级和人数
  function getNextUnlock() {
    var playerLevel = State.getPlayerLevel();
    for (var i = 0; i < SLOT_UNLOCK_LEVELS.length; i++) {
      if (playerLevel < SLOT_UNLOCK_LEVELS[i].level) {
        return SLOT_UNLOCK_LEVELS[i];
      }
    }
    return null;
  }

  // 检查某个位置是否解锁
  // positionIndex: 0-5 (0-2前排, 3-5后排)
  function isSlotUnlocked(positionIndex) {
    var maxSlots = getMaxSlots();
    return positionIndex < maxSlots;
  }

  // 获取当前已上阵人数
  function getActiveSlotCount() {
    var f = State.getState().formation;
    var count = 0;
    var all = (f.frontRow || []).concat(f.backRow || []);
    for (var i = 0; i < all.length; i++) {
      if (all[i]) count++;
    }
    return count;
  }

  // 检查是否还能上阵（未达上限）
  function canAddMore() {
    return getActiveSlotCount() < getMaxSlots();
  }

  // 获取解锁等级配置（UI用）
  function getSlotUnlockConfig() {
    return SLOT_UNLOCK_LEVELS.slice();
  }

  // 暴露到全局
  window.Formation = {
    getAllFormations: getAllFormations,
    getFormation: getFormation,
    getCurrentFormation: getCurrentFormation,
    setFormation: setFormation,
    isUnlocked: isUnlocked,
    getUnlockedFormations: getUnlockedFormations,
    getCurrentBonus: getCurrentBonus,
    // 上阵人数
    getMaxSlots: getMaxSlots,
    getNextUnlock: getNextUnlock,
    isSlotUnlocked: isSlotUnlocked,
    getActiveSlotCount: getActiveSlotCount,
    canAddMore: canAddMore,
    getSlotUnlockConfig: getSlotUnlockConfig
  };

})();
