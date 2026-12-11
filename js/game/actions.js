/* ============================================================
   actions.js - 双线动作引擎
   内政线 + 战斗线，两个独立计时器，自动重复
   ============================================================ */

var Actions = (function() {
  'use strict';

  // ---------- 动作查询（委托给 Skills 模块） ----------

  function getAction(skillName, actionId) {
    return Skills.getAction(skillName, actionId);
  }

  function getActionDuration(action) {
    var skillLevel = State.getSkillLevel(action.skill || 'farm');
    return Skills.calcActionDuration(action, skillLevel);
  }

  function getActionRewards(action) {
    var skillLevel = State.getSkillLevel(action.skill || 'farm');
    return Skills.calcActionRewards(action, skillLevel);
  }

  // ---------- 内政线 ----------

  // 开始一个内政动作
  function startIdleAction(skillName, actionId, autoRepeat) {
    var action = Skills.getAction(skillName, actionId);
    if (!action) return false;

    var skillLevel = State.getSkillLevel(skillName);
    if (skillLevel < action.levelReq) return false;

    var state = State.getState();
    var now = Date.now();
    var duration = Skills.calcActionDuration(action, skillLevel) * 1000;

    state.actions.idle = {
      skill: skillName,
      actionId: actionId,
      startTime: now,
      endTime: now + duration,
      autoRepeat: autoRepeat !== false
    };

    Events.emit(Events.EVENT.ACTION_STARTED, {
      line: 'idle',
      skill: skillName,
      actionId: actionId,
      action: action,
      endTime: now + duration
    });

    return true;
  }

  // 停止内政动作
  function stopIdleAction() {
    var state = State.getState();
    if (!state.actions.idle.actionId) return false;

    var info = state.actions.idle;
    state.actions.idle = {
      skill: null,
      actionId: null,
      startTime: 0,
      endTime: 0,
      autoRepeat: false
    };

    Events.emit(Events.EVENT.ACTION_STOPPED, {
      line: 'idle',
      skill: info.skill,
      actionId: info.actionId
    });

    return true;
  }

  // 获取内政线进度（0~1）
  function getIdleProgress() {
    var state = State.getState();
    var action = state.actions.idle;
    if (!action.actionId || action.endTime <= 0) return 0;

    var now = Date.now();
    var total = action.endTime - action.startTime;
    if (total <= 0) return 0;

    var elapsed = now - action.startTime;
    return Math.min(1, Math.max(0, elapsed / total));
  }

  // 获取内政线剩余时间（毫秒）
  function getIdleRemaining() {
    var state = State.getState();
    var action = state.actions.idle;
    if (!action.actionId || action.endTime <= 0) return 0;
    return Math.max(0, action.endTime - Date.now());
  }

  // 内政动作完成处理
  function completeIdleAction() {
    var state = State.getState();
    var actionState = state.actions.idle;
    if (!actionState.actionId) return;

    var action = Skills.getAction(actionState.skill, actionState.actionId);
    if (!action) {
      stopIdleAction();
      return;
    }

    // 计算奖励
    var skillLevel = State.getSkillLevel(actionState.skill);
    var rewards = Skills.calcActionRewards(action, skillLevel);

    // 发放资源奖励
    Resources.addBatch(rewards);

    // 技能 XP
    if (action.skillXp) {
      State.addSkillXp(actionState.skill, action.skillXp);
    }

    // 玩家声望
    if (action.playerXp) {
      State.addPlayerXp(action.playerXp);
    }

    // 日志
    var rewardText = '';
    for (var res in rewards) {
      if (rewards.hasOwnProperty(res)) {
        var def = Resources.getDef(res);
        rewardText += def.icon + rewards[res] + ' ';
      }
    }
    addLog('【内政】' + action.name + ' 完成！获得 ' + rewardText, 'reward');

    // 任务统计更新
    if (window.Achievement && Achievement.addQuestStat) {
      Achievement.addQuestStat('idleActions', 1);
      // 锻造/工艺/炼药 单独统计
      if (actionState.skill === 'forge' || actionState.skill === 'craft' || actionState.skill === 'alchemy') {
        Achievement.addQuestStat('crafts', 1);
      }
    }

    // 触发完成事件
    Events.emit(Events.EVENT.ACTION_COMPLETED, {
      line: 'idle',
      skill: actionState.skill,
      actionId: actionState.actionId,
      action: action,
      rewards: rewards
    });

    // 自动重复
    if (actionState.autoRepeat) {
      // 重新开始同一个动作
      startIdleAction(actionState.skill, actionState.actionId, true);
    } else {
      stopIdleAction();
    }
  }

  // ---------- 战斗线 ----------

  // 计算一场战斗的时长（秒）
  function getBattleDuration(zoneId, stageId) {
    var stage = ZoneData.getStage(zoneId, stageId);
    if (!stage) return 10;
    // 基础 8 秒 + 敌人数量 * 1.5 秒 + BOSS 额外 5 秒
    var base = 8 + stage.enemies.length * 1.5;
    if (stage.isBoss) base += 5;
    return base;
  }

  function startBattleAction(zoneId, stageId, autoRepeat) {
    var stage = ZoneData.getStage(zoneId, stageId);
    if (!stage) return false;

    var state = State.getState();

    // 检查是否有上阵武将（只计算已解锁位置内的）
    var formation = state.formation;
    var hasGeneral = false;
    var allSlots = (formation.frontRow || []).concat(formation.backRow || []);
    for (var i = 0; i < allSlots.length; i++) {
      // 只检查已解锁的位置
      if (window.Formation && !Formation.isSlotUnlocked(i)) continue;
      if (allSlots[i] !== null && allSlots[i] !== undefined) {
        hasGeneral = true;
        break;
      }
    }
    if (!hasGeneral) {
      addLog('⚠️ 请先在武将页面上阵武将！', 'system');
      return false;
    }

    var state = State.getState();
    var duration = getBattleDuration(zoneId, stageId) * 1000;
    var now = Date.now();

    state.actions.battle = {
      zone: zoneId,
      stage: stageId,
      startTime: now,
      endTime: now + duration,
      autoRepeat: !!autoRepeat
    };

    addLog('⚔️ 出征：' + stage.name, 'system');

    Events.emit(Events.EVENT.ACTION_STARTED, {
      line: 'battle',
      zone: zoneId,
      stage: stageId,
      stageData: stage
    });

    return true;
  }

  function stopBattleAction() {
    var state = State.getState();
    if (!state.actions.battle.stage) return false;

    var info = state.actions.battle;
    state.actions.battle = {
      zone: null,
      stage: null,
      startTime: 0,
      endTime: 0,
      autoRepeat: false
    };

    Events.emit(Events.EVENT.ACTION_STOPPED, {
      line: 'battle',
      zone: info.zone,
      stage: info.stage
    });

    return true;
  }

  function getBattleProgress() {
    var state = State.getState();
    var battle = state.actions.battle;
    if (!battle.stage || battle.endTime <= 0) return 0;

    var now = Date.now();
    var total = battle.endTime - battle.startTime;
    if (total <= 0) return 0;

    var elapsed = now - battle.startTime;
    return Math.min(1, Math.max(0, elapsed / total));
  }

  function getBattleRemaining() {
    var state = State.getState();
    var battle = state.actions.battle;
    if (!battle.stage || battle.endTime <= 0) return 0;
    return Math.max(0, battle.endTime - Date.now());
  }

  function completeBattleAction() {
    var state = State.getState();
    var battleState = state.actions.battle;
    if (!battleState.stage) return;

    var zoneId = battleState.zone;
    var stageId = battleState.stage;
    var stage = ZoneData.getStage(zoneId, stageId);
    if (!stage) {
      stopBattleAction();
      return;
    }

    // 获取上阵武将（前排 + 后排，保持位置索引，只取已解锁位置）
    var formation = state.formation;
    var playerGenerals = [];
    var frontRow = formation.frontRow || [];
    var backRow = formation.backRow || [];

    // 前排：position 0-2
    for (var i = 0; i < frontRow.length; i++) {
      if (window.Formation && !Formation.isSlotUnlocked(i)) continue;
      if (frontRow[i]) {
        var g = General.getGeneral(frontRow[i]);
        if (g) {
          g._battlePosition = i; // 前排 0-2
          playerGenerals.push(g);
        }
      }
    }
    // 后排：position 3-5
    for (var j = 0; j < backRow.length; j++) {
      var backIdx = 3 + j;
      if (window.Formation && !Formation.isSlotUnlocked(backIdx)) continue;
      if (backRow[j]) {
        var g2 = General.getGeneral(backRow[j]);
        if (g2) {
          g2._battlePosition = backIdx; // 后排 3-5
          playerGenerals.push(g2);
        }
      }
    }

    if (playerGenerals.length === 0) {
      stopBattleAction();
      return;
    }

    // 执行战斗模拟
    var result = Battle.simulateBattle(playerGenerals, stage.enemies);

    // 发放奖励（胜利才给全额奖励，失败给少量安慰奖）
    var rewards = stage.rewards || {};
    var victory = result.victory;

    if (victory) {
      // 成就统计
      if (window.Achievement) {
        Achievement.addStat('battlesWon', 1);
        if (stage.isBoss) Achievement.addStat('bossKills', 1);
        // 最大激活羁绊数
        if (window.BondSystem) {
          var activeBonds = BondSystem.calcActiveBonds(playerGenerals);
          if (activeBonds.length > Achievement.getStat('maxActiveBonds')) {
            Achievement.updateStat('maxActiveBonds', activeBonds.length);
          }
        }
        // 任务统计
        Achievement.addQuestStat('battles', 1);
        if (stage.isBoss) Achievement.addQuestStat('bossKills', 1);
        if (rewards.coins) Achievement.addQuestStat('coins', rewards.coins);
        if (rewards.generalXp) Achievement.addQuestStat('generalXp', rewards.generalXp);
      }
      // 铜钱
      if (rewards.coins) {
        State.addCoins(rewards.coins);
      }
      // 元宝
      if (rewards.gems) {
        State.addGems(rewards.gems);
      }
      // 玩家声望
      if (rewards.xp) {
        State.addPlayerXp(rewards.xp);
      }
      // 武将经验
      if (rewards.generalXp) {
        playerGenerals.forEach(function(g) {
          General.addXp(g, rewards.generalXp);
        });
      }
      // 碎片掉落
      var fragmentDrops = [];
      if (stage.dropFragments) {
        stage.dropFragments.forEach(function(drop) {
          if (Math.random() < drop.chance) {
            General.addFragments(drop.template, 1);
            var genTpl = GeneralData.getGeneral(drop.template);
            fragmentDrops.push({ template: drop.template, name: genTpl ? genTpl.name : drop.template, count: 1 });
            addLog('💎 获得武将碎片：' + genTpl.name + ' ×1', 'reward');
          }
        });
      }
      // 技能书掉落（BOSS更高概率）
      if (window.SkillSystem && window.Inventory) {
        var dropChance = stage.isBoss ? 0.25 : 0.05; // BOSS 25%，普通5%
        if (Math.random() < dropChance) {
          var allBooks = SkillSystem.getAllSkillBooks();
          // 按稀有度权重随机
          var weights = { N: 50, R: 30, SR: 15, SSR: 5 };
          var weightedBooks = [];
          for (var bi = 0; bi < allBooks.length; bi++) {
            var w = weights[allBooks[bi].rarity] || 10;
            for (var wi = 0; wi < w; wi++) {
              weightedBooks.push(allBooks[bi]);
            }
          }
          var droppedBook = weightedBooks[Math.floor(Math.random() * weightedBooks.length)];
          Inventory.addItem(droppedBook.id, 1);
          addLog('📜 获得技能书：' + droppedBook.name + ' ×1', 'reward');
        }
      }
      // 首通奖励
      var firstClearKey = 'zone' + zoneId + '_stage' + stageId;
      var isFirstClear = false;
      if (stage.firstClearRewards && !state.firstClears[firstClearKey]) {
        state.firstClears[firstClearKey] = true;
        isFirstClear = true;
        if (stage.firstClearRewards.gems) {
          State.addGems(stage.firstClearRewards.gems);
          addLog('🎁 首次通关奖励：元宝 ×' + stage.firstClearRewards.gems, 'reward');
        }
        if (stage.firstClearRewards.coins) {
          State.addCoins(stage.firstClearRewards.coins);
        }
      }

      // 更新最高通关记录
      if (zoneId > state.maxClearedZone ||
          (zoneId === state.maxClearedZone && stageId > state.maxClearedStage)) {
        state.maxClearedZone = zoneId;
        state.maxClearedStage = stageId;
      }

      addLog('🎉 战斗胜利！获得 💰' + (rewards.coins || 0) + ' 经验×' + (rewards.xp || 0), 'reward');
    } else {
      // 失败：少量经验
      var failXp = Math.floor((rewards.xp || 0) * 0.2);
      if (failXp > 0) {
        State.addPlayerXp(failXp);
      }
      addLog('💀 战斗失败... 获得少量经验', 'system');
    }

    // 士兵消耗
    if (window.Barracks && result.stats) {
      var totalMaxHp = 0;
      var totalDamage = 0;
      for (var si = 0; si < result.stats.playerUnits.length; si++) {
        var pu = result.stats.playerUnits[si];
        totalMaxHp += pu.maxHp || 0;
        totalDamage += pu.damageTaken || 0;
      }
      var lossRatio = totalMaxHp > 0 ? Math.min(1, totalDamage / totalMaxHp) : 0;
      var soldierLoss = Barracks.consumeSoldiers(lossRatio, victory);
      if (soldierLoss > 0) {
        addLog('⚔️ 战斗损失士兵 ' + soldierLoss + ' 名', 'system');
      }
    }

    // 触发战斗完成事件
    var isAuto = battleState.autoRepeat;
    var willContinue = isAuto && victory; // 是否还会继续下一场
    Events.emit(Events.EVENT.BATTLE_END, {
      zone: zoneId,
      stage: stageId,
      victory: victory,
      result: result,
      rewards: victory ? rewards : { xp: failXp },
      fragmentDrops: victory ? fragmentDrops : [],
      isFirstClear: victory && isFirstClear,
      isAuto: isAuto,
      willContinue: willContinue
    });

    // 自动重复
    if (battleState.autoRepeat && victory) {
      startBattleAction(zoneId, stageId, true);
    } else {
      stopBattleAction();
    }
  }

  // ---------- 每帧更新 ----------

  var lastProgressEmit = { idle: 0, battle: 0 };

  function tick(now) {
    var state = State.getState();

    // 内政线
    if (state.actions.idle.actionId && state.actions.idle.endTime > 0) {
      if (now >= state.actions.idle.endTime) {
        completeIdleAction();
      } else {
        // 节流：每 100ms 发一次进度事件
        if (now - lastProgressEmit.idle > 100) {
          lastProgressEmit.idle = now;
          Events.emit(Events.EVENT.ACTION_PROGRESS, {
            line: 'idle',
            progress: getIdleProgress(),
            remaining: getIdleRemaining()
          });
        }
      }
    }

    // 战斗线
    if (state.actions.battle.stage && state.actions.battle.endTime > 0) {
      if (now >= state.actions.battle.endTime) {
        completeBattleAction();
      } else {
        if (now - lastProgressEmit.battle > 100) {
          lastProgressEmit.battle = now;
          Events.emit(Events.EVENT.ACTION_PROGRESS, {
            line: 'battle',
            progress: getBattleProgress(),
            remaining: getBattleRemaining()
          });
        }
      }
    }
  }

  // ---------- 日志 ----------

  function addLog(text, type) {
    Events.emit(Events.EVENT.LOG_MESSAGE, { text: text, type: type || 'normal' });
  }

  // ---------- 检查动作是否在运行 ----------

  function isIdleRunning() {
    var state = State.getState();
    return !!state.actions.idle.actionId;
  }

  function isBattleRunning() {
    var state = State.getState();
    return !!state.actions.battle.stage;
  }

  // 获取当前内政动作信息
  function getCurrentIdleAction() {
    var state = State.getState();
    if (!state.actions.idle.actionId) return null;
    var action = Skills.getAction(state.actions.idle.skill, state.actions.idle.actionId);
    if (!action) return null;
    return {
      action: action,
      skill: state.actions.idle.skill,
      autoRepeat: state.actions.idle.autoRepeat,
      progress: getIdleProgress(),
      remaining: getIdleRemaining()
    };
  }

  return {
    // 动作查询
    getAction: getAction,
    getActionDuration: getActionDuration,
    getActionRewards: getActionRewards,

    // 内政线
    startIdleAction: startIdleAction,
    stopIdleAction: stopIdleAction,
    getIdleProgress: getIdleProgress,
    getIdleRemaining: getIdleRemaining,
    isIdleRunning: isIdleRunning,
    getCurrentIdleAction: getCurrentIdleAction,

    // 战斗线
    startBattleAction: startBattleAction,
    stopBattleAction: stopBattleAction,
    getBattleProgress: getBattleProgress,
    getBattleRemaining: getBattleRemaining,
    isBattleRunning: isBattleRunning,

    // 主循环
    tick: tick
  };
})();
