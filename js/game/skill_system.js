// ============================================================
// 可学习技能 & 技能书系统
// ============================================================
(function() {
  'use strict';

  // 可学习技能定义
  var LEARNABLE_SKILLS = {
    // ===== 被动技能 =====
    'skill_lianyong': {
      id: 'skill_lianyong',
      name: '连营',
      icon: '🔥',
      rarity: 'SSR',
      type: 'passive',
      description: '普通攻击有30%概率造成灼烧，每回合损失5%生命，持续2回合。',
      effect: { burnChance: 0.3, burnDamage: 0.05, burnDuration: 2 }
    },
    'skill_jiangdong': {
      id: 'skill_jiangdong',
      name: '江东虎臣',
      icon: '🐯',
      rarity: 'SSR',
      type: 'passive',
      description: '生命值高于70%时，攻击力提升20%。',
      effect: { highHpAtkBonus: 0.2, highHpThreshold: 0.7 }
    },
    'skill_wushuang': {
      id: 'skill_wushuang',
      name: '无双',
      icon: '⚔️',
      rarity: 'SSR',
      type: 'passive',
      description: '暴击伤害提升50%。',
      effect: { critDamageBonus: 0.5 }
    },
    'skill_tiebi': {
      id: 'skill_tiebi',
      name: '铁壁',
      icon: '🛡️',
      rarity: 'SR',
      type: 'passive',
      description: '受到的物理伤害降低15%。',
      effect: { physDamageReduction: 0.15 }
    },
    'skill_shensu': {
      id: 'skill_shensu',
      name: '神速',
      icon: '💨',
      rarity: 'SR',
      type: 'passive',
      description: '敏捷提升20%，先手概率提高。',
      effect: { agilityBonus: 0.2 }
    },
    'skill_guixin': {
      id: 'skill_guixin',
      name: '归心',
      icon: '💚',
      rarity: 'SR',
      type: 'passive',
      description: '每回合开始时恢复5%最大生命值。',
      effect: { regenPerTurn: 0.05 }
    },
    'skill_mouduan': {
      id: 'skill_mouduan',
      name: '谋断',
      icon: '🧠',
      rarity: 'SR',
      type: 'passive',
      description: '智力提升15%，策略伤害提升10%。',
      effect: { intellectBonus: 0.15, magicDamageBonus: 0.1 }
    },
    'skill_yingyang': {
      id: 'skill_yingyang',
      name: '影袭',
      icon: '🗡️',
      rarity: 'R',
      type: 'passive',
      description: '闪避率提升5%。',
      effect: { dodgeBonus: 0.05 }
    },
    'skill_kuangbao': {
      id: 'skill_kuangbao',
      name: '狂暴',
      icon: '😤',
      rarity: 'R',
      type: 'passive',
      description: '暴击率提升5%。',
      effect: { critBonus: 0.05 }
    },
    'skill_renzhe': {
      id: 'skill_renzhe',
      name: '忍者',
      icon: '🥷',
      rarity: 'R',
      type: 'passive',
      description: '防御力提升10%。',
      effect: { defBonus: 0.1 }
    },
    // ===== 主动技能 =====
    'skill_zhenwei': {
      id: 'skill_zhenwei',
      name: '威震',
      icon: '📢',
      rarity: 'SR',
      type: 'active',
      description: '战斗第1回合，使敌方全体攻击力降低10%，持续2回合。',
      effect: { atkDownAll: 0.1, duration: 2, triggerRound: 1 }
    },
    'skill_zhanbi': {
      id: 'skill_zhanbi',
      name: '战壁',
      icon: '🏰',
      rarity: 'SR',
      type: 'active',
      description: '战斗第2回合，我方全体防御力提升20%，持续2回合。',
      effect: { defUpAll: 0.2, duration: 2, triggerRound: 2 }
    }
  };

  // 技能书物品定义
  var SKILL_BOOKS = {};
  for (var sid in LEARNABLE_SKILLS) {
    if (LEARNABLE_SKILLS.hasOwnProperty(sid)) {
      var s = LEARNABLE_SKILLS[sid];
      SKILL_BOOKS['book_' + sid] = {
        id: 'book_' + sid,
        name: s.name + '·秘卷',
        icon: '📜',
        rarity: s.rarity,
        type: 'skill_book',
        skillId: sid,
        description: '使用后可让武将学习【' + s.name + '】技能。' + s.description,
        sellPrice: s.rarity === 'SSR' ? 5000 : s.rarity === 'SR' ? 2000 : 800
      };
    }
  }

  // 获取可学习技能定义
  function getLearnableSkill(id) {
    return LEARNABLE_SKILLS[id] || null;
  }

  // 获取所有可学习技能
  function getAllLearnableSkills() {
    var result = [];
    for (var id in LEARNABLE_SKILLS) {
      if (LEARNABLE_SKILLS.hasOwnProperty(id)) {
        result.push(LEARNABLE_SKILLS[id]);
      }
    }
    return result;
  }

  // 获取技能书定义
  function getSkillBook(id) {
    return SKILL_BOOKS[id] || null;
  }

  // 获取所有技能书
  function getAllSkillBooks() {
    var result = [];
    for (var id in SKILL_BOOKS) {
      if (SKILL_BOOKS.hasOwnProperty(id)) {
        result.push(SKILL_BOOKS[id]);
      }
    }
    return result;
  }

  // 获取武将可学习的技能槽数量（根据进阶等级）
  function getLearnableSlotCount(general) {
    if (!general) return 0;
    var advance = general.advanceLevel || 0;
    // 0阶: 0个可学习槽
    // 1阶: 1个可学习槽
    // 3阶: 2个可学习槽
    // 5阶: 3个可学习槽
    if (advance >= 5) return 3;
    if (advance >= 3) return 2;
    if (advance >= 1) return 1;
    return 0;
  }

  // 获取武将已学习的技能列表
  function getLearnedSkills(general) {
    if (!general || !general.learnedSkills) return [];
    return general.learnedSkills.slice();
  }

  // 检查武将是否已学习某技能
  function hasLearnedSkill(general, skillId) {
    if (!general || !general.learnedSkills) return false;
    return general.learnedSkills.indexOf(skillId) !== -1;
  }

  // 学习技能
  function learnSkill(generalUid, skillId, bookItemId) {
    var general = General.getGeneral(generalUid);
    if (!general) return { success: false, message: '武将不存在' };

    var skill = getLearnableSkill(skillId);
    if (!skill) return { success: false, message: '技能不存在' };

    var slotCount = getLearnableSlotCount(general);
    if (slotCount === 0) {
      return { success: false, message: '武将需要进阶后才能学习技能' };
    }

    // 检查是否已经学会
    if (hasLearnedSkill(general, skillId)) {
      return { success: false, message: '已经学会该技能' };
    }

    // 检查技能书
    if (bookItemId) {
      var count = Inventory.getItemCount(bookItemId);
      if (count <= 0) return { success: false, message: '技能书不足' };
      Inventory.removeItem(bookItemId, 1);
    }

    // 初始化技能列表
    if (!general.learnedSkills) general.learnedSkills = [];

    // 如果有空位，直接学习
    if (general.learnedSkills.length < slotCount) {
      general.learnedSkills.push(skillId);
    } else {
      // 没有空位，替换最后一个（UI 层应该让玩家选择替换哪个）
      general.learnedSkills[general.learnedSkills.length - 1] = skillId;
    }

    // 触发事件
    if (window.Events) {
      Events.emit(Events.EVENT.GENERAL_SKILL_LEARNED, {
        general: general,
        skillId: skillId,
        skill: skill
      });
    }

    if (window.UI && UI.addLog) {
      UI.addLog('📚 ' + General.getTemplate(general).name + ' 学会了【' + skill.name + '】！', 'reward');
    }

    return { success: true, skill: skill };
  }

  // 遗忘技能
  function forgetSkill(generalUid, skillId) {
    var general = General.getGeneral(generalUid);
    if (!general || !general.learnedSkills) return false;

    var idx = general.learnedSkills.indexOf(skillId);
    if (idx === -1) return false;

    general.learnedSkills.splice(idx, 1);

    if (window.Events) {
      Events.emit(Events.EVENT.GENERAL_SKILL_FORGOTTEN, {
        general: general,
        skillId: skillId
      });
    }

    return true;
  }

  // 获取武将战斗时的所有技能（天生 + 已学习）
  function getBattleSkills(general) {
    var skills = [];
    var template = General.getTemplate(general);
    if (template && template.skill && template.skill.name && template.skill.name !== '无') {
      skills.push(template.skill);
    }
    var learned = getLearnedSkills(general);
    for (var i = 0; i < learned.length; i++) {
      var s = getLearnableSkill(learned[i]);
      if (s) skills.push(s);
    }
    return skills;
  }

  // 暴露到全局
  window.SkillSystem = {
    LEARNABLE_SKILLS: LEARNABLE_SKILLS,
    SKILL_BOOKS: SKILL_BOOKS,
    getLearnableSkill: getLearnableSkill,
    getAllLearnableSkills: getAllLearnableSkills,
    getSkillBook: getSkillBook,
    getAllSkillBooks: getAllSkillBooks,
    getLearnableSlotCount: getLearnableSlotCount,
    getLearnedSkills: getLearnedSkills,
    hasLearnedSkill: hasLearnedSkill,
    learnSkill: learnSkill,
    forgetSkill: forgetSkill,
    getBattleSkills: getBattleSkills
  };

})();
