/* ============================================================
   zone_data.js - 章节/关卡数据
   前 3 章：黄巾之乱、讨伐董卓、官渡之战
   ============================================================ */

var ZoneData = (function() {
  'use strict';

  // 敌方武将模板（简化版，只有名字和属性）
  // 格式: { name, icon, rarity, faction, mainStat, baseStats, growth, skill }
  var ENEMY_TEMPLATES = {
    // 黄巾
    'yellow_turban_soldier': {
      name: '黄巾兵', icon: '🟡', rarity: 'N', faction: 'qun', mainStat: 'force',
      baseStats: { force: 25, command: 18, intellect: 8, agility: 15, politics: 5 },
      growth: { force: 2.0, command: 1.5, intellect: 0.5, agility: 1.0, politics: 0.3 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'yellow_turban_archer': {
      name: '黄巾弓手', icon: '🏹', rarity: 'N', faction: 'qun', mainStat: 'agility',
      baseStats: { force: 20, command: 15, intellect: 10, agility: 28, politics: 5 },
      growth: { force: 1.5, command: 1.2, intellect: 0.8, agility: 2.2, politics: 0.3 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'yellow_turban_leader': {
      name: '黄巾头目', icon: '💀', rarity: 'R', faction: 'qun', mainStat: 'force',
      baseStats: { force: 40, command: 30, intellect: 15, agility: 25, politics: 10 },
      growth: { force: 3.2, command: 2.2, intellect: 1.0, agility: 1.8, politics: 0.8 },
      skill: { name: '狂暴', description: 'HP低于50%时攻击+20%' }
    },
    'zhangbao': {
      name: '张宝', icon: '🟨', rarity: 'R', faction: 'qun', mainStat: 'intellect',
      baseStats: { force: 30, command: 35, intellect: 50, agility: 30, politics: 25 },
      growth: { force: 2.0, command: 2.5, intellect: 4.0, agility: 2.0, politics: 1.8 },
      skill: { name: '妖术', description: '每3回合释放一次群体策略攻击' }
    },
    'zhangliang': {
      name: '张梁', icon: '🟩', rarity: 'R', faction: 'qun', mainStat: 'command',
      baseStats: { force: 35, command: 45, intellect: 35, agility: 28, politics: 30 },
      growth: { force: 2.5, command: 3.5, intellect: 2.5, agility: 1.8, politics: 2.2 },
      skill: { name: '坚守', description: '全体防御+15%' }
    },
    'zhangjiao': {
      name: '张角', icon: '⭐', rarity: 'SR', faction: 'qun', mainStat: 'intellect',
      baseStats: { force: 35, command: 55, intellect: 75, agility: 45, politics: 50 },
      growth: { force: 2.2, command: 4.0, intellect: 5.8, agility: 3.0, politics: 3.5 },
      skill: { name: '天雷', description: '每2回合对随机敌人造成高额策略伤害' }
    },

    // 董卓军
    'dongzhuo_soldier': {
      name: '西凉兵', icon: '🗡️', rarity: 'N', faction: 'qun', mainStat: 'force',
      baseStats: { force: 35, command: 25, intellect: 10, agility: 20, politics: 8 },
      growth: { force: 2.8, command: 1.8, intellect: 0.6, agility: 1.4, politics: 0.5 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'dongzhuo_cavalry': {
      name: '西凉骑兵', icon: '🐴', rarity: 'R', faction: 'qun', mainStat: 'agility',
      baseStats: { force: 42, command: 28, intellect: 12, agility: 45, politics: 8 },
      growth: { force: 3.2, command: 1.8, intellect: 0.8, agility: 3.5, politics: 0.5 },
      skill: { name: '冲锋', description: '首回合攻击力+30%' }
    },
    'huaxiong': {
      name: '华雄', icon: '⚔️', rarity: 'SR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 65, command: 45, intellect: 20, agility: 40, politics: 15 },
      growth: { force: 5.0, command: 3.2, intellect: 1.2, agility: 2.8, politics: 0.8 },
      skill: { name: '骁勇', description: '普通攻击有20%概率造成双倍伤害' }
    },
    'lijue': {
      name: '李傕', icon: '🗡️', rarity: 'R', faction: 'qun', mainStat: 'force',
      baseStats: { force: 50, command: 38, intellect: 20, agility: 35, politics: 18 },
      growth: { force: 3.8, command: 2.6, intellect: 1.2, agility: 2.4, politics: 1.0 },
      skill: { name: '掠夺', description: '击杀敌人后回复15%HP' }
    },
    'guosi': {
      name: '郭汜', icon: '🛡️', rarity: 'R', faction: 'qun', mainStat: 'command',
      baseStats: { force: 42, command: 48, intellect: 25, agility: 30, politics: 22 },
      growth: { force: 3.0, command: 3.5, intellect: 1.5, agility: 2.0, politics: 1.5 },
      skill: { name: '死守', description: 'HP低于30%时防御+40%' }
    },
    'lvbu_boss': {
      name: '吕布', icon: '🪓', rarity: 'SSR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 100, command: 55, intellect: 25, agility: 75, politics: 18 },
      growth: { force: 7.5, command: 3.5, intellect: 1.5, agility: 5.5, politics: 1.0 },
      skill: { name: '无双', description: '每回合有40%概率对全体造成伤害' }
    },
    'dongzhuo': {
      name: '董卓', icon: '👹', rarity: 'SR', faction: 'qun', mainStat: 'command',
      baseStats: { force: 55, command: 75, intellect: 40, agility: 35, politics: 55 },
      growth: { force: 3.8, command: 5.5, intellect: 2.5, agility: 2.2, politics: 4.0 },
      skill: { name: '暴虐', description: '每回合对我方随机一人造成伤害' }
    },

    // 袁绍军
    'yuan_shao_soldier': {
      name: '袁军步兵', icon: '🛡️', rarity: 'R', faction: 'qun', mainStat: 'command',
      baseStats: { force: 40, command: 50, intellect: 20, agility: 25, politics: 20 },
      growth: { force: 2.8, command: 3.8, intellect: 1.2, agility: 1.6, politics: 1.5 },
      skill: { name: '盾阵', description: '防御力+10%' }
    },
    'yuan_shao_archer': {
      name: '袁军弓手', icon: '🏹', rarity: 'R', faction: 'qun', mainStat: 'agility',
      baseStats: { force: 38, command: 30, intellect: 25, agility: 50, politics: 15 },
      growth: { force: 2.5, command: 2.0, intellect: 1.8, agility: 3.8, politics: 1.0 },
      skill: { name: '齐射', description: '普通攻击有15%概率额外攻击一次' }
    },
    'gaolan': {
      name: '高览', icon: '⚔️', rarity: 'SR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 68, command: 50, intellect: 25, agility: 45, politics: 20 },
      growth: { force: 5.2, command: 3.5, intellect: 1.5, agility: 3.2, politics: 1.2 },
      skill: { name: '猛攻', description: '攻击力+15%，但防御-10%' }
    },
    'zhanghe': {
      name: '张郃', icon: '🗡️', rarity: 'SR', faction: 'qun', mainStat: 'balance',
      baseStats: { force: 60, command: 55, intellect: 45, agility: 50, politics: 35 },
      growth: { force: 4.5, command: 4.0, intellect: 3.0, agility: 3.5, politics: 2.5 },
      skill: { name: '巧变', description: '每回合有30%概率闪避攻击' }
    },
    'yanliang': {
      name: '颜良', icon: '⚔️', rarity: 'SR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 75, command: 48, intellect: 20, agility: 42, politics: 15 },
      growth: { force: 5.8, command: 3.2, intellect: 1.2, agility: 2.8, politics: 0.8 },
      skill: { name: '骁勇', description: '首回合必定暴击' }
    },
    'wenchou': {
      name: '文丑', icon: '🗡️', rarity: 'SR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 72, command: 50, intellect: 22, agility: 40, politics: 18 },
      growth: { force: 5.5, command: 3.5, intellect: 1.4, agility: 2.6, politics: 1.0 },
      skill: { name: '狂暴', description: 'HP越低攻击越高（最多+50%）' }
    },
    'yuanshao': {
      name: '袁绍', icon: '👑', rarity: 'SSR', faction: 'qun', mainStat: 'command',
      baseStats: { force: 55, command: 90, intellect: 60, agility: 45, politics: 80 },
      growth: { force: 3.5, command: 6.5, intellect: 4.0, agility: 3.0, politics: 5.8 },
      skill: { name: '四世三公', description: '我方全体攻击+10%，防御+10%' }
    },

    // 曹魏军
    'caowei_soldier': {
      name: '魏兵', icon: '🛡️', rarity: 'N', faction: 'wei', mainStat: 'force',
      baseStats: { force: 45, command: 35, intellect: 15, agility: 25, politics: 10 },
      growth: { force: 3.5, command: 2.5, intellect: 1.0, agility: 1.8, politics: 0.6 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'caowei_archer': {
      name: '魏弓手', icon: '🏹', rarity: 'N', faction: 'wei', mainStat: 'agility',
      baseStats: { force: 38, command: 28, intellect: 20, agility: 45, politics: 10 },
      growth: { force: 2.8, command: 2.0, intellect: 1.5, agility: 3.5, politics: 0.6 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'caowei_cavalry': {
      name: '魏骑兵', icon: '🐴', rarity: 'R', faction: 'wei', mainStat: 'force',
      baseStats: { force: 60, command: 40, intellect: 15, agility: 55, politics: 10 },
      growth: { force: 4.5, command: 2.8, intellect: 1.0, agility: 4.2, politics: 0.6 },
      skill: { name: '冲锋', description: '首回合攻击+20%' }
    },
    'caowei_captain': {
      name: '魏军侯', icon: '⚔️', rarity: 'R', faction: 'wei', mainStat: 'force',
      baseStats: { force: 70, command: 55, intellect: 25, agility: 40, politics: 20 },
      growth: { force: 5.0, command: 3.8, intellect: 1.8, agility: 2.8, politics: 1.4 },
      skill: { name: '督军', description: '全体攻击+5%' }
    },
    'caowei_general': {
      name: '魏将军', icon: '🎖️', rarity: 'SR', faction: 'wei', mainStat: 'force',
      baseStats: { force: 85, command: 70, intellect: 40, agility: 55, politics: 30 },
      growth: { force: 6.0, command: 4.8, intellect: 2.8, agility: 3.8, politics: 2.0 },
      skill: { name: '坚守', description: '防御+15%' }
    },
    'caoren': {
      name: '曹仁', icon: '🛡️', rarity: 'SR', faction: 'wei', mainStat: 'command',
      baseStats: { force: 70, command: 90, intellect: 45, agility: 40, politics: 50 },
      growth: { force: 4.5, command: 6.5, intellect: 3.0, agility: 2.5, politics: 3.5 },
      skill: { name: '铁壁', description: '全体防御+20%' }
    },
    'caohong': {
      name: '曹洪', icon: '⚔️', rarity: 'R', faction: 'wei', mainStat: 'force',
      baseStats: { force: 65, command: 50, intellect: 20, agility: 38, politics: 25 },
      growth: { force: 4.8, command: 3.5, intellect: 1.2, agility: 2.5, politics: 1.6 },
      skill: { name: '奋战', description: 'HP低于30%时攻击+30%' }
    },
    'xiahouyuan': {
      name: '夏侯渊', icon: '🏹', rarity: 'SSR', faction: 'wei', mainStat: 'agility',
      baseStats: { force: 85, command: 60, intellect: 35, agility: 80, politics: 30 },
      growth: { force: 6.0, command: 4.0, intellect: 2.2, agility: 5.8, politics: 1.8 },
      skill: { name: '神速', description: '必定先手，首回合双倍伤害' }
    },
    'xuhuang': {
      name: '徐晃', icon: '🪓', rarity: 'SR', faction: 'wei', mainStat: 'force',
      baseStats: { force: 88, command: 65, intellect: 35, agility: 50, politics: 30 },
      growth: { force: 6.5, command: 4.5, intellect: 2.2, agility: 3.5, politics: 2.0 },
      skill: { name: '长驱直入', description: '每回合攻击递增5%' }
    },
    'yujin': {
      name: '于禁', icon: '🛡️', rarity: 'SR', faction: 'wei', mainStat: 'command',
      baseStats: { force: 70, command: 85, intellect: 50, agility: 40, politics: 55 },
      growth: { force: 4.5, command: 6.0, intellect: 3.2, agility: 2.5, politics: 3.8 },
      skill: { name: '严整', description: '全体防御+15%，生命+10%' }
    },
    'sima_yi': {
      name: '司马懿', icon: '🦊', rarity: 'UR', faction: 'wei', mainStat: 'intellect',
      baseStats: { force: 65, command: 95, intellect: 110, agility: 70, politics: 100 },
      growth: { force: 4.0, command: 6.8, intellect: 7.8, agility: 4.5, politics: 7.0 },
      skill: { name: '隐忍', description: '每回合恢复5%生命，受到伤害减少20%' }
    },
    'sima_shi': {
      name: '司马师', icon: '⚔️', rarity: 'SR', faction: 'wei', mainStat: 'command',
      baseStats: { force: 70, command: 80, intellect: 75, agility: 55, politics: 70 },
      growth: { force: 4.5, command: 5.5, intellect: 5.0, agility: 3.5, politics: 4.8 },
      skill: { name: '雄才', description: '我方全体攻击+8%' }
    },
    'sima_zhao': {
      name: '司马昭', icon: '👑', rarity: 'SR', faction: 'wei', mainStat: 'intellect',
      baseStats: { force: 60, command: 75, intellect: 85, agility: 50, politics: 80 },
      growth: { force: 3.8, command: 5.0, intellect: 6.0, agility: 3.2, politics: 5.5 },
      skill: { name: '野心', description: '击杀敌人后攻击+10%（可叠加）' }
    },
    'deng_ai': {
      name: '邓艾', icon: '⛰️', rarity: 'SSR', faction: 'wei', mainStat: 'balance',
      baseStats: { force: 85, command: 80, intellect: 75, agility: 60, politics: 65 },
      growth: { force: 6.0, command: 5.5, intellect: 5.0, agility: 4.0, politics: 4.2 },
      skill: { name: '偷渡阴平', description: '每3回合对敌方后排造成高额伤害' }
    },
    'zhong_hui': {
      name: '钟会', icon: '📜', rarity: 'SSR', faction: 'wei', mainStat: 'intellect',
      baseStats: { force: 65, command: 75, intellect: 90, agility: 55, politics: 80 },
      growth: { force: 4.0, command: 5.0, intellect: 6.5, agility: 3.5, politics: 5.5 },
      skill: { name: '子房再世', description: '每回合有40%概率使敌方一人眩晕' }
    },

    // 东吴军
    'wu_soldier': {
      name: '吴兵', icon: '🟢', rarity: 'N', faction: 'wu', mainStat: 'force',
      baseStats: { force: 42, command: 32, intellect: 18, agility: 28, politics: 12 },
      growth: { force: 3.2, command: 2.2, intellect: 1.2, agility: 2.0, politics: 0.8 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'wu_archer': {
      name: '吴弓手', icon: '🏹', rarity: 'N', faction: 'wu', mainStat: 'agility',
      baseStats: { force: 36, command: 26, intellect: 22, agility: 48, politics: 12 },
      growth: { force: 2.6, command: 1.8, intellect: 1.6, agility: 3.8, politics: 0.8 },
      skill: { name: '无', description: '无特殊技能' }
    },
    'wu_cavalry': {
      name: '吴骑兵', icon: '🐴', rarity: 'R', faction: 'wu', mainStat: 'agility',
      baseStats: { force: 55, command: 38, intellect: 20, agility: 60, politics: 12 },
      growth: { force: 4.0, command: 2.5, intellect: 1.2, agility: 4.5, politics: 0.8 },
      skill: { name: '突袭', description: '首回合必定暴击' }
    },
    'wu_captain': {
      name: '吴军侯', icon: '⚔️', rarity: 'R', faction: 'wu', mainStat: 'agility',
      baseStats: { force: 62, command: 50, intellect: 30, agility: 55, politics: 25 },
      growth: { force: 4.2, command: 3.2, intellect: 2.0, agility: 4.0, politics: 1.6 },
      skill: { name: '水战', description: '敏捷+15%' }
    },
    'wu_advisor': {
      name: '吴谋士', icon: '📜', rarity: 'R', faction: 'wu', mainStat: 'intellect',
      baseStats: { force: 35, command: 55, intellect: 70, agility: 40, politics: 50 },
      growth: { force: 2.0, command: 3.8, intellect: 5.0, agility: 2.5, politics: 3.5 },
      skill: { name: '火计', description: '每3回合释放一次火攻' }
    },
    'lvmeng': {
      name: '吕蒙', icon: '📚', rarity: 'SSR', faction: 'wu', mainStat: 'balance',
      baseStats: { force: 75, command: 80, intellect: 75, agility: 60, politics: 65 },
      growth: { force: 5.2, command: 5.5, intellect: 5.0, agility: 4.0, politics: 4.2 },
      skill: { name: '白衣渡江', description: '首回合使敌方全体防御-20%' }
    },
    'zhoutai': {
      name: '周泰', icon: '🛡️', rarity: 'SR', faction: 'wu', mainStat: 'command',
      baseStats: { force: 80, command: 85, intellect: 35, agility: 45, politics: 30 },
      growth: { force: 5.8, command: 6.0, intellect: 2.2, agility: 3.0, politics: 1.8 },
      skill: { name: '血战', description: 'HP越低防御越高（最多+50%）' }
    },
    'huanggai': {
      name: '黄盖', icon: '🔥', rarity: 'R', faction: 'wu', mainStat: 'force',
      baseStats: { force: 68, command: 55, intellect: 25, agility: 35, politics: 30 },
      growth: { force: 4.8, command: 3.8, intellect: 1.5, agility: 2.2, politics: 2.0 },
      skill: { name: '苦肉', description: '损失20%生命，攻击+40%' }
    },
    'han_dang': {
      name: '韩当', icon: '⚔️', rarity: 'R', faction: 'wu', mainStat: 'force',
      baseStats: { force: 65, command: 50, intellect: 20, agility: 42, politics: 20 },
      growth: { force: 4.5, command: 3.2, intellect: 1.2, agility: 2.8, politics: 1.2 },
      skill: { name: '骁勇', description: '攻击+10%' }
    },
    'jiangwei': {
      name: '姜维', icon: '⚔️', rarity: 'SSR', faction: 'shu', mainStat: 'balance',
      baseStats: { force: 82, command: 75, intellect: 80, agility: 65, politics: 60 },
      growth: { force: 5.8, command: 5.2, intellect: 5.5, agility: 4.5, politics: 4.0 },
      skill: { name: '九伐中原', description: '每回合攻击递增8%，最多叠加5次' }
    },
    'liubei': {
      name: '刘备', icon: '👑', rarity: 'SSR', faction: 'shu', mainStat: 'command',
      baseStats: { force: 60, command: 95, intellect: 70, agility: 50, politics: 90 },
      growth: { force: 3.8, command: 6.8, intellect: 4.5, agility: 3.2, politics: 6.5 },
      skill: { name: '仁德', description: '全体生命+15%，每回合恢复2%生命' }
    },

    // 南中蛮族
    'nanman_soldier': {
      name: '南蛮兵', icon: '🟤', rarity: 'R', faction: 'qun', mainStat: 'force',
      baseStats: { force: 55, command: 35, intellect: 15, agility: 45, politics: 10 },
      growth: { force: 4.2, command: 2.5, intellect: 0.8, agility: 3.5, politics: 0.5 },
      skill: { name: '野性', description: '暴击率+15%' }
    },
    'nanman_archer': {
      name: '南蛮弓手', icon: '🏹', rarity: 'R', faction: 'qun', mainStat: 'agility',
      baseStats: { force: 45, command: 30, intellect: 20, agility: 60, politics: 10 },
      growth: { force: 3.2, command: 2.0, intellect: 1.2, agility: 4.5, politics: 0.5 },
      skill: { name: '毒箭', description: '攻击有30%概率使目标中毒，每回合损失5%生命' }
    },
    'nanman_shaman': {
      name: '南蛮巫师', icon: '🔮', rarity: 'SR', faction: 'qun', mainStat: 'intellect',
      baseStats: { force: 35, command: 45, intellect: 75, agility: 40, politics: 30 },
      growth: { force: 2.2, command: 3.0, intellect: 5.5, agility: 2.8, politics: 2.0 },
      skill: { name: '妖术', description: '每3回合释放群体诅咒，降低敌方攻击20%' }
    },
    'mangyachang': {
      name: '忙牙长', icon: '🪓', rarity: 'SR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 80, command: 45, intellect: 15, agility: 55, politics: 10 },
      growth: { force: 6.0, command: 3.0, intellect: 0.8, agility: 4.0, politics: 0.5 },
      skill: { name: '猛击', description: '普通攻击有25%概率造成眩晕1回合' }
    },
    'zhurong': {
      name: '祝融夫人', icon: '🔥', rarity: 'SSR', faction: 'qun', mainStat: 'agility',
      baseStats: { force: 75, command: 50, intellect: 40, agility: 85, politics: 30 },
      growth: { force: 5.2, command: 3.2, intellect: 2.5, agility: 6.2, politics: 1.8 },
      skill: { name: '飞刀', description: '每回合额外攻击一次，伤害为普通攻击的60%' }
    },
    'meng_huo': {
      name: '孟获', icon: '👹', rarity: 'SSR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 95, command: 60, intellect: 25, agility: 50, politics: 20 },
      growth: { force: 7.0, command: 4.0, intellect: 1.2, agility: 3.5, politics: 1.0 },
      skill: { name: '再起', description: '首次死亡时复活，恢复50%生命' }
    },

    // 夷陵之战 - 吴军
    'wu_elite_soldier': {
      name: '吴军精锐', icon: '⚔️', rarity: 'SR', faction: 'wu', mainStat: 'force',
      baseStats: { force: 70, command: 55, intellect: 30, agility: 55, politics: 25 },
      growth: { force: 5.0, command: 3.8, intellect: 1.8, agility: 4.0, politics: 1.5 },
      skill: { name: '水战', description: '攻击力+15%' }
    },
    'wu_elite_archer': {
      name: '吴军神射手', icon: '🎯', rarity: 'SR', faction: 'wu', mainStat: 'agility',
      baseStats: { force: 60, command: 45, intellect: 35, agility: 75, politics: 25 },
      growth: { force: 4.0, command: 2.8, intellect: 2.2, agility: 5.5, politics: 1.5 },
      skill: { name: '精准', description: '命中率+20%，暴击率+15%' }
    },
    'pan_zhang': {
      name: '潘璋', icon: '🗡️', rarity: 'SR', faction: 'wu', mainStat: 'force',
      baseStats: { force: 78, command: 50, intellect: 25, agility: 55, politics: 20 },
      growth: { force: 5.5, command: 3.2, intellect: 1.5, agility: 3.8, politics: 1.2 },
      skill: { name: '追击', description: '击杀敌人后可再次行动' }
    },
    'ma_zhong': {
      name: '马忠', icon: '🏹', rarity: 'SR', faction: 'wu', mainStat: 'agility',
      baseStats: { force: 65, command: 45, intellect: 35, agility: 80, politics: 25 },
      growth: { force: 4.2, command: 2.8, intellect: 2.2, agility: 5.8, politics: 1.5 },
      skill: { name: '暗箭', description: '首回合必定暴击' }
    },
    'lu_xun': {
      name: '陆逊', icon: '🔥', rarity: 'SSR', faction: 'wu', mainStat: 'intellect',
      baseStats: { force: 55, command: 85, intellect: 95, agility: 60, politics: 80 },
      growth: { force: 3.5, command: 6.0, intellect: 7.0, agility: 4.0, politics: 5.5 },
      skill: { name: '火烧连营', description: '每3回合释放火攻，对全体造成策略伤害' }
    },
    'liu_zhang': {
      name: '刘璋', icon: '🏰', rarity: 'SSR', faction: 'shu', mainStat: 'command',
      baseStats: { force: 50, command: 80, intellect: 60, agility: 40, politics: 85 },
      growth: { force: 3.0, command: 5.5, intellect: 4.0, agility: 2.5, politics: 6.0 },
      skill: { name: '固守', description: '全体防御+25%' }
    },

    // 最终章 - 群雄/魔神
    'demon_soldier': {
      name: '魔兵', icon: '👿', rarity: 'SR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 90, command: 60, intellect: 30, agility: 65, politics: 10 },
      growth: { force: 6.5, command: 4.0, intellect: 1.8, agility: 4.5, politics: 0.5 },
      skill: { name: '魔化', description: '攻击力+20%，但每回合损失5%生命' }
    },
    'demon_mage': {
      name: '魔导师', icon: '💀', rarity: 'SSR', faction: 'qun', mainStat: 'intellect',
      baseStats: { force: 50, command: 70, intellect: 100, agility: 55, politics: 30 },
      growth: { force: 3.0, command: 4.5, intellect: 7.5, politics: 1.8 },
      skill: { name: '黑暗魔法', description: '每2回合对全体造成策略伤害' }
    },
    'demon_general': {
      name: '魔将', icon: '⚔️', rarity: 'SSR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 100, command: 70, intellect: 35, agility: 60, politics: 15 },
      growth: { force: 7.2, command: 4.8, intellect: 2.0, agility: 4.0, politics: 0.8 },
      skill: { name: '嗜血', description: '造成伤害的30%转化为生命' }
    },
    'zuo_ci_boss': {
      name: '左慈', icon: '🦋', rarity: 'UR', faction: 'qun', mainStat: 'intellect',
      baseStats: { force: 60, command: 90, intellect: 120, agility: 70, politics: 95 },
      growth: { force: 3.8, command: 6.2, intellect: 9.0, agility: 4.8, politics: 6.5 },
      skill: { name: '幻化', description: '每回合有30%概率闪避攻击，受到伤害降低20%' }
    },
    'lübu_boss_ultimate': {
      name: '魔神吕布', icon: '😈', rarity: 'UR', faction: 'qun', mainStat: 'force',
      baseStats: { force: 130, command: 80, intellect: 40, agility: 95, politics: 20 },
      growth: { force: 9.5, command: 5.5, intellect: 2.5, agility: 6.8, politics: 1.0 },
      skill: { name: '无双', description: '攻击时对全体造成溅射伤害，每次攻击后攻击+10%' }
    }
  };

  // ============================================================
  // 章节数据
  // ============================================================

  var ZONES = [
    // 第一章：黄巾之乱
    {
      id: 1,
      name: '黄巾之乱',
      description: '黄巾起义爆发，张角三兄弟率众叛乱，朝廷下令各地诸侯讨伐。',
      icon: '🟡',
      recommendedPower: 150,
      playerLevelReq: 1,
      stages: [
        {
          id: 1,
          name: '颍川前哨',
          description: '黄巾先锋部队进犯颍川。',
          enemies: [
            { template: 'yellow_turban_soldier', level: 3 },
            { template: 'yellow_turban_soldier', level: 2 },
            { template: 'yellow_turban_archer', level: 2 }
          ],
          rewards: { coins: 30, xp: 15, generalXp: 20 },
          dropFragments: [{ template: 'zhoucang', chance: 0.15 }]
        },
        {
          id: 2,
          name: '黄巾营地',
          description: '黄巾军的一处营地，守卫森严。',
          enemies: [
            { template: 'yellow_turban_soldier', level: 5 },
            { template: 'yellow_turban_soldier', level: 5 },
            { template: 'yellow_turban_archer', level: 4 },
            { template: 'yellow_turban_leader', level: 3 }
          ],
          rewards: { coins: 50, xp: 25, generalXp: 35 },
          dropFragments: [{ template: 'zhoucang', chance: 0.2 }, { template: 'liaohua', chance: 0.1 }]
        },
        {
          id: 3,
          name: '张宝大营',
          description: '地公将军张宝的主营。',
          enemies: [
            { template: 'yellow_turban_soldier', level: 7 },
            { template: 'yellow_turban_leader', level: 6 },
            { template: 'yellow_turban_archer', level: 6 },
            { template: 'zhangbao', level: 5 }
          ],
          rewards: { coins: 80, xp: 40, generalXp: 50 },
          dropFragments: [{ template: 'liaohua', chance: 0.2 }, { template: 'peiyuanshao', chance: 0.15 }]
        },
        {
          id: 4,
          name: '广宗防线',
          description: '张梁率军驻守广宗，防线坚固。',
          enemies: [
            { template: 'yellow_turban_soldier', level: 10 },
            { template: 'yellow_turban_leader', level: 8 },
            { template: 'zhangliang', level: 7 },
            { template: 'yellow_turban_archer', level: 8 },
            { template: 'yellow_turban_soldier', level: 9 }
          ],
          rewards: { coins: 120, xp: 60, generalXp: 70 },
          dropFragments: [{ template: 'peiyuanshao', chance: 0.2 }, { template: 'zhoucang', chance: 0.15 }]
        },
        {
          id: 5,
          name: '【BOSS】天公将军',
          description: '张角亲率黄巾主力，妖术莫测。',
          isBoss: true,
          enemies: [
            { template: 'zhangliang', level: 10 },
            { template: 'yellow_turban_leader', level: 10 },
            { template: 'zhangjiao', level: 12 },
            { template: 'yellow_turban_leader', level: 10 },
            { template: 'zhangbao', level: 11 }
          ],
          rewards: { coins: 250, xp: 120, generalXp: 150, gems: 20 },
          dropFragments: [
            { template: 'zhangliao', chance: 0.08 },
            { template: 'zhoucang', chance: 0.3 }
          ],
          firstClearRewards: { gems: 50, coins: 500 }
        }
      ]
    },

    // 第二章：讨伐董卓
    {
      id: 2,
      name: '讨伐董卓',
      description: '董卓乱政，十八路诸侯会盟讨伐，虎牢关前大战吕布。',
      icon: '⚔️',
      recommendedPower: 350,
      playerLevelReq: 3,
      stages: [
        {
          id: 1,
          name: '汜水关前',
          description: '盟军先锋抵达汜水关。',
          enemies: [
            { template: 'dongzhuo_soldier', level: 12 },
            { template: 'dongzhuo_soldier', level: 12 },
            { template: 'dongzhuo_cavalry', level: 10 }
          ],
          rewards: { coins: 60, xp: 30, generalXp: 40 },
          dropFragments: [{ template: 'liudian', chance: 0.15 }]
        },
        {
          id: 2,
          name: '华雄挑战',
          description: '董卓大将华雄在关前叫阵。',
          enemies: [
            { template: 'dongzhuo_soldier', level: 15 },
            { template: 'dongzhuo_cavalry', level: 13 },
            { template: 'huaxiong', level: 12 },
            { template: 'dongzhuo_soldier', level: 14 }
          ],
          rewards: { coins: 100, xp: 50, generalXp: 65 },
          dropFragments: [{ template: 'xiahoudun', chance: 0.1 }, { template: 'liudian', chance: 0.2 }]
        },
        {
          id: 3,
          name: '虎牢关',
          description: '虎牢关下，吕布天下无双。',
          enemies: [
            { template: 'dongzhuo_cavalry', level: 16 },
            { template: 'lijue', level: 14 },
            { template: 'guosi', level: 14 },
            { template: 'dongzhuo_cavalry', level: 15 }
          ],
          rewards: { coins: 150, xp: 75, generalXp: 90 },
          dropFragments: [{ template: 'zhangliao', chance: 0.12 }, { template: 'xiahoudun', chance: 0.15 }]
        },
        {
          id: 4,
          name: '吕布夜袭',
          description: '吕布率军夜袭盟军大营。',
          enemies: [
            { template: 'dongzhuo_cavalry', level: 18 },
            { template: 'lijue', level: 17 },
            { template: 'lvbu_boss', level: 15 },
            { template: 'guosi', level: 17 },
            { template: 'dongzhuo_cavalry', level: 18 }
          ],
          rewards: { coins: 200, xp: 100, generalXp: 120 },
          dropFragments: [{ template: 'zhangliao', chance: 0.15 }, { template: 'pangde', chance: 0.1 }]
        },
        {
          id: 5,
          name: '【BOSS】火烧洛阳',
          description: '董卓火烧洛阳，退守长安。',
          isBoss: true,
          enemies: [
            { template: 'lijue', level: 20 },
            { template: 'huaxiong', level: 18 },
            { template: 'dongzhuo', level: 22 },
            { template: 'guosi', level: 20 },
            { template: 'lvbu_boss', level: 20 }
          ],
          rewards: { coins: 400, xp: 180, generalXp: 220, gems: 30 },
          dropFragments: [
            { template: 'xuchu', chance: 0.05 },
            { template: 'zhangliao', chance: 0.2 }
          ],
          firstClearRewards: { gems: 80, coins: 1000 }
        }
      ]
    },

    // 第三章：官渡之战
    {
      id: 3,
      name: '官渡之战',
      description: '曹操与袁绍在官渡对峙，决定北方霸主的决战。',
      icon: '🏴',
      recommendedPower: 1000,
      playerLevelReq: 8,
      stages: [
        {
          id: 1,
          name: '白马之围',
          description: '袁绍大将颜良围攻白马。',
          enemies: [
            { template: 'yuan_shao_soldier', level: 22 },
            { template: 'yuan_shao_soldier', level: 22 },
            { template: 'yanliang', level: 20 }
          ],
          rewards: { coins: 120, xp: 60, generalXp: 80 },
          dropFragments: [{ template: 'zhangliao', chance: 0.15 }]
        },
        {
          id: 2,
          name: '延津之战',
          description: '文丑率军追击曹操。',
          enemies: [
            { template: 'yuan_shao_soldier', level: 25 },
            { template: 'yuan_shao_archer', level: 23 },
            { template: 'wenchou', level: 22 },
            { template: 'yuan_shao_soldier', level: 24 }
          ],
          rewards: { coins: 180, xp: 90, generalXp: 110 },
          dropFragments: [{ template: 'xuhcu', chance: 0.08 }, { template: 'xiahoudun', chance: 0.18 }]
        },
        {
          id: 3,
          name: '官渡对峙',
          description: '两军在官渡相持不下。',
          enemies: [
            { template: 'yuan_shao_soldier', level: 28 },
            { template: 'gaolan', level: 25 },
            { template: 'yuan_shao_archer', level: 26 },
            { template: 'zhanghe', level: 25 }
          ],
          rewards: { coins: 250, xp: 130, generalXp: 150 },
          dropFragments: [{ template: 'pangde', chance: 0.12 }, { template: 'zhangliao', chance: 0.15 }]
        },
        {
          id: 4,
          name: '乌巢劫粮',
          description: '曹操奇袭乌巢，火烧袁绍粮草。',
          enemies: [
            { template: 'yuan_shao_soldier', level: 30 },
            { template: 'yuan_shao_archer', level: 29 },
            { template: 'gaolan', level: 28 },
            { template: 'zhanghe', level: 28 },
            { template: 'yuan_shao_soldier', level: 30 }
          ],
          rewards: { coins: 350, xp: 180, generalXp: 200 },
          dropFragments: [{ template: 'xuchu', chance: 0.1 }, { template: 'guojia', chance: 0.08 }]
        },
        {
          id: 5,
          name: '【BOSS】官渡决战',
          description: '袁绍亲率大军与曹操决战。',
          isBoss: true,
          enemies: [
            { template: 'yanliang', level: 32 },
            { template: 'zhanghe', level: 30 },
            { template: 'yuanshao', level: 35 },
            { template: 'gaolan', level: 30 },
            { template: 'wenchou', level: 32 }
          ],
          rewards: { coins: 600, xp: 300, generalXp: 350, gems: 50 },
          dropFragments: [
            { template: 'caocao', chance: 0.03 },
            { template: 'guojia', chance: 0.1 }
          ],
          firstClearRewards: { gems: 120, coins: 2000 }
        }
      ]
    },

    // 第四章：赤壁之战
    {
      id: 4,
      name: '赤壁之战',
      description: '曹操大军南下，孙刘联军于赤壁火烧连环船，奠定三分天下。',
      icon: '🔥',
      recommendedPower: 2500,
      playerLevelReq: 15,
      stages: [
        {
          id: 1,
          name: '曹军压境',
          description: '曹操率大军南下，兵锋直指江东。',
          enemies: [
            { template: 'caowei_soldier', level: 30 },
            { template: 'caowei_soldier', level: 30 },
            { template: 'caowei_archer', level: 28 },
            { template: 'caowei_soldier', level: 29 }
          ],
          rewards: { coins: 400, xp: 200, generalXp: 250 },
          dropFragments: [{ template: 'zhangliao', chance: 0.12 }, { template: 'xuchu', chance: 0.1 }]
        },
        {
          id: 2,
          name: '舌战群儒',
          description: '诸葛亮出使东吴，舌战群儒促成联盟。',
          enemies: [
            { template: 'wu_advisor', level: 28 },
            { template: 'wu_advisor', level: 29 },
            { template: 'wu_soldier', level: 30 },
            { template: 'wu_advisor', level: 30 }
          ],
          rewards: { coins: 500, xp: 250, generalXp: 300 },
          dropFragments: [{ template: 'luxun', chance: 0.08 }, { template: 'guojia', chance: 0.1 }]
        },
        {
          id: 3,
          name: '草船借箭',
          description: '诸葛亮草船借箭，智取曹操十万箭。',
          enemies: [
            { template: 'caowei_archer', level: 32 },
            { template: 'caowei_archer', level: 32 },
            { template: 'caowei_soldier', level: 30 },
            { template: 'caowei_archer', level: 33 }
          ],
          rewards: { coins: 600, xp: 300, generalXp: 350 },
          dropFragments: [{ template: 'ganning', chance: 0.1 }, { template: 'taishi', chance: 0.08 }]
        },
        {
          id: 4,
          name: '苦肉计',
          description: '周瑜打黄盖，苦肉计诈降曹操。',
          enemies: [
            { template: 'caowei_soldier', level: 34 },
            { template: 'caowei_captain', level: 32 },
            { template: 'caowei_captain', level: 32 },
            { template: 'caowei_soldier', level: 33 },
            { template: 'caowei_archer', level: 31 }
          ],
          rewards: { coins: 700, xp: 350, generalXp: 400 },
          dropFragments: [{ template: 'zhouyu', chance: 0.05 }, { template: 'huanggai', chance: 0.15 }]
        },
        {
          id: 5,
          name: '【BOSS】火烧赤壁',
          description: '东风起，火烧连环船，曹操大败而逃。',
          isBoss: true,
          enemies: [
            { template: 'caowei_captain', level: 35 },
            { template: 'caoren', level: 36 },
            { template: 'caocao', level: 40 },
            { template: 'xuchu', level: 38 },
            { template: 'caowei_captain', level: 35 }
          ],
          rewards: { coins: 1200, xp: 600, generalXp: 700, gems: 80 },
          dropFragments: [
            { template: 'zhouyu', chance: 0.08 },
            { template: 'zhugeliang', chance: 0.05 },
            { template: 'caocao', chance: 0.03 }
          ],
          firstClearRewards: { gems: 200, coins: 5000 }
        }
      ]
    },

    // 第五章：荆州之争
    {
      id: 5,
      name: '荆州之争',
      description: '孙刘因荆州反目，关羽北伐威震华夏，却遭吕蒙白衣渡江。',
      icon: '🏯',
      recommendedPower: 6000,
      playerLevelReq: 25,
      stages: [
        {
          id: 1,
          name: '襄樊之战',
          description: '关羽率军北伐，围困樊城。',
          enemies: [
            { template: 'caowei_soldier', level: 42 },
            { template: 'caowei_soldier', level: 42 },
            { template: 'caoren', level: 40 },
            { template: 'caowei_archer', level: 41 }
          ],
          rewards: { coins: 800, xp: 400, generalXp: 500 },
          dropFragments: [{ template: 'guanyu', chance: 0.05 }, { template: 'caoren', chance: 0.12 }]
        },
        {
          id: 2,
          name: '水淹七军',
          description: '关羽水淹七军，擒于禁斩庞德，威震华夏。',
          enemies: [
            { template: 'caowei_soldier', level: 45 },
            { template: 'yujin', level: 44 },
            { template: 'pangde', level: 46 },
            { template: 'caowei_soldier', level: 44 }
          ],
          rewards: { coins: 1000, xp: 500, generalXp: 600 },
          dropFragments: [{ template: 'guanyu', chance: 0.06 }, { template: 'pangde', chance: 0.1 }]
        },
        {
          id: 3,
          name: '白衣渡江',
          description: '吕蒙白衣渡江，奇袭荆州。',
          enemies: [
            { template: 'wu_soldier', level: 46 },
            { template: 'wu_soldier', level: 46 },
            { template: 'lvmeng', level: 48 },
            { template: 'wu_archer', level: 45 },
            { template: 'wu_soldier', level: 47 }
          ],
          rewards: { coins: 1200, xp: 600, generalXp: 700 },
          dropFragments: [{ template: 'lvmeng', chance: 0.08 }, { template: 'luxun', chance: 0.06 }]
        },
        {
          id: 4,
          name: '败走麦城',
          description: '关羽腹背受敌，败走麦城。',
          enemies: [
            { template: 'wu_cavalry', level: 50 },
            { template: 'lvmeng', level: 50 },
            { template: 'luxun', level: 52 },
            { template: 'wu_cavalry', level: 49 },
            { template: 'wu_captain', level: 48 }
          ],
          rewards: { coins: 1500, xp: 750, generalXp: 850 },
          dropFragments: [{ template: 'guanyu', chance: 0.08 }, { template: 'luxun', chance: 0.07 }]
        },
        {
          id: 5,
          name: '【BOSS】夷陵之战',
          description: '刘备倾国伐吴，陆逊火烧连营七百里。',
          isBoss: true,
          enemies: [
            { template: 'wu_captain', level: 52 },
            { template: 'han_dang', level: 54 },
            { template: 'luxun', level: 58 },
            { template: 'zhoutai', level: 55 },
            { template: 'wu_captain', level: 53 }
          ],
          rewards: { coins: 2500, xp: 1200, generalXp: 1400, gems: 120 },
          dropFragments: [
            { template: 'luxun', chance: 0.1 },
            { template: 'zhaoyun', chance: 0.05 },
            { template: 'zhoutai', chance: 0.08 }
          ],
          firstClearRewards: { gems: 300, coins: 10000 }
        }
      ]
    },

    // 第六章：汉中之战
    {
      id: 6,
      name: '汉中之战',
      description: '刘备进军汉中，与曹操争夺巴蜀门户，老将黄忠定军山斩夏侯渊。',
      icon: '⛰️',
      recommendedPower: 12500,
      playerLevelReq: 35,
      stages: [
        {
          id: 1,
          name: '下辨之战',
          description: '张飞马超率军攻取下辨。',
          enemies: [
            { template: 'caowei_soldier', level: 58 },
            { template: 'caowei_soldier', level: 58 },
            { template: 'caohong', level: 56 },
            { template: 'caowei_cavalry', level: 57 }
          ],
          rewards: { coins: 1500, xp: 750, generalXp: 900 },
          dropFragments: [{ template: 'zhangfei', chance: 0.06 }, { template: 'machao', chance: 0.06 }]
        },
        {
          id: 2,
          name: '定军山',
          description: '老黄忠定军山力斩夏侯渊。',
          enemies: [
            { template: 'caowei_soldier', level: 62 },
            { template: 'xiahouyuan', level: 60 },
            { template: 'zhanghe', level: 61 },
            { template: 'caowei_archer', level: 60 }
          ],
          rewards: { coins: 1800, xp: 900, generalXp: 1100 },
          dropFragments: [{ template: 'huangzhong', chance: 0.08 }, { template: 'xiahouyuan', chance: 0.1 }]
        },
        {
          id: 3,
          name: '汉水之战',
          description: '赵云汉水空营计，一身是胆。',
          enemies: [
            { template: 'caowei_cavalry', level: 65 },
            { template: 'xuhuang', level: 64 },
            { template: 'zhanghe', level: 65 },
            { template: 'caowei_cavalry', level: 64 },
            { template: 'caowei_soldier', level: 63 }
          ],
          rewards: { coins: 2200, xp: 1100, generalXp: 1300 },
          dropFragments: [{ template: 'zhaoyun', chance: 0.06 }, { template: 'xuhuang', chance: 0.08 }]
        },
        {
          id: 4,
          name: '斜谷之战',
          description: '曹操亲征汉中，与刘备对峙斜谷。',
          enemies: [
            { template: 'caowei_captain', level: 68 },
            { template: 'xiahoudun', level: 67 },
            { template: 'caocao', level: 70 },
            { template: 'xuchu', level: 69 },
            { template: 'caowei_captain', level: 67 }
          ],
          rewards: { coins: 2800, xp: 1400, generalXp: 1600 },
          dropFragments: [{ template: 'caocao', chance: 0.04 }, { template: 'liubei', chance: 0.03 }]
        },
        {
          id: 5,
          name: '【BOSS】汉中王',
          description: '刘备进位汉中王，蜀汉基业初成。',
          isBoss: true,
          enemies: [
            { template: 'caowei_general', level: 72 },
            { template: 'xiahouyuan', level: 74 },
            { template: 'caocao', level: 78 },
            { template: 'sima_yi', level: 76 },
            { template: 'caowei_general', level: 73 }
          ],
          rewards: { coins: 5000, xp: 2500, generalXp: 2800, gems: 180 },
          dropFragments: [
            { template: 'liubei', chance: 0.05 },
            { template: 'zhugeliang', chance: 0.06 },
            { template: 'sima_yi', chance: 0.04 }
          ],
          firstClearRewards: { gems: 500, coins: 20000 }
        }
      ]
    },

    // 第七章：北伐中原
    {
      id: 7,
      name: '北伐中原',
      description: '诸葛亮六出祁山，北伐中原，与司马懿斗智斗勇。',
      icon: '🗡️',
      recommendedPower: 25000,
      playerLevelReq: 50,
      stages: [
        {
          id: 1,
          name: '一出祁山',
          description: '诸葛亮首次北伐，天水关收姜维。',
          enemies: [
            { template: 'caowei_soldier', level: 75 },
            { template: 'caowei_soldier', level: 75 },
            { template: 'jiangwei', level: 74 },
            { template: 'caowei_archer', level: 74 }
          ],
          rewards: { coins: 3000, xp: 1500, generalXp: 1800 },
          dropFragments: [{ template: 'zhugeliang', chance: 0.05 }, { template: 'jiangwei', chance: 0.08 }]
        },
        {
          id: 2,
          name: '失街亭',
          description: '马谡失街亭，诸葛亮挥泪斩马谡。',
          enemies: [
            { template: 'caowei_cavalry', level: 78 },
            { template: 'zhanghe', level: 80 },
            { template: 'sima_yi', level: 79 },
            { template: 'caowei_cavalry', level: 77 }
          ],
          rewards: { coins: 3500, xp: 1800, generalXp: 2100 },
          dropFragments: [{ template: 'sima_yi', chance: 0.05 }, { template: 'zhanghe', chance: 0.07 }]
        },
        {
          id: 3,
          name: '空城计',
          description: '诸葛亮空城退仲达，千古绝唱。',
          enemies: [
            { template: 'caowei_general', level: 82 },
            { template: 'sima_shi', level: 80 },
            { template: 'sima_yi', level: 85 },
            { template: 'sima_zhao', level: 81 },
            { template: 'caowei_general', level: 82 }
          ],
          rewards: { coins: 4200, xp: 2100, generalXp: 2500 },
          dropFragments: [{ template: 'zhugeliang', chance: 0.06 }, { template: 'sima_yi', chance: 0.05 }]
        },
        {
          id: 4,
          name: '五丈原',
          description: '诸葛亮病逝五丈原，姜维继承遗志。',
          enemies: [
            { template: 'caowei_captain', level: 88 },
            { template: 'jiangwei', level: 90 },
            { template: 'sima_yi', level: 92 },
            { template: 'deng_ai', level: 89 },
            { template: 'caowei_captain', level: 87 }
          ],
          rewards: { coins: 5000, xp: 2500, generalXp: 3000 },
          dropFragments: [{ template: 'jiangwei', chance: 0.07 }, { template: 'deng_ai', chance: 0.06 }]
        },
        {
          id: 5,
          name: '【BOSS】三分归晋',
          description: '天下大势，分久必合，三国归晋。',
          isBoss: true,
          enemies: [
            { template: 'caowei_general', level: 95 },
            { template: 'deng_ai', level: 96 },
            { template: 'sima_yi', level: 100 },
            { template: 'zhong_hui', level: 97 },
            { template: 'caowei_general', level: 95 }
          ],
          rewards: { coins: 10000, xp: 5000, generalXp: 6000, gems: 300 },
          dropFragments: [
            { template: 'sima_yi', chance: 0.08 },
            { template: 'zhugeliang', chance: 0.06 },
            { template: 'jiangwei', chance: 0.08 }
          ],
          firstClearRewards: { gems: 1000, coins: 50000 }
        }
      ]
    },

    // 第八章：夷陵之战
    {
      id: 8,
      name: '夷陵之战',
      description: '刘备为报关羽之仇，亲率大军伐吴。陆逊火烧连营，蜀汉大败。',
      icon: '🔥',
      recommendedPower: 45000,
      playerLevelReq: 65,
      stages: [
        {
          id: 1,
          name: '巫县之战',
          description: '蜀军先锋部队进攻巫县，吴军初战不利。',
          enemies: [
            { template: 'wu_elite_soldier', level: 95 },
            { template: 'wu_elite_archer', level: 94 },
            { template: 'wu_elite_soldier', level: 95 },
            { template: 'wu_captain', level: 96 }
          ],
          rewards: { coins: 5000, xp: 3000, generalXp: 3500 },
          dropFragments: [{ template: 'zhaoyun', chance: 0.05 }, { template: 'pan_zhang', chance: 0.06 }]
        },
        {
          id: 2,
          name: '秭归失守',
          description: '潘璋、马忠率军伏击，蜀军将领张南战死。',
          enemies: [
            { template: 'pan_zhang', level: 100 },
            { template: 'wu_elite_soldier', level: 98 },
            { template: 'ma_zhong', level: 99 },
            { template: 'wu_elite_archer', level: 97 }
          ],
          rewards: { coins: 6000, xp: 3500, generalXp: 4000 },
          dropFragments: [{ template: 'pan_zhang', chance: 0.06 }, { template: 'huanggai', chance: 0.05 }]
        },
        {
          id: 3,
          name: '猇亭对峙',
          description: '蜀军连营七百里，与吴军在猇亭对峙。',
          enemies: [
            { template: 'wu_elite_soldier', level: 102 },
            { template: 'han_dang', level: 103 },
            { template: 'zhoutai', level: 104 },
            { template: 'wu_elite_archer', level: 101 },
            { template: 'wu_captain', level: 102 }
          ],
          rewards: { coins: 7000, xp: 4000, generalXp: 4500 },
          dropFragments: [{ template: 'zhoutai', chance: 0.06 }, { template: 'lvmeng', chance: 0.05 }]
        },
        {
          id: 4,
          name: '火烧连营',
          description: '陆逊趁夜放火，火烧连营七百里，蜀军大败。',
          enemies: [
            { template: 'wu_elite_soldier', level: 108 },
            { template: 'zhoutai', level: 110 },
            { template: 'lu_xun', level: 112 },
            { template: 'pan_zhang', level: 108 },
            { template: 'wu_elite_archer', level: 107 }
          ],
          rewards: { coins: 8500, xp: 5000, generalXp: 5500 },
          dropFragments: [{ template: 'lu_xun', chance: 0.06 }, { template: 'zhoutai', chance: 0.05 }]
        },
        {
          id: 5,
          name: '【BOSS】白帝托孤',
          description: '刘备败退白帝城，临终托孤于诸葛亮。',
          isBoss: true,
          enemies: [
            { template: 'wu_elite_soldier', level: 115 },
            { template: 'zhoutai', level: 118 },
            { template: 'lu_xun', level: 120 },
            { template: 'huanggai', level: 116 },
            { template: 'wu_elite_archer', level: 115 }
          ],
          rewards: { coins: 15000, xp: 8000, generalXp: 10000, gems: 500 },
          dropFragments: [
            { template: 'lu_xun', chance: 0.08 },
            { template: 'zhugeliang', chance: 0.06 },
            { template: 'zhaoyun', chance: 0.06 }
          ],
          firstClearRewards: { gems: 2000, coins: 100000 }
        }
      ]
    },

    // 第九章：南中平定
    {
      id: 9,
      name: '南中平定',
      description: '诸葛亮亲征南中，七擒孟获，平定南方叛乱。',
      icon: '🐘',
      recommendedPower: 75000,
      playerLevelReq: 80,
      stages: [
        {
          id: 1,
          name: '金环三结',
          description: '蜀军初入南中，遭遇金环三结元帅的部队。',
          enemies: [
            { template: 'nanman_soldier', level: 115 },
            { template: 'nanman_soldier', level: 115 },
            { template: 'nanman_archer', level: 114 },
            { template: 'mangyachang', level: 116 }
          ],
          rewards: { coins: 8000, xp: 5000, generalXp: 6000 },
          dropFragments: [{ template: 'zhugeliang', chance: 0.05 }, { template: 'mangyachang', chance: 0.06 }]
        },
        {
          id: 2,
          name: '一擒孟获',
          description: '诸葛亮用计生擒孟获，孟获不服。',
          enemies: [
            { template: 'nanman_soldier', level: 120 },
            { template: 'nanman_shaman', level: 118 },
            { template: 'meng_huo', level: 122 },
            { template: 'nanman_archer', level: 119 }
          ],
          rewards: { coins: 9500, xp: 6000, generalXp: 7000 },
          dropFragments: [{ template: 'meng_huo', chance: 0.06 }, { template: 'zhurong', chance: 0.05 }]
        },
        {
          id: 3,
          name: '祝融夫人',
          description: '祝融夫人出战，飞刀绝技伤蜀将数员。',
          enemies: [
            { template: 'nanman_archer', level: 125 },
            { template: 'zhurong', level: 128 },
            { template: 'nanman_shaman', level: 124 },
            { template: 'nanman_soldier', level: 125 },
            { template: 'mangyachang', level: 126 }
          ],
          rewards: { coins: 11000, xp: 7000, generalXp: 8000 },
          dropFragments: [{ template: 'zhurong', chance: 0.07 }, { template: 'meng_huo', chance: 0.06 }]
        },
        {
          id: 4,
          name: '七擒七纵',
          description: '诸葛亮七擒七纵，孟获终于心服口服。',
          enemies: [
            { template: 'nanman_soldier', level: 132 },
            { template: 'mangyachang', level: 134 },
            { template: 'meng_huo', level: 136 },
            { template: 'zhurong', level: 135 },
            { template: 'nanman_shaman', level: 133 }
          ],
          rewards: { coins: 13000, xp: 8500, generalXp: 10000 },
          dropFragments: [{ template: 'meng_huo', chance: 0.07 }, { template: 'zhurong', chance: 0.06 }]
        },
        {
          id: 5,
          name: '【BOSS】南中归心',
          description: '孟获归降，南中平定，诸葛亮班师回朝。',
          isBoss: true,
          enemies: [
            { template: 'nanman_shaman', level: 140 },
            { template: 'zhurong', level: 145 },
            { template: 'meng_huo', level: 150 },
            { template: 'mangyachang', level: 142 },
            { template: 'nanman_soldier', level: 140 }
          ],
          rewards: { coins: 20000, xp: 12000, generalXp: 15000, gems: 800 },
          dropFragments: [
            { template: 'meng_huo', chance: 0.08 },
            { template: 'zhurong', chance: 0.07 },
            { template: 'zhugeliang', chance: 0.06 }
          ],
          firstClearRewards: { gems: 3000, coins: 200000 }
        }
      ]
    },

    // 第十章：天下一统
    {
      id: 10,
      name: '天下一统',
      description: '最终之战！群雄并起，魔神降临，一统天下在此一举。',
      icon: '👑',
      recommendedPower: 135000,
      playerLevelReq: 100,
      stages: [
        {
          id: 1,
          name: '魔军先锋',
          description: '神秘魔军出现在中原大地，先锋部队来袭。',
          enemies: [
            { template: 'demon_soldier', level: 145 },
            { template: 'demon_soldier', level: 145 },
            { template: 'demon_mage', level: 144 },
            { template: 'demon_general', level: 146 }
          ],
          rewards: { coins: 12000, xp: 8000, generalXp: 10000 },
          dropFragments: [{ template: 'lvbu', chance: 0.04 }, { template: 'zuoci', chance: 0.04 }]
        },
        {
          id: 2,
          name: '南华老仙',
          description: '南华老仙施展幻术，迷惑众生。',
          enemies: [
            { template: 'demon_mage', level: 152 },
            { template: 'demon_soldier', level: 150 },
            { template: 'zuo_ci_boss', level: 155 },
            { template: 'demon_mage', level: 151 }
          ],
          rewards: { coins: 15000, xp: 10000, generalXp: 12000 },
          dropFragments: [{ template: 'zuoci', chance: 0.06 }, { template: 'sima_yi', chance: 0.05 }]
        },
        {
          id: 3,
          name: '三英战魔神',
          description: '刘关张再战吕布，只是此时的吕布已非人间武将。',
          enemies: [
            { template: 'demon_soldier', level: 158 },
            { template: 'demon_general', level: 160 },
            { template: 'lübu_boss_ultimate', level: 165 },
            { template: 'demon_general', level: 160 },
            { template: 'demon_soldier', level: 158 }
          ],
          rewards: { coins: 18000, xp: 12000, generalXp: 15000 },
          dropFragments: [{ template: 'lvbu', chance: 0.07 }, { template: 'guanyu', chance: 0.05 }]
        },
        {
          id: 4,
          name: '群雄逐鹿',
          description: '天下英雄齐聚，最终决战即将开始。',
          enemies: [
            { template: 'demon_general', level: 170 },
            { template: 'zuo_ci_boss', level: 172 },
            { template: 'lübu_boss_ultimate', level: 175 },
            { template: 'demon_mage', level: 170 },
            { template: 'demon_general', level: 170 }
          ],
          rewards: { coins: 22000, xp: 15000, generalXp: 18000 },
          dropFragments: [
            { template: 'lvbu', chance: 0.07 },
            { template: 'zuoci', chance: 0.06 },
            { template: 'zhugeliang', chance: 0.05 }
          ]
        },
        {
          id: 5,
          name: '【BOSS】天下一统',
          description: '最终决战！一统天下，开创盛世。',
          isBoss: true,
          enemies: [
            { template: 'demon_general', level: 180 },
            { template: 'zuo_ci_boss', level: 185 },
            { template: 'lübu_boss_ultimate', level: 200 },
            { template: 'demon_mage', level: 182 },
            { template: 'demon_general', level: 180 }
          ],
          rewards: { coins: 50000, xp: 30000, generalXp: 40000, gems: 2000 },
          dropFragments: [
            { template: 'lvbu', chance: 0.1 },
            { template: 'zuoci', chance: 0.08 },
            { template: 'zhugeliang', chance: 0.07 },
            { template: 'guanyu', chance: 0.06 }
          ],
          firstClearRewards: { gems: 5000, coins: 500000 }
        }
      ]
    }
  ];

  // ---------- 对外接口 ----------

  function getZones() {
    return ZONES;
  }

  function getZone(zoneId) {
    for (var i = 0; i < ZONES.length; i++) {
      if (ZONES[i].id === zoneId) return ZONES[i];
    }
    return null;
  }

  function getStage(zoneId, stageId) {
    var zone = getZone(zoneId);
    if (!zone) return null;
    for (var i = 0; i < zone.stages.length; i++) {
      if (zone.stages[i].id === stageId) return zone.stages[i];
    }
    return null;
  }

  function getEnemyTemplate(templateId) {
    return ENEMY_TEMPLATES[templateId] || null;
  }

  function getTotalZones() {
    return ZONES.length;
  }

  return {
    getZones: getZones,
    getZone: getZone,
    getStage: getStage,
    getEnemyTemplate: getEnemyTemplate,
    getTotalZones: getTotalZones
  };
})();
