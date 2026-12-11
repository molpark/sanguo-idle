/* ============================================================
   battle3d.js - 3D 战斗场景
   战场布局、武将站位、战斗动画播放
   ============================================================ */

var Battle3D = (function() {
  'use strict';

  var scene = null;
  var playerUnits = [];  // 我方武将模型
  var enemyUnits = [];   // 敌方武将模型
  var battlefield = null;
  var isPlaying = false;
  var battleSpeed = 1;

  // ---------- 镜头系统 ----------
  var camera = null;
  var defaultCamPos = { x: 0, y: 4.5, z: 10 };
  var defaultCamLook = { x: 0, y: 1.2, z: 0 };

  // 相机动画状态
  var camAnim = {
    fromPos: { x: 0, y: 4.5, z: 10 },
    toPos: { x: 0, y: 4.5, z: 10 },
    fromLook: { x: 0, y: 1.2, z: 0 },
    toLook: { x: 0, y: 1.2, z: 0 },
    progress: 1,       // 0-1 过渡进度
    duration: 0.5,     // 过渡时长（秒）
    shakeIntensity: 0, // 震动强度
    shakeTime: 0,      // 震动剩余时间
    easing: 'easeOutCubic' // 缓动函数
  };

  // 站位配置（3前排 + 3后排，紧凑布局）
  var FORMATION = {
    player: {
      front: [
        { x: -3, y: 0, z: -1.5 },
        { x: -3, y: 0, z:  0 },
        { x: -3, y: 0, z:  1.5 }
      ],
      back: [
        { x: -4.5, y: 0, z: -1.5 },
        { x: -4.5, y: 0, z:  0 },
        { x: -4.5, y: 0, z:  1.5 }
      ]
    },
    enemy: {
      front: [
        { x: 3, y: 0, z: -1.5 },
        { x: 3, y: 0, z:  0 },
        { x: 3, y: 0, z:  1.5 }
      ],
      back: [
        { x: 4.5, y: 0, z: -1.5 },
        { x: 4.5, y: 0, z:  0 },
        { x: 4.5, y: 0, z:  1.5 }
      ]
    }
  };

  // ---------- 初始化战斗场景 ----------

  function initBattlefield(scene3d) {
    if (!window.THREE) return;
    scene = scene3d;

    // 获取相机
    if (window.Scene3D) {
      camera = Scene3D.getCamera();
      if (camera) {
        defaultCamPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
        // 从相机矩阵提取 lookAt 方向近似
        defaultCamLook = { x: 0, y: 1.5, z: 0 };
        camAnim.fromPos = { x: defaultCamPos.x, y: defaultCamPos.y, z: defaultCamPos.z };
        camAnim.toPos = { x: defaultCamPos.x, y: defaultCamPos.y, z: defaultCamPos.z };
        camAnim.fromLook = { x: defaultCamLook.x, y: defaultCamLook.y, z: defaultCamLook.z };
        camAnim.toLook = { x: defaultCamLook.x, y: defaultCamLook.y, z: defaultCamLook.z };
        camAnim.progress = 1;
      }
    }

    // 战场地面
    var groundGeo = new THREE.PlaneGeometry(16, 10, 16, 10);
    var groundMat = new THREE.MeshStandardMaterial({
      color: 0x2a3a2a,
      roughness: 0.9,
      metalness: 0.1
    });
    battlefield = new THREE.Mesh(groundGeo, groundMat);
    battlefield.rotation.x = -Math.PI / 2;
    battlefield.receiveShadow = true;
    scene.add(battlefield);

    // 地面纹理（格子效果）
    var gridHelper = new THREE.GridHelper(16, 16, 0x1a2a1a, 0x1a2a1a);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // 中央分界线
    var lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.02, -5),
      new THREE.Vector3(0, 0.02, 5)
    ]);
    var lineMat = new THREE.LineBasicMaterial({ color: 0x444466, transparent: true, opacity: 0.5 });
    var centerLine = new THREE.Line(lineGeo, lineMat);
    scene.add(centerLine);

    // 阵营标记（我方绿色，敌方红色）
    addFactionMarker(-3.5, 0, 0x22c55e, '我方');
    addFactionMarker(3.5, 0, 0xef4444, '敌方');

    // 装饰：战旗
    addBanner(-5.5, 1.5, 0x22c55e);
    addBanner(5.5, 1.5, 0xef4444);
  }

  // 阵营标记
  function addFactionMarker(x, z, color, label) {
    var markerGeo = new THREE.RingGeometry(1.5, 2, 32);
    var markerMat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide
    });
    var marker = new THREE.Mesh(markerGeo, markerMat);
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.02, z);
    scene.add(marker);
  }

  // 战旗
  function addBanner(x, z, color) {
    var poleGeo = new THREE.CylinderGeometry(0.03, 0.03, 3, 6);
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
    var pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 1.5, z);
    pole.castShadow = true;
    scene.add(pole);

    var flagGeo = new THREE.PlaneGeometry(1.2, 0.8);
    var flagMat = new THREE.MeshStandardMaterial({
      color: color,
      side: THREE.DoubleSide,
      emissive: color,
      emissiveIntensity: 0.2
    });
    var flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(x + 0.6, 2.3, z);
    scene.add(flag);
  }

  // ---------- 放置武将 ----------

  function setupUnits(playerGenerals, enemyGenerals) {
    if (!scene || !window.General3D) return;

    // 清理旧模型
    clearUnits();

    // 我方武将
    for (var i = 0; i < playerGenerals.length; i++) {
      var gen = playerGenerals[i];
      var template = GeneralData.getGeneral(gen.templateId);
      if (!template) continue;

      var model = General3D.createGeneralModel(template, { scale: 1.2 });
      if (!model) continue;

      // 位置索引：优先用 gen.slotIndex（0-5），否则用数组索引
      var slotIdx = gen.slotIndex !== undefined ? gen.slotIndex : i;
      var pos;
      if (slotIdx < 3) {
        pos = FORMATION.player.front[slotIdx];
      } else {
        pos = FORMATION.player.back[slotIdx - 3];
      }
      if (!pos) continue;

      model.position.set(pos.x, pos.y, pos.z);
      model.rotation.y = Math.PI / 2; // 面向右（敌方）
      model.userData.animState.originalPos.copy(model.position);
      model.userData.side = 'player';
      model.userData.slotIndex = slotIdx;

      scene.add(model);
      playerUnits.push(model);
    }

    // 敌方武将
    for (var j = 0; j < enemyGenerals.length; j++) {
      var enemyGen = enemyGenerals[j];
      // 敌方模板从 ZoneData 获取（敌方模板不在 GeneralData 中）
      var enemyTemplate = null;
      if (window.ZoneData && ZoneData.getEnemyTemplate) {
        enemyTemplate = ZoneData.getEnemyTemplate(enemyGen.templateId);
      }
      // 兜底：如果 ZoneData 没有，尝试从 GeneralData 获取（玩家武将做敌人的情况）
      if (!enemyTemplate && window.GeneralData) {
        enemyTemplate = GeneralData.getGeneral(enemyGen.templateId);
      }
      if (!enemyTemplate) continue;

      var enemyModel = General3D.createGeneralModel(enemyTemplate, { scale: 1.2 });
      if (!enemyModel) continue;

      // 敌方位置索引
      var eSlotIdx = enemyGen.slotIndex !== undefined ? enemyGen.slotIndex : j;
      var ePos;
      if (eSlotIdx < 3) {
        ePos = FORMATION.enemy.front[eSlotIdx];
      } else {
        ePos = FORMATION.enemy.back[eSlotIdx - 3];
      }
      if (!ePos) continue;

      enemyModel.position.set(ePos.x, ePos.y, ePos.z);
      enemyModel.rotation.y = -Math.PI / 2; // 面向左（我方）
      enemyModel.userData.animState.originalPos.copy(enemyModel.position);
      enemyModel.userData.side = 'enemy';
      enemyModel.userData.slotIndex = eSlotIdx;

      scene.add(enemyModel);
      enemyUnits.push(enemyModel);
    }
  }

  // 清理所有武将模型
  function clearUnits() {
    for (var i = 0; i < playerUnits.length; i++) {
      if (playerUnits[i] && scene) scene.remove(playerUnits[i]);
    }
    for (var j = 0; j < enemyUnits.length; j++) {
      if (enemyUnits[j] && scene) scene.remove(enemyUnits[j]);
    }
    playerUnits = [];
    enemyUnits = [];
  }

  // ---------- 动画更新 ----------

  function update(delta) {
    var speedDelta = delta * battleSpeed;

    // 更新相机（镜头动画）
    updateCamera(delta);

    if (!isPlaying) {
      // 非战斗状态下也更新待机和相机（待机更自然）
      for (var i = 0; i < playerUnits.length; i++) {
        General3D.updateIdleAnimation(playerUnits[i], speedDelta * 0.5);
      }
      for (var j = 0; j < enemyUnits.length; j++) {
        General3D.updateIdleAnimation(enemyUnits[j], speedDelta * 0.5);
      }
      return;
    }

    // 我方待机动画
    for (var k = 0; k < playerUnits.length; k++) {
      General3D.updateIdleAnimation(playerUnits[k], speedDelta);
    }

    // 敌方待机动画
    for (var l = 0; l < enemyUnits.length; l++) {
      General3D.updateIdleAnimation(enemyUnits[l], speedDelta);
    }
  }

  // ---------- 相机更新 ----------

  function updateCamera(delta) {
    if (!camera) return;

    // 过渡动画
    if (camAnim.progress < 1 && camAnim.duration > 0) {
      camAnim.progress += delta / camAnim.duration;
      if (camAnim.progress > 1) camAnim.progress = 1;

      var t = ease(camAnim.progress, camAnim.easing);

      camera.position.x = lerp(camAnim.fromPos.x, camAnim.toPos.x, t);
      camera.position.y = lerp(camAnim.fromPos.y, camAnim.toPos.y, t);
      camera.position.z = lerp(camAnim.fromPos.z, camAnim.toPos.z, t);

      var lx = lerp(camAnim.fromLook.x, camAnim.toLook.x, t);
      var ly = lerp(camAnim.fromLook.y, camAnim.toLook.y, t);
      var lz = lerp(camAnim.fromLook.z, camAnim.toLook.z, t);

      // 震动效果
      if (camAnim.shakeTime > 0 && camAnim.shakeIntensity > 0) {
        camAnim.shakeTime -= delta;
        var shake = camAnim.shakeIntensity * Math.max(0, camAnim.shakeTime / 0.3);
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake * 0.5;
        camera.position.z += (Math.random() - 0.5) * shake;
      }

      camera.lookAt(lx, ly, lz);
    } else if (camAnim.shakeTime > 0 && camAnim.shakeIntensity > 0) {
      // 仅震动（过渡已完成）
      camAnim.shakeTime -= delta;
      var shakeAmt = camAnim.shakeIntensity * Math.max(0, camAnim.shakeTime / 0.3);
      var origX = camAnim.toPos.x;
      var origY = camAnim.toPos.y;
      var origZ = camAnim.toPos.z;
      camera.position.x = origX + (Math.random() - 0.5) * shakeAmt;
      camera.position.y = origY + (Math.random() - 0.5) * shakeAmt * 0.5;
      camera.position.z = origZ + (Math.random() - 0.5) * shakeAmt;
      camera.lookAt(camAnim.toLook.x, camAnim.toLook.y, camAnim.toLook.z);
    }
  }

  // 线性插值
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // 缓动函数
  function ease(t, type) {
    switch (type) {
      case 'easeOutCubic':
        return 1 - Math.pow(1 - t, 3);
      case 'easeInCubic':
        return t * t * t;
      case 'easeInOutCubic':
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      case 'easeOutBack':
        var c1 = 1.70158;
        var c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      default:
        return t;
    }
  }

  // ---------- 镜头控制 ----------

  // 聚焦到某个单位（用于技能/普攻特写）
  function cameraFocusOn(unit, duration, zoomFactor, easing) {
    if (!camera || !unit) return;
    duration = duration || 0.4;
    zoomFactor = zoomFactor || 0.7; // 0.7 = 推近 30%
    easing = easing || 'easeOutCubic';

    var unitPos = unit.position;
    // 计算聚焦位置：在单位和原相机之间，偏向单位
    var dirX = defaultCamPos.x - unitPos.x;
    var dirY = defaultCamPos.y - unitPos.y;
    var dirZ = defaultCamPos.z - unitPos.z;

    camAnim.fromPos = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z
    };
    camAnim.toPos = {
      x: unitPos.x + dirX * zoomFactor,
      y: unitPos.y + dirY * zoomFactor + 1, // 稍微抬高
      z: unitPos.z + dirZ * zoomFactor
    };
    camAnim.fromLook = {
      x: camAnim.toLook.x,
      y: camAnim.toLook.y,
      z: camAnim.toLook.z
    };
    camAnim.toLook = {
      x: unitPos.x,
      y: unitPos.y + 1.2,
      z: unitPos.z
    };
    camAnim.progress = 0;
    camAnim.duration = duration / battleSpeed;
    camAnim.easing = easing;
  }

  // 镜头重置到默认视角
  function cameraReset(duration, easing) {
    if (!camera) return;
    duration = duration || 0.6;
    easing = easing || 'easeOutCubic';

    camAnim.fromPos = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z
    };
    camAnim.toPos = {
      x: defaultCamPos.x,
      y: defaultCamPos.y,
      z: defaultCamPos.z
    };
    camAnim.fromLook = {
      x: camAnim.toLook.x,
      y: camAnim.toLook.y,
      z: camAnim.toLook.z
    };
    camAnim.toLook = {
      x: defaultCamLook.x,
      y: defaultCamLook.y,
      z: defaultCamLook.z
    };
    camAnim.progress = 0;
    camAnim.duration = duration / battleSpeed;
    camAnim.easing = easing;
  }

  // 镜头震动
  function cameraShake(intensity, duration) {
    camAnim.shakeIntensity = intensity || 0.3;
    camAnim.shakeTime = duration || 0.3;
  }

  // 战斗开场镜头（从远处推进）
  function cameraBattleIntro(onComplete) {
    if (!camera) {
      if (onComplete) onComplete();
      return;
    }
    // 从更远的地方开始
    camAnim.fromPos = {
      x: defaultCamPos.x * 1.5,
      y: defaultCamPos.y * 1.3 + 3,
      z: defaultCamPos.z * 1.5 + 5
    };
    camAnim.toPos = {
      x: defaultCamPos.x,
      y: defaultCamPos.y,
      z: defaultCamPos.z
    };
    camAnim.fromLook = { x: 0, y: 0, z: 0 };
    camAnim.toLook = {
      x: defaultCamLook.x,
      y: defaultCamLook.y,
      z: defaultCamLook.z
    };
    camAnim.progress = 0;
    camAnim.duration = 1.0 / battleSpeed;
    camAnim.easing = 'easeOutCubic';

    if (onComplete) {
      setTimeout(onComplete, 1000 / battleSpeed);
    }
  }

  // ---------- 播放战斗 ----------

  function playBattle(battleLog, onComplete) {
    if (!battleLog || battleLog.length === 0) {
      if (onComplete) onComplete();
      return;
    }

    isPlaying = true;
    var currentIndex = 0;

    function playNext() {
      if (currentIndex >= battleLog.length) {
        isPlaying = false;
        // 战斗结束：镜头拉远
        cameraReset(0.8, 'easeOutCubic');
        if (onComplete) {
          setTimeout(onComplete, 800 / battleSpeed);
        }
        return;
      }

      var entry = battleLog[currentIndex];
      playBattleEntry(entry, function() {
        currentIndex++;
        setTimeout(playNext, 100 / battleSpeed);
      });
    }

    // 开场镜头推进，然后开始播放
    cameraBattleIntro(function() {
      playNext();
    });
  }

  // 播放单条战斗日志
  function playBattleEntry(entry, onComplete) {
    if (!entry || !entry.type) {
      if (onComplete) onComplete();
      return;
    }

    switch (entry.type) {
      case 'attack':
        playAttackAnimation(entry, onComplete);
        break;
      case 'skill':
        playSkillAnimation(entry, onComplete);
        break;
      case 'death':
        playDeathEntry(entry, onComplete);
        break;
      default:
        if (onComplete) onComplete();
    }
  }

  // 普攻动画
  function playAttackAnimation(entry, onComplete) {
    var attacker = findUnit(entry.attackerSide, entry.attackerIndex);
    var target = findUnit(entry.targetSide, entry.targetIndex);

    if (!attacker || attacker.userData.animState.isDead) {
      if (onComplete) onComplete();
      return;
    }

    var direction = entry.attackerSide === 'player' ? 1 : -1;

    // 暴击时轻微聚焦 + 震动
    if (entry.crit && target) {
      cameraFocusOn(target, 0.2, 0.85, 'easeOutCubic');
    }

    General3D.playAttackAnimation(attacker, direction, function() {
      // 受击效果
      if (target && !target.userData.animState.isDead) {
        if (entry.dodged) {
          // 闪避
          Effects3D.showDodgeText(target);
        } else if (entry.crit) {
          Effects3D.showDamageText(target, entry.damage, 'crit');
          General3D.playHitEffect(target);
          // 暴击震动
          cameraShake(0.25, 0.2);
        } else {
          Effects3D.showDamageText(target, entry.damage, 'normal');
          General3D.playHitEffect(target);
        }
      }
      // 暴击后重置镜头
      if (entry.crit) {
        setTimeout(function() {
          cameraReset(0.3, 'easeOutCubic');
        }, 150 / battleSpeed);
      }
      if (onComplete) setTimeout(onComplete, 200 / battleSpeed);
    });
  }

  // 技能动画
  function playSkillAnimation(entry, onComplete) {
    var attacker = findUnit(entry.attackerSide, entry.attackerIndex);
    if (!attacker || attacker.userData.animState.isDead) {
      if (onComplete) onComplete();
      return;
    }

    // 技能释放：镜头快速推近到释放者（特写）
    cameraFocusOn(attacker, 0.25, 0.6, 'easeOutBack');

    // 技能特效
    if (Effects3D && Effects3D.playSkillEffect) {
      Effects3D.playSkillEffect(entry.skillName, attacker, entry.targetSide === 'player' ? playerUnits : enemyUnits);
    }

    // 伤害飘字 + 震动
    var hasCrit = false;
    var totalDamage = 0;
    if (entry.targets && entry.targets.length > 0) {
      for (var i = 0; i < entry.targets.length; i++) {
        var t = entry.targets[i];
        var targetUnit = findUnit(entry.targetSide, t.index);
        if (targetUnit && !targetUnit.userData.animState.isDead && Effects3D) {
          Effects3D.showDamageText(targetUnit, t.damage, t.crit ? 'crit' : 'normal');
          General3D.playHitEffect(targetUnit);
          if (t.crit) hasCrit = true;
          totalDamage += t.damage || 0;
        }
      }
    }

    // 群体技能或高伤害技能震动更强
    var targetCount = entry.targets ? entry.targets.length : 0;
    if (targetCount >= 3) {
      cameraShake(0.4, 0.35);
    } else if (hasCrit || targetCount >= 2) {
      cameraShake(0.3, 0.25);
    } else {
      cameraShake(0.15, 0.15);
    }

    // 技能结束后重置镜头
    setTimeout(function() {
      cameraReset(0.4, 'easeOutCubic');
    }, 300 / battleSpeed);

    if (onComplete) setTimeout(onComplete, 500 / battleSpeed);
  }

  // 死亡
  function playDeathEntry(entry, onComplete) {
    var unit = findUnit(entry.side, entry.index);
    if (unit) {
      General3D.playDeathAnimation(unit);
      // 死亡时轻微震动 + 聚焦
      cameraShake(0.2, 0.25);
      cameraFocusOn(unit, 0.3, 0.8, 'easeOutCubic');
      setTimeout(function() {
        cameraReset(0.4, 'easeOutCubic');
      }, 300 / battleSpeed);
    }
    if (onComplete) setTimeout(onComplete, 300 / battleSpeed);
  }

  // 查找单位
  function findUnit(side, index) {
    var units = side === 'player' ? playerUnits : enemyUnits;
    for (var i = 0; i < units.length; i++) {
      if (units[i].userData.slotIndex === index) {
        return units[i];
      }
    }
    return null;
  }

  // ---------- 控制 ----------

  function setSpeed(speed) {
    battleSpeed = Math.max(0.5, Math.min(4, speed));
  }

  function getSpeed() {
    return battleSpeed;
  }

  function stop() {
    isPlaying = false;
  }

  function getIsPlaying() {
    return isPlaying;
  }

  function getPlayerUnits() { return playerUnits; }
  function getEnemyUnits() { return enemyUnits; }

  // 暴露到全局
  return {
    initBattlefield: initBattlefield,
    setupUnits: setupUnits,
    clearUnits: clearUnits,
    update: update,
    playBattle: playBattle,
    playBattleEntry: playBattleEntry,
    setSpeed: setSpeed,
    getSpeed: getSpeed,
    stop: stop,
    getIsPlaying: getIsPlaying,
    getPlayerUnits: getPlayerUnits,
    getEnemyUnits: getEnemyUnits,
    cameraFocusOn: cameraFocusOn,
    cameraReset: cameraReset,
    cameraShake: cameraShake,
    cameraBattleIntro: cameraBattleIntro,
    FORMATION: FORMATION
  };

})();
