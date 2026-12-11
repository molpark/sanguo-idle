/* ============================================================
   ui_generals.js - 武将列表与详情 UI
   ============================================================ */

var UIGenerals = (function() {
  'use strict';

  var selectedUid = null;
  var sortBy = 'power';
  var g3dInited = false;
  var g3dModel = null;
  var g3dRotation = 0;

  // ---------- 初始化 ----------

  function init() {
    bindEvents();
    refresh();

    // 如果当前在武将页且 Three.js 可用，初始化武将 3D 预览
    if (window.THREE && window.Scene3D && window.General3D && UI.getCurrentTab() === 'generals') {
      initGeneral3D();
    }
  }

  function bindEvents() {
    // 排序选择
    var sortSelect = Utils.$('#general-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', function() {
        sortBy = sortSelect.value;
        renderList();
      });
    }

    // 武将招募/升级/进阶时刷新
    Events.on(Events.EVENT.GENERAL_RECRUITED, function() {
      refresh();
    });

    Events.on(Events.EVENT.GENERAL_LEVEL_UP, function() {
      refresh();
    });

    Events.on(Events.EVENT.GENERAL_ADVANCED, function() {
      refresh();
    });

    // 切换到武将标签页时刷新
    Events.on(Events.EVENT.TAB_CHANGED, function(data) {
      if (data.tab === 'generals') {
        refresh();
        // 切换到武将页时初始化 3D
        if (window.THREE && window.Scene3D && window.General3D) {
          initGeneral3D();
        }
      } else {
        // 离开武将页时销毁 3D 场景
        disposeGeneral3D();
      }
    });

    // 装备选择弹窗关闭
    var equipSelectClose = Utils.$('#equip-select-close');
    if (equipSelectClose) {
      equipSelectClose.addEventListener('click', closeEquipSelectModal);
    }
    var equipSelectOverlay = Utils.$('#equip-select-modal');
    if (equipSelectOverlay) {
      equipSelectOverlay.addEventListener('click', function(e) {
        if (e.target === equipSelectOverlay) closeEquipSelectModal();
      });
    }
  }

  // ---------- 武将 3D 预览 ----------

  function initGeneral3D() {
    if (g3dInited) return;
    var container = document.getElementById('general-3d-preview');
    if (!container || !window.THREE || !window.Scene3D) return;

    try {
      Scene3D.init(container, {
        cameraPos: { x: 0, y: 2.5, z: 5 },
        cameraLookAt: { x: 0, y: 1.2, z: 0 },
        bgColor: 0x0f0f1a,
        fogColor: 0x0f0f1a,
        fogNear: 10,
        fogFar: 20
      });

      var scene = Scene3D.getScene();

      // 旋转展示动画
      g3dRotation = 0;
      Scene3D.addUpdateCallback(function(delta) {
        g3dRotation += delta * 0.5; // 慢速自转
        if (g3dModel) {
          g3dModel.rotation.y = g3dRotation;
          // 待机动画
          if (window.General3D) {
            General3D.updateIdleAnimation(g3dModel, delta);
            // 觉醒动画
            if (General3D.updateAwakenAnimation) {
              General3D.updateAwakenAnimation(g3dModel, delta);
            }
          }
        }
      });

      // 隐藏占位文字
      var placeholder = container.querySelector('.g3d-placeholder');
      if (placeholder) placeholder.style.display = 'none';
      var hint = container.querySelector('.g3d-hint');
      if (hint) hint.style.display = 'none';

      g3dInited = true;

      // 如果已有选中武将，立即显示模型
      if (selectedUid) {
        var general = General.getGeneralByUid(selectedUid);
        if (general) {
          updateGeneral3DModel(general);
        }
      }
    } catch (e) {
      console.error('Failed to init general 3D preview:', e);
    }
  }

  function disposeGeneral3D() {
    if (!g3dInited) return;
    g3dModel = null;
    if (window.Scene3D) Scene3D.dispose();
    g3dInited = false;
  }

  function updateGeneral3DModel(general) {
    if (!g3dInited || !window.General3D || !window.Scene3D) return;

    var scene = Scene3D.getScene();
    if (!scene) return;

    // 移除旧模型
    if (g3dModel) {
      scene.remove(g3dModel);
      g3dModel = null;
    }

    if (!general) return;

    var template = General.getTemplate(general);
    if (!template) return;

    // 创建新模型
    var model = General3D.createGeneralModel(template, {
      scale: 1.2
    });

    if (model) {
      model.position.set(0, 0, 0);
      if (model.userData && model.userData.animState) {
        model.userData.animState.originalPos.copy(model.position);
      }

      // 应用装备可视化
      var equipData = buildEquipVisualData(general);
      if (window.General3D && General3D.applyEquipment) {
        General3D.applyEquipment(model, equipData);
      }

      // 应用觉醒外观
      if (general.awakened && window.General3D && General3D.applyAwakenedVisual) {
        General3D.applyAwakenedVisual(model);
      }

      scene.add(model);
      g3dModel = model;
      g3dRotation = 0;
    }
  }

  // 构建装备可视化数据
  function buildEquipVisualData(general) {
    var data = {};
    if (!general || !general.equipment) return data;

    var slots = ['weapon', 'helmet', 'armor'];
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var item = general.equipment[slot];
      if (item && item.templateId && window.EquipmentData) {
        var template = EquipmentData.getEquipment(item.templateId);
        if (template) {
          data[slot] = {
            templateId: item.templateId,
            quality: template.quality,
            name: template.name
          };
        }
      }
    }
    return data;
  }

  // ---------- 刷新 ----------

  function refresh() {
    renderList();
    updateCount();
    if (selectedUid) {
      var general = General.getGeneralByUid(selectedUid);
      if (general) {
        renderDetail(general);
      } else {
        selectedUid = null;
        renderDetail(null);
      }
    }
  }

  function updateCount() {
    var countEl = Utils.$('#general-count');
    if (countEl) {
      var generals = General.getAllGenerals();
      countEl.textContent = generals.length;
    }
  }

  // ---------- 武将列表 ----------

  function renderList() {
    var listEl = Utils.$('#general-list');
    if (!listEl) return;

    var generals = General.getAllGenerals();

    if (generals.length === 0) {
      listEl.innerHTML = '<div class="detail-placeholder">暂无武将，去招贤馆招募吧！</div>';
      return;
    }

    listEl.innerHTML = '';

    // 阵容总览
    var formationPanel = Utils.createEl('div', 'formation-overview', listEl);
    var fTitle = Utils.createEl('div', 'panel-title', formationPanel);
    fTitle.textContent = '🎯 当前阵容';

    var f = State.getState().formation;
    var formationGenerals = [];

    // 上阵人数信息
    var maxSlots = window.Formation ? Formation.getMaxSlots() : 6;
    var activeCount = window.Formation ? Formation.getActiveSlotCount() : 0;
    var slotInfo = Utils.createEl('div', 'slot-info', formationPanel);
    slotInfo.innerHTML = '👥 上阵人数: <span class="slot-count">' + activeCount + ' / ' + maxSlots + '</span>';
    if (window.Formation) {
      var nextUnlock = Formation.getNextUnlock();
      if (nextUnlock) {
        slotInfo.innerHTML += ' <span class="slot-next">（' + nextUnlock.level + '级解锁第' + nextUnlock.slots + '人）</span>';
      }
    }

    // 前排
    var frontRow = Utils.createEl('div', 'formation-row', formationPanel);
    var frontLabel = Utils.createEl('div', 'formation-row-label', frontRow);
    frontLabel.textContent = '前排';
    var frontSlots = Utils.createEl('div', 'formation-slots', frontRow);
    for (var i = 0; i < 3; i++) {
      var slot = Utils.createEl('div', 'formation-slot', frontSlots);
      var slotUnlocked = window.Formation ? Formation.isSlotUnlocked(i) : true;
      var gid = f.frontRow ? f.frontRow[i] : null;
      if (gid) {
        var g = General.getGeneral(gid);
        if (g) {
          formationGenerals.push(g);
          var tmpl = General.getTemplate(g);
          slot.classList.add('filled', 'rarity-' + g.rarity.toLowerCase());
          var avatarUrl = PixelAvatar.generate(g.templateId, { scale: 2 });
          if (avatarUrl) {
            var img = document.createElement('img');
            img.src = avatarUrl;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            img.style.imageRendering = 'pixelated';
            slot.appendChild(img);
          } else {
            slot.textContent = tmpl.icon;
          }
          var nameTag = Utils.createEl('div', 'slot-name', slot);
          nameTag.textContent = tmpl.name;
          slot.title = tmpl.name + ' Lv.' + g.level;
        }
      } else if (!slotUnlocked) {
        slot.textContent = '🔒';
        slot.classList.add('locked');
        slot.title = '主帅等级提升后解锁';
      } else {
        slot.textContent = '+';
        slot.classList.add('empty');
      }
    }

    // 后排
    var backRow = Utils.createEl('div', 'formation-row', formationPanel);
    var backLabel = Utils.createEl('div', 'formation-row-label', backRow);
    backLabel.textContent = '后排';
    var backSlots = Utils.createEl('div', 'formation-slots', backRow);
    for (var j = 0; j < 3; j++) {
      var slot2 = Utils.createEl('div', 'formation-slot', backSlots);
      var backIndex = 3 + j; // 后排位置索引从3开始
      var slot2Unlocked = window.Formation ? Formation.isSlotUnlocked(backIndex) : true;
      var gid2 = f.backRow ? f.backRow[j] : null;
      if (gid2) {
        var g2 = General.getGeneral(gid2);
        if (g2) {
          formationGenerals.push(g2);
          var tmpl2 = General.getTemplate(g2);
          slot2.classList.add('filled', 'rarity-' + g2.rarity.toLowerCase());
          var avatarUrl2 = PixelAvatar.generate(g2.templateId, { scale: 2 });
          if (avatarUrl2) {
            var img2 = document.createElement('img');
            img2.src = avatarUrl2;
            img2.style.width = '100%';
            img2.style.height = '100%';
            img2.style.objectFit = 'contain';
            img2.style.imageRendering = 'pixelated';
            slot2.appendChild(img2);
          } else {
            slot2.textContent = tmpl2.icon;
          }
          var nameTag2 = Utils.createEl('div', 'slot-name', slot2);
          nameTag2.textContent = tmpl2.name;
          slot2.title = tmpl2.name + ' Lv.' + g2.level;
        }
      } else if (!slot2Unlocked) {
        slot2.textContent = '🔒';
        slot2.classList.add('locked');
        slot2.title = '主帅等级提升后解锁';
      } else {
        slot2.textContent = '+';
        slot2.classList.add('empty');
      }
    }

    // 阵型选择
    if (window.Formation) {
      var formationSelect = Utils.createEl('div', 'formation-selector', formationPanel);
      var selTitle = Utils.createEl('div', 'selector-title', formationSelect);
      selTitle.textContent = '🏏 当前阵型';

      var selList = Utils.createEl('div', 'selector-list', formationSelect);
      var allFormations = Formation.getAllFormations();
      var currentId = State.getState().formation.active || 'yulin';

      allFormations.forEach(function(f) {
        var unlocked = Formation.isUnlocked(f.id);
        var item = Utils.createEl('div', 'formation-item' + (f.id === currentId ? ' active' : '') + (unlocked ? '' : ' locked'), selList);
        item.innerHTML = '<span class="f-icon">' + f.icon + '</span><span class="f-name">' + f.name + '</span>';
        item.title = unlocked ? f.desc : '主帅等级 ' + f.unlockLevel + ' 级解锁';

        if (unlocked) {
          item.addEventListener('click', function() {
            Formation.setFormation(f.id);
            renderList(); // 刷新列表（含阵容面板）
          });
        }
      });
    }

    // 总战力
    var totalPower = Battle.calcTeamPower(formationGenerals);
    var powerEl = Utils.createEl('div', 'formation-power', formationPanel);
    powerEl.textContent = '⚡ 总战力: ' + Utils.formatNumber(totalPower);

    // 已激活羁绊
    if (window.BondSystem && formationGenerals.length > 0) {
      var activeBonds = BondSystem.calcActiveBonds(formationGenerals);
      if (activeBonds.length > 0) {
        var bondsPanel = Utils.createEl('div', 'bonds-panel', formationPanel);
        var bondsTitle = Utils.createEl('div', 'bonds-title', bondsPanel);
        bondsTitle.textContent = '🔗 已激活羁绊 (' + activeBonds.length + ')';

        var bondsList = Utils.createEl('div', 'bonds-list', bondsPanel);
        activeBonds.forEach(function(ab) {
          var bondItem = Utils.createEl('div', 'bond-item rarity-' + ab.bond.rarity, bondsList);
          var bondName = Utils.createEl('div', 'bond-name', bondItem);
          bondName.textContent = ab.bond.name + ' (' + ab.count + '/' + ab.bond.requiredGenerals.length + ')';
          var bondDesc = Utils.createEl('div', 'bond-desc', bondItem);
          bondDesc.textContent = ab.bond.desc;
        });
      }
    }

    // 分隔线
    var divider = Utils.createEl('div', 'list-divider', listEl);
    divider.textContent = '📋 武将列表';

    // 排序
    generals = General.sortGenerals(generals, sortBy);

    generals.forEach(function(general) {
      var template = General.getTemplate(general);
      if (!template) return;

      var stats = General.calcStats(general);
      var power = General.calcPower(general);

      var card = Utils.createEl('div', 'general-card rarity-' + general.rarity.toLowerCase(), listEl);
      if (general.uid === selectedUid) card.classList.add('selected');

      // 头像
      var avatar = Utils.createEl('div', 'general-avatar', card);
      var avatarUrl = PixelAvatar.generate(general.templateId, { scale: 3 });
      if (avatarUrl) {
        var img = document.createElement('img');
        img.src = avatarUrl;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        img.style.imageRendering = 'pixelated';
        avatar.appendChild(img);
      } else {
        avatar.textContent = template.icon;
      }

      // 信息
      var info = Utils.createEl('div', 'general-info', card);

      var nameRow = Utils.createEl('div', 'general-name-row', info);
      var name = Utils.createEl('span', 'general-name', nameRow);
      name.textContent = template.name;

      var rarity = Utils.createEl('span', 'general-rarity rarity-' + general.rarity.toLowerCase(), nameRow);
      rarity.textContent = general.rarity;

      var meta = Utils.createEl('div', 'general-meta', info);
      var level = Utils.createEl('span', 'general-level', meta);
      level.textContent = 'Lv.' + general.level;

      var faction = Utils.createEl('span', '', meta);
      faction.style.color = GeneralData.getFactionColor(template.faction);
      faction.textContent = GeneralData.getFactionName(template.faction);

      var mainStat = Utils.createEl('span', '', meta);
      mainStat.textContent = GeneralData.getMainStatName(template.mainStat);

      var powerEl = Utils.createEl('span', 'general-power', meta);
      powerEl.textContent = '⚡' + Utils.formatNumber(power);

      // 点击事件
      card.addEventListener('click', function() {
        selectGeneral(general.uid);
      });
    });
  }

  // ---------- 选中武将 ----------

  function selectGeneral(uid) {
    selectedUid = uid;

    // 更新列表选中状态
    var cards = Utils.$$('#general-list .general-card');
    var generals = General.sortGenerals(General.getAllGenerals(), sortBy);
    cards.forEach(function(card, idx) {
      if (generals[idx] && generals[idx].uid === uid) {
        card.classList.add('selected');
      } else {
        card.classList.remove('selected');
      }
    });

    var general = General.getGeneralByUid(uid);
    renderDetail(general);
  }

  // ---------- 武将详情 ----------

  function renderDetail(general) {
    var detailEl = Utils.$('#general-detail');
    if (!detailEl) return;

    if (!general) {
      detailEl.innerHTML = '<div class="detail-placeholder">选择一个武将查看详情</div>';
      return;
    }

    var template = General.getTemplate(general);
    var stats = General.calcStats(general);
    var power = General.calcPower(general);
    var maxLevel = General.getMaxLevel();
    var xpNeeded = General.getXpNeeded(general.level, general.rarity);

    // 确保 equipment 对象存在
    if (!general.equipment) {
      general.equipment = {
        weapon: null, helmet: null, armor: null,
        mount: null, book: null, accessory: null
      };
    }

    var html = '';

    // 头部
    var avatarUrl = PixelAvatar.generate(general.templateId, { scale: 4 });
    html += '<div class="general-detail-header">';
    html += '  <div class="general-detail-avatar rarity-bg-' + general.rarity.toLowerCase() + '">';
    if (avatarUrl) {
      html += '<img src="' + avatarUrl + '" style="width:100%;height:100%;border-radius:10px;image-rendering:pixelated;">';
    } else {
      html += template.icon;
    }
    html += '  </div>';
    html += '  <div class="general-detail-info">';
    html += '    <div class="general-detail-name ' + Utils.rarityClass(general.rarity) + '">' + template.name + '</div>';
    html += '    <div class="general-detail-faction">';
    html +=      '<span class="general-rarity rarity-' + general.rarity.toLowerCase() + '">' + general.rarity + '</span>';
    html +=      ' <span style="margin:0 6px;">·</span>';
    html +=      '<span style="color:' + GeneralData.getFactionColor(template.faction) + ';">' + GeneralData.getFactionName(template.faction) + '国</span>';
    html +=      ' <span style="margin:0 6px;">·</span>';
    html +=      '<span>' + GeneralData.getMainStatName(template.mainStat) + '型</span>';
    html += '    </div>';
    html += '    <div class="general-detail-stats-row">';
    html += '      <span>Lv.<strong style="color:var(--accent-gold);">' + general.level + '</strong>/' + maxLevel + '</span>';
    html += '      <span>⚡ 战力: <strong style="color:var(--accent-gold);">' + Utils.formatNumber(power) + '</strong></span>';
    html += '    </div>';
    html += '    <div style="margin-top:6px;font-size:11px;color:var(--text-dim);">';
    html +=      '经验: ' + Math.floor(general.expPool) + ' / ' + xpNeeded;
    html += '    </div>';
    html += '    <div style="margin-top:4px;height:4px;background:var(--bg-2);border-radius:2px;overflow:hidden;">';
    html += '      <div style="height:100%;width:' + (general.expPool / xpNeeded * 100) + '%;background:var(--accent-gold);border-radius:2px;"></div>';
    html += '    </div>';
    html += '  </div>';
    html += '</div>';

    // 3D 模型预览
    html += '<div class="general-3d-preview" id="general-3d-preview">';
    html += '  <div class="g3d-placeholder">🎭 3D 模型预览</div>';
    html += '  <div class="g3d-hint">拖拽旋转 · 滚轮缩放</div>';
    html += '</div>';

    // 五维属性
    html += '<div class="general-detail-section">';
    html += '  <h4>📊 五维属性</h4>';
    html += '  <div class="stat-bars">';
    html +=    renderStatBar('武力', stats.force, 'force', 200);
    html +=    renderStatBar('统率', stats.command, 'command', 200);
    html +=    renderStatBar('智力', stats.intellect, 'intellect', 200);
    html +=    renderStatBar('敏捷', stats.agility, 'agility', 200);
    html +=    renderStatBar('政治', stats.politics, 'politics', 200);
    html += '  </div>';
    html += '</div>';

    // 衍生属性
    html += '<div class="general-detail-section">';
    html += '  <h4>⚔️ 战斗属性</h4>';
    html += '  <div class="derived-stats">';
    html += '    <div class="derived-stat"><span class="derived-stat-label">攻击力</span><span class="derived-stat-value">' + stats.attack + '</span></div>';
    html += '    <div class="derived-stat"><span class="derived-stat-label">防御力</span><span class="derived-stat-value">' + stats.defense + '</span></div>';
    html += '    <div class="derived-stat"><span class="derived-stat-label">生命值</span><span class="derived-stat-value">' + stats.maxHp + '</span></div>';
    html += '    <div class="derived-stat"><span class="derived-stat-label">暴击率</span><span class="derived-stat-value">' + Math.floor(stats.critRate * 100) + '%</span></div>';
    html += '    <div class="derived-stat"><span class="derived-stat-label">闪避率</span><span class="derived-stat-value">' + Math.floor(stats.dodgeRate * 100) + '%</span></div>';
    html += '    <div class="derived-stat"><span class="derived-stat-label">速度</span><span class="derived-stat-value">' + stats.agility + '</span></div>';
    html += '  </div>';
    html += '</div>';

    // 技能
    html += '<div class="general-detail-section">';
    html += '  <h4>✨ 武将技能</h4>';
    // 天生技能
    if (template.skill && template.skill.name && template.skill.name !== '无') {
      html += '  <div class="skill-item innate">';
      html += '    <div class="skill-name">【天生】' + template.skill.name + '</div>';
      html += '    <div class="skill-desc">' + (template.skill.description || '') + '</div>';
      html += '  </div>';
    }
    // 可学习技能槽
    if (window.SkillSystem) {
      var slotCount = SkillSystem.getLearnableSlotCount(general);
      var learned = SkillSystem.getLearnedSkills(general);
      var maxSlots = 3; // 最多3个可学习槽
      for (var si = 0; si < maxSlots; si++) {
        var unlocked = si < slotCount;
        var skillId = learned[si];
        var skillData = skillId ? SkillSystem.getLearnableSkill(skillId) : null;
        if (skillData) {
          html += '  <div class="skill-item learned" data-skill-index="' + si + '">';
          html += '    <div class="skill-name">【学习】' + skillData.icon + ' ' + skillData.name + '</div>';
          html += '    <div class="skill-desc">' + skillData.description + '</div>';
          html += '    <button class="btn btn-small btn-danger forget-skill-btn" data-skill-id="' + skillId + '">遗忘</button>';
          html += '  </div>';
        } else if (unlocked) {
          html += '  <div class="skill-item empty-slot learn-slot" data-slot-index="' + si + '">';
          html += '    <div class="skill-name" style="color:var(--accent-gold);">📖 技能槽 ' + (si + 1) + '（空）</div>';
          html += '    <div class="skill-desc">点击使用技能书学习技能</div>';
          html += '  </div>';
        } else {
          var unlockAdvance = si === 0 ? 1 : (si === 1 ? 3 : 5);
          html += '  <div class="skill-item locked-slot">';
          html += '    <div class="skill-name" style="color:var(--text-dim);">🔒 技能槽 ' + (si + 1) + '</div>';
          html += '    <div class="skill-desc">进阶至' + advanceRankName(unlockAdvance) + '解锁</div>';
          html += '  </div>';
        }
      }
    }
    html += '</div>';

    // 装备槽
    html += '<div class="general-detail-section">';
    html += '  <h4>🛡️ 装备</h4>';
    html += '  <div class="equipment-slots">';
    html +=    renderEquipSlot('weapon', '武器', '⚔️', general.equipment.weapon);
    html +=    renderEquipSlot('helmet', '头盔', '⛑️', general.equipment.helmet);
    html +=    renderEquipSlot('armor', '铠甲', '🛡️', general.equipment.armor);
    html +=    renderEquipSlot('mount', '坐骑', '🐴', general.equipment.mount);
    html +=    renderEquipSlot('book', '兵书', '📜', general.equipment.book);
    html +=    renderEquipSlot('accessory', '饰品', '💍', general.equipment.accessory);
    html += '  </div>';
    html += '</div>';

    // 碎片信息
    var fragments = General.getFragments(general.templateId);
    var canAdv = General.canAdvance(general);
    var advLevelReq = General.getAdvanceLevelReq(general.rarity);
    var advFragReq = GeneralData.getFragmentsForAdvance(general.rarity);

    html += '<div class="general-detail-section">';
    html += '  <h4>💎 碎片 & 进阶</h4>';
    html += '  <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">';
    html +=    '当前碎片: <strong style="color:var(--accent-gold);">' + fragments + '</strong>';
    if (general.rarity !== 'UR') {
      html += ' / ' + advFragReq + '（进阶需要）';
      html += '<br>等级要求: Lv.' + advLevelReq;
    } else {
      html += '<br>已达最高稀有度';
    }
    html += '  </div>';
    html += '</div>';

    // 觉醒信息（UR 武将显示）
    if (general.rarity === 'UR') {
      var canAwake = General.canAwaken(general);
      var awakeReq = General.getAwakenRequirements(general);
      var maxLv = General.getMaxLevel();

      html += '<div class="general-detail-section">';
      html += '  <h4>🌟 觉醒</h4>';
      if (general.awakened) {
        html += '  <div style="padding:12px;background:linear-gradient(135deg,rgba(245,158,11,0.15),rgba(239,68,68,0.1));border:1px solid var(--accent-gold);border-radius:6px;text-align:center;">';
        html += '    <div style="font-size:16px;color:var(--accent-gold);font-weight:bold;margin-bottom:4px;">✨ 已觉醒 ✨</div>';
        html += '    <div style="font-size:11px;color:var(--text-secondary);">全属性 +20% · 解锁觉醒技</div>';
        html += '  </div>';
      } else {
        html += '  <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;line-height:1.8;">';
        html +=    '等级: <span style="color:' + (general.level >= maxLv ? 'var(--success)' : 'var(--text-dim)') + ';">' + general.level + ' / ' + maxLv + '</span><br>';
        html +=    '碎片: <span style="color:' + (fragments >= awakeReq.fragments ? 'var(--success)' : 'var(--text-dim)') + ';">' + fragments + ' / ' + awakeReq.fragments + '</span><br>';
        html +=    '元宝: <span style="color:' + (State.getCoins() >= awakeReq.coins ? 'var(--success)' : 'var(--text-dim)') + ';">' + Utils.formatNumber(State.getCoins()) + ' / ' + Utils.formatNumber(awakeReq.coins) + '</span>';
        html += '  </div>';
        html += '  <div style="font-size:11px;color:var(--text-dim);margin-bottom:8px;">觉醒效果: 全属性 +20%</div>';
      }
      html += '</div>';
    }

    // 操作按钮
    html += '<div class="general-actions">';
    if (general.rarity !== 'UR') {
      html += '<button class="btn-secondary" id="btn-advance" ' + (canAdv ? '' : 'disabled') + '>';
      html +=   '进阶到' + nextRarity(general.rarity);
      html += '</button>';
    } else if (!general.awakened) {
      var canAwakeBtn = General.canAwaken(general);
      html += '<button class="btn btn-primary" id="btn-awaken" ' + (canAwakeBtn ? '' : 'disabled') + ' style="background:linear-gradient(135deg,#f59e0b,#ef4444);border:none;">';
      html +=   '🌟 觉醒';
      html += '</button>';
    } else {
      html += '<button class="btn-secondary" disabled>已觉醒</button>';
    }
    html += '<button class="btn-secondary" id="btn-add-exp">+100 经验</button>';
    html += '</div>';

    // 阵容操作
    var inFormation = isInFormation(general.uid);
    var atMax = window.Formation && !Formation.canAddMore();
    html += '<div class="formation-actions">';
    html += '<div class="section-title">🎯 阵容</div>';
    if (inFormation) {
      html += '<button class="btn btn-danger" id="btn-unassign">⬇️ 下阵</button>';
    } else {
      var disabledAttr = atMax ? ' disabled' : '';
      var disabledTip = atMax ? '<div class="tip-text">上阵人数已达上限，升级主帅解锁更多位置</div>' : '';
      html += '<button class="btn btn-primary" id="btn-assign-front"' + disabledAttr + '>前排上阵</button>';
      html += '<button class="btn btn-secondary" id="btn-assign-back"' + disabledAttr + '>后排上阵</button>';
      html += disabledTip;
    }
    html += '</div>';

    // 武将描述
    html += '<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);font-size:12px;color:var(--text-dim);line-height:1.6;">';
    html += template.description;
    html += '</div>';

    detailEl.innerHTML = html;

    // 3D 模型预览：如果容器已创建但 3D 场景未初始化，先初始化
    if (!g3dInited && window.THREE && window.Scene3D && window.General3D) {
      var previewEl = document.getElementById('general-3d-preview');
      if (previewEl) {
        initGeneral3D();
      }
    }

    // 更新 3D 模型
    updateGeneral3DModel(general);

    // 绑定装备槽点击事件
    var equipSlots = detailEl.querySelectorAll('.equip-slot');
    equipSlots.forEach(function(slotEl) {
      slotEl.addEventListener('click', function() {
        var slot = slotEl.getAttribute('data-slot');
        onEquipSlotClick(general, slot);
      });
    });

    // 绑定按钮事件
    var advanceBtn = Utils.$('#btn-advance');
    if (advanceBtn) {
      advanceBtn.addEventListener('click', function() {
        if (General.advance(general)) {
          UI.addLog('🎉 ' + template.name + ' 进阶为 ' + general.rarity + '！', 'system');
          UI.showFloatText('✨ 进阶！' + general.rarity);
        }
      });
    }

    // 觉醒按钮
    var awakenBtn = Utils.$('#btn-awaken');
    if (awakenBtn) {
      awakenBtn.addEventListener('click', function() {
        if (confirm('确定要觉醒 ' + template.name + ' 吗？\n觉醒后全属性 +20%，且无法逆转。')) {
          if (General.awaken(general)) {
            UI.addLog('🌟 ' + template.name + ' 觉醒成功！全属性 +20%', 'system');
            UI.showFloatText('🌟 觉醒！');
            renderDetail(general);
            renderList();
          } else {
            UI.addLog('⚠️ 觉醒失败，材料不足', 'system');
          }
        }
      });
    }

    var expBtn = Utils.$('#btn-add-exp');
    if (expBtn) {
      expBtn.addEventListener('click', function() {
        var result = General.addXp(general, 100);
        if (result.leveledUp) {
          UI.addLog('🎉 ' + template.name + ' 升至 Lv.' + general.level + '！', 'system');
        }
      });
    }

    // 阵容按钮
    var frontBtn = Utils.$('#btn-assign-front');
    if (frontBtn) {
      frontBtn.addEventListener('click', function() {
        if (assignToFormation(general.uid, 'front')) {
          UI.addLog('⚔️ ' + template.name + ' 已上阵（前排）', 'system');
          renderDetail(general);
          renderList();
        }
      });
    }

    var backBtn = Utils.$('#btn-assign-back');
    if (backBtn) {
      backBtn.addEventListener('click', function() {
        if (assignToFormation(general.uid, 'back')) {
          UI.addLog('⚔️ ' + template.name + ' 已上阵（后排）', 'system');
          renderDetail(general);
          renderList();
        }
      });
    }

    var unassignBtn = Utils.$('#btn-unassign');
    if (unassignBtn) {
      unassignBtn.addEventListener('click', function() {
        if (unassignFromFormation(general.uid)) {
          UI.addLog('⬇️ ' + template.name + ' 已下阵', 'system');
          renderDetail(general);
          renderList();
        }
      });
    }

    // 技能槽点击（学习技能）
    if (window.SkillSystem) {
      var learnSlots = Utils.$$('.learn-slot');
      learnSlots.forEach(function(slot) {
        slot.addEventListener('click', function() {
          showSkillBookPicker(general);
        });
      });

      // 遗忘技能按钮
      var forgetBtns = Utils.$$('.forget-skill-btn');
      forgetBtns.forEach(function(btn) {
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          var skillId = btn.getAttribute('data-skill-id');
          if (confirm('确定要遗忘这个技能吗？')) {
            if (SkillSystem.forgetSkill(general.uid, skillId)) {
              UI.addLog('📖 ' + template.name + ' 遗忘了一个技能', 'system');
              renderDetail(general);
            }
          }
        });
      });
    }
  }

  // ---------- 阵容操作 ----------

  function isInFormation(generalId) {
    var f = State.getState().formation;
    var all = (f.frontRow || []).concat(f.backRow || []);
    return all.indexOf(generalId) >= 0;
  }

  function assignToFormation(generalId, row) {
    // 检查上阵人数上限
    if (window.Formation && !Formation.canAddMore()) {
      UI.addLog('⚠️ 上阵人数已达上限（' + Formation.getMaxSlots() + '人），升级主帅后解锁更多位置', 'system');
      return false;
    }

    var f = State.getState().formation;
    var rowArr = row === 'front' ? f.frontRow : f.backRow;

    // 先从其他位置移除
    unassignFromFormation(generalId);

    // 找空位（只在解锁的位置里找）
    for (var i = 0; i < rowArr.length; i++) {
      var posIndex = row === 'front' ? i : (3 + i);
      if (window.Formation && !Formation.isSlotUnlocked(posIndex)) continue;
      if (!rowArr[i]) {
        rowArr[i] = generalId;
        return true;
      }
    }
    UI.addLog('⚠️ ' + (row === 'front' ? '前排' : '后排') + '已满', 'system');
    return false;
  }

  function unassignFromFormation(generalId) {
    var f = State.getState().formation;
    var found = false;
    for (var i = 0; i < f.frontRow.length; i++) {
      if (f.frontRow[i] === generalId) {
        f.frontRow[i] = null;
        found = true;
      }
    }
    for (var j = 0; j < f.backRow.length; j++) {
      if (f.backRow[j] === generalId) {
        f.backRow[j] = null;
        found = true;
      }
    }
    return found;
  }

  // ---------- 辅助函数 ----------

  function renderStatBar(label, value, type, max) {
    var pct = Math.min(100, (value / max) * 100);
    return '<div class="stat-bar-row">' +
      '<span class="stat-bar-label">' + label + '</span>' +
      '<div class="stat-bar-track"><div class="stat-bar-fill ' + type + '" style="width:' + pct + '%;"></div></div>' +
      '<span class="stat-bar-value">' + value + '</span>' +
      '</div>';
  }

  function renderEquipSlot(slot, name, icon, item) {
    if (item && item.templateId) {
      var template = EquipmentData.getEquipment(item.templateId);
      var quality = template ? EquipmentData.getQualityInfo(template.quality) : null;
      var color = quality ? quality.color : 'var(--text-dim)';
      var displayName = template ? template.name : name;
      return '<div class="equip-slot equip-slot-filled" data-slot="' + slot + '" style="border-color:' + color + ';color:' + color + '">' +
        '<span>' + icon + '</span>' +
        '<span class="equip-slot-name">' + displayName + '</span>' +
        '</div>';
    }
    return '<div class="equip-slot" data-slot="' + slot + '">' +
      '<span>' + icon + '</span>' +
      '<span class="equip-slot-name">' + name + '</span>' +
      '</div>';
  }

  // 进阶等级名称
  function advanceRankName(level) {
    var names = ['普通', '精良', '稀有', '史诗', '传说', '无双'];
    return names[level] || ('+' + level);
  }

  // 显示技能书选择弹窗
  function showSkillBookPicker(general) {
    if (!window.SkillSystem || !window.Inventory) return;

    // 获取背包中所有技能书
    var allBooks = SkillSystem.getAllSkillBooks();
    var availableBooks = [];
    for (var i = 0; i < allBooks.length; i++) {
      var book = allBooks[i];
      var count = Inventory.getItemCount(book.id);
      if (count > 0 && !SkillSystem.hasLearnedSkill(general, book.skillId)) {
        availableBooks.push({ book: book, count: count });
      }
    }

    if (availableBooks.length === 0) {
      UI.addLog('⚠️ 背包中没有可学习的技能书', 'system');
      return;
    }

    // 构建选择列表
    var options = availableBooks.map(function(b, idx) {
      return (idx + 1) + '. ' + b.book.name + '（x' + b.count + '）\n   ' + b.book.description;
    }).join('\n\n');

    var choice = prompt('选择要学习的技能书（输入序号）：\n\n' + options + '\n\n输入 0 取消');
    if (!choice) return;
    var idx = parseInt(choice) - 1;
    if (idx < 0 || idx >= availableBooks.length) return;

    var selected = availableBooks[idx];
    var result = SkillSystem.learnSkill(general.uid, selected.book.skillId, selected.book.id);
    if (result.success) {
      renderDetail(general);
    } else {
      UI.addLog('⚠️ ' + result.message, 'system');
    }
  }

  function onEquipSlotClick(general, slot) {
    var equipped = Equipment.getEquippedItem(general.uid, slot);

    if (equipped) {
      // 已装备：询问是否卸下
      var template = EquipmentData.getEquipment(equipped.templateId);
      if (confirm('卸下 ' + template.name + ' ？')) {
        Equipment.unequipItem(general.uid, slot);
        renderDetail(general);
      }
    } else {
      // 未装备：弹出装备选择列表
      showEquipSelectModal(general, slot);
    }
  }

  // 装备选择弹窗
  var currentEquipSelectGeneral = null;
  var currentEquipSelectSlot = null;

  function showEquipSelectModal(general, slot) {
    currentEquipSelectGeneral = general;
    currentEquipSelectSlot = slot;

    var modal = Utils.$('#equip-select-modal');
    var titleEl = Utils.$('#equip-select-title');
    var listEl = Utils.$('#equip-select-list');
    if (!modal || !listEl) return;

    var slotInfo = EquipmentData.getSlotInfo(slot);
    titleEl.textContent = '选择' + slotInfo.name;

    var items = Equipment.getInventoryBySlot(slot);

    if (items.length === 0) {
      listEl.innerHTML = '<div class="equip-select-empty">背包里没有可用的' + slotInfo.name + '</div>';
    } else {
      // 按品质排序
      items.sort(function(a, b) {
        var ta = EquipmentData.getEquipment(a.templateId);
        var tb = EquipmentData.getEquipment(b.templateId);
        var qualityOrder = { common: 0, fine: 1, rare: 2, epic: 3, legendary: 4 };
        var qa = qualityOrder[ta.quality] || 0;
        var qb = qualityOrder[tb.quality] || 0;
        if (qa !== qb) return qb - qa;
        return (tb.levelReq || 0) - (ta.levelReq || 0);
      });

      var html = '';
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var t = EquipmentData.getEquipment(item.templateId);
        var q = EquipmentData.getQualityInfo(t.quality);
        var canEquip = general.level >= t.levelReq;
        var enhancedStats = Equipment.getEnhancedStats(item);

        // 属性摘要
        var statText = '';
        var statCount = 0;
        for (var s in enhancedStats) {
          if (enhancedStats.hasOwnProperty(s)) {
            if (statCount > 0) statText += ' · ';
            var val = enhancedStats[s];
            if (s === 'critRate' || s === 'dodgeRate') {
              val = Math.round(val * 100) + '%';
            }
            statText += '+' + val;
            statCount++;
            if (statCount >= 3) break;
          }
        }

        var levelText = item.level > 1 ? ' +' + item.level : '';
        var slotInfo2 = EquipmentData.getSlotInfo(t.slot);
        var icon = slotInfo2 ? slotInfo2.icon : '📦';

        html += '<div class="equip-select-item ' + (canEquip ? '' : 'disabled') + '" data-idx="' + i + '">';
        html += '  <div class="equip-select-icon" style="border-color:' + q.color + ';">' + icon + '</div>';
        html += '  <div class="equip-select-info">';
        html += '    <div class="equip-select-name" style="color:' + q.color + ';">' + t.name + levelText + '</div>';
        html += '    <div class="equip-select-stats">' + statText;
        if (!canEquip) {
          html += ' <span style="color:var(--danger);">(需 Lv.' + t.levelReq + ')</span>';
        }
        html += '    </div>';
        html += '  </div>';
        html += '</div>';
      }
      listEl.innerHTML = html;

      // 绑定点击事件
      var itemEls = listEl.querySelectorAll('.equip-select-item');
      for (var j = 0; j < itemEls.length; j++) {
        (function(el, idx) {
          el.addEventListener('click', function() {
            if (el.classList.contains('disabled')) return;
            if (Equipment.equipItem(general.uid, items[idx].uid)) {
              closeEquipSelectModal();
              renderDetail(general);
            }
          });
        })(itemEls[j], j);
      }
    }

    modal.style.display = 'flex';
  }

  function closeEquipSelectModal() {
    var modal = Utils.$('#equip-select-modal');
    if (modal) modal.style.display = 'none';
    currentEquipSelectGeneral = null;
    currentEquipSelectSlot = null;
  }

  function nextRarity(rarity) {
    var order = ['N', 'R', 'SR', 'SSR', 'UR'];
    var idx = order.indexOf(rarity);
    if (idx < order.length - 1) return order[idx + 1];
    return rarity;
  }

  return {
    init: init,
    refresh: refresh,
    selectGeneral: selectGeneral
  };
})();
