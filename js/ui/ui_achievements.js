// ============================================================
// 成就 & 任务 UI
// ============================================================
(function() {
  'use strict';

  var currentPage = 'achievements'; // achievements / daily / weekly
  var currentCategory = 'battle';

  var categories = [
    { id: 'battle', name: '⚔️ 战斗' },
    { id: 'general', name: '👥 武将' },
    { id: 'resource', name: '💰 资源' },
    { id: 'skill', name: '📚 技能' },
    { id: 'collect', name: '🎁 收集' },
    { id: 'special', name: '🌟 特殊' }
  ];

  var pages = [
    { id: 'achievements', name: '🏆 成就' },
    { id: 'daily', name: '📅 日常' },
    { id: 'weekly', name: '📆 周常' }
  ];

  function init() {
    Events.on(Events.EVENT.TAB_CHANGED, function(data) {
      if (data.tab === 'achievements') render();
    });
    Events.on(Events.EVENT.ACHIEVEMENT_COMPLETED, function(data) {
      if (UI.getCurrentTab() === 'achievements' && currentPage === 'achievements') render();
      if (window.UI && UI.addLog) {
        UI.addLog('🏆 成就达成：' + data.achievement.name + '！', 'reward');
      }
    });
    Events.on(Events.EVENT.ACHIEVEMENT_CLAIMED, function() {
      if (UI.getCurrentTab() === 'achievements' && currentPage === 'achievements') render();
    });
    Events.on(Events.EVENT.QUEST_UPDATED, function() {
      if (UI.getCurrentTab() === 'achievements') render();
    });
    Events.on(Events.EVENT.QUEST_CLAIMED, function() {
      if (UI.getCurrentTab() === 'achievements') render();
    });
  }

  function render() {
    var tabEl = document.getElementById('tab-achievements');
    if (!tabEl) return;

    var bodyEl = tabEl.querySelector('.tab-body');
    if (!bodyEl) return;

    if (!window.Achievement) {
      bodyEl.innerHTML = '<div class="detail-placeholder">系统加载中...</div>';
      return;
    }

    Achievement.ensureAchievementState();
    Achievement.ensureQuestState();

    bodyEl.innerHTML = '';
    bodyEl.style.flexDirection = 'column';
    bodyEl.style.gap = '12px';

    // 页面切换标签（成就/日常/周常）
    var pageTabs = Utils.createEl('div', 'ach-page-tabs', bodyEl);
    pages.forEach(function(p) {
      var btn = Utils.createEl('div', 'page-tab' + (currentPage === p.id ? ' active' : ''), pageTabs);
      btn.textContent = p.name;
      btn.addEventListener('click', function() {
        currentPage = p.id;
        render();
      });
    });

    if (currentPage === 'achievements') {
      renderAchievements(bodyEl);
    } else if (currentPage === 'daily') {
      renderDailyQuests(bodyEl);
    } else if (currentPage === 'weekly') {
      renderWeeklyQuests(bodyEl);
    }
  }

  // ---------- 成就页面 ----------
  function renderAchievements(container) {
    // 成就概览
    var overview = Achievement.getOverview();
    var overviewEl = Utils.createEl('div', 'achievement-overview', container);
    overviewEl.innerHTML =
      '<div class="ov-item"><span class="ov-label">已完成</span><span class="ov-value">' + overview.completed + '/' + overview.total + '</span></div>' +
      '<div class="ov-item"><span class="ov-label">已领取</span><span class="ov-value">' + overview.claimed + '/' + overview.completed + '</span></div>' +
      '<div class="ov-item"><span class="ov-label">完成率</span><span class="ov-value">' + Math.floor(overview.completed / overview.total * 100) + '%</span></div>';

    // 分类标签
    var catTabs = Utils.createEl('div', 'achievement-cats', container);
    categories.forEach(function(cat) {
      var btn = Utils.createEl('div', 'cat-tab' + (currentCategory === cat.id ? ' active' : ''), catTabs);
      btn.textContent = cat.name;
      btn.addEventListener('click', function() {
        currentCategory = cat.id;
        render();
      });
    });

    // 成就列表
    var listEl = Utils.createEl('div', 'achievement-list', container);
    var list = Achievement.getListByCategory(currentCategory);

    if (list.length === 0) {
      listEl.innerHTML = '<div class="detail-placeholder">暂无成就</div>';
      return;
    }

    list.forEach(function(item) {
      var a = item.achievement;
      var card = Utils.createEl('div', 'achievement-card rarity-' + a.rarity, listEl);
      if (item.completed) card.classList.add('completed');
      if (item.claimed) card.classList.add('claimed');

      // 左侧图标
      var icon = Utils.createEl('div', 'ach-icon', card);
      icon.textContent = getCategoryIcon(a.category);

      // 中间信息
      var info = Utils.createEl('div', 'ach-info', card);
      var name = Utils.createEl('div', 'ach-name', info);
      name.textContent = a.name;
      var desc = Utils.createEl('div', 'ach-desc', info);
      desc.textContent = a.desc;

      // 进度条
      var progressWrap = Utils.createEl('div', 'ach-progress-wrap', info);
      var progressBar = Utils.createEl('div', 'ach-progress-bar', progressWrap);
      var pct = Math.floor(item.progress * 100);
      progressBar.style.width = pct + '%';
      var progressText = Utils.createEl('div', 'ach-progress-text', progressWrap);
      progressText.textContent = pct + '%';

      // 奖励
      var reward = Utils.createEl('div', 'ach-reward', info);
      var rewardText = [];
      if (a.reward.coins) rewardText.push('💰 ' + Utils.formatNumber(a.reward.coins));
      if (a.reward.gems) rewardText.push('💎 ' + a.reward.gems);
      reward.textContent = '奖励: ' + rewardText.join(' ');

      // 右侧按钮
      var action = Utils.createEl('div', 'ach-action', card);
      if (item.claimed) {
        action.textContent = '已领取';
        action.classList.add('claimed-btn');
      } else if (item.completed) {
        action.textContent = '领取';
        action.classList.add('claim-btn');
        action.addEventListener('click', function() {
          Achievement.claimReward(a.id);
        });
      } else {
        action.textContent = '未完成';
        action.classList.add('locked-btn');
      }
    });
  }

  // ---------- 日常任务页面 ----------
  function renderDailyQuests(container) {
    // 活跃度进度条 + 宝箱
    var activity = Achievement.getDailyActivity();
    var chests = Achievement.getActivityChests();
    var maxActivity = chests.length > 0 ? chests[chests.length - 1].activity : 100;
    var activityPct = Math.min(100, (activity / maxActivity) * 100);

    var activityPanel = Utils.createEl('div', 'quest-activity-panel', container);
    activityPanel.innerHTML =
      '<div class="activity-header">' +
      '  <span class="activity-title">🔥 今日活跃度</span>' +
      '  <span class="activity-value">' + activity + ' / ' + maxActivity + '</span>' +
      '</div>' +
      '<div class="activity-bar">' +
      '  <div class="activity-fill" style="width:' + activityPct + '%"></div>' +
      '</div>';

    var chestRow = Utils.createEl('div', 'activity-chests', activityPanel);
    chests.forEach(function(chest, idx) {
      var chestEl = Utils.createEl('div', 'activity-chest', chestRow);
      if (chest.claimed) chestEl.classList.add('claimed');
      else if (chest.unlocked) chestEl.classList.add('unlocked');
      chestEl.innerHTML =
        '<div class="chest-icon">' + (chest.claimed ? '📭' : '🎁') + '</div>' +
        '<div class="chest-activity">' + chest.activity + '点</div>';
      chestEl.title = formatRewardText(chest.reward);

      if (chest.unlocked && !chest.claimed) {
        chestEl.addEventListener('click', function() {
          Achievement.claimActivityChest(idx);
        });
      }
    });

    // 任务列表
    var listEl = Utils.createEl('div', 'quest-list', container);
    var quests = Achievement.getDailyQuests();

    quests.forEach(function(item) {
      renderQuestCard(listEl, item, 'daily');
    });
  }

  // ---------- 周常任务页面 ----------
  function renderWeeklyQuests(container) {
    var listEl = Utils.createEl('div', 'quest-list', container);
    var quests = Achievement.getWeeklyQuests();

    quests.forEach(function(item) {
      renderQuestCard(listEl, item, 'weekly');
    });
  }

  // ---------- 通用任务卡片渲染 ----------
  function renderQuestCard(container, item, type) {
    var q = item.quest;
    var card = Utils.createEl('div', 'quest-card', container);
    if (item.completed) card.classList.add('completed');
    if (item.claimed) card.classList.add('claimed');

    // 左侧图标
    var icon = Utils.createEl('div', 'quest-icon', card);
    icon.textContent = q.activity ? '🔥' : '📋';

    // 中间信息
    var info = Utils.createEl('div', 'quest-info', card);
    var name = Utils.createEl('div', 'quest-name', info);
    name.textContent = q.name + (q.activity ? ' <span class="quest-act">+' + q.activity + '活跃</span>' : '');
    var desc = Utils.createEl('div', 'quest-desc', info);
    desc.textContent = q.desc;

    // 进度条
    var progressWrap = Utils.createEl('div', 'quest-progress-wrap', info);
    var progressBar = Utils.createEl('div', 'quest-progress-bar', progressWrap);
    var pct = Math.floor(item.progress * 100);
    progressBar.style.width = pct + '%';
    var progressText = Utils.createEl('div', 'quest-progress-text', progressWrap);
    progressText.textContent = item.current + ' / ' + q.target;

    // 奖励
    var reward = Utils.createEl('div', 'quest-reward', info);
    reward.textContent = '奖励: ' + formatRewardText(q.reward);

    // 右侧按钮
    var action = Utils.createEl('div', 'quest-action', card);
    if (item.claimed) {
      action.textContent = '已领取';
      action.classList.add('claimed-btn');
    } else if (item.completed) {
      action.textContent = '领取';
      action.classList.add('claim-btn');
      action.addEventListener('click', function() {
        if (type === 'daily') {
          Achievement.claimDailyQuest(q.id);
        } else {
          Achievement.claimWeeklyQuest(q.id);
        }
      });
    } else {
      action.textContent = '进行中';
      action.classList.add('progress-btn');
    }
  }

  // 格式化奖励文本
  function formatRewardText(reward) {
    if (!reward) return '';
    var parts = [];
    var icons = {
      coins: '💰', gems: '💎', exp: '⭐', ironOre: '⛏️',
      wood: '🪵', grain: '🌾', leather: '🦴', herb: '🌿'
    };
    var names = {
      coins: '铜钱', gems: '元宝', exp: '声望', ironOre: '铁矿',
      wood: '木材', grain: '粮食', leather: '兽皮', herb: '草药'
    };
    for (var res in reward) {
      if (reward.hasOwnProperty(res)) {
        var icon = icons[res] || '📦';
        var name = names[res] || res;
        parts.push(icon + reward[res] + name);
      }
    }
    return parts.join(' ');
  }

  function getCategoryIcon(cat) {
    var icons = {
      battle: '⚔️',
      general: '👥',
      resource: '💰',
      skill: '📚',
      collect: '🎁',
      special: '🌟'
    };
    return icons[cat] || '🏆';
  }

  // 暴露到全局
  window.UIAchievements = {
    init: init,
    render: render
  };

})();
