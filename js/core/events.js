/* ============================================================
   events.js - 事件总线
   模块间解耦通信，UI 层订阅事件刷新视图
   ============================================================ */

var Events = (function() {
  'use strict';

  // 事件名 → 回调函数数组
  var listeners = {};

  // 统计（调试用）
  var eventCount = 0;

  /**
   * 订阅事件
   * @param {string} eventName 事件名
   * @param {Function} callback 回调函数
   * @returns {Function} 取消订阅的函数
   */
  function on(eventName, callback) {
    if (!listeners[eventName]) {
      listeners[eventName] = [];
    }
    listeners[eventName].push(callback);

    // 返回取消订阅函数
    return function() {
      off(eventName, callback);
    };
  }

  /**
   * 订阅一次（触发后自动取消）
   */
  function once(eventName, callback) {
    var wrapper = function(data) {
      callback(data);
      off(eventName, wrapper);
    };
    return on(eventName, wrapper);
  }

  /**
   * 取消订阅
   */
  function off(eventName, callback) {
    if (!listeners[eventName]) return;
    var idx = listeners[eventName].indexOf(callback);
    if (idx !== -1) {
      listeners[eventName].splice(idx, 1);
    }
  }

  /**
   * 发布事件
   * @param {string} eventName 事件名
   * @param {*} data 事件数据
   */
  function emit(eventName, data) {
    eventCount++;
    if (!listeners[eventName]) return;
    // 复制一份，避免回调中订阅/取消导致遍历问题
    var cbs = listeners[eventName].slice();
    for (var i = 0; i < cbs.length; i++) {
      try {
        cbs[i](data);
      } catch (e) {
        console.error('[Events] 事件回调异常:', eventName, e);
      }
    }
  }

  /**
   * 清除某个事件的所有监听
   */
  function clear(eventName) {
    if (eventName) {
      delete listeners[eventName];
    } else {
      listeners = {};
    }
  }

  /**
   * 获取事件统计（调试）
   */
  function getStats() {
    var stats = { total: eventCount, events: {} };
    for (var name in listeners) {
      if (listeners.hasOwnProperty(name)) {
        stats.events[name] = listeners[name].length;
      }
    }
    return stats;
  }

  // ---------- 预定义事件名（集中管理，避免拼写错误） ----------
  var EVENT = {
    // 资源变化
    RESOURCE_CHANGED: 'resource:changed',
    RESOURCES_BATCH:   'resource:batch',

    // 玩家等级
    PLAYER_LEVEL_UP:   'player:levelup',
    PLAYER_XP_CHANGED: 'player:xpchanged',
    PRESTIGE:          'player:prestige',

    // 动作
    ACTION_STARTED:    'action:started',
    ACTION_PROGRESS:   'action:progress',
    ACTION_COMPLETED:  'action:completed',
    ACTION_STOPPED:    'action:stopped',

    // 技能
    SKILL_LEVEL_UP:    'skill:levelup',
    SKILL_XP_CHANGED:  'skill:xpchanged',

    // 武将
    GENERAL_RECRUITED: 'general:recruited',
    GENERAL_LEVEL_UP:  'general:levelup',
    GENERAL_ADVANCED:          'general:advanced',
    GENERAL_AWAKENED:          'general:awakened',
    GENERAL_SKILL_LEARNED:     'general:skilllearned',
    GENERAL_SKILL_FORGOTTEN:   'general:skillforgotten',

    // 战斗
    BATTLE_START:      'battle:start',
    BATTLE_LOG:        'battle:log',
    BATTLE_END:        'battle:end',

    // 装备
    EQUIPMENT_CHANGED: 'equipment:changed',

    // 成就
    ACHIEVEMENT_COMPLETED:     'achievement:completed',
    ACHIEVEMENT_CLAIMED:       'achievement:claimed',
    ACHIEVEMENT_STAT_CHANGED:  'achievement:statchanged',
    QUEST_UPDATED:             'quest:updated',
    QUEST_CLAIMED:             'quest:claimed',
    BARRACKS_UPGRADED:         'barracks:upgraded',

    // 阵型
    FORMATION_CHANGED:         'formation:changed',

    // UI
    TAB_CHANGED:       'ui:tabchanged',
    SHOW_FLOAT_TEXT:   'ui:floattext',
    LOG_MESSAGE:       'ui:log',

    // 存档
    SAVE_LOADED:       'save:loaded',
    SAVE_SAVED:        'save:saved'
  };

  return {
    on: on,
    once: once,
    off: off,
    emit: emit,
    clear: clear,
    getStats: getStats,
    EVENT: EVENT
  };
})();
