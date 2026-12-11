/* ============================================================
   ui_recruit.js - 招贤馆 UI
   ============================================================ */

var UIRecruit = (function() {
  'use strict';

  var freeTimer = null;

  // ---------- 初始化 ----------

  function init() {
    bindEvents();
    refresh();
    startFreeTimer();
  }

  function bindEvents() {
    // 单抽
    var normalSingle = Utils.$('#btn-normal-single');
    if (normalSingle) {
      normalSingle.addEventListener('click', function() { doRecruit('normal', false); });
    }

    var premiumSingle = Utils.$('#btn-premium-single');
    if (premiumSingle) {
      premiumSingle.addEventListener('click', function() { doRecruit('premium', false); });
    }

    // 十连
    var normalTen = Utils.$('#btn-normal-ten');
    if (normalTen) {
      normalTen.addEventListener('click', function() { doRecruitTen('normal'); });
    }

    var premiumTen = Utils.$('#btn-premium-ten');
    if (premiumTen) {
      premiumTen.addEventListener('click', function() { doRecruitTen('premium'); });
    }

    // 结果确认
    var confirmBtn = Utils.$('#btn-recruit-confirm');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', hideResult);
    }

    // 切换到招贤标签页时刷新
    Events.on(Events.EVENT.TAB_CHANGED, function(data) {
      if (data.tab === 'recruit') {
        refresh();
      }
    });

    // 资源变化时刷新按钮状态
    Events.on(Events.EVENT.RESOURCE_CHANGED, function() {
      if (UI.getCurrentTab() === 'recruit') {
        refreshButtons();
      }
    });
  }

  // ---------- 刷新 ----------

  function refresh() {
    refreshFreeText();
    refreshButtons();
  }

  function refreshFreeText() {
    var normalFreeEl = Utils.$('#normal-free-text');
    var premiumFreeEl = Utils.$('#premium-free-text');

    if (normalFreeEl) {
      if (Recruit.canFreeRecruit('normal')) {
        normalFreeEl.textContent = '✨ 免费招募可用！';
        normalFreeEl.classList.remove('cooling');
      } else {
        var remaining = Recruit.getFreeCooldownRemaining('normal');
        normalFreeEl.textContent = '免费冷却: ' + Utils.formatTimeShort(remaining / 1000);
        normalFreeEl.classList.add('cooling');
      }
    }

    if (premiumFreeEl) {
      if (Recruit.canFreeRecruit('premium')) {
        premiumFreeEl.textContent = '✨ 免费招募可用！';
        premiumFreeEl.classList.remove('cooling');
      } else {
        var rem = Recruit.getFreeCooldownRemaining('premium');
        premiumFreeEl.textContent = '免费冷却: ' + Utils.formatTimeShort(rem / 1000);
        premiumFreeEl.classList.add('cooling');
      }
    }
  }

  function refreshButtons() {
    var normalCfg = Recruit.getConfig('normal');
    var premiumCfg = Recruit.getConfig('premium');

    var normalSingle = Utils.$('#btn-normal-single');
    var normalTen = Utils.$('#btn-normal-ten');
    var premiumSingle = Utils.$('#btn-premium-single');
    var premiumTen = Utils.$('#btn-premium-ten');

    // 普通招募单抽
    if (normalSingle) {
      if (Recruit.canFreeRecruit('normal')) {
        normalSingle.textContent = '免费招募';
        normalSingle.disabled = false;
      } else {
        normalSingle.textContent = '💰 ' + normalCfg.costSingle;
        normalSingle.disabled = State.getCoins() < normalCfg.costSingle;
      }
    }

    // 普通十连
    if (normalTen) {
      normalTen.textContent = '💰 ' + normalCfg.costTen + ' 十连';
      normalTen.disabled = State.getCoins() < normalCfg.costTen;
    }

    // 高级招募单抽
    if (premiumSingle) {
      if (Recruit.canFreeRecruit('premium')) {
        premiumSingle.textContent = '免费招募';
        premiumSingle.disabled = false;
      } else {
        premiumSingle.textContent = '💎 ' + premiumCfg.costSingle;
        premiumSingle.disabled = State.getGems() < premiumCfg.costSingle;
      }
    }

    // 高级十连
    if (premiumTen) {
      premiumTen.textContent = '💎 ' + premiumCfg.costTen + ' 十连';
      premiumTen.disabled = State.getGems() < premiumCfg.costTen;
    }
  }

  // 免费冷却计时器
  function startFreeTimer() {
    if (freeTimer) return;
    freeTimer = setInterval(function() {
      if (UI.getCurrentTab() === 'recruit') {
        refreshFreeText();
        refreshButtons();
      }
    }, 1000);
  }

  // ---------- 招募操作 ----------

  function doRecruit(type, useFree) {
    // 如果有免费机会，优先用免费
    if (!useFree && Recruit.canFreeRecruit(type)) {
      useFree = true;
    }

    var result = Recruit.recruit(type, useFree);
    if (!result.success) {
      UI.addLog('❌ 招募失败: ' + result.reason, 'system');
      return;
    }

    showResult([result]);

    // 日志
    var template = GeneralData.getGeneral(result.templateId);
    if (result.result && result.result.type === 'new') {
      UI.addLog('🎉 招募获得新武将: ' + template.name + ' (' + result.rarity + ')', 'system');
    } else if (result.result && result.result.type === 'duplicate') {
      UI.addLog('📜 招募到 ' + template.name + '（已拥有，转化为' + result.result.fragments + '碎片）', 'reward');
    }

    refresh();
  }

  function doRecruitTen(type) {
    var result = Recruit.recruitTen(type);
    if (!result.success) {
      UI.addLog('❌ 招募失败: ' + result.reason, 'system');
      return;
    }

    showResult(result.results);

    // 统计日志
    var newCount = 0;
    var dupCount = 0;
    var bestRarity = 'N';
    result.results.forEach(function(r) {
      if (r.result && r.result.type === 'new') newCount++;
      if (r.result && r.result.type === 'duplicate') dupCount++;
      if (Utils.rarityIndex(r.rarity) > Utils.rarityIndex(bestRarity)) bestRarity = r.rarity;
    });
    UI.addLog('🎊 十连招募完成！新武将' + newCount + '名，最高' + bestRarity, 'system');

    refresh();
  }

  // ---------- 结果展示 ----------

  function showResult(results) {
    var resultEl = Utils.$('#recruit-result');
    var listEl = Utils.$('#recruit-result-list');
    if (!resultEl || !listEl) return;

    listEl.innerHTML = '';

    results.forEach(function(r) {
      var template = GeneralData.getGeneral(r.templateId);
      if (!template) return;

      var item = Utils.createEl('div', 'recruit-result-item rarity-' + r.rarity.toLowerCase(), listEl);

      var icon = Utils.createEl('div', 'recruit-result-icon', item);
      var avatarUrl = PixelAvatar.generate(r.templateId, { scale: 2 });
      if (avatarUrl) {
        icon.style.width = '48px';
        icon.style.height = '64px';
        var img = document.createElement('img');
        img.src = avatarUrl;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        img.style.imageRendering = 'pixelated';
        icon.appendChild(img);
      } else {
        icon.textContent = template.icon;
      }

      var name = Utils.createEl('div', 'recruit-result-name', item);
      name.textContent = template.name;

      var rarity = Utils.createEl('div', 'recruit-result-rarity rarity-' + r.rarity.toLowerCase(), item);
      rarity.textContent = r.rarity;

      if (r.result && r.result.type === 'duplicate') {
        var dup = Utils.createEl('div', 'recruit-result-duplicate', item);
        dup.textContent = '碎片×' + r.result.fragments;
      }

      if (r.isGuarantee) {
        var guar = Utils.createEl('div', 'recruit-result-duplicate', item);
        guar.textContent = '✨保底';
        guar.style.color = 'var(--accent-gold)';
      }
    });

    resultEl.style.display = 'block';
  }

  function hideResult() {
    var resultEl = Utils.$('#recruit-result');
    if (resultEl) resultEl.style.display = 'none';
  }

  return {
    init: init,
    refresh: refresh
  };
})();
