/* ============================================================
   save.js - 存档系统
   localStorage 读写 + 自动保存 + 导入导出 + 离线收益
   ============================================================ */

var Save = (function() {
  'use strict';

  var STORAGE_KEY = 'sanguo_idle_save_v1';
  var AUTO_SAVE_INTERVAL = 10000; // 自动保存间隔（毫秒）
  var MAX_OFFLINE_HOURS = 8;      // 最大离线收益时长

  var autoSaveTimer = null;

  // ---------- 保存 ----------

  function save() {
    try {
      var state = State.getState();
      state.lastSaveTime = Date.now();
      var json = JSON.stringify(state);
      localStorage.setItem(STORAGE_KEY, json);
      Events.emit(Events.EVENT.SAVE_SAVED, { time: state.lastSaveTime });
      return true;
    } catch (e) {
      console.error('[Save] 保存失败:', e);
      return false;
    }
  }

  // ---------- 读取 ----------

  function load() {
    try {
      var json = localStorage.getItem(STORAGE_KEY);
      if (!json) {
        // 新存档
        State.reset();
        return { isNew: true, offlineSeconds: 0, rewards: null };
      }

      var loadedState = JSON.parse(json);

      // 版本迁移
      loadedState = migrate(loadedState);

      // 计算离线时间
      var now = Date.now();
      var lastSave = loadedState.lastSaveTime || now;
      var offlineSeconds = Math.floor((now - lastSave) / 1000);
      var maxOffline = MAX_OFFLINE_HOURS * 3600;

      if (offlineSeconds > maxOffline) {
        offlineSeconds = maxOffline;
      }

      // 设置状态
      State.setState(loadedState);

      // 计算离线收益（如果有离线时间且有动作在进行）
      var rewards = null;
      if (offlineSeconds > 5) {
        rewards = calculateOfflineRewards(offlineSeconds);
      }

      Events.emit(Events.EVENT.SAVE_LOADED, {
        isNew: false,
        offlineSeconds: offlineSeconds,
        rewards: rewards
      });

      return { isNew: false, offlineSeconds: offlineSeconds, rewards: rewards };
    } catch (e) {
      console.error('[Save] 读取失败:', e);
      State.reset();
      return { isNew: true, offlineSeconds: 0, rewards: null, error: e };
    }
  }

  // ---------- 版本迁移 ----------

  function migrate(state) {
    var defaultState = State.getDefaultState();
    var version = state.version || 0;

    // 补齐缺失字段（浅合并，顶层字段）
    for (var key in defaultState) {
      if (defaultState.hasOwnProperty(key) && state[key] === undefined) {
        state[key] = Utils.deepClone(defaultState[key]);
      }
    }

    // 补齐 settings 内部缺失字段
    if (state.settings) {
      for (var skey in defaultState.settings) {
        if (defaultState.settings.hasOwnProperty(skey) && state.settings[skey] === undefined) {
          state.settings[skey] = defaultState.settings[skey];
        }
      }
    }

    // 未来版本迁移在这里加 case
    // switch (version) {
    //   case 0:
    //     // v0 → v1 迁移逻辑
    //     state.version = 1;
    //     // fall through
    //   case 1:
    //     // v1 → v2
    //     ...
    // }

    state.version = State.SAVE_VERSION;
    return state;
  }

  // ---------- 离线收益计算 ----------

  function calculateOfflineRewards(offlineSeconds) {
    var state = State.getState();
    var rewards = {
      idle: null,
      battle: null,
      totalSeconds: offlineSeconds
    };

    // 内政线离线收益
    if (state.actions.idle && state.actions.idle.actionId && state.actions.idle.endTime > 0) {
      rewards.idle = calculateIdleOfflineRewards(offlineSeconds, state.actions.idle);
    }

    // 战斗线离线收益
    if (state.actions.battle && state.actions.battle.stage !== null && state.actions.battle.endTime > 0) {
      rewards.battle = calculateBattleOfflineRewards(offlineSeconds, state.actions.battle);
    }

    return rewards;
  }

  // 内政线离线收益：计算能完成多少次动作
  function calculateIdleOfflineRewards(offlineSeconds, actionState) {
    var action = Actions.getAction(actionState.skill, actionState.actionId);
    if (!action) return null;

    var duration = Actions.getActionDuration(action);
    if (duration <= 0) return null;

    // 先算当前正在进行的这次还剩多少时间
    var now = Date.now();
    var remainingCurrent = Math.max(0, (actionState.endTime - now) / 1000);
    var timeForMore = offlineSeconds - remainingCurrent;

    var completedCount = 0;
    var rewards = {};

    // 如果离线时间够完成当前这次
    if (remainingCurrent <= offlineSeconds) {
      completedCount = 1;
      // 加上剩余时间能完成的次数
      if (timeForMore > 0 && actionState.autoRepeat) {
        completedCount += Math.floor(timeForMore / duration);
      }

      // 计算总奖励
      var actionRewards = Actions.getActionRewards(action);
      for (var res in actionRewards) {
        if (actionRewards.hasOwnProperty(res)) {
          rewards[res] = Math.floor(actionRewards[res] * completedCount);
        }
      }

      // 技能 XP
      var skillXpGain = Math.floor((action.skillXp || 5) * completedCount);

      return {
        actionName: action.name,
        completedCount: completedCount,
        rewards: rewards,
        skillXp: skillXpGain,
        skill: actionState.skill
      };
    }

    return null; // 连当前这次都没完成，没收益
  }

  // 战斗线离线收益（扫荡）
  function calculateBattleOfflineRewards(offlineSeconds, battleState) {
    // Phase 3 再实现完整的战斗离线收益
    // 现在先占位，返回 null
    return null;
  }

  // 应用离线收益到游戏状态
  function applyOfflineRewards(rewards) {
    if (!rewards) return;

    // 内政线收益
    if (rewards.idle && rewards.idle.rewards) {
      for (var res in rewards.idle.rewards) {
        if (rewards.idle.rewards.hasOwnProperty(res)) {
          Resources.addResource(res, rewards.idle.rewards[res]);
        }
      }
      if (rewards.idle.skill && rewards.idle.skillXp) {
        State.addSkillXp(rewards.idle.skill, rewards.idle.skillXp);
      }
      // 玩家声望
      State.addPlayerXp(Math.floor(rewards.idle.completedCount * 2));
    }

    // 战斗线收益
    if (rewards.battle) {
      // Phase 3 实现
    }
  }

  // ---------- 自动保存 ----------

  function startAutoSave() {
    if (autoSaveTimer) return;
    autoSaveTimer = setInterval(save, AUTO_SAVE_INTERVAL);
  }

  function stopAutoSave() {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer);
      autoSaveTimer = null;
    }
  }

  // ---------- 导入导出 ----------

  function exportSave() {
    try {
      var state = State.getState();
      state.lastSaveTime = Date.now();
      var json = JSON.stringify(state);
      return Utils.encodeBase64(json);
    } catch (e) {
      console.error('[Save] 导出失败:', e);
      return '';
    }
  }

  function importSave(base64Str) {
    try {
      var json = Utils.decodeBase64(base64Str);
      if (!json) return false;
      var state = JSON.parse(json);
      state = migrate(state);
      State.setState(state);
      save();
      return true;
    } catch (e) {
      console.error('[Save] 导入失败:', e);
      return false;
    }
  }

  // ---------- 清除存档 ----------

  function clearSave() {
    localStorage.removeItem(STORAGE_KEY);
    State.reset();
  }

  // ---------- 检查是否有存档 ----------

  function hasSave() {
    return !!localStorage.getItem(STORAGE_KEY);
  }

  return {
    save: save,
    load: load,
    applyOfflineRewards: applyOfflineRewards,
    startAutoSave: startAutoSave,
    stopAutoSave: stopAutoSave,
    exportSave: exportSave,
    importSave: importSave,
    clearSave: clearSave,
    hasSave: hasSave,
    MAX_OFFLINE_HOURS: MAX_OFFLINE_HOURS
  };
})();
