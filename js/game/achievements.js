// ============================================================
// 成就系统 - 成就数据与进度追踪
// ============================================================
(function() {
  'use strict';

  // 成就分类
  var CATEGORY = {
    BATTLE: 'battle',     // 战斗
    GENERAL: 'general',   // 武将
    RESOURCE: 'resource', // 资源
    SKILL: 'skill',       // 技能
    COLLECT: 'collect',   // 收集
    SPECIAL: 'special'    // 特殊
  };

  // 成就定义
  // type: cumulative(累计型) / milestone(里程碑型) / trigger(触发型)
  // target: 目标值
  // reward: { coins, gems, exp, items }
  var ACHIEVEMENTS = [
    // ===== 战斗类 =====
    { id: 'first_battle', name: '初出茅庐', desc: '完成第一场战斗', category: CATEGORY.BATTLE, type: 'milestone', target: 1, stat: 'battlesWon', reward: { coins: 1000, gems: 10 } },
    { id: 'battle_10', name: '小试牛刀', desc: '累计赢得10场战斗', category: CATEGORY.BATTLE, type: 'cumulative', target: 10, stat: 'battlesWon', reward: { coins: 5000, gems: 20 } },
    { id: 'battle_50', name: '身经百战', desc: '累计赢得50场战斗', category: CATEGORY.BATTLE, type: 'cumulative', target: 50, stat: 'battlesWon', reward: { coins: 20000, gems: 50 } },
    { id: 'battle_200', name: '百战百胜', desc: '累计赢得200场战斗', category: CATEGORY.BATTLE, type: 'cumulative', target: 200, stat: 'battlesWon', reward: { coins: 100000, gems: 100 } },
    { id: 'battle_500', name: '千军万马', desc: '累计赢得500场战斗', category: CATEGORY.BATTLE, type: 'cumulative', target: 500, stat: 'battlesWon', reward: { coins: 500000, gems: 200 } },
    { id: 'zone1_clear', name: '黄巾平定', desc: '通关第一章：黄巾之乱', category: CATEGORY.BATTLE, type: 'milestone', target: 1, stat: 'maxClearedZone', check: function(s){ return s.maxClearedZone >= 1 && s.maxClearedStage >= 5; }, reward: { coins: 10000, gems: 30 } },
    { id: 'zone2_clear', name: '讨伐董卓', desc: '通关第二章：董卓之乱', category: CATEGORY.BATTLE, type: 'milestone', target: 1, stat: 'maxClearedZone', check: function(s){ return s.maxClearedZone >= 2 && s.maxClearedStage >= 5; }, reward: { coins: 30000, gems: 50 } },
    { id: 'zone3_clear', name: '官渡大捷', desc: '通关第三章：官渡之战', category: CATEGORY.BATTLE, type: 'milestone', target: 1, stat: 'maxClearedZone', check: function(s){ return s.maxClearedZone >= 3 && s.maxClearedStage >= 5; }, reward: { coins: 80000, gems: 100 } },
    { id: 'boss_kill_10', name: 'BOSS猎手', desc: '击败10个BOSS', category: CATEGORY.BATTLE, type: 'cumulative', target: 10, stat: 'bossKills', reward: { coins: 50000, gems: 80 } },

    // ===== 武将类 =====
    { id: 'first_general', name: '招贤纳士', desc: '获得第一个武将', category: CATEGORY.GENERAL, type: 'milestone', target: 1, stat: 'totalGenerals', reward: { coins: 500, gems: 5 } },
    { id: 'general_5', name: '部曲初成', desc: '拥有5个武将', category: CATEGORY.GENERAL, type: 'cumulative', target: 5, stat: 'totalGenerals', reward: { coins: 2000, gems: 15 } },
    { id: 'general_10', name: '兵多将广', desc: '拥有10个武将', category: CATEGORY.GENERAL, type: 'cumulative', target: 10, stat: 'totalGenerals', reward: { coins: 10000, gems: 30 } },
    { id: 'general_20', name: '猛将如云', desc: '拥有20个武将', category: CATEGORY.GENERAL, type: 'cumulative', target: 20, stat: 'totalGenerals', reward: { coins: 50000, gems: 80 } },
    { id: 'sr_general', name: '精英之选', desc: '获得第一个SR武将', category: CATEGORY.GENERAL, type: 'milestone', target: 1, stat: 'srCount', reward: { coins: 5000, gems: 20 } },
    { id: 'ssr_general', name: '国士无双', desc: '获得第一个SSR武将', category: CATEGORY.GENERAL, type: 'milestone', target: 1, stat: 'ssrCount', reward: { coins: 20000, gems: 50 } },
    { id: 'ur_general', name: '天下无双', desc: '获得第一个UR武将', category: CATEGORY.GENERAL, type: 'milestone', target: 1, stat: 'urCount', reward: { coins: 100000, gems: 200 } },
    { id: 'general_lv30', name: '三十而立', desc: '一个武将达到30级', category: CATEGORY.GENERAL, type: 'milestone', target: 30, stat: 'maxGeneralLevel', reward: { coins: 10000, gems: 20 } },
    { id: 'general_lv50', name: '年过半百', desc: '一个武将达到50级', category: CATEGORY.GENERAL, type: 'milestone', target: 50, stat: 'maxGeneralLevel', reward: { coins: 50000, gems: 50 } },
    { id: 'general_lv100', name: '百战老将', desc: '一个武将达到100级', category: CATEGORY.GENERAL, type: 'milestone', target: 100, stat: 'maxGeneralLevel', reward: { coins: 200000, gems: 150 } },
    { id: 'advance_once', name: '初露锋芒', desc: '首次进阶武将', category: CATEGORY.GENERAL, type: 'milestone', target: 1, stat: 'totalAdvances', reward: { coins: 3000, gems: 15 } },
    { id: 'advance_10', name: '飞黄腾达', desc: '累计进阶10次', category: CATEGORY.GENERAL, type: 'cumulative', target: 10, stat: 'totalAdvances', reward: { coins: 30000, gems: 50 } },

    // ===== 资源类 =====
    { id: 'coins_10k', name: '小有积蓄', desc: '累计获得1万铜钱', category: CATEGORY.RESOURCE, type: 'cumulative', target: 10000, stat: 'totalCoinsEarned', reward: { gems: 10 } },
    { id: 'coins_100k', name: '财源广进', desc: '累计获得10万铜钱', category: CATEGORY.RESOURCE, type: 'cumulative', target: 100000, stat: 'totalCoinsEarned', reward: { gems: 30 } },
    { id: 'coins_1m', name: '富甲一方', desc: '累计获得100万铜钱', category: CATEGORY.RESOURCE, type: 'cumulative', target: 1000000, stat: 'totalCoinsEarned', reward: { gems: 100 } },
    { id: 'gems_100', name: '宝石初藏', desc: '累计获得100元宝', category: CATEGORY.RESOURCE, type: 'cumulative', target: 100, stat: 'totalGemsEarned', reward: { coins: 10000 } },
    { id: 'gems_1000', name: '宝石收藏家', desc: '累计获得1000元宝', category: CATEGORY.RESOURCE, type: 'cumulative', target: 1000, stat: 'totalGemsEarned', reward: { coins: 100000 } },

    // ===== 技能类 =====
    { id: 'farm_lv5', name: '屯田能手', desc: '屯田达到5级', category: CATEGORY.SKILL, type: 'milestone', target: 5, stat: 'farmLevel', reward: { coins: 2000, gems: 10 } },
    { id: 'farm_lv20', name: '屯田大师', desc: '屯田达到20级', category: CATEGORY.SKILL, type: 'milestone', target: 20, stat: 'farmLevel', reward: { coins: 20000, gems: 30 } },
    { id: 'mine_lv5', name: '采矿能手', desc: '采矿达到5级', category: CATEGORY.SKILL, type: 'milestone', target: 5, stat: 'mineLevel', reward: { coins: 2000, gems: 10 } },
    { id: 'mine_lv20', name: '采矿大师', desc: '采矿达到20级', category: CATEGORY.SKILL, type: 'milestone', target: 20, stat: 'mineLevel', reward: { coins: 20000, gems: 30 } },
    { id: 'hunt_lv5', name: '狩猎能手', desc: '狩猎达到5级', category: CATEGORY.SKILL, type: 'milestone', target: 5, stat: 'huntLevel', reward: { coins: 2000, gems: 10 } },
    { id: 'hunt_lv20', name: '狩猎大师', desc: '狩猎达到20级', category: CATEGORY.SKILL, type: 'milestone', target: 20, stat: 'huntLevel', reward: { coins: 20000, gems: 30 } },
    { id: 'forge_lv5', name: '锻造学徒', desc: '锻造达到5级', category: CATEGORY.SKILL, type: 'milestone', target: 5, stat: 'forgeLevel', reward: { coins: 3000, gems: 15 } },
    { id: 'forge_lv20', name: '锻造宗师', desc: '锻造达到20级', category: CATEGORY.SKILL, type: 'milestone', target: 20, stat: 'forgeLevel', reward: { coins: 50000, gems: 80 } },
    { id: 'craft_lv5', name: '工艺学徒', desc: '工艺达到5级', category: CATEGORY.SKILL, type: 'milestone', target: 5, stat: 'craftLevel', reward: { coins: 3000, gems: 15 } },
    { id: 'alchemy_lv5', name: '炼药学徒', desc: '炼药达到5级', category: CATEGORY.SKILL, type: 'milestone', target: 5, stat: 'alchemyLevel', reward: { coins: 3000, gems: 15 } },
    { id: 'all_gather_lv10', name: '全能采集', desc: '屯田/采矿/狩猎均达到10级', category: CATEGORY.SKILL, type: 'milestone', target: 1, stat: 'allGather10', check: function(s){ return s.skills.farm >= 10 && s.skills.mine >= 10 && s.skills.hunt >= 10; }, reward: { coins: 50000, gems: 100 } },

    // ===== 收集类 =====
    { id: 'equip_first', name: '初得神兵', desc: '获得第一件装备', category: CATEGORY.COLLECT, type: 'milestone', target: 1, stat: 'totalEquipment', reward: { coins: 1000, gems: 5 } },
    { id: 'equip_10', name: '兵甲充足', desc: '拥有10件装备', category: CATEGORY.COLLECT, type: 'cumulative', target: 10, stat: 'totalEquipment', reward: { coins: 5000, gems: 15 } },
    { id: 'equip_rare', name: '精品收藏', desc: '获得第一件稀有装备', category: CATEGORY.COLLECT, type: 'milestone', target: 1, stat: 'rareEquipCount', reward: { coins: 5000, gems: 20 } },
    { id: 'equip_epic', name: '史诗珍藏', desc: '获得第一件史诗装备', category: CATEGORY.COLLECT, type: 'milestone', target: 1, stat: 'epicEquipCount', reward: { coins: 20000, gems: 50 } },
    { id: 'equip_legendary', name: '传说神兵', desc: '获得第一件传说装备', category: CATEGORY.COLLECT, type: 'milestone', target: 1, stat: 'legendaryEquipCount', reward: { coins: 100000, gems: 150 } },
    { id: 'recruit_10', name: '招贤十连', desc: '累计招募10次', category: CATEGORY.COLLECT, type: 'cumulative', target: 10, stat: 'totalRecruits', reward: { coins: 2000, gems: 10 } },
    { id: 'recruit_100', name: '招贤达人', desc: '累计招募100次', category: CATEGORY.COLLECT, type: 'cumulative', target: 100, stat: 'totalRecruits', reward: { coins: 50000, gems: 100 } },
    { id: 'fragment_collect', name: '碎片收集者', desc: '累计获得100个武将碎片', category: CATEGORY.COLLECT, type: 'cumulative', target: 100, stat: 'totalFragments', reward: { coins: 30000, gems: 50 } },

    // ===== 特殊类 =====
    { id: 'first_login', name: '初入三国', desc: '首次进入游戏', category: CATEGORY.SPECIAL, type: 'milestone', target: 1, stat: 'firstLogin', reward: { coins: 500, gems: 20 } },
    { id: 'login_3', name: '三日之约', desc: '累计登录3天', category: CATEGORY.SPECIAL, type: 'cumulative', target: 3, stat: 'loginDays', reward: { coins: 5000, gems: 30 } },
    { id: 'login_7', name: '一周坚持', desc: '累计登录7天', category: CATEGORY.SPECIAL, type: 'cumulative', target: 7, stat: 'loginDays', reward: { coins: 20000, gems: 80 } },
    { id: 'login_30', name: '月度签到', desc: '累计登录30天', category: CATEGORY.SPECIAL, type: 'cumulative', target: 30, stat: 'loginDays', reward: { coins: 100000, gems: 300 } },
    { id: 'playtime_1h', name: '初窥门径', desc: '累计游戏时长1小时', category: CATEGORY.SPECIAL, type: 'cumulative', target: 3600, stat: 'playTime', reward: { coins: 5000, gems: 20 } },
    { id: 'playtime_10h', name: '废寝忘食', desc: '累计游戏时长10小时', category: CATEGORY.SPECIAL, type: 'cumulative', target: 36000, stat: 'playTime', reward: { coins: 50000, gems: 100 } },
    { id: 'bond_5', name: '羁绊初成', desc: '同时激活5个羁绊', category: CATEGORY.SPECIAL, type: 'milestone', target: 5, stat: 'maxActiveBonds', reward: { coins: 20000, gems: 50 } },
    { id: 'bond_10', name: '羁绊大师', desc: '同时激活10个羁绊', category: CATEGORY.SPECIAL, type: 'milestone', target: 10, stat: 'maxActiveBonds', reward: { coins: 100000, gems: 150 } }
  ];

  // 获取所有成就
  function getAllAchievements() {
    return ACHIEVEMENTS;
  }

  function getAchievement(id) {
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i];
    }
    return null;
  }

  function getByCategory(category) {
    var result = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].category === category) {
        result.push(ACHIEVEMENTS[i]);
      }
    }
    return result;
  }

  // 确保成就状态存在
  function ensureAchievementState() {
    var state = State.getState();
    if (!state.achievements) {
      state.achievements = {
        completed: {},
        claimed: {},
        stats: {
          battlesWon: 0,
          bossKills: 0,
          totalGenerals: 0,
          srCount: 0,
          ssrCount: 0,
          urCount: 0,
          maxGeneralLevel: 0,
          totalAdvances: 0,
          totalCoinsEarned: 0,
          totalGemsEarned: 0,
          totalEquipment: 0,
          rareEquipCount: 0,
          epicEquipCount: 0,
          legendaryEquipCount: 0,
          totalRecruits: 0,
          totalFragments: 0,
          loginDays: 0,
          playTime: 0,
          maxActiveBonds: 0,
          firstLogin: 1
        }
      };
    }
    // 确保子对象存在（兼容旧存档）
    if (!state.achievements.completed) state.achievements.completed = {};
    if (!state.achievements.claimed) state.achievements.claimed = {};
    if (!state.achievements.stats) state.achievements.stats = {};

    return state.achievements;
  }

  // 更新统计数据
  function updateStat(statName, value) {
    var ach = ensureAchievementState();
    var oldVal = ach.stats[statName] || 0;
    ach.stats[statName] = value;

    // 检查是否有新成就达成
    checkAchievements();

    if (oldVal !== value) {
      Events.emit(Events.EVENT.ACHIEVEMENT_STAT_CHANGED, { stat: statName, value: value, oldValue: oldVal });
    }
  }

  // 增加统计数据
  function addStat(statName, amount) {
    var ach = ensureAchievementState();
    var oldVal = ach.stats[statName] || 0;
    ach.stats[statName] = oldVal + amount;

    checkAchievements();

    Events.emit(Events.EVENT.ACHIEVEMENT_STAT_CHANGED, { stat: statName, value: ach.stats[statName], oldValue: oldVal });
  }

  // 获取统计值
  function getStat(statName) {
    var ach = ensureAchievementState();
    return ach.stats[statName] || 0;
  }

  // 检查所有成就是否达成
  function checkAchievements() {
    var ach = ensureAchievementState();
    var state = State.getState();
    var newlyCompleted = [];

    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      if (ach.completed[a.id]) continue; // 已完成跳过

      var completed = false;

      if (a.check) {
        // 自定义检查函数
        completed = a.check(state);
      } else if (a.type === 'milestone') {
        // 里程碑型：达到目标值
        var val = ach.stats[a.stat] || 0;
        completed = val >= a.target;
      } else if (a.type === 'cumulative') {
        // 累计型：累计达到目标值
        var val2 = ach.stats[a.stat] || 0;
        completed = val2 >= a.target;
      }

      if (completed) {
        ach.completed[a.id] = true;
        newlyCompleted.push(a);
        Events.emit(Events.EVENT.ACHIEVEMENT_COMPLETED, { achievement: a });
      }
    }

    return newlyCompleted;
  }

  // 领取成就奖励
  function claimReward(id) {
    var ach = ensureAchievementState();
    var a = getAchievement(id);
    if (!a) return false;
    if (!ach.completed[id]) return false;
    if (ach.claimed[id]) return false;

    // 发放奖励
    if (a.reward) {
      if (a.reward.coins) Resources.addResource('coins', a.reward.coins);
      if (a.reward.gems) Resources.addResource('gems', a.reward.gems);
      if (a.reward.exp) State.addPlayerXp(a.reward.exp);
    }

    ach.claimed[id] = true;
    Events.emit(Events.EVENT.ACHIEVEMENT_CLAIMED, { achievement: a });

    if (window.UI && UI.addLog) {
      UI.addLog('🏆 领取成就奖励：' + a.name, 'reward');
    }

    return true;
  }

  // 获取成就进度
  function getProgress(id) {
    var ach = ensureAchievementState();
    var a = getAchievement(id);
    if (!a) return 0;

    if (a.check) {
      return ach.completed[id] ? 1 : 0;
    }

    var val = ach.stats[a.stat] || 0;
    return Math.min(1, val / a.target);
  }

  // 获取成就状态
  function getStatus(id) {
    var ach = ensureAchievementState();
    return {
      completed: !!ach.completed[id],
      claimed: !!ach.claimed[id],
      progress: getProgress(id)
    };
  }

  // 按分类获取成就列表及状态
  function getListByCategory(category) {
    var list = getByCategory(category);
    var result = [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var status = getStatus(a.id);
      result.push({
        achievement: a,
        completed: status.completed,
        claimed: status.claimed,
        progress: status.progress
      });
    }
    return result;
  }

  // 获取统计概览
  function getOverview() {
    var ach = ensureAchievementState();
    var total = ACHIEVEMENTS.length;
    var completed = 0;
    var claimed = 0;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ach.completed[ACHIEVEMENTS[i].id]) completed++;
      if (ach.claimed[ACHIEVEMENTS[i].id]) claimed++;
    }
    return { total: total, completed: completed, claimed: claimed };
  }

  // ============================================================
  // 日常/周常任务系统
  // ============================================================

  // 日常任务定义
  var DAILY_QUESTS = [
    { id: 'daily_battle_3', name: '出征演练', desc: '完成3次出征战斗', target: 3, stat: 'dailyBattles', activity: 10, reward: { coins: 2000, exp: 20 } },
    { id: 'daily_idle_5', name: '勤劳内政', desc: '完成5次内政动作', target: 5, stat: 'dailyIdleActions', activity: 10, reward: { coins: 1500, exp: 15 } },
    { id: 'daily_recruit_1', name: '招贤纳士', desc: '进行1次招贤招募', target: 1, stat: 'dailyRecruits', activity: 15, reward: { coins: 1000, exp: 10 } },
    { id: 'daily_coins_5000', name: '日进斗金', desc: '累计获得5000铜钱', target: 5000, stat: 'dailyCoins', activity: 10, reward: { gems: 5, exp: 15 } },
    { id: 'daily_general_xp', name: '勤学苦练', desc: '武将累计获得200经验', target: 200, stat: 'dailyGeneralXp', activity: 15, reward: { coins: 3000, exp: 20 } },
    { id: 'daily_forge_1', name: '锻造神兵', desc: '进行1次锻造', target: 1, stat: 'dailyCrafts', activity: 10, reward: { ironOre: 20, exp: 10 } },
    { id: 'daily_login', name: '每日签到', desc: '今日登录游戏', target: 1, stat: 'dailyLogin', activity: 5, reward: { coins: 500, gems: 2 } }
  ];

  // 周常任务定义
  var WEEKLY_QUESTS = [
    { id: 'weekly_battle_20', name: '征战四方', desc: '完成20次出征战斗', target: 20, stat: 'weeklyBattles', activity: 30, reward: { coins: 20000, gems: 30 } },
    { id: 'weekly_recruit_10', name: '广招英才', desc: '进行10次招贤招募', target: 10, stat: 'weeklyRecruits', activity: 30, reward: { coins: 10000, gems: 50 } },
    { id: 'weekly_idle_30', name: '内政达人', desc: '完成30次内政动作', target: 30, stat: 'weeklyIdleActions', activity: 25, reward: { coins: 15000, exp: 100 } },
    { id: 'weekly_advance_1', name: '飞黄腾达', desc: '进阶武将1次', target: 1, stat: 'weeklyAdvances', activity: 25, reward: { coins: 10000, gems: 20 } },
    { id: 'weekly_boss_3', name: 'BOSS克星', desc: '击败3个BOSS', target: 3, stat: 'weeklyBossKills', activity: 30, reward: { coins: 30000, gems: 50 } }
  ];

  // 活跃度宝箱
  var ACTIVITY_CHESTS = [
    { activity: 30, reward: { coins: 3000, exp: 30 } },
    { activity: 60, reward: { coins: 8000, gems: 10, exp: 50 } },
    { activity: 90, reward: { coins: 15000, gems: 20, exp: 80 } },
    { activity: 120, reward: { coins: 30000, gems: 50, exp: 120 } }
  ];

  // 获取今日日期字符串（YYYY-MM-DD）
  function getTodayStr() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  // 获取本周周一日期字符串
  function getWeekStartStr() {
    var d = new Date();
    var day = d.getDay(); // 0=周日, 1=周一
    var diff = day === 0 ? 6 : day - 1;
    d.setDate(d.getDate() - diff);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var dayStr = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dayStr;
  }

  // 确保任务状态存在，必要时重置
  function ensureQuestState() {
    var state = State.getState();
    var today = getTodayStr();
    var weekStart = getWeekStartStr();

    if (!state.dailyQuests) state.dailyQuests = {};
    var dq = state.dailyQuests;

    // 日常任务重置
    if (dq.date !== today) {
      dq.date = today;
      dq.completed = {};
      dq.claimed = {};
      dq.stats = {
        dailyBattles: 0,
        dailyIdleActions: 0,
        dailyRecruits: 0,
        dailyCoins: 0,
        dailyGeneralXp: 0,
        dailyCrafts: 0,
        dailyLogin: 1
      };
      dq.activity = 0;
      dq.chestClaimed = {};
      dq._justReset = true;
    }
    // 确保子字段存在
    if (!dq.completed) dq.completed = {};
    if (!dq.claimed) dq.claimed = {};
    if (!dq.stats) dq.stats = { dailyLogin: 1 };
    if (dq.activity === undefined) dq.activity = 0;
    if (!dq.chestClaimed) dq.chestClaimed = {};

    if (!state.weeklyQuests) state.weeklyQuests = {};
    var wq = state.weeklyQuests;

    // 周常任务重置
    if (wq.weekStart !== weekStart) {
      wq.weekStart = weekStart;
      wq.completed = {};
      wq.claimed = {};
      wq.stats = {
        weeklyBattles: 0,
        weeklyRecruits: 0,
        weeklyIdleActions: 0,
        weeklyAdvances: 0,
        weeklyBossKills: 0
      };
    }
    // 确保子字段存在
    if (!wq.completed) wq.completed = {};
    if (!wq.claimed) wq.claimed = {};
    if (!wq.stats) wq.stats = {};

    // 初始化后检查一次完成状态（处理登录任务等自动完成的）
    if (dq._justReset) {
      checkQuestCompletion(DAILY_QUESTS, dq);
      recalcDailyActivity();
      delete dq._justReset;
    }

    return { daily: dq, weekly: wq };
  }

  // 检查任务完成状态
  function checkQuestCompletion(questList, questState) {
    var newlyCompleted = [];
    for (var i = 0; i < questList.length; i++) {
      var q = questList[i];
      if (questState.completed[q.id]) continue;

      var val = questState.stats[q.stat] || 0;
      if (val >= q.target) {
        questState.completed[q.id] = true;
        newlyCompleted.push(q);
      }
    }
    return newlyCompleted;
  }

  // 更新任务统计（同时更新日常和周常）
  function addQuestStat(statName, amount) {
    var qs = ensureQuestState();
    var dailyNew = [];
    var weeklyNew = [];

    // 日常统计
    var dailyStat = 'daily' + statName.charAt(0).toUpperCase() + statName.slice(1);
    if (qs.daily.stats.hasOwnProperty(dailyStat)) {
      qs.daily.stats[dailyStat] = (qs.daily.stats[dailyStat] || 0) + amount;
      dailyNew = checkQuestCompletion(DAILY_QUESTS, qs.daily);
      // 重新计算活跃度
      recalcDailyActivity();
    }

    // 周常统计
    var weeklyStat = 'weekly' + statName.charAt(0).toUpperCase() + statName.slice(1);
    if (qs.weekly.stats.hasOwnProperty(weeklyStat)) {
      qs.weekly.stats[weeklyStat] = (qs.weekly.stats[weeklyStat] || 0) + amount;
      weeklyNew = checkQuestCompletion(WEEKLY_QUESTS, qs.weekly);
    }

    if (dailyNew.length > 0 || weeklyNew.length > 0) {
      Events.emit(Events.EVENT.QUEST_UPDATED, {
        dailyNew: dailyNew,
        weeklyNew: weeklyNew
      });
    }
  }

  // 重新计算日常活跃度
  function recalcDailyActivity() {
    var dq = State.getState().dailyQuests || {};
    var total = 0;
    for (var i = 0; i < DAILY_QUESTS.length; i++) {
      if (dq.completed && dq.completed[DAILY_QUESTS[i].id]) {
        total += DAILY_QUESTS[i].activity || 0;
      }
    }
    dq.activity = total;
  }

  // 获取日常任务列表及状态
  function getDailyQuests() {
    var qs = ensureQuestState();
    var result = [];
    for (var i = 0; i < DAILY_QUESTS.length; i++) {
      var q = DAILY_QUESTS[i];
      var val = qs.daily.stats[q.stat] || 0;
      result.push({
        quest: q,
        progress: Math.min(1, val / q.target),
        current: val,
        completed: !!qs.daily.completed[q.id],
        claimed: !!qs.daily.claimed[q.id]
      });
    }
    return result;
  }

  // 获取周常任务列表及状态
  function getWeeklyQuests() {
    var qs = ensureQuestState();
    var result = [];
    for (var i = 0; i < WEEKLY_QUESTS.length; i++) {
      var q = WEEKLY_QUESTS[i];
      var val = qs.weekly.stats[q.stat] || 0;
      result.push({
        quest: q,
        progress: Math.min(1, val / q.target),
        current: val,
        completed: !!qs.weekly.completed[q.id],
        claimed: !!qs.weekly.claimed[q.id]
      });
    }
    return result;
  }

  // 获取日常活跃度
  function getDailyActivity() {
    var qs = ensureQuestState();
    return qs.daily.activity || 0;
  }

  // 获取活跃度宝箱列表
  function getActivityChests() {
    var qs = ensureQuestState();
    var activity = qs.daily.activity || 0;
    var result = [];
    for (var i = 0; i < ACTIVITY_CHESTS.length; i++) {
      var chest = ACTIVITY_CHESTS[i];
      result.push({
        index: i,
        activity: chest.activity,
        reward: chest.reward,
        unlocked: activity >= chest.activity,
        claimed: !!qs.daily.chestClaimed[i]
      });
    }
    return result;
  }

  // 领取日常任务奖励
  function claimDailyQuest(id) {
    var qs = ensureQuestState();
    var q = null;
    for (var i = 0; i < DAILY_QUESTS.length; i++) {
      if (DAILY_QUESTS[i].id === id) { q = DAILY_QUESTS[i]; break; }
    }
    if (!q) return false;
    if (!qs.daily.completed[id]) return false;
    if (qs.daily.claimed[id]) return false;

    // 发放奖励
    if (q.reward) {
      for (var res in q.reward) {
        if (q.reward.hasOwnProperty(res)) {
          if (res === 'exp') {
            State.addPlayerXp(q.reward[res]);
          } else {
            Resources.addResource(res, q.reward[res]);
          }
        }
      }
    }

    qs.daily.claimed[id] = true;
    Events.emit(Events.EVENT.QUEST_CLAIMED, { type: 'daily', quest: q });

    if (window.UI && UI.addLog) {
      UI.addLog('📋 领取日常任务奖励：' + q.name, 'reward');
    }
    return true;
  }

  // 领取周常任务奖励
  function claimWeeklyQuest(id) {
    var qs = ensureQuestState();
    var q = null;
    for (var i = 0; i < WEEKLY_QUESTS.length; i++) {
      if (WEEKLY_QUESTS[i].id === id) { q = WEEKLY_QUESTS[i]; break; }
    }
    if (!q) return false;
    if (!qs.weekly.completed[id]) return false;
    if (qs.weekly.claimed[id]) return false;

    if (q.reward) {
      for (var res in q.reward) {
        if (q.reward.hasOwnProperty(res)) {
          if (res === 'exp') {
            State.addPlayerXp(q.reward[res]);
          } else {
            Resources.addResource(res, q.reward[res]);
          }
        }
      }
    }

    qs.weekly.claimed[id] = true;
    Events.emit(Events.EVENT.QUEST_CLAIMED, { type: 'weekly', quest: q });

    if (window.UI && UI.addLog) {
      UI.addLog('📋 领取周常任务奖励：' + q.name, 'reward');
    }
    return true;
  }

  // 领取活跃度宝箱
  function claimActivityChest(index) {
    var qs = ensureQuestState();
    var chest = ACTIVITY_CHESTS[index];
    if (!chest) return false;
    if ((qs.daily.activity || 0) < chest.activity) return false;
    if (qs.daily.chestClaimed[index]) return false;

    if (chest.reward) {
      for (var res in chest.reward) {
        if (chest.reward.hasOwnProperty(res)) {
          if (res === 'exp') {
            State.addPlayerXp(chest.reward[res]);
          } else {
            Resources.addResource(res, chest.reward[res]);
          }
        }
      }
    }

    qs.daily.chestClaimed[index] = true;
    Events.emit(Events.EVENT.QUEST_CLAIMED, { type: 'activity', index: index, reward: chest.reward });

    if (window.UI && UI.addLog) {
      UI.addLog('🎁 领取活跃度宝箱（' + chest.activity + '点）', 'reward');
    }
    return true;
  }

  // 暴露到全局
  window.Achievement = {
    CATEGORY: CATEGORY,
    getAllAchievements: getAllAchievements,
    getAchievement: getAchievement,
    getByCategory: getByCategory,
    ensureAchievementState: ensureAchievementState,
    updateStat: updateStat,
    addStat: addStat,
    getStat: getStat,
    checkAchievements: checkAchievements,
    claimReward: claimReward,
    getProgress: getProgress,
    getStatus: getStatus,
    getListByCategory: getListByCategory,
    getOverview: getOverview,
    // 日常/周常任务
    getDailyQuests: getDailyQuests,
    getWeeklyQuests: getWeeklyQuests,
    getDailyActivity: getDailyActivity,
    getActivityChests: getActivityChests,
    claimDailyQuest: claimDailyQuest,
    claimWeeklyQuest: claimWeeklyQuest,
    claimActivityChest: claimActivityChest,
    addQuestStat: addQuestStat,
    ensureQuestState: ensureQuestState
  };

})();
