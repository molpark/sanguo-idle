/* ============================================================
   ui_inventory.js - 装备背包 UI
   ============================================================ */

var UIInventory = (function() {
  'use strict';

  var currentSlot = 'all'; // all / weapon / helmet / armor / mount / book / accessory

  function init() {
    Events.on(Events.EVENT.TAB_CHANGED, onTabChanged);
    Events.on(Events.EVENT.EQUIPMENT_CHANGED, function() {
      if (UI.getCurrentTab() === 'inventory') render();
      // 如果装备详情弹窗打开着，刷新
      var modal = document.getElementById('equip-modal');
      if (modal && modal.style.display !== 'none' && currentDetailItem) {
        showItemDetail(currentDetailItem);
      }
    });

    // 关闭按钮
    var closeBtn = document.getElementById('equip-modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeEquipModal);
    }
    // 点击遮罩关闭
    var overlay = document.getElementById('equip-modal');
    if (overlay) {
      overlay.addEventListener('click', function(e) {
        if (e.target === overlay) closeEquipModal();
      });
    }
  }

  var currentDetailItem = null;

  function showItemDetail(item) {
    currentDetailItem = item;
    var template = EquipmentData.getEquipment(item.templateId);
    if (!template) return;

    var modal = document.getElementById('equip-modal');
    var titleEl = document.getElementById('equip-modal-title');
    var bodyEl = document.getElementById('equip-modal-body');
    if (!modal || !bodyEl) return;

    var quality = EquipmentData.getQualityInfo(template.quality);
    var slotInfo = EquipmentData.getSlotInfo(template.slot);
    var enhancedStats = Equipment.getEnhancedStats(item);

    titleEl.textContent = template.name + (item.level > 1 ? ' +' + item.level : '');
    titleEl.style.color = quality.color;
    bodyEl.innerHTML = '';

    // 基本信息
    var info = Utils.createEl('div', 'equip-detail-info', bodyEl);
    info.innerHTML =
      '<div><span class="label">品质：</span><span style="color:' + quality.color + '">' + quality.name + '</span></div>' +
      '<div><span class="label">部位：</span>' + slotInfo.name + '</div>' +
      '<div><span class="label">等级需求：</span>Lv.' + template.levelReq + '</div>' +
      '<div><span class="label">强化等级：</span>+' + item.level + ' / +' + Equipment.MAX_ENHANCE_LEVEL + '</div>';

    // 属性
    var statsDiv = Utils.createEl('div', 'equip-detail-stats', bodyEl);
    var statsTitle = Utils.createEl('div', 'stats-title', statsDiv);
    statsTitle.textContent = '📊 属性';
    for (var stat in enhancedStats) {
      if (enhancedStats.hasOwnProperty(stat)) {
        var row = Utils.createEl('div', 'stat-row', statsDiv);
        var baseVal = template.stats[stat];
        var enhancedVal = enhancedStats[stat];
        var diff = '';
        if (item.level > 1 && typeof baseVal === 'number' && typeof enhancedVal === 'number') {
          diff = ' <span class="stat-diff">(基础 ' + formatStat(stat, baseVal) + ')</span>';
        }
        row.innerHTML = '<span>' + getStatName(stat) + '</span><span class="stat-val">+' + formatStat(stat, enhancedVal) + diff + '</span>';
      }
    }

    // 强化区域
    var enhanceDiv = Utils.createEl('div', 'equip-enhance', bodyEl);
    var enhanceTitle = Utils.createEl('div', 'enhance-title', enhanceDiv);
    enhanceTitle.textContent = '⚡ 强化';

    if (item.level >= Equipment.MAX_ENHANCE_LEVEL) {
      var maxed = Utils.createEl('div', 'enhance-maxed', enhanceDiv);
      maxed.textContent = '已达最高强化等级';
    } else {
      var cost = Equipment.getEnhanceCost(item.templateId, item.level);
      var rate = Equipment.getEnhanceRate(item.level);

      var costRow = Utils.createEl('div', 'enhance-cost', enhanceDiv);
      costRow.innerHTML =
        '<div><span class="label">消耗：</span>' +
        '💰 ' + Utils.formatNumber(cost.coins) +
        '  ·  🔩 ' + Utils.formatNumber(cost.iron) +
        '</div>' +
        '<div><span class="label">成功率：</span><span class="' + (rate >= 0.8 ? 'rate-high' : rate >= 0.5 ? 'rate-mid' : 'rate-low') + '">' + Math.round(rate * 100) + '%</span></div>';

      var nextStats = Utils.createEl('div', 'enhance-preview', enhanceDiv);
      var nextLevelStats = Equipment.getEnhancedStats({ templateId: item.templateId, level: item.level + 1 });
      var previewText = '强化后：';
      var statDiffs = [];
      for (var s in nextLevelStats) {
        if (nextLevelStats.hasOwnProperty(s) && enhancedStats.hasOwnProperty(s)) {
          var d = nextLevelStats[s] - enhancedStats[s];
          if (d > 0) {
            statDiffs.push(getStatName(s) + ' +' + formatStat(s, d));
          }
        }
      }
      nextStats.innerHTML = '<span class="label">提升：</span>' + statDiffs.join('，');

      var btnRow = Utils.createEl('div', 'enhance-btn-row', enhanceDiv);
      var enhanceBtn = Utils.createEl('button', 'btn btn-primary', btnRow);
      enhanceBtn.textContent = '强化 +' + (item.level + 1);
      enhanceBtn.addEventListener('click', function() {
        var result = Equipment.enhanceEquipment(item.uid);
        if (!result.success && result.message) {
          UI.addLog('强化失败：' + result.message, 'warning');
        }
      });
    }

    // 装备按钮
    var actionRow = Utils.createEl('div', 'equip-detail-actions', bodyEl);
    var equipBtn = Utils.createEl('button', 'btn btn-secondary', actionRow);
    equipBtn.textContent = '装备到武将';
    equipBtn.addEventListener('click', function() {
      showEquipDialog(item, template);
    });

    modal.style.display = 'flex';
  }

  function closeEquipModal() {
    var modal = document.getElementById('equip-modal');
    if (modal) modal.style.display = 'none';
    currentDetailItem = null;
  }

  function onTabChanged(data) {
    if (data.tab === 'inventory') render();
  }

  function render() {
    var container = document.getElementById('inventory-container');
    if (!container) return;
    container.innerHTML = '';

    // 筛选标签
    var filter = Utils.createEl('div', 'inv-filter', container);
    var slots = [
      { id: 'all',       name: '全部' },
      { id: 'weapon',    name: '⚔️ 武器' },
      { id: 'helmet',    name: '⛑️ 头盔' },
      { id: 'armor',     name: '🛡️ 铠甲' },
      { id: 'mount',     name: '🐴 坐骑' },
      { id: 'book',      name: '📖 兵书' },
      { id: 'accessory', name: '💎 饰品' }
    ];

    slots.forEach(function(s) {
      var btn = Utils.createEl('div', 'inv-filter-btn', filter);
      btn.textContent = s.name;
      if (currentSlot === s.id) btn.classList.add('active');
      btn.addEventListener('click', function() {
        currentSlot = s.id;
        render();
      });
    });

    // 装备列表
    var list = Utils.createEl('div', 'inv-grid', container);

    var items = Equipment.getInventory();
    if (currentSlot !== 'all') {
      items = items.filter(function(item) {
        var t = EquipmentData.getEquipment(item.templateId);
        return t && t.slot === currentSlot;
      });
    }

    // 按品质排序
    items.sort(function(a, b) {
      var ta = EquipmentData.getEquipment(a.templateId);
      var tb = EquipmentData.getEquipment(b.templateId);
      if (!ta || !tb) return 0;
      var qa = EquipmentData.getQualityInfo(ta.quality).tier;
      var qb = EquipmentData.getQualityInfo(tb.quality).tier;
      return qb - qa;
    });

    if (items.length === 0) {
      var empty = Utils.createEl('div', 'detail-placeholder', list);
      empty.textContent = '背包空空如也，去锻造一些装备吧！';
      return;
    }

    items.forEach(function(item) {
      var template = EquipmentData.getEquipment(item.templateId);
      if (!template) return;

      var quality = EquipmentData.getQualityInfo(template.quality);
      var slotInfo = EquipmentData.getSlotInfo(template.slot);

      var card = Utils.createEl('div', 'inv-item', list);
      card.classList.add('quality-' + template.quality);

      var icon = Utils.createEl('div', 'inv-item-icon', card);
      icon.textContent = slotInfo.icon;

      var info = Utils.createEl('div', 'inv-item-info', card);
      var name = Utils.createEl('div', 'inv-item-name', info);
      name.textContent = template.name + (item.level > 1 ? ' +' + item.level : '');
      name.style.color = quality.color;

      var slotLabel = Utils.createEl('div', 'inv-item-slot', info);
      slotLabel.textContent = slotInfo.name + ' · Lv' + template.levelReq + '需求';

      // 快速装备按钮
      var btn = Utils.createEl('button', 'btn btn-secondary btn-sm', card);
      btn.textContent = '装备';
      btn.addEventListener('click', function() {
        showEquipDialog(item, template);
      });

      card.addEventListener('click', function(e) {
        if (e.target.tagName === 'BUTTON') return;
        showItemDetail(item);
      });
    });
  }

  function showEquipDialog(item, template) {
    // 列出所有武将，选一个装备
    var generals = General.getAllGenerals();
    if (generals.length === 0) {
      alert('没有武将！');
      return;
    }

    var names = generals.map(function(g, i) {
      var t = General.getTemplate(g);
      return (i + 1) + '. ' + t.name + ' (Lv.' + g.level + ')';
    }).join('\n');

    var idx = prompt('选择要装备的武将：\n\n' + names + '\n\n输入序号：');
    if (idx === null) return;
    idx = parseInt(idx) - 1;
    if (isNaN(idx) || idx < 0 || idx >= generals.length) {
      alert('无效的序号');
      return;
    }

    Equipment.equipItem(generals[idx].uid, item.uid);
    render();
  }

  function getStatName(stat) {
    var names = {
      force: '武力', command: '统率', intellect: '智力', agility: '敏捷',
      hp: '生命', critRate: '暴击率', dodgeRate: '闪避率'
    };
    return names[stat] || stat;
  }

  function formatStat(stat, val) {
    if (stat === 'critRate' || stat === 'dodgeRate') {
      return Math.round(val * 100) + '%';
    }
    return val;
  }

  return {
    init: init,
    render: render
  };
})();
