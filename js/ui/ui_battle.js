/* ============================================================
   ui_battle.js - 出征/战斗 UI
   章节选择、关卡列表、战斗详情、战斗日志
   ============================================================ */

var UIBattle = (function() {
  'use strict';

  var currentZoneId = 1;
  var currentStageId = null;

  function init() {
    Events.on(Events.EVENT.ACTION_STARTED, onActionStarted);
    Events.on(Events.EVENT.ACTION_STOPPED, onActionStopped);
    Events.on(Events.EVENT.BATTLE_END, onBattleEnd);
    Events.on(Events.EVENT.TAB_CHANGED, onTabChanged);

    // 如果当前在战斗页，初始化 2D 战斗画面
    if (UI.getCurrentTab() === 'battle') {
      initBattle2D();
    }
  }

  function bindSpeedButtons() {
    var speedControl = document.getElementById('battle-speed-control');
    if (!speedControl) return;
    var btns = speedControl.querySelectorAll('.speed-btn');
    for (var i = 0; i < btns.length; i++) {
      (function(btn) {
        btn.addEventListener('click', function() {
          var s = parseFloat(btn.getAttribute('data-speed'));
          setBattleSpeed(s);
          if (window.State) {
            State.setSetting('battleSpeed', s);
          }
          // 更新 active 状态
          for (var j = 0; j < btns.length; j++) {
            btns[j].classList.remove('active');
          }
          btn.classList.add('active');
        });
      })(btns[i]);
    }
  }

  function onTabChanged(data) {
    if (data.tab === 'battle') {
      render();
      // 初始化 2D 战斗画面
      if (!battle2dInited) {
        initBattle2D();
      } else {
        // 重新渲染阵容（可能阵容变了）
        renderBattleUnits();
      }
    }
  }

  function render() {
    // 只更新章节列表和关卡列表，不碰 3D 战场容器
    renderZoneList();
    renderStageList();
  }

  function renderZoneList() {
    var zoneList = document.getElementById('zone-list');
    if (!zoneList) return;
    zoneList.innerHTML = '';

    var zoneTitle = Utils.createEl('div', 'panel-title', zoneList);
    zoneTitle.textContent = '📜 章节';

    var zones = ZoneData.getZones();
    var playerLevel = State.getPlayerLevel();
    var maxZone = State.getState().maxClearedZone;

    for (var i = 0; i < zones.length; i++) {
      (function(zone) {
        var card = Utils.createEl('div', 'zone-card', zoneList);
        var isUnlocked = playerLevel >= zone.playerLevelReq;
        var isCurrent = zone.id === currentZoneId;

        if (!isUnlocked) card.classList.add('locked');
        if (isCurrent) card.classList.add('active');

        var icon = Utils.createEl('div', 'zone-icon', card);
        icon.textContent = zone.icon;

        var info = Utils.createEl('div', 'zone-info', card);
        var name = Utils.createEl('div', 'zone-name', info);
        name.textContent = zone.name;

        var meta = Utils.createEl('div', 'zone-meta', info);
        meta.textContent = '推荐战力: ' + Utils.formatNumber(zone.recommendedPower);

        if (!isUnlocked) {
          var lock = Utils.createEl('div', 'zone-lock', info);
          lock.textContent = '🔒 需主公Lv.' + zone.playerLevelReq;
        }

        card.addEventListener('click', function() {
          if (!isUnlocked) return;
          currentZoneId = zone.id;
          currentStageId = null;
          render();
          // 切换章节时更新战场单位
          if (battle2dInited) {
            renderBattleUnits();
          }
        });
      })(zones[i]);
    }
  }

  function renderStageList() {
    var container = document.getElementById('stage-list-container');
    if (!container) return;
    container.innerHTML = '';

    var zone = ZoneData.getZone(currentZoneId);
    if (!zone) return;

    var maxClearedStage = State.getState().maxClearedStage;
    var maxClearedZone = State.getState().maxClearedZone;

    // 章节标题
    var header = Utils.createEl('div', 'battle-header', container);
    var hTitle = Utils.createEl('div', 'battle-header-title', header);
    hTitle.textContent = zone.icon + ' ' + zone.name;
    var hDesc = Utils.createEl('div', 'battle-header-desc', header);
    hDesc.textContent = zone.description;

    // 关卡列表
    var stageList = Utils.createEl('div', 'stage-list', container);
    var stageTitle = Utils.createEl('div', 'panel-title', stageList);
    stageTitle.textContent = '⚔️ 关卡';

    for (var idx = 0; idx < zone.stages.length; idx++) {
      (function(stage, i) {
        var isUnlocked = false;
        if (currentZoneId < maxClearedZone) {
          isUnlocked = true;
        } else if (currentZoneId === maxClearedZone) {
          isUnlocked = i <= maxClearedStage;
        } else if (currentZoneId === maxClearedZone + 1) {
          isUnlocked = i === 0;
        }
        if (currentZoneId === 1 && i === 0 && maxClearedZone === 0) isUnlocked = true;

        var isCleared = currentZoneId < maxClearedZone ||
          (currentZoneId === maxClearedZone && i < maxClearedStage);

        var card = Utils.createEl('div', 'stage-card', stageList);
        if (stage.isBoss) card.classList.add('boss');
        if (!isUnlocked) card.classList.add('locked');
        if (isCleared) card.classList.add('cleared');
        if (currentStageId === stage.id) card.classList.add('active');

        var stageNum = Utils.createEl('div', 'stage-num', card);
        stageNum.textContent = stage.isBoss ? '👑' : (i + 1);

        var stageInfo = Utils.createEl('div', 'stage-info', card);
        var sname = Utils.createEl('div', 'stage-name', stageInfo);
        sname.textContent = stage.name;

        var sdesc = Utils.createEl('div', 'stage-desc', stageInfo);
        sdesc.textContent = stage.description;

        var srewards = Utils.createEl('div', 'stage-rewards', stageInfo);
        srewards.textContent = '💰' + (stage.rewards.coins || 0) + '  ⭐' + (stage.rewards.xp || 0);

        if (!isUnlocked) {
          var lock = Utils.createEl('div', 'stage-lock', card);
          lock.textContent = '🔒';
        }
        if (isCleared) {
          var clear = Utils.createEl('div', 'stage-clear-badge', card);
          clear.textContent = '✓';
        }

        card.addEventListener('click', function() {
          if (!isUnlocked) return;
          currentStageId = stage.id;
          renderStageDetail(stage, isCleared);
          // 选中关卡时更新战场单位
          if (battle2dInited) {
            renderBattleUnits();
          }
        });
      })(zone.stages[idx], idx);
    }

    // 详情面板
    var detailPanel = Utils.createEl('div', 'stage-detail-panel', container);
    detailPanel.id = 'stage-detail';
    if (zone.stages.length > 0) {
      var defaultStage = currentStageId
        ? ZoneData.getStage(currentZoneId, currentStageId)
        : zone.stages[0];
      if (defaultStage) {
        var isCleared = currentZoneId < maxClearedZone ||
          (currentZoneId === maxClearedZone && defaultStage.id <= maxClearedStage);
        renderStageDetail(defaultStage, isCleared);
      }
    }
  }

  function renderStageDetail(stage, isCleared) {
    var panel = document.getElementById('stage-detail');
    if (!panel) return;
    panel.innerHTML = '';

    var zone = ZoneData.getZone(currentZoneId);
    if (!zone || !stage) return;

    // 奖励预览
    var rewardSection = Utils.createEl('div', 'reward-section', panel);
    var rewardTitle = Utils.createEl('div', 'section-title', rewardSection);
    rewardTitle.textContent = '🎁 通关奖励';

    var rewardList = Utils.createEl('div', 'reward-list', rewardSection);
    if (stage.rewards.coins) {
      var r1 = Utils.createEl('div', 'reward-item', rewardList);
      r1.textContent = '💰 铜钱 ×' + stage.rewards.coins;
    }
    if (stage.rewards.xp) {
      var r2 = Utils.createEl('div', 'reward-item', rewardList);
      r2.textContent = '⭐ 声望 ×' + stage.rewards.xp;
    }
    if (stage.rewards.generalXp) {
      var r3 = Utils.createEl('div', 'reward-item', rewardList);
      r3.textContent = '📚 武将经验 ×' + stage.rewards.generalXp;
    }
    if (stage.rewards.gems) {
      var r4 = Utils.createEl('div', 'reward-item', rewardList);
      r4.textContent = '💎 元宝 ×' + stage.rewards.gems;
    }
    if (stage.dropFragments && stage.dropFragments.length > 0) {
      var r5 = Utils.createEl('div', 'reward-item', rewardList);
      var fragNames = stage.dropFragments.map(function(f) {
        var t = GeneralData.getGeneral(f.template);
        return t ? t.name : '?';
      }).join('、');
      r5.textContent = '💎 碎片掉落: ' + fragNames;
    }

    // 操作按钮
    var btnSection = Utils.createEl('div', 'battle-btn-section', panel);

    var startBtn = Utils.createEl('button', 'btn btn-primary', btnSection);
    startBtn.textContent = '⚔️ 出征';
    startBtn.addEventListener('click', function() {
      Actions.startBattleAction(currentZoneId, stage.id, false);
    });

    if (isCleared) {
      var autoBtn = Utils.createEl('button', 'btn btn-secondary', btnSection);
      autoBtn.textContent = '🔄 自动扫荡';
      autoBtn.addEventListener('click', function() {
        Actions.startBattleAction(currentZoneId, stage.id, true);
      });
    }

    // 战力对比
    var formation = State.getState().formation;
    var frontRow = formation.frontRow || [];
    var backRow = formation.backRow || [];
    var allSlots = frontRow.concat(backRow);
    var playerGenerals = [];
    for (var si = 0; si < allSlots.length; si++) {
      var gid = allSlots[si];
      if (gid) {
        var g = General.getGeneral(gid);
        if (g) playerGenerals.push(g);
      }
    }
    var playerPower = Battle.calcTeamPower(playerGenerals);
    var enemyPower = 0;
    for (var ei = 0; ei < stage.enemies.length; ei++) {
      var e = stage.enemies[ei];
      var tmpl = ZoneData.getEnemyTemplate(e.template);
      if (tmpl) {
        // 粗略估算敌方战力
        var rarityMult = GeneralData.getRarityMultiplier(tmpl.rarity);
        var base = tmpl.baseStats.force + tmpl.baseStats.command + tmpl.baseStats.intellect + tmpl.baseStats.agility;
        enemyPower += Math.floor(base * e.level * rarityMult * 0.5);
      }
    }

    var powerInfo = Utils.createEl('div', 'power-compare', btnSection);
    var powerText = '我方战力: ' + Utils.formatNumber(playerPower) +
      ' / 敌方战力: ' + Utils.formatNumber(enemyPower);
    powerInfo.textContent = powerText;
    if (playerPower > enemyPower * 1.2) {
      powerInfo.style.color = 'var(--rarity-sr)';
    } else if (playerPower < enemyPower * 0.8) {
      powerInfo.style.color = 'var(--rarity-ur)';
    }
  }

  // ---------- 事件处理 ----------

  function onActionStarted(data) {
    if (data.line !== 'battle') return;
    // 如果在出征标签页，刷新一下
    if (UI.getCurrentTab() === 'battle') {
      render();
    }
  }

  function onActionStopped(data) {
    if (data.line !== 'battle') return;
    if (UI.getCurrentTab() === 'battle') {
      render();
    }
  }

  function onBattleEnd(data) {
    // 如果 2D 战斗画面已初始化且有动画日志，先播放战斗动画
    var animLog = data.result && data.result.animLog ? data.result.animLog : [];
    var has2D = battle2dInited && animLog.length > 0;
    var inBattleTab = UI.getCurrentTab() === 'battle';

    if (has2D && inBattleTab) {
      // 更新战场单位（使用实际战斗的关卡，确保阵容正确）
      renderBattleUnits(data.zone, data.stage);
      // 用战斗结果中的单位数据初始化血条
      initBattleHp(data.result);
      // 播放战斗动画
      playBattle2D(animLog, function() {
        // 自动扫荡且还会继续时，不显示结算弹窗（避免打断）
        if (!data.willContinue) {
          showBattleResult(data);
        }
      });
    } else {
      // 没有动画或不在战斗页，自动扫荡时直接跳过弹窗
      if (!data.willContinue) {
        showBattleResult(data);
      }
    }

    // 战斗结束后刷新UI
    if (inBattleTab) {
      render();
    }
  }

  function showBattleResult(data) {
    var modal = document.getElementById('battle-result-modal');
    var titleEl = document.getElementById('br-title');
    var subtitleEl = document.getElementById('br-subtitle');
    var bodyEl = document.getElementById('br-body');
    var confirmBtn = document.getElementById('br-confirm');
    if (!modal || !bodyEl) return;

    var victory = data.victory;
    var result = data.result;
    var rewards = data.rewards || {};

    // 标题
    if (victory) {
      titleEl.textContent = '🎉 战斗胜利！';
      titleEl.className = 'br-title victory';
    } else {
      titleEl.textContent = '💀 战斗失败';
      titleEl.className = 'br-title defeat';
    }

    // 副标题
    var zone = ZoneData.getZone(data.zone);
    var stageName = '';
    if (zone) {
      var st = null;
      for (var fi = 0; fi < zone.stages.length; fi++) {
        if (zone.stages[fi].id === data.stage) {
          st = zone.stages[fi];
          break;
        }
      }
      if (st) stageName = st.name;
    }
    subtitleEl.textContent = (zone ? zone.name : '第' + data.zone + '章') + ' · ' + stageName +
      ' · 共' + (result ? result.rounds : 0) + '回合';

    bodyEl.innerHTML = '';

    if (!result) {
      modal.style.display = 'flex';
      return;
    }

    // 战斗统计
    var statsDiv = Utils.createEl('div', 'br-stats', bodyEl);
    var statsTitle = Utils.createEl('div', 'br-section-title', statsDiv);
    statsTitle.textContent = '📊 战斗统计';

    var statsGrid = Utils.createEl('div', 'br-stats-grid', statsDiv);
    // 计算总伤害/承伤/治疗
    var totalDamage = 0, totalTaken = 0, totalHeal = 0;
    result.playerUnits.forEach(function(u) {
      totalDamage += u.damageDealt || 0;
      totalTaken += u.damageTaken || 0;
      totalHeal += u.healed || 0;
    });
    statsGrid.innerHTML =
      '<div><span class="label">总伤害</span><span class="val dmg">' + Utils.formatNumber(totalDamage) + '</span></div>' +
      '<div><span class="label">总承伤</span><span class="val tank">' + Utils.formatNumber(totalTaken) + '</span></div>' +
      '<div><span class="label">总治疗</span><span class="val heal">' + Utils.formatNumber(totalHeal) + '</span></div>' +
      '<div><span class="label">回合数</span><span class="val">' + result.rounds + '</span></div>';

    // 武将战报
    var unitsDiv = Utils.createEl('div', 'br-units', bodyEl);
    var unitsTitle = Utils.createEl('div', 'br-section-title', unitsDiv);
    unitsTitle.textContent = '⚔️ 武将战报';

    var unitsList = Utils.createEl('div', 'br-units-list', unitsDiv);
    result.playerUnits.forEach(function(u) {
      var item = Utils.createEl('div', 'br-unit-item' + (u.alive ? '' : ' dead'), unitsList);
      var nameEl = Utils.createEl('div', 'br-unit-name', item);
      nameEl.textContent = u.name + (u.alive ? '' : ' 💀');
      var hpPct = Math.max(0, Math.floor(u.hp / u.maxHp * 100));
      var hpBar = Utils.createEl('div', 'br-unit-hp', item);
      var hpFill = Utils.createEl('div', 'br-unit-hp-fill', hpBar);
      hpFill.style.width = hpPct + '%';
      if (!u.alive) hpFill.classList.add('dead');
      var hpText = Utils.createEl('div', 'br-unit-hp-text', hpBar);
      hpText.textContent = Utils.formatNumber(u.hp) + '/' + Utils.formatNumber(u.maxHp);

      var stats = Utils.createEl('div', 'br-unit-stats', item);
      stats.innerHTML =
        '<span title="伤害">⚔️' + Utils.formatNumber(u.damageDealt || 0) + '</span>' +
        '<span title="承伤">🛡️' + Utils.formatNumber(u.damageTaken || 0) + '</span>' +
        '<span title="治疗">💚' + Utils.formatNumber(u.healed || 0) + '</span>';
    });

    // 奖励（仅胜利时显示）
    if (victory) {
      var rewardDiv = Utils.createEl('div', 'br-rewards', bodyEl);
      var rewardTitle = Utils.createEl('div', 'br-section-title', rewardDiv);
      rewardTitle.textContent = '🎁 获得奖励';

      var rewardList = Utils.createEl('div', 'br-reward-list', rewardDiv);

      if (rewards.coins) {
        var r1 = Utils.createEl('div', 'br-reward-item', rewardList);
        r1.innerHTML = '<span class="r-icon">💰</span><span class="r-name">铜钱</span><span class="r-val">+' + Utils.formatNumber(rewards.coins) + '</span>';
      }
      if (rewards.gems) {
        var r2 = Utils.createEl('div', 'br-reward-item', rewardList);
        r2.innerHTML = '<span class="r-icon">💎</span><span class="r-name">元宝</span><span class="r-val">+' + rewards.gems + '</span>';
      }
      if (rewards.xp) {
        var r3 = Utils.createEl('div', 'br-reward-item', rewardList);
        r3.innerHTML = '<span class="r-icon">⭐</span><span class="r-name">声望</span><span class="r-val">+' + Utils.formatNumber(rewards.xp) + '</span>';
      }
      if (rewards.generalXp) {
        var r4 = Utils.createEl('div', 'br-reward-item', rewardList);
        r4.innerHTML = '<span class="r-icon">📖</span><span class="r-name">武将经验</span><span class="r-val">+' + Utils.formatNumber(rewards.generalXp) + '</span>';
      }

      // 碎片掉落
      if (data.fragmentDrops && data.fragmentDrops.length > 0) {
        data.fragmentDrops.forEach(function(drop) {
          var r5 = Utils.createEl('div', 'br-reward-item fragment', rewardList);
          r5.innerHTML = '<span class="r-icon">🧩</span><span class="r-name">' + drop.name + '碎片</span><span class="r-val">×' + drop.count + '</span>';
        });
      }

      // 首通奖励标记
      if (data.isFirstClear) {
        var fc = Utils.createEl('div', 'br-first-clear', rewardList);
        fc.textContent = '🏆 首次通关奖励已发放！';
      }
    } else {
      var failDiv = Utils.createEl('div', 'br-fail', bodyEl);
      failDiv.innerHTML = '💡 提示：提升武将等级、强化装备、调整阵容后再来挑战吧！';
    }

    // 确认按钮
    confirmBtn.onclick = function() {
      modal.style.display = 'none';
    };

    modal.style.display = 'flex';
  }

  // ---------- 2D 战斗画面 ----------

  var battle2dInited = false;
  var battleSpeed = 1;
  var isBattlePlaying = false;
  var battleUnits = { player: {}, enemy: {} }; // slotIndex -> element

  // 初始化 2D 战斗画面
  function initBattle2D() {
    if (battle2dInited) return;

    var container = document.getElementById('battlefield-2d');
    if (!container) return;

    // 渲染初始阵容
    renderBattleUnits();

    // 绑定速度按钮
    bindSpeedButtons();

    battle2dInited = true;
  }

  // 渲染双方武将
  function renderBattleUnits(zoneId, stageId) {
    var state = State.getState();
    var formation = state.formation;
    if (!formation) return;

    var playerFront = document.getElementById('player-front-row');
    var playerBack = document.getElementById('player-back-row');
    var enemyFront = document.getElementById('enemy-front-row');
    var enemyBack = document.getElementById('enemy-back-row');
    if (!playerFront || !playerBack || !enemyFront || !enemyBack) return;

    // 清空
    playerFront.innerHTML = '';
    playerBack.innerHTML = '';
    enemyFront.innerHTML = '';
    enemyBack.innerHTML = '';
    battleUnits = { player: {}, enemy: {} };

    // 我方武将
    var frontRow = formation.frontRow || [];
    var backRow = formation.backRow || [];
    for (var fi = 0; fi < frontRow.length; fi++) {
      var uid = frontRow[fi];
      if (uid) {
        var gen = General.getGeneral(uid);
        if (gen) {
          var tmpl = GeneralData.getGeneral(gen.templateId);
          var el = createBattleUnitElement(tmpl, gen.level, 'player', fi);
          playerFront.appendChild(el);
          battleUnits.player[fi] = el;
        }
      }
    }
    for (var bi = 0; bi < backRow.length; bi++) {
      var buid = backRow[bi];
      if (buid) {
        var bgen = General.getGeneral(buid);
        if (bgen) {
          var btmpl = GeneralData.getGeneral(bgen.templateId);
          var bel = createBattleUnitElement(btmpl, bgen.level, 'player', 3 + bi);
          playerBack.appendChild(bel);
          battleUnits.player[3 + bi] = bel;
        }
      }
    }

    // 敌方武将
    var zId = zoneId !== undefined ? zoneId : currentZoneId;
    var sId = stageId !== undefined ? stageId : currentStageId;
    if (zId && sId) {
      var stage = ZoneData.getStage(zId, sId);
      if (stage && stage.enemies) {
        // 敌方也分前后排（前3个前排，后面的后排）
        for (var j = 0; j < stage.enemies.length; j++) {
          var enemy = stage.enemies[j];
          var etmpl = ZoneData.getEnemyTemplate(enemy.template);
          if (!etmpl) continue;

          var eEl = createBattleUnitElement(etmpl, enemy.level, 'enemy', j);
          if (j < 3) {
            enemyFront.appendChild(eEl);
          } else {
            enemyBack.appendChild(eEl);
          }
          battleUnits.enemy[j] = eEl;
        }
      }
    }
  }

  // 创建单个武将战斗单元
  function createBattleUnitElement(template, level, side, slotIndex) {
    var div = document.createElement('div');
    div.className = 'battle-unit rarity-' + (template.rarity || 'N') + ' ' + side + '-side-unit';
    div.dataset.side = side;
    div.dataset.slot = slotIndex;

    var avatar = document.createElement('div');
    avatar.className = 'battle-avatar';
    avatar.textContent = template.icon || '⚔️';
    div.appendChild(avatar);

    var name = document.createElement('div');
    name.className = 'battle-name';
    name.textContent = template.name;
    div.appendChild(name);

    var hpBar = document.createElement('div');
    hpBar.className = 'battle-hp-bar';
    var hpFill = document.createElement('div');
    hpFill.className = 'battle-hp-fill';
    hpFill.style.width = '100%';
    hpBar.appendChild(hpFill);
    div.appendChild(hpBar);

    // 存储最大 HP（战斗时更新）
    div.userData = {
      hp: 100,
      maxHp: 100,
      template: template,
      level: level
    };

    return div;
  }

  // 更新血条
  function updateUnitHp(side, slotIndex, hp, maxHp) {
    var unit = battleUnits[side] && battleUnits[side][slotIndex];
    if (!unit) return;

    unit.userData.hp = hp;
    unit.userData.maxHp = maxHp;

    var pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    var hpFill = unit.querySelector('.battle-hp-fill');
    if (hpFill) hpFill.style.width = pct + '%';

    // 血量状态
    unit.classList.remove('low-hp', 'mid-hp');
    if (pct <= 25) {
      unit.classList.add('low-hp');
    } else if (pct <= 50) {
      unit.classList.add('mid-hp');
    }
  }

  // 显示伤害飘字
  function showDamageFloat(side, slotIndex, damage, type) {
    var unit = battleUnits[side] && battleUnits[side][slotIndex];
    if (!unit) return;

    var float = document.createElement('div');
    float.className = 'damage-float ' + (type || 'normal');
    if (type === 'heal') {
      float.textContent = '+' + damage;
    } else if (type === 'dodge') {
      float.textContent = '闪避';
    } else {
      float.textContent = '-' + damage;
    }

    // 随机偏移
    var offsetX = (Math.random() - 0.5) * 30;
    float.style.left = '50%';
    float.style.top = '0';
    float.style.transform = 'translateX(calc(-50% + ' + offsetX + 'px))';

    unit.appendChild(float);

    // 动画结束后移除
    setTimeout(function() {
      if (float.parentNode) float.parentNode.removeChild(float);
    }, 1200);
  }

  // 显示技能名横幅
  function showSkillBanner(skillName) {
    var container = document.getElementById('battlefield-2d');
    if (!container) return;

    var banner = document.createElement('div');
    banner.className = 'skill-banner';
    banner.textContent = skillName;
    container.appendChild(banner);

    setTimeout(function() {
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    }, 800);
  }

  // 播放 2D 战斗动画
  function playBattle2D(battleLog, onComplete) {
    if (!battleLog || battleLog.length === 0) {
      if (onComplete) onComplete();
      return;
    }

    isBattlePlaying = true;
    var currentIndex = 0;

    function playNext() {
      if (currentIndex >= battleLog.length) {
        isBattlePlaying = false;
        if (onComplete) onComplete();
        return;
      }

      var entry = battleLog[currentIndex];
      playBattleEntry2D(entry, function() {
        currentIndex++;
        setTimeout(playNext, 80 / battleSpeed);
      });
    }

    playNext();
  }

  // 播放单条战斗日志
  function playBattleEntry2D(entry, onComplete) {
    switch (entry.type) {
      case 'attack':
        playAttack2D(entry, onComplete);
        break;
      case 'skill':
        playSkill2D(entry, onComplete);
        break;
      case 'death':
        playDeath2D(entry, onComplete);
        break;
      case 'heal':
        playHeal2D(entry, onComplete);
        break;
      default:
        if (onComplete) onComplete();
    }
  }

  // 普攻动画
  function playAttack2D(entry, onComplete) {
    var attacker = battleUnits[entry.attackerSide] && battleUnits[entry.attackerSide][entry.attackerIndex];
    var target = battleUnits[entry.targetSide] && battleUnits[entry.targetSide][entry.targetIndex];

    if (!attacker) {
      if (onComplete) onComplete();
      return;
    }

    // 攻击动画
    attacker.classList.remove('attacking');
    void attacker.offsetWidth; // 触发重排
    attacker.classList.add('attacking');

    setTimeout(function() {
      // 受击效果
      if (target && !target.classList.contains('dead')) {
        if (entry.dodged) {
          showDamageFloat(entry.targetSide, entry.targetIndex, 0, 'dodge');
        } else {
          target.classList.remove('hit');
          void target.offsetWidth;
          target.classList.add('hit');

          var dmgType = entry.crit ? 'crit' : 'normal';
          showDamageFloat(entry.targetSide, entry.targetIndex, entry.damage, dmgType);

          // 更新血条（递减伤害）
          var tUnit = battleUnits[entry.targetSide] && battleUnits[entry.targetSide][entry.targetIndex];
          if (tUnit && tUnit.userData) {
            var newHp = Math.max(0, tUnit.userData.hp - (entry.damage || 0));
            updateUnitHp(entry.targetSide, entry.targetIndex, newHp, tUnit.userData.maxHp);
          }
        }
      }

      setTimeout(function() {
        if (onComplete) onComplete();
      }, 200 / battleSpeed);
    }, 200 / battleSpeed);
  }

  // 技能动画
  function playSkill2D(entry, onComplete) {
    var attacker = battleUnits[entry.attackerSide] && battleUnits[entry.attackerSide][entry.attackerIndex];
    if (!attacker) {
      if (onComplete) onComplete();
      return;
    }

    // 技能名横幅
    showSkillBanner(entry.skillName || '技能');

    // 释放者发光
    attacker.classList.remove('skilling');
    void attacker.offsetWidth;
    attacker.classList.add('skilling');

    // 延迟后显示伤害
    setTimeout(function() {
      if (entry.targets && entry.targets.length > 0) {
        for (var i = 0; i < entry.targets.length; i++) {
          var t = entry.targets[i];
          var targetUnit = battleUnits[entry.targetSide] && battleUnits[entry.targetSide][t.index];
          if (targetUnit && !targetUnit.classList.contains('dead')) {
            targetUnit.classList.remove('hit');
            void targetUnit.offsetWidth;
            targetUnit.classList.add('hit');

            var dmgType = t.crit ? 'crit' : 'normal';
            showDamageFloat(entry.targetSide, t.index, t.damage, dmgType);

            // 更新血条（递减伤害）
            if (targetUnit.userData) {
              var newHp = Math.max(0, targetUnit.userData.hp - (t.damage || 0));
              updateUnitHp(entry.targetSide, t.index, newHp, targetUnit.userData.maxHp);
            }
          }
        }
      }

      setTimeout(function() {
        if (onComplete) onComplete();
      }, 300 / battleSpeed);
    }, 250 / battleSpeed);
  }

  // 死亡动画
  function playDeath2D(entry, onComplete) {
    var unit = battleUnits[entry.side] && battleUnits[entry.side][entry.index];
    if (unit) {
      unit.classList.add('dead');
      updateUnitHp(entry.side, entry.index, 0, 100);
    }
    setTimeout(function() {
      if (onComplete) onComplete();
    }, 400 / battleSpeed);
  }

  // 治疗动画
  function playHeal2D(entry, onComplete) {
    var target = battleUnits[entry.targetSide] && battleUnits[entry.targetSide][entry.targetIndex];
    if (target) {
      showDamageFloat(entry.targetSide, entry.targetIndex, entry.amount, 'heal');
      // 更新血条（增加治疗量）
      if (target.userData) {
        var newHp = Math.min(target.userData.maxHp, target.userData.hp + (entry.amount || 0));
        updateUnitHp(entry.targetSide, entry.targetIndex, newHp, target.userData.maxHp);
      }
    }
    setTimeout(function() {
      if (onComplete) onComplete();
    }, 300 / battleSpeed);
  }

  // 用战斗结果初始化双方血条
  function initBattleHp(result) {
    if (!result) return;

    // 我方单位
    if (result.playerUnits) {
      for (var i = 0; i < result.playerUnits.length; i++) {
        var pu = result.playerUnits[i];
        if (pu.isPlayer && pu.position !== undefined) {
          updateUnitHp('player', pu.position, pu.maxHp, pu.maxHp);
        }
      }
    }
    // 敌方单位
    if (result.enemyUnits) {
      for (var j = 0; j < result.enemyUnits.length; j++) {
        var eu = result.enemyUnits[j];
        if (!eu.isPlayer && eu.position !== undefined) {
          updateUnitHp('enemy', eu.position, eu.maxHp, eu.maxHp);
        }
      }
    }
  }

  // 设置战斗速度
  function setBattleSpeed(speed) {
    battleSpeed = speed;
    // 更新按钮状态
    var btns = document.querySelectorAll('#battle-speed-control .speed-btn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', parseFloat(btns[i].dataset.speed) === speed);
    }
  }

  return {
    init: init,
    render: render
  };
})();
