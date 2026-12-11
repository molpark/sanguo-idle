// ============================================================
// 羁绊系统 - 武将羁绊数据与计算
// ============================================================
(function() {
  'use strict';

  // 羁绊定义
  // requiredGenerals: 需要的武将 templateId 列表
  // minCount: 最少需要几个才能激活
  // bonus: 属性加成百分比 { force, command, intellect, agility, hp, atk, def, critRate, dodgeRate }
  // special: 特殊效果 { skillTriggerRate, fireDamageBonus, critDamageBonus, regenPerTurn }
  // targetGenerals: 可选，只对特定武将生效的加成
  var BONDS = [
    // ===== 五虎上将（核心羁绊）=====
    {
      id: 'wuhu',
      name: '五虎上将',
      desc: '关羽、张飞、赵云、马超、黄忠中3人及以上同时上阵，全体攻击+12%，暴击率+8%',
      requiredGenerals: ['guanyu', 'zhangfei', 'zhaoyun', 'machao', 'huangzhong'],
      minCount: 3,
      bonus: { atk: 0.12, critRate: 0.08 },
      rarity: 'legendary'
    },
    // ===== 桃园结义 =====
    {
      id: 'taoyuan',
      name: '桃园结义',
      desc: '关羽、张飞同时上阵，全体生命+12%，防御+8%',
      requiredGenerals: ['guanyu', 'zhangfei'],
      minCount: 2,
      bonus: { hp: 0.12, def: 0.08 },
      rarity: 'epic'
    },
    // ===== 魏武霸业 =====
    {
      id: 'weiwubaye',
      name: '魏武霸业',
      desc: '曹操、夏侯惇、张辽、郭嘉、许褚中3人及以上同时上阵，全体攻击+10%，生命+10%',
      requiredGenerals: ['caocao', 'xiahoudun', 'zhangliao', 'guojia', 'xuchu'],
      minCount: 3,
      bonus: { atk: 0.10, hp: 0.10 },
      rarity: 'epic'
    },
    // ===== 江东虎臣 =====
    {
      id: 'jiangdonghuchen',
      name: '江东虎臣',
      desc: '太史慈、甘宁同时上阵，全体敏捷+15%，闪避率+5%',
      requiredGenerals: ['taishi', 'ganning'],
      minCount: 2,
      bonus: { agility: 0.15, dodgeRate: 0.05 },
      rarity: 'rare'
    },
    // ===== 江东双璧 =====
    {
      id: 'jiangdongshuangbi',
      name: '江东双璧',
      desc: '周瑜、陆逊同时上阵，全体智力+18%，火攻伤害+20%',
      requiredGenerals: ['zhouyu', 'luxun'],
      minCount: 2,
      bonus: { intellect: 0.18 },
      special: { fireDamageBonus: 0.20 },
      rarity: 'epic'
    },
    // ===== 卧龙出山 =====
    {
      id: 'wolongchushan',
      name: '卧龙出山',
      desc: '诸葛亮上阵，全体智力+12%，技能触发率+5%',
      requiredGenerals: ['zhugeliang'],
      minCount: 1,
      bonus: { intellect: 0.12 },
      special: { skillTriggerRate: 0.05 },
      rarity: 'epic'
    },
    // ===== 西凉铁骑 =====
    {
      id: 'xiliangtieqi',
      name: '西凉铁骑',
      desc: '马超、庞德同时上阵，全体武力+15%，速度+10%',
      requiredGenerals: ['machao', 'pangde'],
      minCount: 2,
      bonus: { force: 0.15, agility: 0.10 },
      rarity: 'rare'
    },
    // ===== 神医济世 =====
    {
      id: 'shenyijishi',
      name: '神医济世',
      desc: '华佗上阵，全体每回合恢复3%最大生命',
      requiredGenerals: ['huatuo'],
      minCount: 1,
      special: { regenPerTurn: 0.03 },
      rarity: 'rare'
    },
    // ===== 飞将无双 =====
    {
      id: 'feijiangwushuang',
      name: '飞将无双',
      desc: '吕布上阵，自身攻击+20%，暴击伤害+25%',
      requiredGenerals: ['lubu'],
      minCount: 1,
      targetGenerals: ['lubu'],
      bonus: { atk: 0.20 },
      special: { critDamageBonus: 0.25 },
      rarity: 'legendary'
    },
    // ===== 常胜将军 =====
    {
      id: 'changshengjiangjun',
      name: '常胜将军',
      desc: '赵云上阵，自身闪避率+10%，暴击率+8%',
      requiredGenerals: ['zhaoyun'],
      minCount: 1,
      targetGenerals: ['zhaoyun'],
      bonus: { dodgeRate: 0.10, critRate: 0.08 },
      rarity: 'epic'
    },
    // ===== 武圣神威 =====
    {
      id: 'wushengshenwei',
      name: '武圣神威',
      desc: '关羽上阵，自身攻击+15%，武力+10%',
      requiredGenerals: ['guanyu'],
      minCount: 1,
      targetGenerals: ['guanyu'],
      bonus: { atk: 0.15, force: 0.10 },
      rarity: 'epic'
    },
    // ===== 燕人张翼德 =====
    {
      id: 'yanrenzhangyide',
      name: '燕人张翼德',
      desc: '张飞上阵，自身生命+20%，暴击率+10%',
      requiredGenerals: ['zhangfei'],
      minCount: 1,
      targetGenerals: ['zhangfei'],
      bonus: { hp: 0.20, critRate: 0.10 },
      rarity: 'epic'
    },
    // ===== 奸雄 =====
    {
      id: 'jianxiong',
      name: '乱世奸雄',
      desc: '曹操上阵，全体攻击+8%，防御+5%',
      requiredGenerals: ['caocao'],
      minCount: 1,
      bonus: { atk: 0.08, def: 0.05 },
      rarity: 'epic'
    },
    // ===== 鬼才 =====
    {
      id: 'guicai',
      name: '鬼才',
      desc: '郭嘉上阵，全体智力+10%，技能触发率+3%',
      requiredGenerals: ['guojia'],
      minCount: 1,
      bonus: { intellect: 0.10 },
      special: { skillTriggerRate: 0.03 },
      rarity: 'rare'
    },
    // ===== 赤壁火神 =====
    {
      id: 'chibihuoshen',
      name: '赤壁火神',
      desc: '周瑜上阵，自身智力+15%，火攻伤害+30%',
      requiredGenerals: ['zhouyu'],
      minCount: 1,
      targetGenerals: ['zhouyu'],
      bonus: { intellect: 0.15 },
      special: { fireDamageBonus: 0.30 },
      rarity: 'epic'
    },
    // ===== 蜀之先锋 =====
    {
      id: 'shuzhixianfeng',
      name: '蜀之先锋',
      desc: '魏延、廖化、周仓中2人及以上同时上阵，全体攻击+6%，生命+6%',
      requiredGenerals: ['weiyan', 'liaohua', 'zhoucang'],
      minCount: 2,
      bonus: { atk: 0.06, hp: 0.06 },
      rarity: 'fine'
    },
    // ===== 黄巾余党 =====
    {
      id: 'huangjinyudang',
      name: '黄巾余党',
      desc: '裴元绍、廖化、周仓中2人及以上同时上阵，全体生命+8%，防御+5%',
      requiredGenerals: ['peiyuanshao', 'liaohua', 'zhoucang'],
      minCount: 2,
      bonus: { hp: 0.08, def: 0.05 },
      rarity: 'common'
    },
    // ===== 西凉群雄 =====
    {
      id: 'xiliangqunxiong',
      name: '西凉群雄',
      desc: '韩遂、马超、庞德中2人及以上同时上阵，全体敏捷+10%，攻击+5%',
      requiredGenerals: ['hansui', 'machao', 'pangde'],
      minCount: 2,
      bonus: { agility: 0.10, atk: 0.05 },
      rarity: 'fine'
    },
    // ===== 老当益壮 =====
    {
      id: 'laodangyizhuang',
      name: '老当益壮',
      desc: '黄忠、廖化同时上阵，全体防御+10%，生命+8%',
      requiredGenerals: ['huangzhong', 'liaohua'],
      minCount: 2,
      bonus: { def: 0.10, hp: 0.08 },
      rarity: 'rare'
    },
    // ===== 虎贲双雄 =====
    {
      id: 'hubenshuangxiong',
      name: '虎贲双雄',
      desc: '许褚、夏侯惇同时上阵，全体防御+12%，生命+8%',
      requiredGenerals: ['xuchu', 'xiahoudun'],
      minCount: 2,
      bonus: { def: 0.12, hp: 0.08 },
      rarity: 'rare'
    }
  ];

  // 获取所有羁绊定义
  function getAllBonds() {
    return BONDS;
  }

  function getBond(id) {
    for (var i = 0; i < BONDS.length; i++) {
      if (BONDS[i].id === id) return BONDS[i];
    }
    return null;
  }

  // 计算当前阵容激活的羁绊
  // formationGenerals: 武将实例数组
  // 返回: [{ bond, activeGenerals: [], count }, ...]
  function calcActiveBonds(formationGenerals) {
    var activeBonds = [];
    var templateIds = {};

    // 收集上阵武将的 templateId
    for (var i = 0; i < formationGenerals.length; i++) {
      var g = formationGenerals[i];
      if (g && g.templateId) {
        templateIds[g.templateId] = true;
      }
    }

    // 遍历所有羁绊
    for (var j = 0; j < BONDS.length; j++) {
      var bond = BONDS[j];
      var matched = [];

      for (var k = 0; k < bond.requiredGenerals.length; k++) {
        var genId = bond.requiredGenerals[k];
        if (templateIds[genId]) {
          matched.push(genId);
        }
      }

      if (matched.length >= bond.minCount) {
        activeBonds.push({
          bond: bond,
          activeGenerals: matched,
          count: matched.length
        });
      }
    }

    return activeBonds;
  }

  // 计算羁绊提供的总属性加成（百分比）
  // generalTemplateId: 可选，计算特定武将的加成（用于 targetGenerals 过滤）
  function calcBondBonusStats(formationGenerals, generalTemplateId) {
    var activeBonds = calcActiveBonds(formationGenerals);
    var total = {
      force: 0, command: 0, intellect: 0, agility: 0,
      hp: 0, atk: 0, def: 0, critRate: 0, dodgeRate: 0
    };

    for (var i = 0; i < activeBonds.length; i++) {
      var ab = activeBonds[i];
      var bond = ab.bond;

      // 如果有 targetGenerals，只对特定武将生效
      if (bond.targetGenerals && bond.targetGenerals.length > 0) {
        if (generalTemplateId && bond.targetGenerals.indexOf(generalTemplateId) === -1) {
          continue;
        }
      }

      if (bond.bonus) {
        for (var key in bond.bonus) {
          if (bond.bonus.hasOwnProperty(key)) {
            if (total[key] !== undefined) {
              total[key] += bond.bonus[key];
            }
          }
        }
      }
    }

    return total;
  }

  // 计算羁绊提供的特殊效果
  function calcBondSpecialEffects(formationGenerals) {
    var activeBonds = calcActiveBonds(formationGenerals);
    var special = {
      skillTriggerRate: 0,
      fireDamageBonus: 0,
      critDamageBonus: 0,
      regenPerTurn: 0
    };

    for (var i = 0; i < activeBonds.length; i++) {
      var ab = activeBonds[i];
      var bond = ab.bond;
      if (bond.special) {
        for (var key in bond.special) {
          if (bond.special.hasOwnProperty(key)) {
            if (special[key] !== undefined) {
              special[key] += bond.special[key];
            }
          }
        }
      }
    }

    return special;
  }

  // 计算阵容总战力加成（羁绊部分，百分比）
  function calcBondPowerBonus(formationGenerals) {
    var bonus = calcBondBonusStats(formationGenerals, null);
    // 简化：各属性加成按权重折算为战力加成
    var totalPct = bonus.atk * 1.5 + bonus.def + bonus.hp + bonus.force * 0.8
      + bonus.intellect * 0.8 + bonus.agility * 0.5 + bonus.critRate * 3 + bonus.dodgeRate * 3;
    return totalPct;
  }

  // 暴露到全局
  window.BondSystem = {
    getAllBonds: getAllBonds,
    getBond: getBond,
    calcActiveBonds: calcActiveBonds,
    calcBondBonusStats: calcBondBonusStats,
    calcBondSpecialEffects: calcBondSpecialEffects,
    calcBondPowerBonus: calcBondPowerBonus
  };

})();
