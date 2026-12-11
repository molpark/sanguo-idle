/* ============================================================
   main.js - 游戏入口
   初始化所有模块，启动主循环
   ============================================================ */

(function() {
  'use strict';

  var lastTime = 0;
  var gameStartTime = 0;

  // ---------- 初始化 ----------

  function init() {
    console.log('🏛️ 三国风云·挂机版 启动中...');

    // 1. 读档
    var loadResult = Save.load();

    // 2. 初始化 UI
    UI.init();
    UIActions.init();
    UIGenerals.init();
    UIRecruit.init();
    UIBattle.init();
    UIForge.init();
    UIInventory.init();
    UISettings.init();
    UIAchievements.init();
    UILeaderboard.init();
    UITutorial.init();
    if (window.PerfMonitor) PerfMonitor.init();

    // 初始化成就状态
    if (window.Achievement) {
      Achievement.ensureAchievementState();
      Achievement.checkAchievements();
    }

    // 3. 新存档赠送初始武将
    if (loadResult.isNew) {
      giveStarterGenerals();
    }

    // 4. 启动自动保存
    Save.startAutoSave();

    // 4. 启动主循环
    gameStartTime = Date.now();
    lastTime = gameStartTime;
    requestAnimationFrame(gameLoop);

    // 5. 离线收益弹窗
    if (!loadResult.isNew && loadResult.offlineSeconds > 5) {
      // 先应用收益
      Save.applyOfflineRewards(loadResult.rewards);
      // 再显示弹窗
      var rewards = loadResult.rewards || {};
      rewards.totalSeconds = loadResult.offlineSeconds;
      UI.showOfflineModal(rewards);
      UI.addLog('🌙 欢迎回来！离线 ' + Utils.formatTime(loadResult.offlineSeconds), 'system');
    } else if (loadResult.isNew) {
      UI.addLog('🎉 欢迎来到三国风云·挂机版！', 'system');
      UI.addLog('💡 提示：先从内政-屯田开始，积累资源吧！', 'system');
    }

    // 6. 页面关闭前保存
    window.addEventListener('beforeunload', function() {
      Save.save();
    });

    // 7. 页面可见性变化（后台时降低帧率）
    document.addEventListener('visibilitychange', function() {
      if (document.hidden) {
        // 切到后台，立即保存一次
        Save.save();
      }
    });

    console.log('✅ 游戏启动完成');
  }

  // ---------- 初始武将赠送 ----------

  function giveStarterGenerals() {
    // 新存档赠送 2 个武将：周仓（N）+ 廖化（N）
    var starters = ['zhoucang', 'liaohua'];
    starters.forEach(function(templateId) {
      var general = General.createGeneral(templateId, 1);
      if (general) {
        General.addGeneral(general);
        UI.addLog('🎁 获得初始武将: ' + General.getTemplate(general).name, 'system');
      }
    });
    // 赠送一些初始铜钱用于招募
    State.addCoins(500);
  }

  // ---------- 测试模式：资源拉满 ----------

  function enableTestMode() {
    // 货币拉满
    State.addCoins(999999);
    State.addGems(99999);

    // 资源拉满
    var resList = ['grain', 'wood', 'ironOre', 'copperOre', 'silverOre', 'goldOre', 'jade',
                   'leather', 'sinew', 'herb', 'feed',
                   'ironBar', 'copperBar', 'steelBar', 'silverBar', 'goldBar',
                   'soldiers', 'hpPotion', 'atkPotion', 'defPotion', 'expPotion', 'revivePotion'];
    resList.forEach(function(r) {
      Resources.addResource(r, 99999);
    });

    // 技能等级拉满
    var skills = ['farm', 'mining', 'hunting', 'forge', 'craft', 'alchemy'];
    skills.forEach(function(s) {
      State.setSkillLevel(s, 99);
    });

    // 主帅等级拉满
    while (State.getPlayerLevel() < 99) {
      State.addPlayerXp(999999);
    }

    // 赠送所有武将
    var allGenerals = GeneralData.getAllGenerals();
    for (var id in allGenerals) {
      if (allGenerals.hasOwnProperty(id)) {
        if (!General.isOwned(id)) {
          var g = General.createGeneral(id, 50);
          General.addGeneral(g);
          // 送满碎片
          General.addFragments(id, 999);
        } else {
          General.addFragments(id, 999);
        }
      }
    }

    UI.addLog('🧪 测试模式已启用，资源/武将已拉满！', 'system');

    // 赠送一批装备
    var starterEquip = [
      'iron_sword', 'steel_sword', 'feather_fan', 'crane_fan',
      'iron_helm', 'silver_helm', 'iron_armor', 'silver_armor',
      'brown_horse', 'white_horse', 'liu_tao', 'san_lue',
      'jade_disk', 'jade_pendant', 'leather_armor', 'bronze_sword'
    ];
    starterEquip.forEach(function(eqId) {
      Equipment.addEquipment(eqId);
    });
    UI.addLog('🎁 获得初始装备 ×' + starterEquip.length, 'system');
  }

  // ---------- 主循环 ----------

  function gameLoop(timestamp) {
    var now = Date.now();
    var delta = now - lastTime;
    lastTime = now;

    // 逻辑 tick（动作进度检查）
    Actions.tick(now);

    // 累计游戏时长
    var state = State.getState();
    state.playTime += delta / 1000;

    // 继续循环
    requestAnimationFrame(gameLoop);
  }

  // ---------- 启动 ----------

  // 等待 DOM 加载完成
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 暴露部分函数到全局（供设置页调用）
  window.Game = {
    enableTestMode: enableTestMode
  };
})();
