/* ============================================================
   ui_forge.js - 锻造/工艺/炼药 UI
   ============================================================ */

var UIForge = (function() {
  'use strict';

  var currentTab = 'forge'; // forge / craft / alchemy

  function init() {
    Events.on(Events.EVENT.TAB_CHANGED, onTabChanged);
    Events.on(Events.EVENT.RESOURCE_CHANGED, function() {
      if (UI.getCurrentTab() === 'forge') render();
    });
    Events.on(Events.EVENT.SKILL_XP_CHANGED, function() {
      if (UI.getCurrentTab() === 'forge') render();
    });
    Events.on(Events.EVENT.SKILL_LEVEL_UP, function() {
      if (UI.getCurrentTab() === 'forge') render();
    });
  }

  function onTabChanged(data) {
    if (data.tab === 'forge') render();
  }

  function render() {
    var container = document.getElementById('forge-container');
    if (!container) return;
    container.innerHTML = '';

    // 子标签：锻造 / 工艺 / 炼药
    var subTabs = Utils.createEl('div', 'sub-tabs', container);

    var tabs = [
      { id: 'forge',   name: '🔨 锻造', skill: 'forge' },
      { id: 'craft',   name: '🧵 工艺', skill: 'craft' },
      { id: 'alchemy', name: '⚗️ 炼药', skill: 'alchemy' }
    ];

    tabs.forEach(function(tab) {
      var btn = Utils.createEl('div', 'sub-tab', subTabs);
      btn.textContent = tab.name;
      if (currentTab === tab.id) btn.classList.add('active');

      var lvl = State.getSkillLevel(tab.skill);
      var lvlTag = Utils.createEl('span', 'sub-tab-level', btn);
      lvlTag.textContent = 'Lv.' + lvl;

      btn.addEventListener('click', function() {
        currentTab = tab.id;
        render();
      });
    });

    // 内容区
    var content = Utils.createEl('div', 'forge-content', container);

    if (currentTab === 'forge' || currentTab === 'craft') {
      renderForgeRecipes(content, currentTab);
    } else if (currentTab === 'alchemy') {
      renderAlchemyRecipes(content);
    }
  }

  function renderForgeRecipes(container, skill) {
    var recipes = EquipmentData.getForgeRecipes().filter(function(r) {
      return r.skill === skill;
    });

    var skillLevel = State.getSkillLevel(skill);

    recipes.forEach(function(recipe) {
      var template = EquipmentData.getEquipment(recipe.resultId);
      if (!template) return;

      var quality = EquipmentData.getQualityInfo(template.quality);
      var slotInfo = EquipmentData.getSlotInfo(template.slot);
      var canCraft = skillLevel >= recipe.skillLevelReq && hasMaterials(recipe.materials);

      var card = Utils.createEl('div', 'forge-card', container);
      card.classList.add('quality-' + template.quality);
      if (!canCraft) card.classList.add('disabled');

      // 左侧：装备图标
      var icon = Utils.createEl('div', 'forge-icon', card);
      icon.textContent = slotInfo.icon;
      icon.style.borderColor = quality.color;

      // 中间：信息
      var info = Utils.createEl('div', 'forge-info', card);

      var name = Utils.createEl('div', 'forge-name', info);
      name.textContent = template.name;
      name.style.color = quality.color;

      var slotLabel = Utils.createEl('div', 'forge-slot', info);
      slotLabel.textContent = slotInfo.name + ' · ' + quality.name;

      // 属性
      var stats = Utils.createEl('div', 'forge-stats', info);
      for (var stat in template.stats) {
        if (template.stats.hasOwnProperty(stat)) {
          var statEl = Utils.createEl('span', 'forge-stat', stats);
          statEl.textContent = getStatName(stat) + ' +' + formatStatValue(stat, template.stats[stat]);
        }
      }

      // 材料需求
      var mats = Utils.createEl('div', 'forge-materials', info);
      for (var mat in recipe.materials) {
        if (recipe.materials.hasOwnProperty(mat)) {
          var have = Resources.getResource(mat);
          var need = recipe.materials[mat];
          var matEl = Utils.createEl('span', 'forge-mat', mats);
          matEl.textContent = getMatName(mat) + ': ' + have + '/' + need;
          matEl.classList.add(have >= need ? 'ok' : 'no');
        }
      }

      // 右侧：等级要求 + 按钮
      var right = Utils.createEl('div', 'forge-right', card);

      var req = Utils.createEl('div', 'forge-req', right);
      req.textContent = '需要 ' + (skill === 'forge' ? '锻造' : '工艺') + ' Lv.' + recipe.skillLevelReq;
      if (skillLevel < recipe.skillLevelReq) req.classList.add('no');

      var btn = Utils.createEl('button', 'btn btn-primary', right);
      btn.textContent = '制造';
      btn.disabled = !canCraft;
      btn.addEventListener('click', function() {
        Equipment.craftItem(recipe.id);
        render();
      });
    });
  }

  function renderAlchemyRecipes(container) {
    var recipes = EquipmentData.getAlchemyRecipes();
    var skillLevel = State.getSkillLevel('alchemy');

    recipes.forEach(function(recipe) {
      var canCraft = skillLevel >= recipe.skillLevelReq && hasMaterials(recipe.materials);

      var card = Utils.createEl('div', 'forge-card', container);
      if (!canCraft) card.classList.add('disabled');

      var icon = Utils.createEl('div', 'forge-icon', card);
      icon.textContent = '🧪';
      icon.style.borderColor = '#22c55e';

      var info = Utils.createEl('div', 'forge-info', card);

      var name = Utils.createEl('div', 'forge-name', info);
      name.textContent = recipe.name + ' ×' + recipe.amount;
      name.style.color = '#22c55e';

      var desc = Utils.createEl('div', 'forge-slot', info);
      desc.textContent = getPotionDesc(recipe.result);

      var mats = Utils.createEl('div', 'forge-materials', info);
      for (var mat in recipe.materials) {
        if (recipe.materials.hasOwnProperty(mat)) {
          var have = Resources.getResource(mat);
          var need = recipe.materials[mat];
          var matEl = Utils.createEl('span', 'forge-mat', mats);
          matEl.textContent = getMatName(mat) + ': ' + have + '/' + need;
          matEl.classList.add(have >= need ? 'ok' : 'no');
        }
      }

      var right = Utils.createEl('div', 'forge-right', card);

      var req = Utils.createEl('div', 'forge-req', right);
      req.textContent = '需要 炼药 Lv.' + recipe.skillLevelReq;
      if (skillLevel < recipe.skillLevelReq) req.classList.add('no');

      var btn = Utils.createEl('button', 'btn btn-primary', right);
      btn.textContent = '炼制';
      btn.disabled = !canCraft;
      btn.addEventListener('click', function() {
        Equipment.craftPotion(recipe.id);
        render();
      });
    });
  }

  // ---------- 辅助函数 ----------

  function hasMaterials(materials) {
    for (var mat in materials) {
      if (materials.hasOwnProperty(mat)) {
        if (Resources.getResource(mat) < materials[mat]) return false;
      }
    }
    return true;
  }

  function getStatName(stat) {
    var names = {
      force: '武力', command: '统率', intellect: '智力', agility: '敏捷',
      hp: '生命', critRate: '暴击', dodgeRate: '闪避'
    };
    return names[stat] || stat;
  }

  function formatStatValue(stat, val) {
    if (stat === 'critRate' || stat === 'dodgeRate') {
      return Math.round(val * 100) + '%';
    }
    return val;
  }

  function getMatName(mat) {
    var names = {
      grain: '粮食', wood: '木材', ironOre: '铁矿', copperOre: '铜矿',
      silverOre: '银矿', goldOre: '金矿', jade: '玉石',
      leather: '皮革', sinew: '兽筋', herb: '药材', feed: '饲料',
      ironBar: '铁锭', copperBar: '铜锭', steelBar: '钢锭'
    };
    return names[mat] || mat;
  }

  function getPotionDesc(result) {
    var descs = {
      hpPotion: '战斗中回复武将生命',
      atkPotion: '临时提升攻击力',
      defPotion: '临时提升防御力',
      expPotion: '增加武将经验',
      revivePotion: '战斗中复活武将'
    };
    return descs[result] || '';
  }

  return {
    init: init,
    render: render
  };
})();
