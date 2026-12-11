/* ============================================================
   general_data.js - 武将模板数据
   20+ 武将，覆盖 N/R/SR/SSR 稀有度
   ============================================================ */

var GeneralData = (function() {
  'use strict';

  // 主属性类型
  var MAIN_STAT = {
    FORCE: 'force',       // 武力型
    COMMAND: 'command',   // 统率型
    INTEL: 'intellect',   // 智力型
    AGILITY: 'agility',   // 敏捷型
    BALANCE: 'balance'    // 平衡型
  };

  // 阵营
  var FACTION = {
    SHU: 'shu',     // 蜀
    WEI: 'wei',     // 魏
    WU: 'wu',       // 吴
    QUN: 'qun'      // 群
  };

  // 稀有度基础属性倍率
  var RARITY_MULTIPLIER = {
    N:   0.85,
    R:   1.0,
    SR:  1.3,
    SSR: 1.7,
    UR:  2.2
  };

  // 进阶所需碎片数
  var FRAGMENTS_FOR_ADVANCE = {
    'N':   10,   // N → R
    'R':   20,   // R → SR
    'SR':  40,   // SR → SSR
    'SSR': 80,   // SSR → UR
    'UR':  0     // 最高
  };

  // 碎片合成所需数量
  var FRAGMENTS_FOR_SUMMON = {
    'N':   10,
    'R':   20,
    'SR':  40,
    'SSR': 80,
    'UR':  160
  };

  // ============================================================
  // 武将模板
  // baseStats: 1级基础五维
  // growth: 每级成长率
  // ============================================================

  var GENERALS = {
    // ===== N 级（普通）=====
    'zhoucang': {
      id: 'zhoucang',
      name: '周仓',
      icon: '⚔️',
      rarity: 'N',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.FORCE,
      description: '关羽部将，忠勇可嘉，常年为关羽扛刀。',
      baseStats: { force: 35, command: 25, intellect: 15, agility: 20, politics: 10 },
      growth: { force: 3.0, command: 2.0, intellect: 1.0, agility: 1.5, politics: 0.8 },
      skill: {
        id: 'zhongyi',
        name: '忠义',
        description: '生命值低于50%时，防御力提升20%。',
        type: 'passive'
      }
    },
    'liaohua': {
      id: 'liaohua',
      name: '廖化',
      icon: '🛡️',
      rarity: 'N',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.COMMAND,
      description: '蜀汉老将，历经百战，蜀中无大将，廖化作先锋。',
      baseStats: { force: 28, command: 32, intellect: 20, agility: 18, politics: 15 },
      growth: { force: 2.2, command: 2.8, intellect: 1.5, agility: 1.2, politics: 1.2 },
      skill: {
        id: 'laojiang',
        name: '老将',
        description: '战斗第3回合起，攻击力提升15%。',
        type: 'passive'
      }
    },
    'peiyuanshao': {
      id: 'peiyuanshao',
      name: '裴元绍',
      icon: '🗡️',
      rarity: 'N',
      faction: FACTION.QUN,
      mainStat: MAIN_STAT.FORCE,
      description: '原黄巾军将领，后欲夺关羽赤兔马被赵云所杀。',
      baseStats: { force: 32, command: 20, intellect: 12, agility: 22, politics: 8 },
      growth: { force: 2.8, command: 1.5, intellect: 0.8, agility: 1.8, politics: 0.5 },
      skill: {
        id: 'mengzhuang',
        name: '莽撞',
        description: '普通攻击伤害+10%，但受到伤害+5%。',
        type: 'passive'
      }
    },
    'liudian': {
      id: 'liudian',
      name: '刘岱',
      icon: '🏹',
      rarity: 'N',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.COMMAND,
      description: '东汉末年兖州刺史，参与讨伐董卓。',
      baseStats: { force: 25, command: 30, intellect: 22, agility: 18, politics: 20 },
      growth: { force: 1.8, command: 2.5, intellect: 1.8, agility: 1.2, politics: 1.8 },
      skill: {
        id: 'jianshou',
        name: '坚守',
        description: '前排站位时，防御力+10%。',
        type: 'passive'
      }
    },
    'hansui': {
      id: 'hansui',
      name: '韩遂',
      icon: '🐴',
      rarity: 'N',
      faction: FACTION.QUN,
      mainStat: MAIN_STAT.AGILITY,
      description: '西凉军阀，马超叔父，后与马超反目。',
      baseStats: { force: 28, command: 25, intellect: 20, agility: 30, politics: 18 },
      growth: { force: 2.0, command: 1.8, intellect: 1.5, agility: 2.5, politics: 1.2 },
      skill: {
        id: 'qibing',
        name: '骑兵',
        description: '敏捷+10%，首回合闪避率+15%。',
        type: 'passive'
      }
    },

    // ===== R 级（稀有）=====
    'zhangliao': {
      id: 'zhangliao',
      name: '张辽',
      icon: '⚔️',
      rarity: 'R',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.AGILITY,
      description: '曹魏五子良将之首，威震逍遥津，江东小儿闻其名不敢夜啼。',
      baseStats: { force: 48, command: 40, intellect: 30, agility: 50, politics: 25 },
      growth: { force: 3.8, command: 3.0, intellect: 2.0, agility: 4.2, politics: 1.5 },
      skill: {
        id: 'xiaoyaojin',
        name: '威震逍遥津',
        description: '普通攻击有25%概率造成双倍伤害，对吴国武将额外+30%。',
        type: 'passive'
      }
    },
    'xiahoudun': {
      id: 'xiahoudun',
      name: '夏侯惇',
      icon: '👁️',
      rarity: 'R',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.FORCE,
      description: '曹魏名将，拔矢啖睛，忠勇无双。',
      baseStats: { force: 55, command: 38, intellect: 22, agility: 35, politics: 28 },
      growth: { force: 4.5, command: 2.8, intellect: 1.5, agility: 2.5, politics: 2.0 },
      skill: {
        id: 'banshi',
        name: '拔矢啖睛',
        description: '生命值每降低10%，攻击力提升8%。',
        type: 'passive'
      }
    },
    'taishi': {
      id: 'taishi',
      name: '太史慈',
      icon: '🏹',
      rarity: 'R',
      faction: FACTION.WU,
      mainStat: MAIN_STAT.AGILITY,
      description: '东吴名将，弓马娴熟，神亭岭大战孙策。',
      baseStats: { force: 45, command: 35, intellect: 28, agility: 52, politics: 20 },
      growth: { force: 3.5, command: 2.5, intellect: 2.0, agility: 4.5, politics: 1.2 },
      skill: {
        id: 'shenshe',
        name: '神射',
        description: '普通攻击变为远程，优先攻击后排，暴击率+15%。',
        type: 'passive'
      }
    },
    'ganning': {
      id: 'ganning',
      name: '甘宁',
      icon: '🔔',
      rarity: 'R',
      faction: FACTION.WU,
      mainStat: MAIN_STAT.AGILITY,
      description: '东吴锦帆贼出身，百骑劫曹营，勇冠三军。',
      baseStats: { force: 50, command: 32, intellect: 25, agility: 55, politics: 18 },
      growth: { force: 4.0, command: 2.2, intellect: 1.8, agility: 4.8, politics: 1.0 },
      skill: {
        id: 'baizhan',
        name: '百骑劫营',
        description: '战斗首回合必定暴击，且闪避率+20%。',
        type: 'passive'
      }
    },
    'weiyan': {
      id: 'weiyan',
      name: '魏延',
      icon: '🗡️',
      rarity: 'R',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.FORCE,
      description: '蜀汉大将，反骨之相，子午谷奇谋未被采纳。',
      baseStats: { force: 52, command: 40, intellect: 28, agility: 38, politics: 20 },
      growth: { force: 4.2, command: 3.0, intellect: 2.0, agility: 2.8, politics: 1.2 },
      skill: {
        id: 'gufeng',
        name: '孤锋',
        description: '场上己方武将越少，攻击力越高（每少1人+12%）。',
        type: 'passive'
      }
    },
    'pangde': {
      id: 'pangde',
      name: '庞德',
      icon: '🛡️',
      rarity: 'R',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.FORCE,
      description: '曹魏猛将，抬棺战关羽，宁死不降。',
      baseStats: { force: 54, command: 36, intellect: 20, agility: 36, politics: 15 },
      growth: { force: 4.4, command: 2.6, intellect: 1.2, agility: 2.6, politics: 0.8 },
      skill: {
        id: 'juezhan',
        name: '决死',
        description: '生命值低于30%时，攻击+40%，防御-20%。',
        type: 'passive'
      }
    },

    // ===== SR 级（精良）=====
    'zhangfei': {
      id: 'zhangfei',
      name: '张飞',
      icon: '🐍',
      rarity: 'SR',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.FORCE,
      description: '蜀汉五虎上将之一，燕人张翼德，长坂桥一声吼吓退曹操百万兵。',
      baseStats: { force: 78, command: 55, intellect: 25, agility: 50, politics: 20 },
      growth: { force: 6.0, command: 3.8, intellect: 1.5, agility: 3.5, politics: 1.0 },
      skill: {
        id: 'paoxiao',
        name: '咆哮',
        description: '战斗开始时降低敌方全体防御20%，持续2回合。',
        type: 'passive'
      }
    },
    'machao': {
      id: 'machao',
      name: '马超',
      icon: '🐴',
      rarity: 'SR',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.AGILITY,
      description: '蜀汉五虎上将之一，锦马超，西凉铁骑无人能挡。',
      baseStats: { force: 75, command: 50, intellect: 35, agility: 72, politics: 25 },
      growth: { force: 5.8, command: 3.2, intellect: 2.2, agility: 6.0, politics: 1.5 },
      skill: {
        id: 'tieqi',
        name: '铁骑',
        description: '普通攻击有30%概率造成1.5倍伤害并击退敌人。',
        type: 'passive'
      }
    },
    'huangzhong': {
      id: 'huangzhong',
      name: '黄忠',
      icon: '🏹',
      rarity: 'SR',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.FORCE,
      description: '蜀汉五虎上将之一，老当益壮，百步穿杨。',
      baseStats: { force: 72, command: 58, intellect: 38, agility: 55, politics: 30 },
      growth: { force: 5.5, command: 4.0, intellect: 2.5, agility: 3.8, politics: 2.0 },
      skill: {
        id: 'laodangyizhuang',
        name: '老当益壮',
        description: '等级越高伤害越高（每级+0.5%），暴击率+20%。',
        type: 'passive'
      }
    },
    'xuchu': {
      id: 'xuchu',
      name: '许褚',
      icon: '🐯',
      rarity: 'SR',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.FORCE,
      description: '曹操贴身护卫，虎痴许褚，勇力绝人。',
      baseStats: { force: 80, command: 52, intellect: 18, agility: 42, politics: 15 },
      growth: { force: 6.2, command: 3.5, intellect: 1.0, agility: 2.8, politics: 0.8 },
      skill: {
        id: 'huchi',
        name: '虎痴',
        description: '防御力+25%，但敏捷-15%。受到攻击时有20%概率反击。',
        type: 'passive'
      }
    },
    'guojia': {
      id: 'guojia',
      name: '郭嘉',
      icon: '📜',
      rarity: 'SR',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.INTEL,
      description: '曹魏首席谋士，鬼才郭嘉，英年早逝。',
      baseStats: { force: 25, command: 40, intellect: 82, agility: 45, politics: 55 },
      growth: { force: 1.2, command: 2.5, intellect: 6.5, agility: 3.0, politics: 4.0 },
      skill: {
        id: 'shisheng',
        name: '十胜十败',
        description: '每回合有40%概率使敌方一名武将眩晕1回合。',
        type: 'passive'
      }
    },
    'luxun': {
      id: 'luxun',
      name: '陆逊',
      icon: '🔥',
      rarity: 'SR',
      faction: FACTION.WU,
      mainStat: MAIN_STAT.INTEL,
      description: '东吴大都督，火烧连营七百里，大败刘备。',
      baseStats: { force: 35, command: 60, intellect: 78, agility: 55, politics: 60 },
      growth: { force: 2.0, command: 4.2, intellect: 6.0, agility: 3.8, politics: 4.5 },
      skill: {
        id: 'huoshao',
        name: '火烧连营',
        description: '每3回合释放一次火攻，对敌方全体造成智力伤害。',
        type: 'passive'
      }
    },
    'huatuo': {
      id: 'huatuo',
      name: '华佗',
      icon: '⚕️',
      rarity: 'SR',
      faction: FACTION.QUN,
      mainStat: MAIN_STAT.INTEL,
      description: '神医华佗，妙手回春，刮骨疗毒。',
      baseStats: { force: 20, command: 35, intellect: 75, agility: 40, politics: 50 },
      growth: { force: 1.0, command: 2.2, intellect: 5.8, agility: 2.5, politics: 3.5 },
      skill: {
        id: 'shenyi',
        name: '神医',
        description: '每回合回复我方HP最低的武将，回复量=智力×2。',
        type: 'passive'
      }
    },

    // ===== SSR 级（史诗）=====
    'guanyu': {
      id: 'guanyu',
      name: '关羽',
      icon: '🗡️',
      rarity: 'SSR',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.FORCE,
      description: '武圣关羽，义薄云天。过五关斩六将，水淹七军威震华夏。',
      baseStats: { force: 105, command: 75, intellect: 50, agility: 70, politics: 40 },
      growth: { force: 7.8, command: 5.0, intellect: 3.0, agility: 4.8, politics: 2.5 },
      skill: {
        id: 'wusheng',
        name: '武圣',
        description: '物理攻击有30%概率造成2倍伤害，对"良将"以下敌人额外+50%。',
        type: 'passive'
      }
    },
    'zhugeliang': {
      id: 'zhugeliang',
      name: '诸葛亮',
      icon: '🪭',
      rarity: 'SSR',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.INTEL,
      description: '卧龙先生，鞠躬尽瘁死而后已。三分天下的预言者。',
      baseStats: { force: 30, command: 70, intellect: 110, agility: 60, politics: 90 },
      growth: { force: 1.5, command: 4.5, intellect: 8.0, agility: 3.8, politics: 6.5 },
      skill: {
        id: 'kongcheng',
        name: '空城',
        description: '战斗首回合我方全体受到伤害减少60%，智力越高效果越强。',
        type: 'passive'
      }
    },
    'zhaoyun': {
      id: 'zhaoyun',
      name: '赵云',
      icon: '🐉',
      rarity: 'SSR',
      faction: FACTION.SHU,
      mainStat: MAIN_STAT.AGILITY,
      description: '常山赵子龙，一身是胆。长坂坡七进七出，单骑救主。',
      baseStats: { force: 95, command: 70, intellect: 55, agility: 95, politics: 45 },
      growth: { force: 7.0, command: 4.5, intellect: 3.5, agility: 7.2, politics: 2.8 },
      skill: {
        id: 'longdan',
        name: '龙胆',
        description: 'HP低于30%时闪避率+40%，每次闪避后反击造成50%伤害。',
        type: 'passive'
      }
    },
    'caocao': {
      id: 'caocao',
      name: '曹操',
      icon: '👑',
      rarity: 'SSR',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.COMMAND,
      description: '魏武帝，治世之能臣，乱世之奸雄。挟天子以令诸侯。',
      baseStats: { force: 70, command: 100, intellect: 80, agility: 60, politics: 85 },
      growth: { force: 4.5, command: 7.0, intellect: 5.5, agility: 3.8, politics: 6.0 },
      skill: {
        id: 'jianxiong',
        name: '奸雄',
        description: '击败敌人后回复我方全体10%HP，并提升10%攻击力（可叠加3层）。',
        type: 'passive'
      }
    },
    'zhouyu': {
      id: 'zhouyu',
      name: '周瑜',
      icon: '🔥',
      rarity: 'SSR',
      faction: FACTION.WU,
      mainStat: MAIN_STAT.INTEL,
      description: '美周郎，赤壁之战的总指挥。曲有误周郎顾。',
      baseStats: { force: 50, command: 80, intellect: 100, agility: 75, politics: 70 },
      growth: { force: 3.0, command: 5.5, intellect: 7.2, agility: 5.0, politics: 4.8 },
      skill: {
        id: 'huogong',
        name: '火攻',
        description: '每3回合释放一次火攻，对敌方全体造成持续灼烧伤害（3回合）。',
        type: 'passive'
      }
    },
    'lubu': {
      id: 'lubu',
      name: '吕布',
      icon: '🪓',
      rarity: 'UR',
      faction: FACTION.QUN,
      mainStat: MAIN_STAT.FORCE,
      description: '人中吕布马中赤兔，三国第一猛将。三姓家奴，最终白门楼殒命。',
      baseStats: { force: 130, command: 65, intellect: 35, agility: 95, politics: 25 },
      growth: { force: 10.0, command: 4.2, intellect: 2.0, agility: 7.5, politics: 1.2 },
      skill: {
        id: 'wushuang',
        name: '无双',
        description: '每回合有40%概率发动无双乱舞，对所有敌人造成120%物理伤害。',
        type: 'passive'
      }
    },
    'zhouyu': {
      id: 'zhouyu',
      name: '周瑜',
      icon: '🎐',
      rarity: 'UR',
      faction: FACTION.WU,
      mainStat: MAIN_STAT.INTEL,
      description: '美周郎，赤壁之战的总指挥。曲有误周郎顾，雄姿英发羽扇纶巾。',
      baseStats: { force: 55, command: 85, intellect: 125, agility: 80, politics: 75 },
      growth: { force: 3.0, command: 5.8, intellect: 9.5, agility: 5.5, politics: 5.2 },
      skill: {
        id: 'chibi',
        name: '赤壁烈焰',
        description: '每2回合发动一次，对敌方全体造成150%智力灼烧伤害，并附加灼烧效果。',
        type: 'passive'
      }
    },
    'zuoci': {
      id: 'zuoci',
      name: '左慈',
      icon: '🔮',
      rarity: 'UR',
      faction: FACTION.QUN,
      mainStat: MAIN_STAT.INTEL,
      description: '乌角先生，三国第一仙人。遁甲天书，幻化无穷，戏曹操于股掌之间。',
      baseStats: { force: 25, command: 50, intellect: 135, agility: 70, politics: 60 },
      growth: { force: 1.0, command: 3.0, intellect: 10.5, agility: 4.5, politics: 4.0 },
      skill: {
        id: 'tianjia',
        name: '遁甲天书',
        description: '每回合有30%概率使我方全体获得护盾（吸收20%伤害），持续1回合。',
        type: 'passive'
      }
    },
    'simayi': {
      id: 'simayi',
      name: '司马懿',
      icon: '🦅',
      rarity: 'UR',
      faction: FACTION.WEI,
      mainStat: MAIN_STAT.INTEL,
      description: '冢虎司马懿，三国最后的赢家。隐忍数十年，终成晋室基业。',
      baseStats: { force: 60, command: 95, intellect: 120, agility: 65, politics: 100 },
      growth: { force: 3.5, command: 6.8, intellect: 9.0, agility: 4.2, politics: 7.5 },
      skill: {
        id: 'zhonghu',
        name: '冢虎',
        description: 'HP越低防御越高（最多+50%），每回合结束恢复10%最大HP。',
        type: 'passive'
      }
    }
  };

  // 按稀有度分组的武将ID列表（用于招募概率）
  var GENERALS_BY_RARITY = {
    N:   [],
    R:   [],
    SR:  [],
    SSR: [],
    UR:  []
  };

  for (var id in GENERALS) {
    if (GENERALS.hasOwnProperty(id)) {
      var g = GENERALS[id];
      if (GENERALS_BY_RARITY[g.rarity]) {
        GENERALS_BY_RARITY[g.rarity].push(id);
      }
    }
  }

  // ---------- 对外接口 ----------

  function getGeneral(templateId) {
    return GENERALS[templateId] || null;
  }

  function getAllGenerals() {
    return GENERALS;
  }

  function getGeneralsByRarity(rarity) {
    return GENERALS_BY_RARITY[rarity] || [];
  }

  function getRarityMultiplier(rarity) {
    return RARITY_MULTIPLIER[rarity] || 1.0;
  }

  function getFragmentsForAdvance(rarity) {
    return FRAGMENTS_FOR_ADVANCE[rarity] || 0;
  }

  function getFragmentsForSummon(rarity) {
    return FRAGMENTS_FOR_SUMMON[rarity] || 0;
  }

  function getMainStatName(mainStat) {
    var names = {
      force: '武力',
      command: '统率',
      intellect: '智力',
      agility: '敏捷',
      balance: '平衡'
    };
    return names[mainStat] || '未知';
  }

  function getFactionName(faction) {
    var names = {
      shu: '蜀',
      wei: '魏',
      wu: '吴',
      qun: '群'
    };
    return names[faction] || '未知';
  }

  function getFactionColor(faction) {
    var colors = {
      shu: '#22c55e',   // 绿
      wei: '#3b82f6',   // 蓝
      wu: '#ef4444',    // 红
      qun: '#a855f7'    // 紫
    };
    return colors[faction] || '#9ca3af';
  }

  return {
    MAIN_STAT: MAIN_STAT,
    FACTION: FACTION,
    RARITY_MULTIPLIER: RARITY_MULTIPLIER,
    FRAGMENTS_FOR_ADVANCE: FRAGMENTS_FOR_ADVANCE,
    FRAGMENTS_FOR_SUMMON: FRAGMENTS_FOR_SUMMON,

    getGeneral: getGeneral,
    getAllGenerals: getAllGenerals,
    getGeneralsByRarity: getGeneralsByRarity,
    getRarityMultiplier: getRarityMultiplier,
    getFragmentsForAdvance: getFragmentsForAdvance,
    getFragmentsForSummon: getFragmentsForSummon,
    getMainStatName: getMainStatName,
    getFactionName: getFactionName,
    getFactionColor: getFactionColor
  };
})();
