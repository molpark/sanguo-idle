/* ============================================================
   ui_actions.js - 内政动作 UI
   屯田/采矿/狩猎 三个技能的动作列表 + 详情面板
   ============================================================ */

var UIActions = (function() {
  'use strict';

  var currentSkill = 'farm';
  var selectedActionId = null;
  var city3dInited = false;
  var citySceneHandle = null;

  // ---------- 初始化 ----------

  function init() {
    initSkillTabs();
    renderActionList();
    bindEvents();

    // 如果当前在内政页且 Three.js 可用，初始化主城 3D
    if (window.THREE && window.Scene3D && window.City3D && UI.getCurrentTab() === 'idle') {
      initCity3D();
    }
  }

  // ---------- 主城 3D ----------

  function initCity3D() {
    if (city3dInited) return;
    var container = document.getElementById('city-3d-container');
    if (!container || !window.THREE || !window.Scene3D) return;

    try {
      Scene3D.init(container, {
        cameraPos: { x: 0, y: 5, z: 12 },
        cameraLookAt: { x: 0, y: 3, z: -5 },
        bgColor: 0x0f0f1a,
        fogColor: 0x0f0f1a,
        fogNear: 15,
        fogFar: 50
      });

      var scene = Scene3D.getScene();

      // 初始化主城
      if (window.City3D) {
        City3D.initCity(scene);
      }

      // 低帧率更新（主城场景不需要 60fps）
      var cityUpdateAccum = 0;
      Scene3D.addUpdateCallback(function(delta) {
        // 限制约 15fps 更新
        cityUpdateAccum += delta;
        if (cityUpdateAccum >= 1/15) {
          if (window.City3D) {
            City3D.update(cityUpdateAccum);
          }
          cityUpdateAccum = 0;
        }
      });

      // 隐藏占位文字
      var placeholder = container.querySelector('.city-3d-placeholder');
      if (placeholder) placeholder.style.display = 'none';

      city3dInited = true;
    } catch (e) {
      console.error('Failed to init city 3D:', e);
    }
  }

  function disposeCity3D() {
    if (!city3dInited) return;
    if (window.City3D) City3D.dispose();
    if (window.Scene3D) Scene3D.dispose();
    city3dInited = false;
  }

  // ---------- 技能标签切换 ----------

  function initSkillTabs() {
    var tabs = Utils.$$('.skill-tab');
    tabs.forEach(function(tab) {
      tab.addEventListener('click', function() {
        var skill = tab.getAttribute('data-skill');
        switchSkill(skill);
      });
    });
  }

  function switchSkill(skillName) {
    if (currentSkill === skillName) return;
    currentSkill = skillName;
    selectedActionId = null;

    // 更新标签状态
    Utils.$$('.skill-tab').forEach(function(tab) {
      tab.classList.toggle('active', tab.getAttribute('data-skill') === skillName);
    });

    renderActionList();
    renderDetail(null);
  }

  // ---------- 动作列表 ----------

  function renderActionList() {
    var listEl = Utils.$('#idle-action-list');
    if (!listEl) return;

    listEl.innerHTML = '';

    // 兵营标签特殊处理
    if (currentSkill === 'barracks') {
      renderBarracksPanel(listEl);
      return;
    }

    var actions = Skills.getSkillActions(currentSkill);
    var skillLevel = State.getSkillLevel(currentSkill);
    var skillDef = Skills.getSkillDef(currentSkill);

    // 技能等级头部（带进度条）
    var header = Utils.createEl('div', 'skill-header', listEl);
    var skillXp = State.getSkillXp(currentSkill);
    var skillXpNeeded = State.getSkillXpNeeded(currentSkill);
    var xpPct = Math.min(100, (skillXp / skillXpNeeded) * 100);

    header.innerHTML =
      '<div class="skill-header-top">' +
      '  <span class="skill-header-name">' + skillDef.icon + ' ' + skillDef.name + '</span>' +
      '  <span class="skill-header-level">Lv.' + skillLevel + '</span>' +
      '</div>' +
      '<div class="skill-xp-bar">' +
      '  <div class="skill-xp-fill" style="width:' + xpPct.toFixed(1) + '%"></div>' +
      '  <span class="skill-xp-text">' + Math.floor(skillXp) + ' / ' + skillXpNeeded + ' XP</span>' +
      '</div>';

    // 下一个解锁动作提示
    var nextUnlock = getNextUnlockAction(actions, skillLevel);
    if (nextUnlock) {
      var unlockHint = Utils.createEl('div', 'skill-unlock-hint', listEl);
      unlockHint.innerHTML = '🔓 下一个解锁：<span class="unlock-action">' + nextUnlock.name + '</span>（Lv.' + nextUnlock.levelReq + '）';
    }

    actions.forEach(function(action) {
      var unlocked = skillLevel >= action.levelReq;
      var item = Utils.createEl('div', 'action-item', listEl);
      if (!unlocked) item.classList.add('locked');
      if (action.id === selectedActionId) item.classList.add('selected');

      // 图标
      var icon = Utils.createEl('div', 'action-item-icon', item);
      icon.textContent = action.icon;

      // 信息
      var info = Utils.createEl('div', 'action-item-info', item);
      var name = Utils.createEl('div', 'action-item-name', info);
      name.textContent = action.name + (unlocked ? '' : ' 🔒');

      var meta = Utils.createEl('div', 'action-item-meta', info);

      var rewards = Skills.calcActionRewards(action, skillLevel);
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
      meta.textContent = rewardText + ' · ' + Skills.calcActionDuration(action, skillLevel) + '秒';

      // 等级要求
      var level = Utils.createEl('div', 'action-item-level', item);
      if (unlocked) {
        level.textContent = 'Lv.' + action.levelReq + '+';
      } else {
        level.textContent = '需Lv.' + action.levelReq;
      }

      // 点击事件
      if (unlocked) {
        item.addEventListener('click', function() {
          selectAction(action.id);
        });
      }
    });
  }

  // 获取下一个即将解锁的动作
  function getNextUnlockAction(actions, currentLevel) {
    for (var i = 0; i < actions.length; i++) {
      if (actions[i].levelReq > currentLevel) {
        return actions[i];
      }
    }
    return null;
  }

  // 从动作项位置飘出资源获得飘字
  function showResourceFloatTexts(actionId, rewards) {
    var items = Utils.$$('#idle-action-list .action-item');
    var actions = Skills.getSkillActions(currentSkill);
    var targetEl = null;

    // 找到对应动作项的 DOM 元素
    for (var i = 0; i < items.length; i++) {
      if (actions[i] && actions[i].id === actionId) {
        targetEl = items[i];
        break;
      }
    }

    if (!targetEl) return;

    var rect = targetEl.getBoundingClientRect();
    var baseX = rect.left + rect.width / 2;
    var baseY = rect.top + rect.height / 2;

    var index = 0;
    for (var res in rewards) {
      if (rewards.hasOwnProperty(res) && rewards[res] > 0) {
        (function(resName, amount, idx) {
          var def = Resources.getDef(resName);
          var text = '+' + Utils.formatNumber(amount) + ' ' + def.icon;
          // 每个资源错开位置，形成扇形散开
          var offsetX = (idx - 0.5) * 60;
          var offsetY = idx * 8;
          setTimeout(function() {
            UI.showFloatText(text, baseX + offsetX, baseY + offsetY, 'resource');
          }, idx * 80);
        })(res, rewards[res], index);
        index++;
      }
    }
  }

  // ---------- 兵营面板 ----------

  function renderBarracksPanel(container) {
    if (!window.Barracks) {
      container.innerHTML = '<div class="detail-placeholder">兵营系统加载中...</div>';
      return;
    }

    var level = Barracks.getBarracksLevel();
    var capacity = Barracks.getSoldierCapacity();
    var soldiers = Barracks.getSoldiers();
    var eliteSoldiers = Barracks.getEliteSoldiers();
    var upgradeCost = Barracks.getUpgradeCost();
    var recruitTypes = Barracks.getRecruitTypes();

    // 兵营状态面板
    var statusPanel = Utils.createEl('div', 'barracks-status', container);
    statusPanel.innerHTML =
      '<div class="barracks-header">' +
      '  <span class="barracks-title">🏰 兵营 Lv.' + level + '</span>' +
      '  <span class="barracks-capacity">容量：' + Utils.formatNumber(soldiers) + ' / ' + Utils.formatNumber(capacity) + '</span>' +
      '</div>' +
      '<div class="barracks-hp-bar">' +
      '  <div class="barracks-hp-fill" style="width:' + (soldiers / capacity * 100).toFixed(1) + '%"></div>' +
      '</div>' +
      '<div class="barracks-stats">' +
      '  <div class="stat-item"><span class="stat-icon">⚔️</span><span class="stat-label">普通士兵</span><span class="stat-value">' + Utils.formatNumber(soldiers) + '</span></div>' +
      '  <div class="stat-item"><span class="stat-icon">🛡️</span><span class="stat-label">精锐士兵</span><span class="stat-value">' + Utils.formatNumber(eliteSoldiers) + '</span></div>' +
      '  <div class="stat-item"><span class="stat-icon">❤️</span><span class="stat-label">HP加成</span><span class="stat-value">+' + Math.floor(Barracks.getSoldierHpBonus() * 100) + '%</span></div>' +
      '</div>';

    // 升级兵营
    if (upgradeCost) {
      var upgradePanel = Utils.createEl('div', 'barracks-upgrade', container);
      var costText = '';
      var canUpgrade = true;
      for (var res in upgradeCost) {
        if (upgradeCost.hasOwnProperty(res)) {
          var def = Resources.getDef(res);
          var have = Resources.getResource(res);
          var enough = have >= upgradeCost[res];
          if (!enough) canUpgrade = false;
          costText += '<span class="' + (enough ? '' : 'cost-insufficient') + '">' + def.icon + upgradeCost[res] + '</span> ';
        }
      }
      upgradePanel.innerHTML =
        '<div class="upgrade-title">⬆️ 升级兵营（Lv.' + (level + 1) + '）</div>' +
        '<div class="upgrade-cost">消耗：' + costText + '</div>' +
        '<div class="upgrade-effect">容量提升至 ' + Utils.formatNumber(Barracks.getBarracksConfig()[level].capacity) + '</div>';
      var upgradeBtn = Utils.createEl('button', 'btn btn-primary upgrade-btn', upgradePanel);
      upgradeBtn.textContent = '升级';
      upgradeBtn.disabled = !canUpgrade;
      upgradeBtn.addEventListener('click', function() {
        var result = Barracks.upgradeBarracks();
        if (result.success) {
          renderActionList();
        } else {
          UI.addLog('⚠️ ' + result.message, 'system');
        }
      });
    }

    // 征兵动作列表
    var recruitTitle = Utils.createEl('div', 'barracks-section-title', container);
    recruitTitle.textContent = '⚔️ 征兵';

    recruitTypes.forEach(function(rt) {
      var item = Utils.createEl('div', 'action-item recruit-item', container);
      if (!rt.unlocked) item.classList.add('locked');

      var icon = Utils.createEl('div', 'action-item-icon', item);
      icon.textContent = rt.icon;

      var info = Utils.createEl('div', 'action-item-info', item);
      var name = Utils.createEl('div', 'action-item-name', info);
      name.textContent = rt.name + (rt.unlocked ? '' : ' 🔒 Lv.' + rt.unlockLevel);

      var meta = Utils.createEl('div', 'action-item-meta', info);
      var costParts = [];
      for (var res in rt.cost) {
        if (rt.cost.hasOwnProperty(res)) {
          var def = Resources.getDef(res);
          costParts.push(def.icon + rt.cost[res]);
        }
      }
      meta.innerHTML = '消耗: ' + costParts.join(' ') + ' | 获得: ' + rt.soldiers + (rt.isElite ? '精锐' : '兵') + ' | ' + rt.duration + '秒';

      // 征兵按钮
      var btnWrap = Utils.createEl('div', 'action-item-btn', item);
      var btn = Utils.createEl('button', 'btn btn-small btn-primary', btnWrap);
      btn.textContent = '征兵';
      btn.disabled = !rt.unlocked;
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (!rt.unlocked) return;
        // 征兵（资源检查和扣除在 Barracks.recruit 中处理）
        var result = Barracks.recruit(rt.id);
        if (result.success) {
          // 飘字效果
          var rect = item.getBoundingClientRect();
          UI.showFloatText('+' + result.amount + '⚔️', rect.left + rect.width / 2, rect.top + rect.height / 2, 'resource');
          renderActionList();
        } else {
          UI.addLog('⚠️ ' + result.message, 'system');
        }
      });
    });
  }

  // ---------- 选中动作 ----------

  function selectAction(actionId) {
    selectedActionId = actionId;

    // 更新列表选中状态
    var items = Utils.$$('#idle-action-list .action-item');
    items.forEach(function(item, index) {
      var actions = Skills.getSkillActions(currentSkill);
      if (actions[index] && actions[index].id === actionId) {
        item.classList.add('selected');
      } else {
        item.classList.remove('selected');
      }
    });

    var action = Skills.getAction(currentSkill, actionId);
    renderDetail(action);
  }

  // ---------- 详情面板 ----------

  function renderDetail(action) {
    var detailEl = Utils.$('#idle-action-detail');
    if (!detailEl) return;

    if (!action) {
      detailEl.innerHTML = '<div class="detail-placeholder">选择一个动作查看详情</div>';
      return;
    }

    var skillLevel = State.getSkillLevel(currentSkill);
    var rewards = Skills.calcActionRewards(action, skillLevel);
    var duration = Skills.calcActionDuration(action, skillLevel);
    var isRunning = Actions.isIdleRunning();
    var current = Actions.getCurrentIdleAction();
    var isCurrentAction = current && current.action.id === action.id && current.skill === currentSkill;

    var html = '';
    html += '<div class="detail-title">' + action.icon + ' ' + action.name + '</div>';
    html += '<div class="detail-section">';
    html += '  <p style="color:var(--color-text-dim);font-size:12px;line-height:1.6;">' + action.description + '</p>';
    html += '</div>';

    html += '<div class="detail-section">';
    html += '  <h4>📊 基础信息</h4>';
    html += '  <div class="detail-stats">';
    html += '    <span class="stat-label">耗时</span><span class="stat-value">' + duration + ' 秒</span>';
    html += '    <span class="stat-label">技能等级</span><span class="stat-value">Lv.' + action.levelReq + '+</span>';
    html += '    <span class="stat-label">技能 XP</span><span class="stat-value">+' + action.skillXp + '</span>';
    html += '    <span class="stat-label">主公声望</span><span class="stat-value">+' + action.playerXp + '</span>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="detail-section">';
    html += '  <h4>🎁 产出奖励</h4>';
    html += '  <div class="detail-rewards">';
    for (var res in rewards) {
      if (rewards.hasOwnProperty(res)) {
        var def = Resources.getDef(res);
        html += '<span class="reward-tag">' + def.icon + ' ' + def.name + ' +' + rewards[res] + '</span>';
      }
    }
    html += '  </div>';
    html += '</div>';

    // 等级加成说明
    if (action.levelBonus) {
      html += '<div class="detail-section">';
      html += '  <h4>📈 等级加成</h4>';
      html += '  <p style="font-size:12px;color:var(--color-text-dim);">每升1级：';
      var bonusParts = [];
      for (var bRes in action.levelBonus) {
        if (action.levelBonus.hasOwnProperty(bRes)) {
          var bDef = Resources.getDef(bRes);
          bonusParts.push(bDef.name + ' +' + Math.round(action.levelBonus[bRes] * 100) + '%');
        }
      }
      html += bonusParts.join('、');
      html += '（当前 Lv.' + skillLevel + '）</p>';
      html += '</div>';
    }

    // 操作按钮
    html += '<div style="margin-top:16px;display:flex;gap:8px;">';
    if (isCurrentAction) {
      html += '<button class="btn-primary btn-start" id="btn-stop-action" disabled>执行中...</button>';
      html += '<button class="btn-secondary" id="btn-cancel-action">停止</button>';
    } else if (isRunning) {
      html += '<button class="btn-primary btn-start" id="btn-start-action" disabled>内政线忙碌中</button>';
    } else {
      html += '<button class="btn-primary btn-start" id="btn-start-action">▶ 开始执行</button>';
    }
    html += '</div>';

    // 自动重复选项
    if (!isCurrentAction && !isRunning) {
      html += '<div style="margin-top:8px;">';
      html += '  <label style="font-size:12px;color:var(--color-text-dim);cursor:pointer;">';
      html += '    <input type="checkbox" id="chk-auto-repeat" checked> 自动重复';
      html += '  </label>';
      html += '</div>';
    }

    detailEl.innerHTML = html;

    // 绑定按钮事件
    var startBtn = Utils.$('#btn-start-action');
    if (startBtn) {
      startBtn.addEventListener('click', function() {
        var autoRepeat = Utils.$('#chk-auto-repeat');
        var repeat = autoRepeat ? autoRepeat.checked : true;
        var success = Actions.startIdleAction(currentSkill, action.id, repeat);
        if (success) {
          UI.addLog('开始执行：' + action.name, 'system');
          renderDetail(action); // 刷新按钮状态
        }
      });
    }

    var cancelBtn = Utils.$('#btn-cancel-action');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function() {
        Actions.stopIdleAction();
        UI.addLog('已停止：' + action.name, 'system');
        renderDetail(action);
      });
    }
  }

  // ---------- 事件绑定 ----------

  function bindEvents() {
    // 标签页切换 → 主城 3D 创建/销毁
    Events.on(Events.EVENT.TAB_CHANGED, function(data) {
      if (data.tab === 'idle') {
        if (window.THREE && window.Scene3D && window.City3D) {
          initCity3D();
        }
      } else {
        disposeCity3D();
      }
    });

    // 技能升级 → 刷新列表 + 飘字提示
    Events.on(Events.EVENT.SKILL_LEVEL_UP, function(data) {
      if (data.skill === currentSkill) {
        var skillDef = Skills.getSkillDef(currentSkill);
        UI.showFloatText('🎉 ' + skillDef.name + ' 升至 Lv.' + data.level + '！', undefined, undefined, 'gain');
        renderActionList();

        // 检查是否有新动作解锁，高亮显示
        var actions = Skills.getSkillActions(currentSkill);
        var newlyUnlocked = [];
        for (var i = 0; i < actions.length; i++) {
          if (actions[i].levelReq === data.level) {
            newlyUnlocked.push(actions[i]);
          }
        }
        if (newlyUnlocked.length > 0) {
          setTimeout(function() {
            var items = Utils.$$('#idle-action-list .action-item');
            for (var j = 0; j < items.length; j++) {
              for (var k = 0; k < newlyUnlocked.length; k++) {
                var action = actions[j];
                if (action && action.id === newlyUnlocked[k].id) {
                  items[j].classList.add('newly-unlocked');
                  setTimeout(function(el) {
                    el.classList.remove('newly-unlocked');
                  }, 3000 + j * 200, items[j]);
                }
              }
            }
          }, 100);
        }
      }
    });

    Events.on(Events.EVENT.SKILL_XP_CHANGED, function(data) {
      if (data.skill === currentSkill) {
        // 只更新 XP 进度条，不全量重渲染
        var header = Utils.$('#idle-action-list .skill-header');
        if (header) {
          var xpPct = Math.min(100, (data.xp / data.needed) * 100);
          var levelEl = header.querySelector('.skill-header-level');
          var fillEl = header.querySelector('.skill-xp-fill');
          var textEl = header.querySelector('.skill-xp-text');
          if (levelEl) levelEl.textContent = 'Lv.' + data.level;
          if (fillEl) fillEl.style.width = xpPct.toFixed(1) + '%';
          if (textEl) textEl.textContent = Math.floor(data.xp) + ' / ' + data.needed + ' XP';
        }
      }
    });

    // 动作完成 → 刷新详情 + 资源飘字
    Events.on(Events.EVENT.ACTION_COMPLETED, function(data) {
      if (data.line === 'idle') {
        // 资源飘字：从对应动作项位置飘起
        if (data.rewards && data.skill === currentSkill) {
          showResourceFloatTexts(data.actionId, data.rewards);
        }
        if (selectedActionId) {
          var action = Skills.getAction(currentSkill, selectedActionId);
          if (action) renderDetail(action);
        }
      }
    });

    Events.on(Events.EVENT.ACTION_STOPPED, function(data) {
      if (data.line === 'idle' && selectedActionId) {
        var action = Skills.getAction(currentSkill, selectedActionId);
        if (action) renderDetail(action);
      }
    });
  }

  // ---------- 刷新 ----------

  function refresh() {
    renderActionList();
    if (selectedActionId) {
      var action = Skills.getAction(currentSkill, selectedActionId);
      renderDetail(action);
    }
  }

  return {
    init: init,
    switchSkill: switchSkill,
    selectAction: selectAction,
    refresh: refresh
  };
})();
