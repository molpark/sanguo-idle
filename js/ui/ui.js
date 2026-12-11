/* ============================================================
   ui.js - UI 总控
   顶部栏、标签页切换、日志、飘字、离线弹窗
   ============================================================ */

var UI = (function() {
  'use strict';

  var currentTab = 'idle';
  var logCollapsed = false;

  // ---------- 初始化 ----------

  function init() {
    initTabs();
    initTopBar();
    initActionStopBtns();
    initLogBar();
    initFloatText();
    initOfflineModal();
    bindEvents();
    refreshAll();
  }

  // ---------- 标签页 ----------

  function initTabs() {
    var navBtns = Utils.$$('.nav-btn');
    navBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var tab = btn.getAttribute('data-tab');
        switchTab(tab);
      });
    });
  }

  function switchTab(tabName) {
    if (currentTab === tabName) return;
    currentTab = tabName;

    // 更新导航按钮
    Utils.$$('.nav-btn').forEach(function(btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    // 更新内容面板
    Utils.$$('.tab-pane').forEach(function(pane) {
      pane.classList.toggle('active', pane.id === 'tab-' + tabName);
    });

    Events.emit(Events.EVENT.TAB_CHANGED, { tab: tabName });
  }

  function getCurrentTab() {
    return currentTab;
  }

  // ---------- 顶部状态栏 ----------

  function initTopBar() {
    // 按钮事件
    var btnBag = Utils.$('#btn-bag');
    var btnSettings = Utils.$('#btn-settings');
    if (btnBag) {
      btnBag.addEventListener('click', function() {
        addLog('背包系统开发中...', 'system');
      });
    }
    if (btnSettings) {
      btnSettings.addEventListener('click', function() {
        addLog('设置系统开发中...', 'system');
      });
    }
  }

  function initActionStopBtns() {
    var idleStopBtn = Utils.$('#idle-stop-btn');
    if (idleStopBtn) {
      idleStopBtn.addEventListener('click', function() {
        Actions.stopIdleAction();
        addLog('已停止内政动作', 'system');
      });
    }

    var battleStopBtn = Utils.$('#battle-stop-btn');
    if (battleStopBtn) {
      battleStopBtn.addEventListener('click', function() {
        Actions.stopBattleAction();
        addLog('已停止战斗动作', 'system');
      });
    }
  }

  function refreshTopBar() {
    var state = State.getState();

    // 等级
    var levelEl = Utils.$('#player-level');
    if (levelEl) levelEl.textContent = state.playerLevel;

    // XP 条
    var xpFill = Utils.$('#player-xp-fill');
    if (xpFill) {
      var needed = State.getPlayerXpNeeded();
      var pct = needed > 0 ? (state.playerXp / needed * 100) : 0;
      xpFill.style.width = pct + '%';
    }

    // 资源
    setResourceText('res-coins', state.coins);
    setResourceText('res-gems', state.gems);
    setResourceText('res-grain', state.resources.grain);
    setResourceText('res-wood', state.resources.wood);
  }

  function setResourceText(id, value) {
    var el = Utils.$('#' + id);
    if (el) el.textContent = Utils.formatNumber(value);
  }

  // ---------- 双线动作面板 ----------

  function refreshActionPanels() {
    refreshIdlePanel();
    refreshBattlePanel();
  }

  function refreshIdlePanel() {
    var statusEl = Utils.$('#idle-status');
    var nameEl = Utils.$('#idle-action-name');
    var fillEl = Utils.$('#idle-progress-fill');
    var progTextEl = Utils.$('#idle-progress-text');
    var rewardEl = Utils.$('#idle-reward-text');
    var stopBtn = Utils.$('#idle-stop-btn');

    var current = Actions.getCurrentIdleAction();

    if (current) {
      var action = current.action;
      statusEl.textContent = '执行中';
      statusEl.classList.add('active');
      nameEl.textContent = action.icon + ' ' + action.name;
      stopBtn.style.display = 'inline-block';

      var pct = current.progress * 100;
      fillEl.style.width = pct + '%';
      progTextEl.textContent = Math.floor(pct) + '% · ' + Utils.formatTimeShort(current.remaining / 1000);

      var rewards = Actions.getActionRewards(action);
      var rewardText = '';
      var first = true;
      for (var res in rewards) {
        if (rewards.hasOwnProperty(res)) {
          if (!first) rewardText += ' ';
          first = false;
          var def = Resources.getDef(res);
          rewardText += '+' + rewards[res] + def.icon;
        }
      }
      rewardEl.textContent = rewardText;
    } else {
      statusEl.textContent = '空闲中';
      statusEl.classList.remove('active');
      nameEl.textContent = '--';
      fillEl.style.width = '0%';
      progTextEl.textContent = '0%';
      rewardEl.textContent = '选择一个内政动作';
      stopBtn.style.display = 'none';
    }
  }

  function refreshBattlePanel() {
    var statusEl = Utils.$('#battle-status');
    var nameEl = Utils.$('#battle-action-name');
    var fillEl = Utils.$('#battle-progress-fill');
    var progTextEl = Utils.$('#battle-progress-text');
    var powerEl = Utils.$('#battle-power-text');
    var stopBtn = Utils.$('#battle-stop-btn');

    if (Actions.isBattleRunning()) {
      // Phase 3 完善
      statusEl.textContent = '战斗中';
      statusEl.classList.add('active');
      nameEl.textContent = '⚔️ 出征中...';
      stopBtn.style.display = 'inline-block';
      var pct = Actions.getBattleProgress() * 100;
      fillEl.style.width = pct + '%';
      progTextEl.textContent = Math.floor(pct) + '%';
      powerEl.textContent = '战力: 0';
    } else {
      statusEl.textContent = '空闲中';
      statusEl.classList.remove('active');
      nameEl.textContent = '--';
      fillEl.style.width = '0%';
      progTextEl.textContent = '0%';
      powerEl.textContent = '战力: 0';
      stopBtn.style.display = 'none';
    }
  }

  // ---------- 日志栏 ----------

  function initLogBar() {
    var toggleBtn = Utils.$('#log-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', toggleLog);
    }
  }

  function toggleLog() {
    var logBar = Utils.$('#log-bar');
    var toggleBtn = Utils.$('#log-toggle');
    logCollapsed = !logCollapsed;
    if (logCollapsed) {
      logBar.classList.add('collapsed');
      toggleBtn.textContent = '▲';
    } else {
      logBar.classList.remove('collapsed');
      toggleBtn.textContent = '▼';
    }
  }

  function addLog(text, type) {
    var logContent = Utils.$('#log-content');
    if (!logContent) return;

    var line = Utils.createEl('div', 'log-line log-' + (type || 'normal'), logContent);
    line.textContent = text;

    // 自动滚动到底部
    logContent.scrollTop = logContent.scrollHeight;

    // 限制日志行数
    var lines = logContent.querySelectorAll('.log-line');
    if (lines.length > 200) {
      for (var i = 0; i < 50; i++) {
        if (lines[i]) lines[i].remove();
      }
    }
  }

  // ---------- 飘字效果 ----------

  function initFloatText() {
    // 飘字由事件触发
  }

  function showFloatText(text, x, y, type) {
    var container = Utils.$('#float-text-container');
    if (!container) return;

    var el = Utils.createEl('div', 'float-text ' + (type || 'gain'), container);
    el.textContent = text;

    // 如果没给坐标，默认在屏幕中间偏上
    if (x === undefined || y === undefined) {
      x = window.innerWidth / 2 - 30;
      y = window.innerHeight / 2;
    }

    el.style.left = x + 'px';
    el.style.top = y + 'px';

    // 动画结束后移除
    setTimeout(function() {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1500);
  }

  // ---------- 离线收益弹窗 ----------

  function initOfflineModal() {
    var confirmBtn = Utils.$('#offline-confirm');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', function() {
        hideOfflineModal();
      });
    }
  }

  function showOfflineModal(offlineData) {
    var modal = Utils.$('#offline-modal');
    if (!modal) return;

    var durationEl = Utils.$('#offline-duration');
    var rewardsEl = Utils.$('#offline-rewards');

    durationEl.textContent = Utils.formatTime(offlineData.totalSeconds);
    rewardsEl.innerHTML = '';

    var hasRewards = false;

    if (offlineData.idle && offlineData.idle.rewards) {
      hasRewards = true;
      var idleTitle = Utils.createEl('div', '', rewardsEl);
      idleTitle.style.cssText = 'width:100%;text-align:center;color:var(--color-gold);margin-bottom:8px;';
      idleTitle.textContent = '🏛️ 内政线 · ' + offlineData.idle.actionName + ' ×' + offlineData.idle.completedCount + '次';

      for (var res in offlineData.idle.rewards) {
        if (offlineData.idle.rewards.hasOwnProperty(res)) {
          var def = Resources.getDef(res);
          var tag = Utils.createEl('span', 'reward-tag', rewardsEl);
          tag.textContent = def.icon + ' +' + Utils.formatNumber(offlineData.idle.rewards[res]);
        }
      }
    }

    if (offlineData.battle) {
      // Phase 3
    }

    if (!hasRewards) {
      var empty = Utils.createEl('div', '', rewardsEl);
      empty.style.cssText = 'color:var(--color-text-dim);text-align:center;';
      empty.textContent = '离线期间没有进行中的动作';
    }

    modal.style.display = 'flex';
  }

  function hideOfflineModal() {
    var modal = Utils.$('#offline-modal');
    if (modal) modal.style.display = 'none';
  }

  // ---------- 事件绑定 ----------

  function bindEvents() {
    // 资源变化 → 刷新顶部栏
    Events.on(Events.EVENT.RESOURCE_CHANGED, function() {
      refreshTopBar();
    });

    // 批量资源变化 → 刷新顶部栏（只刷一次）
    Events.on(Events.EVENT.RESOURCES_BATCH, function() {
      refreshTopBar();
    });

    // 玩家 XP 变化 → 刷新顶部栏
    Events.on(Events.EVENT.PLAYER_XP_CHANGED, function() {
      refreshTopBar();
    });

    Events.on(Events.EVENT.PLAYER_LEVEL_UP, function(data) {
      addLog('🎉 恭喜！主公升至 Lv.' + data.level + '！', 'system');
      showFloatText('🎉 升级！Lv.' + data.level, undefined, undefined, 'gain');
    });

    // 技能升级
    Events.on(Events.EVENT.SKILL_LEVEL_UP, function(data) {
      var def = Skills.getSkillDef(data.skill);
      addLog('📈 ' + def.name + ' 技能升至 Lv.' + data.level + '！', 'system');
    });

    // 动作进度 → 刷新面板
    Events.on(Events.EVENT.ACTION_PROGRESS, function(data) {
      if (data.line === 'idle') {
        refreshIdlePanel();
      } else {
        refreshBattlePanel();
      }
    });

    // 动作开始/停止 → 刷新面板
    Events.on(Events.EVENT.ACTION_STARTED, function(data) {
      refreshActionPanels();
    });

    Events.on(Events.EVENT.ACTION_STOPPED, function(data) {
      refreshActionPanels();
    });

    Events.on(Events.EVENT.ACTION_COMPLETED, function(data) {
      refreshActionPanels();
    });

    // 日志
    Events.on(Events.EVENT.LOG_MESSAGE, function(data) {
      addLog(data.text, data.type);
    });

    // 飘字
    Events.on(Events.EVENT.SHOW_FLOAT_TEXT, function(data) {
      showFloatText(data.text, data.x, data.y, data.type);
    });
  }

  // ---------- 全部刷新 ----------

  function refreshAll() {
    refreshTopBar();
    refreshActionPanels();
  }

  return {
    init: init,
    switchTab: switchTab,
    getCurrentTab: getCurrentTab,
    refreshTopBar: refreshTopBar,
    refreshActionPanels: refreshActionPanels,
    addLog: addLog,
    showFloatText: showFloatText,
    showOfflineModal: showOfflineModal,
    hideOfflineModal: hideOfflineModal,
    refreshAll: refreshAll
  };
})();
