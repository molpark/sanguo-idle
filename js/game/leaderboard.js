/* ============================================================
   leaderboard.js - 排行榜系统
   本地排行榜：战力、收集、进度、征战、时长
   ============================================================ */

var Leaderboard = (function() {
  'use strict';

  // 排行榜类型
  var TYPE = {
    POWER: 'power',       // 战力榜
    COLLECTION: 'collection', // 收集榜
    PROGRESS: 'progress',   // 进度榜
    BATTLES: 'battles',     // 征战榜
    PLAYTIME: 'playtime'    // 时长榜
  };

  // 虚拟对手名字（三国人物）
  var NPC_NAMES = [
    '曹操', '刘备', '孙权', '诸葛亮', '关羽', '张飞', '赵云',
    '周瑜', '吕布', '司马懿', '孙策', '袁绍', '袁术', '刘表',
    '马超', '黄忠', '魏延', '郭嘉', '贾诩', '陆逊', '甘宁',
    '太史慈', '夏侯惇', '夏侯渊', '张辽', '徐晃', '张郃',
    '乐进', '于禁', '曹仁', '曹洪', '孙坚', '孙策', '吕蒙',
    '鲁肃', '陆逊', '张昭', '张纮', '顾雍', '诸葛瑾', '法正',
    '庞统', '徐庶', '姜维', '邓艾', '钟会', '羊祜', '杜预'
  ];

  // 生成虚拟排行榜数据
  function generateNPCList(type, playerValue) {
    var list = [];
    var count = 50; // 排行榜 50 名

    // 根据玩家数值生成合理的 NPC 数据
    var baseValue = playerValue > 0 ? playerValue : getDefaultBaseValue(type);

    for (var i = 0; i < count; i++) {
      var rank = i + 1;
      // 排名越高数值越高，呈递减曲线
      var ratio = 1 - (rank - 1) / count * 0.7;
      // 加入随机波动
      var randomFactor = 0.9 + Math.random() * 0.2;
      var value = Math.floor(baseValue * ratio * randomFactor * 1.5);

      // 确保第一名比玩家高一些
      if (rank === 1) {
        value = Math.floor(baseValue * 1.8);
      }

      list.push({
        rank: rank,
        name: NPC_NAMES[i % NPC_NAMES.length] + (i >= NPC_NAMES.length ? Math.floor(i / NPC_NAMES.length) : ''),
        value: value,
        isPlayer: false
      });
    }

    return list;
  }

  function getDefaultBaseValue(type) {
    switch (type) {
      case TYPE.POWER: return 50000;
      case TYPE.COLLECTION: return 15;
      case TYPE.PROGRESS: return 20;
      case TYPE.BATTLES: return 500;
      case TYPE.PLAYTIME: return 36000;
      default: return 100;
    }
  }

  // 获取玩家的某项数值
  function getPlayerValue(type) {
    var state = State.getState();
    var achStats = (state.achievements && state.achievements.stats) ? state.achievements.stats : {};

    switch (type) {
      case TYPE.POWER:
        return calcPlayerPower();
      case TYPE.COLLECTION:
        return achStats.totalGenerals || 0;
      case TYPE.PROGRESS:
        var zone = state.maxClearedZone || 0;
        var stage = state.maxClearedStage || 0;
        return zone * 5 + stage;
      case TYPE.BATTLES:
        return achStats.battlesWon || 0;
      case TYPE.PLAYTIME:
        return Math.floor(achStats.playTime || 0);
      default:
        return 0;
    }
  }

  // 计算玩家总战力（所有上阵武将战力之和）
  function calcPlayerPower() {
    if (!window.General || !window.Battle) return 0;
    var state = State.getState();
    var formation = state.formation;
    if (!formation) return 0;

    var totalPower = 0;
    var frontRow = formation.frontRow || [];
    var backRow = formation.backRow || [];
    var allSlots = frontRow.concat(backRow);
    var formationUids = {};
    for (var i = 0; i < allSlots.length; i++) {
      var uid = allSlots[i];
      if (uid) {
        formationUids[uid] = true;
        var gen = General.getGeneral(uid);
        if (gen) {
          totalPower += Battle.calcTeamPower([gen]);
        }
      }
    }

    // 加上未上阵武将战力的 30%
    var generals = state.generals || [];
    for (var j = 0; j < generals.length; j++) {
      var g = generals[j];
      if (!formationUids[g.uid]) {
        totalPower += Math.floor(Battle.calcTeamPower([g]) * 0.3);
      }
    }

    return totalPower;
  }

  // 获取排行榜列表（包含玩家）
  function getLeaderboard(type) {
    var playerValue = getPlayerValue(type);
    var npcList = generateNPCList(type, playerValue);

    // 插入玩家数据
    var playerEntry = {
      rank: 0,
      name: state_getPlayerName(),
      value: playerValue,
      isPlayer: true
    };

    // 找到玩家的排名位置
    var playerRank = 1;
    for (var i = 0; i < npcList.length; i++) {
      if (npcList[i].value > playerValue) {
        playerRank++;
      } else {
        break;
      }
    }
    playerEntry.rank = playerRank;

    // 合并列表，取前 50 名
    var fullList = npcList.slice(0, playerRank - 1);
    fullList.push(playerEntry);
    fullList = fullList.concat(npcList.slice(playerRank - 1, 49));

    // 重新分配排名
    for (var j = 0; j < fullList.length && j < 50; j++) {
      fullList[j].rank = j + 1;
    }

    return {
      list: fullList.slice(0, 50),
      playerRank: playerRank,
      playerValue: playerValue
    };
  }

  function state_getPlayerName() {
    try {
      return State.getState().playerName || '主公';
    } catch (e) {
      return '主公';
    }
  }

  // 格式化数值显示
  function formatValue(type, value) {
    switch (type) {
      case TYPE.POWER:
        return Utils.formatNumber(value) + ' 战力';
      case TYPE.COLLECTION:
        return value + ' 名武将';
      case TYPE.PROGRESS:
        var zone = Math.floor(value / 5);
        var stage = value % 5;
        return '第' + zone + '章第' + (stage + 1) + '关';
      case TYPE.BATTLES:
        return Utils.formatNumber(value) + ' 场';
      case TYPE.PLAYTIME:
        return formatPlayTime(value);
      default:
        return value;
    }
  }

  function formatPlayTime(seconds) {
    if (seconds < 60) return seconds + ' 秒';
    if (seconds < 3600) return Math.floor(seconds / 60) + ' 分钟';
    if (seconds < 86400) return Math.floor(seconds / 3600) + ' 小时';
    return Math.floor(seconds / 86400) + ' 天 ' + Math.floor((seconds % 86400) / 3600) + ' 时';
  }

  // 获取排行榜类型列表
  function getTypes() {
    return [
      { id: TYPE.POWER, name: '战力榜', icon: '⚔️' },
      { id: TYPE.COLLECTION, name: '收集榜', icon: '📚' },
      { id: TYPE.PROGRESS, name: '进度榜', icon: '🏆' },
      { id: TYPE.BATTLES, name: '征战榜', icon: '⚔️' },
      { id: TYPE.PLAYTIME, name: '时长榜', icon: '⏱️' }
    ];
  }

  return {
    TYPE: TYPE,
    getLeaderboard: getLeaderboard,
    getPlayerValue: getPlayerValue,
    formatValue: formatValue,
    getTypes: getTypes,
    calcPlayerPower: calcPlayerPower
  };

})();
