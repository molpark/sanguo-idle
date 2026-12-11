/* ============================================================
   general3d.js - 武将 3D 模型生成
   低多边形风格：头 + 身 + 武器 + 底座，按稀有度配色
   ============================================================ */

var General3D = (function() {
  'use strict';

  // 稀有度颜色
  var RARITY_COLORS = {
    'N':   0x9ca3af,
    'R':   0x3b82f6,
    'SR':  0xa855f7,
    'SSR': 0xf5c518,
    'UR':  0xef4444
  };

  // 阵营颜色
  var FACTION_COLORS = {
    'wei':  0x4a90d9,  // 魏 - 蓝
    'shu':  0x22c55e,  // 蜀 - 绿
    'wu':   0xef4444,  // 吴 - 红
    'qun':  0xf59e0b   // 群 - 橙
  };

  // 武器类型
  var WEAPON_TYPES = {
    'sword':   '剑',
    'blade':   '刀',
    'spear':   '枪',
    'halberd': '戟',
    'fan':     '扇',
    'staff':   '杖',
    'bow':     '弓',
    'axe':     '斧',
    'hammer':  '锤'
  };

  // 根据武将模板推断武器类型
  function inferWeaponType(template) {
    var name = template.name;
    var weaponMap = {
      '关羽': 'blade',
      '张飞': 'spear',
      '赵云': 'spear',
      '马超': 'spear',
      '黄忠': 'bow',
      '诸葛亮': 'fan',
      '庞统': 'fan',
      '刘备': 'sword',
      '曹操': 'sword',
      '司马懿': 'fan',
      '夏侯惇': 'blade',
      '张辽': 'halberd',
      '许褚': 'hammer',
      '孙权': 'sword',
      '周瑜': 'sword',
      '陆逊': 'sword',
      '甘宁': 'blade',
      '太史慈': 'bow',
      '吕布': 'halberd',
      '左慈': 'staff',
      '华佗': 'staff',
      '貂蝉': 'fan'
    };
    return weaponMap[name] || (template.mainStat === 'intellect' ? 'fan' : 'blade');
  }

  // 创建武将模型
  function createGeneralModel(template, options) {
    if (!window.THREE) return null;

    options = options || {};
    var rarity = template.rarity || 'R';
    var faction = template.faction || 'qun';
    var weaponType = options.weaponType || inferWeaponType(template);
    var scale = options.scale || 1.0;

    var group = new THREE.Group();
    group.userData = {
      template: template,
      rarity: rarity,
      faction: faction,
      weaponType: weaponType
    };

    var bodyColor = FACTION_COLORS[faction] || 0x888888;
    var accentColor = RARITY_COLORS[rarity] || 0xffffff;

    // 底座
    var baseGeo = new THREE.CylinderGeometry(0.5, 0.6, 0.15, 16);
    var baseMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a3a,
      metalness: 0.3,
      roughness: 0.7
    });
    var base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.075;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // 底座光环（稀有度颜色）
    var ringGeo = new THREE.TorusGeometry(0.55, 0.04, 8, 32);
    var ringMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.5,
      metalness: 0.8,
      roughness: 0.2
    });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    group.add(ring);
    group.userData.ring = ring;

    // 身体（梯形棱柱）
    var bodyGeo = new THREE.CylinderGeometry(0.25, 0.35, 0.8, 8);
    var bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      metalness: 0.2,
      roughness: 0.6
    });
    var body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    group.add(body);
    group.userData.body = body;

    // 肩部装饰
    var shoulderGeo = new THREE.SphereGeometry(0.15, 8, 6);
    var shoulderMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      metalness: 0.6,
      roughness: 0.3
    });
    var leftShoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    leftShoulder.position.set(-0.3, 0.95, 0);
    leftShoulder.castShadow = true;
    group.add(leftShoulder);
    var rightShoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    rightShoulder.position.set(0.3, 0.95, 0);
    rightShoulder.castShadow = true;
    group.add(rightShoulder);

    // 头部（球体）
    var headGeo = new THREE.SphereGeometry(0.28, 12, 10);
    var headMat = new THREE.MeshStandardMaterial({
      color: 0xf5d0a0,
      metalness: 0.1,
      roughness: 0.7
    });
    var head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 1.45;
    head.castShadow = true;
    group.add(head);
    group.userData.head = head;

    // 头盔/发饰（按稀有度）
    var helmetGeo = new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    var helmetMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      metalness: 0.7,
      roughness: 0.3
    });
    var helmet = new THREE.Mesh(helmetGeo, helmetMat);
    helmet.position.y = 1.45;
    helmet.castShadow = true;
    group.add(helmet);

    // 武器
    var weapon = createWeapon(weaponType, accentColor);
    if (weapon) {
      weapon.position.set(0.5, 0.9, 0);
      weapon.rotation.z = -0.3;
      group.add(weapon);
      group.userData.weapon = weapon;
    }

    // 整体缩放
    group.scale.setScalar(scale);

    // 动画状态
    group.userData.animState = {
      idleTime: Math.random() * Math.PI * 2,
      attackProgress: 0,
      isAttacking: false,
      hitFlash: 0,
      isDead: false,
      originalPos: new THREE.Vector3()
    };

    return group;
  }

  // 创建武器
  function createWeapon(type, accentColor) {
    if (!window.THREE) return null;

    var group = new THREE.Group();
    var metalMat = new THREE.MeshStandardMaterial({
      color: 0xc0c0c0,
      metalness: 0.9,
      roughness: 0.2
    });
    var woodMat = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      metalness: 0.1,
      roughness: 0.8
    });
    var accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      metalness: 0.7,
      roughness: 0.3,
      emissive: accentColor,
      emissiveIntensity: 0.2
    });

    switch (type) {
      case 'sword': // 剑
        var bladeGeo = new THREE.BoxGeometry(0.06, 0.9, 0.02);
        var blade = new THREE.Mesh(bladeGeo, metalMat);
        blade.position.y = 0.45;
        blade.castShadow = true;
        group.add(blade);
        var guardGeo = new THREE.BoxGeometry(0.2, 0.05, 0.05);
        var guard = new THREE.Mesh(guardGeo, accentMat);
        guard.position.y = 0;
        group.add(guard);
        var hiltGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8);
        var hilt = new THREE.Mesh(hiltGeo, woodMat);
        hilt.position.y = -0.12;
        group.add(hilt);
        break;

      case 'blade': // 刀
        var bladeGeo2 = new THREE.BoxGeometry(0.08, 1.0, 0.03);
        var blade2 = new THREE.Mesh(bladeGeo2, metalMat);
        blade2.position.y = 0.5;
        blade2.castShadow = true;
        group.add(blade2);
        var tipGeo = new THREE.ConeGeometry(0.06, 0.15, 4);
        var tip = new THREE.Mesh(tipGeo, metalMat);
        tip.position.y = 1.07;
        tip.rotation.z = 0;
        group.add(tip);
        var handleGeo2 = new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8);
        var handle2 = new THREE.Mesh(handleGeo2, woodMat);
        handle2.position.y = -0.15;
        group.add(handle2);
        break;

      case 'spear': // 枪
        var shaftGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8);
        var shaft = new THREE.Mesh(shaftGeo, woodMat);
        shaft.position.y = 0.5;
        shaft.castShadow = true;
        group.add(shaft);
        var spearHeadGeo = new THREE.ConeGeometry(0.06, 0.25, 8);
        var spearHead = new THREE.Mesh(spearHeadGeo, metalMat);
        spearHead.position.y = 1.3;
        spearHead.castShadow = true;
        group.add(spearHead);
        break;

      case 'halberd': // 戟
        var shaft2Geo = new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8);
        var shaft2 = new THREE.Mesh(shaft2Geo, woodMat);
        shaft2.position.y = 0.55;
        shaft2.castShadow = true;
        group.add(shaft2);
        var tip2Geo = new THREE.ConeGeometry(0.07, 0.3, 8);
        var tip2 = new THREE.Mesh(tip2Geo, metalMat);
        tip2.position.y = 1.4;
        tip2.castShadow = true;
        group.add(tip2);
        // 月牙刃
        var crescentGeo = new THREE.TorusGeometry(0.15, 0.03, 6, 12, Math.PI);
        var crescent = new THREE.Mesh(crescentGeo, metalMat);
        crescent.position.set(0.15, 1.15, 0);
        crescent.rotation.z = Math.PI / 2;
        group.add(crescent);
        break;

      case 'fan': // 羽扇
        var fanHandleGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8);
        var fanHandle = new THREE.Mesh(fanHandleGeo, woodMat);
        fanHandle.position.y = -0.1;
        fanHandle.rotation.z = 0.3;
        group.add(fanHandle);
        // 扇面（多个羽毛）
        for (var i = 0; i < 7; i++) {
          var featherGeo = new THREE.BoxGeometry(0.03, 0.5, 0.01);
          var feather = new THREE.Mesh(featherGeo, accentMat);
          feather.position.y = 0.25;
          feather.position.x = (i - 3) * 0.08;
          feather.rotation.z = (i - 3) * 0.15;
          group.add(feather);
        }
        break;

      case 'staff': // 法杖
        var staffGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8);
        var staff = new THREE.Mesh(staffGeo, woodMat);
        staff.position.y = 0.5;
        staff.castShadow = true;
        group.add(staff);
        // 顶部宝珠
        var orbGeo = new THREE.SphereGeometry(0.12, 12, 12);
        var orbMat = new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.6,
          transparent: true,
          opacity: 0.9
        });
        var orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.y = 1.2;
        group.add(orb);
        group.userData.orb = orb;
        break;

      case 'bow': // 弓
        var bowGeo = new THREE.TorusGeometry(0.4, 0.03, 8, 16, Math.PI);
        var bow = new THREE.Mesh(bowGeo, woodMat);
        bow.position.y = 0.5;
        bow.rotation.z = Math.PI / 2;
        bow.castShadow = true;
        group.add(bow);
        // 弓弦
        var stringGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.8, 4);
        var stringMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        var string = new THREE.Mesh(stringGeo, stringMat);
        string.position.set(0.4, 0.5, 0);
        group.add(string);
        break;

      case 'axe': // 斧
        var handleGeo3 = new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8);
        var handle3 = new THREE.Mesh(handleGeo3, woodMat);
        handle3.position.y = 0.3;
        handle3.castShadow = true;
        group.add(handle3);
        var axeHeadGeo = new THREE.BoxGeometry(0.35, 0.2, 0.04);
        var axeHead = new THREE.Mesh(axeHeadGeo, metalMat);
        axeHead.position.set(0.15, 0.85, 0);
        axeHead.castShadow = true;
        group.add(axeHead);
        break;

      case 'hammer': // 锤
        var handleGeo4 = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8);
        var handle4 = new THREE.Mesh(handleGeo4, woodMat);
        handle4.position.y = 0.25;
        handle4.castShadow = true;
        group.add(handle4);
        var hammerHeadGeo = new THREE.BoxGeometry(0.25, 0.25, 0.25);
        var hammerHead = new THREE.Mesh(hammerHeadGeo, metalMat);
        hammerHead.position.y = 0.85;
        hammerHead.castShadow = true;
        group.add(hammerHead);
        break;

      default:
        return null;
    }

    return group;
  }

  // 播放待机动画（上下浮动 + 轻微旋转）
  function updateIdleAnimation(model, delta) {
    if (!model || !model.userData || !model.userData.animState) return;
    var state = model.userData.animState;
    if (state.isDead) return;

    state.idleTime += delta * 2;

    // 上下浮动
    var floatY = Math.sin(state.idleTime) * 0.05;
    model.position.y = state.originalPos.y + floatY;

    // 头部轻微转动
    if (model.userData.head) {
      model.userData.head.rotation.y = Math.sin(state.idleTime * 0.7) * 0.2;
    }

    // 光环脉冲
    if (model.userData.ring && model.userData.ring.material) {
      var pulse = 0.5 + Math.sin(state.idleTime * 1.5) * 0.2;
      model.userData.ring.material.emissiveIntensity = pulse;
    }
  }

  // 播放攻击动画
  function playAttackAnimation(model, direction, onComplete) {
    if (!model || !model.userData || !model.userData.animState) return;
    var state = model.userData.animState;
    if (state.isAttacking || state.isDead) return;

    state.isAttacking = true;
    state.attackProgress = 0;

    var startPos = model.position.clone();
    var targetX = startPos.x + direction * 1.5; // 向前冲
    var duration = 0.4; // 秒
    var elapsed = 0;

    function attackStep() {
      if (!state.isAttacking) return;

      elapsed += 1/60; // 近似
      var t = Math.min(1, elapsed / duration);

      if (t < 0.4) {
        // 前冲
        var progress = t / 0.4;
        var ease = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        model.position.x = startPos.x + (targetX - startPos.x) * ease;
        // 武器挥动
        if (model.userData.weapon) {
          model.userData.weapon.rotation.z = -0.3 - ease * 1.5;
        }
      } else if (t < 0.6) {
        // 攻击瞬间
        model.position.x = targetX;
      } else {
        // 回退
        var backProgress = (t - 0.6) / 0.4;
        var backEase = backProgress * backProgress; // easeInQuad
        model.position.x = targetX + (startPos.x - targetX) * backEase;
        if (model.userData.weapon) {
          model.userData.weapon.rotation.z = -0.3 + backEase * 1.5;
        }
      }

      if (t < 1) {
        requestAnimationFrame(attackStep);
      } else {
        model.position.copy(startPos);
        if (model.userData.weapon) {
          model.userData.weapon.rotation.z = -0.3;
        }
        state.isAttacking = false;
        if (onComplete) onComplete();
      }
    }

    attackStep();
  }

  // 受击效果
  function playHitEffect(model) {
    if (!model || !model.userData || !model.userData.animState) return;
    var state = model.userData.animState;
    if (state.isDead) return;

    state.hitFlash = 1.0;

    // 闪红
    if (model.userData.body && model.userData.body.material) {
      var origColor = model.userData.body.material.color.clone();
      model.userData.body.material.emissive = new THREE.Color(0xff0000);
      model.userData.body.material.emissiveIntensity = 0.8;
      setTimeout(function() {
        if (model.userData.body && model.userData.body.material) {
          model.userData.body.material.emissiveIntensity = 0;
        }
      }, 150);
    }

    // 后退
    var origX = model.position.x;
    model.position.x -= 0.2;
    setTimeout(function() {
      model.position.x = origX;
    }, 150);
  }

  // 死亡动画
  function playDeathAnimation(model) {
    if (!model || !model.userData || !model.userData.animState) return;
    var state = model.userData.animState;
    state.isDead = true;

    // 倒地
    model.rotation.z = Math.PI / 2;
    model.position.y = 0.3;

    // 变暗
    model.traverse(function(obj) {
      if (obj.material && obj.material.color) {
        obj.material.color.multiplyScalar(0.4);
      }
    });
  }

  // 品质颜色（用于装备）
  var QUALITY_COLORS = {
    common:    0x9ca3af,
    fine:      0x22c55e,
    rare:      0x3b82f6,
    epic:      0xa855f7,
    legendary: 0xf59e0b
  };

  // ---------- 装备可视化 ----------

  // 应用装备到模型上
  // equipment: { weapon: {templateId, quality}, helmet: {...}, armor: {...} }
  function applyEquipment(model, equipment) {
    if (!model || !model.userData) return;
    equipment = equipment || {};

    // 武器
    if (equipment.weapon && equipment.weapon.quality) {
      applyWeaponVisual(model, equipment.weapon);
    }

    // 头盔
    if (equipment.helmet && equipment.helmet.quality) {
      applyHelmetVisual(model, equipment.helmet);
    }

    // 铠甲
    if (equipment.armor && equipment.armor.quality) {
      applyArmorVisual(model, equipment.armor);
    }
  }

  // 武器可视化：替换武器颜色为品质色，添加发光效果
  function applyWeaponVisual(model, weaponEquip) {
    if (!model.userData.weapon) return;
    var qualityColor = QUALITY_COLORS[weaponEquip.quality] || 0xc0c0c0;

    model.userData.weapon.traverse(function(obj) {
      if (obj.material && obj.material.color) {
        // 金属部分用品质色
        if (obj.material.metalness > 0.5) {
          obj.material.color.setHex(qualityColor);
          obj.material.emissive = new THREE.Color(qualityColor);
          obj.material.emissiveIntensity = 0.15;
        }
      }
    });

    // 高品质武器添加粒子光晕
    if (weaponEquip.quality === 'epic' || weaponEquip.quality === 'legendary') {
      var glowIntensity = weaponEquip.quality === 'legendary' ? 0.4 : 0.25;
      model.userData.weapon.traverse(function(obj) {
        if (obj.material && obj.material.emissive) {
          obj.material.emissiveIntensity = glowIntensity;
        }
      });
    }
  }

  // 头盔可视化：替换头盔为更精致的模型
  function applyHelmetVisual(model, helmetEquip) {
    if (!model.userData.head) return;
    var qualityColor = QUALITY_COLORS[helmetEquip.quality] || 0x888888;

    // 找到原有的头盔（helmet mesh）
    var oldHelmet = null;
    for (var i = 0; i < model.children.length; i++) {
      var child = model.children[i];
      if (child.geometry && child.geometry.type === 'SphereGeometry' &&
          child.position.y > 1.3 && child.material && child.material.metalness > 0.5) {
        oldHelmet = child;
        break;
      }
    }

    if (oldHelmet) {
      model.remove(oldHelmet);
    }

    // 根据品质创建不同样式的头盔
    var helmetGroup = new THREE.Group();
    var quality = helmetEquip.quality;

    if (quality === 'legendary') {
      // 传说：带角盔 + 顶饰
      var baseGeo = new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      var baseMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.9,
        roughness: 0.2,
        emissive: qualityColor,
        emissiveIntensity: 0.15
      });
      var base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 1.45;
      helmetGroup.add(base);

      // 双角
      var hornGeo = new THREE.ConeGeometry(0.05, 0.25, 6);
      var hornMat = new THREE.MeshStandardMaterial({
        color: 0x8b0000,
        metalness: 0.3,
        roughness: 0.6
      });
      var leftHorn = new THREE.Mesh(hornGeo, hornMat);
      leftHorn.position.set(-0.18, 1.7, 0);
      leftHorn.rotation.z = 0.3;
      helmetGroup.add(leftHorn);

      var rightHorn = new THREE.Mesh(hornGeo, hornMat);
      rightHorn.position.set(0.18, 1.7, 0);
      rightHorn.rotation.z = -0.3;
      helmetGroup.add(rightHorn);

      // 顶饰（羽毛）
      var plumeGeo = new THREE.ConeGeometry(0.04, 0.3, 4);
      var plumeMat = new THREE.MeshStandardMaterial({
        color: 0xdc143c,
        metalness: 0.1,
        roughness: 0.8
      });
      var plume = new THREE.Mesh(plumeGeo, plumeMat);
      plume.position.y = 1.8;
      helmetGroup.add(plume);

    } else if (quality === 'epic') {
      // 史诗：全盔 + 顶饰
      var epicBaseGeo = new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      var epicBaseMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.8,
        roughness: 0.25,
        emissive: qualityColor,
        emissiveIntensity: 0.1
      });
      var epicBase = new THREE.Mesh(epicBaseGeo, epicBaseMat);
      epicBase.position.y = 1.45;
      helmetGroup.add(epicBase);

      // 顶饰
      var epicPlumeGeo = new THREE.BoxGeometry(0.03, 0.25, 0.08);
      var epicPlumeMat = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        metalness: 0.9,
        roughness: 0.2
      });
      var epicPlume = new THREE.Mesh(epicPlumeGeo, epicPlumeMat);
      epicPlume.position.y = 1.75;
      helmetGroup.add(epicPlume);

      // 护面
      var visorGeo = new THREE.BoxGeometry(0.35, 0.06, 0.1);
      var visorMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.8,
        roughness: 0.3
      });
      var visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 1.45, 0.22);
      helmetGroup.add(visor);

    } else if (quality === 'rare') {
      // 稀有：半盔 + 护额
      var rareBaseGeo = new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2);
      var rareBaseMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.7,
        roughness: 0.35
      });
      var rareBase = new THREE.Mesh(rareBaseGeo, rareBaseMat);
      rareBase.position.y = 1.45;
      helmetGroup.add(rareBase);

      // 护额
      var bandGeo = new THREE.TorusGeometry(0.28, 0.025, 6, 16, Math.PI);
      var bandMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.8,
        roughness: 0.3
      });
      var band = new THREE.Mesh(bandGeo, bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 1.4;
      helmetGroup.add(band);

    } else if (quality === 'fine') {
      // 精良：简单铁盔
      var fineGeo = new THREE.SphereGeometry(0.29, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2);
      var fineMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.6,
        roughness: 0.5
      });
      var fineHelm = new THREE.Mesh(fineGeo, fineMat);
      fineHelm.position.y = 1.45;
      helmetGroup.add(fineHelm);

    } else {
      // 普通：布帽/皮帽
      var clothGeo = new THREE.SphereGeometry(0.29, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2.3);
      var clothMat = new THREE.MeshStandardMaterial({
        color: 0x8b7355,
        metalness: 0.1,
        roughness: 0.9
      });
      var clothHelm = new THREE.Mesh(clothGeo, clothMat);
      clothHelm.position.y = 1.45;
      helmetGroup.add(clothHelm);
    }

    model.add(helmetGroup);
    model.userData.helmetGroup = helmetGroup;
  }

  // 铠甲可视化：改变身体材质 + 添加肩甲/胸甲装饰
  function applyArmorVisual(model, armorEquip) {
    if (!model.userData.body) return;
    var qualityColor = QUALITY_COLORS[armorEquip.quality] || 0x888888;
    var quality = armorEquip.quality;

    // 改变身体材质
    var body = model.userData.body;
    if (quality === 'legendary' || quality === 'epic') {
      body.material.color.setHex(qualityColor);
      body.material.metalness = 0.85;
      body.material.roughness = 0.25;
      body.material.emissive = new THREE.Color(qualityColor);
      body.material.emissiveIntensity = 0.08;
    } else if (quality === 'rare') {
      body.material.color.setHex(0x4a5568);
      body.material.metalness = 0.7;
      body.material.roughness = 0.4;
    } else if (quality === 'fine') {
      body.material.color.setHex(0x6b7280);
      body.material.metalness = 0.5;
      body.material.roughness = 0.55;
    } else {
      body.material.color.setHex(0x8b7355);
      body.material.metalness = 0.2;
      body.material.roughness = 0.8;
    }

    // 高品质添加胸甲装饰
    if (quality === 'epic' || quality === 'legendary') {
      var chestPlateGeo = new THREE.BoxGeometry(0.4, 0.35, 0.12);
      var chestPlateMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.9,
        roughness: 0.2,
        emissive: qualityColor,
        emissiveIntensity: 0.1
      });
      var chestPlate = new THREE.Mesh(chestPlateGeo, chestPlateMat);
      chestPlate.position.set(0, 0.7, 0.28);
      model.add(chestPlate);
      model.userData.chestPlate = chestPlate;

      // 腰带
      var beltGeo = new THREE.TorusGeometry(0.32, 0.03, 6, 16);
      var beltMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.8,
        roughness: 0.3
      });
      var belt = new THREE.Mesh(beltGeo, beltMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = 0.35;
      model.add(belt);
      model.userData.belt = belt;
    }

    // 传说品质添加护臂
    if (quality === 'legendary') {
      var bracerGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.2, 8);
      var bracerMat = new THREE.MeshStandardMaterial({
        color: qualityColor,
        metalness: 0.9,
        roughness: 0.2
      });
      var leftBracer = new THREE.Mesh(bracerGeo, bracerMat);
      leftBracer.position.set(-0.32, 0.8, 0);
      model.add(leftBracer);

      var rightBracer = new THREE.Mesh(bracerGeo, bracerMat);
      rightBracer.position.set(0.32, 0.8, 0);
      model.add(rightBracer);
    }
  }

  // ---------- 觉醒特效 ----------

  // 应用觉醒外观：金色光环 + 能量粒子 + 升级底座
  function applyAwakenedVisual(model) {
    if (!model || !model.userData) return;
    if (model.userData.awakened) return; // 已经应用过

    model.userData.awakened = true;

    var goldColor = 0xffd700;

    // 1. 升级底座光环（更亮的金色）
    if (model.userData.ring && model.userData.ring.material) {
      model.userData.ring.material.color.setHex(goldColor);
      model.userData.ring.material.emissive.setHex(goldColor);
      model.userData.ring.material.emissiveIntensity = 0.8;
    }

    // 2. 外层大光环（旋转的能量环）
    var outerRingGeo = new THREE.TorusGeometry(0.8, 0.025, 8, 48);
    var outerRingMat = new THREE.MeshStandardMaterial({
      color: goldColor,
      emissive: goldColor,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.7
    });
    var outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.1;
    model.add(outerRing);
    model.userData.outerRing = outerRing;

    // 3. 上升能量粒子（多个发光小球）
    var particleGroup = new THREE.Group();
    var particleCount = 12;
    for (var i = 0; i < particleCount; i++) {
      var pGeo = new THREE.SphereGeometry(0.03 + Math.random() * 0.02, 6, 6);
      var pMat = new THREE.MeshBasicMaterial({
        color: goldColor,
        transparent: true,
        opacity: 0.8
      });
      var particle = new THREE.Mesh(pGeo, pMat);
      var angle = (i / particleCount) * Math.PI * 2;
      var radius = 0.5 + Math.random() * 0.3;
      particle.position.set(
        Math.cos(angle) * radius,
        Math.random() * 1.5,
        Math.sin(angle) * radius
      );
      particle.userData = {
        baseAngle: angle,
        baseRadius: radius,
        baseY: Math.random() * 1.5,
        speed: 0.5 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2
      };
      particleGroup.add(particle);
    }
    model.add(particleGroup);
    model.userData.awakenParticles = particleGroup;

    // 4. 头顶王冠/觉醒标记
    var crownGeo = new THREE.ConeGeometry(0.1, 0.15, 4);
    var crownMat = new THREE.MeshStandardMaterial({
      color: goldColor,
      emissive: goldColor,
      emissiveIntensity: 0.5,
      metalness: 0.9,
      roughness: 0.1
    });
    var crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = 1.85;
    model.add(crown);
    model.userData.crown = crown;
  }

  // 更新觉醒特效动画（在 updateIdleAnimation 中调用）
  function updateAwakenAnimation(model, delta) {
    if (!model || !model.userData || !model.userData.awakened) return;

    var time = Date.now() * 0.001;

    // 外层光环旋转
    if (model.userData.outerRing) {
      model.userData.outerRing.rotation.z += delta * 0.5;
      var pulse = 0.5 + Math.sin(time * 2) * 0.2;
      model.userData.outerRing.material.opacity = 0.5 + pulse * 0.3;
    }

    // 能量粒子浮动
    if (model.userData.awakenParticles) {
      var particles = model.userData.awakenParticles.children;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var ud = p.userData;
        var t = time * ud.speed + ud.phase;
        p.position.y = ud.baseY + Math.sin(t) * 0.3;
        p.position.x = Math.cos(ud.baseAngle + time * 0.3) * ud.baseRadius;
        p.position.z = Math.sin(ud.baseAngle + time * 0.3) * ud.baseRadius;
        p.material.opacity = 0.5 + Math.sin(t * 1.5) * 0.3;
      }
    }

    // 王冠浮动
    if (model.userData.crown) {
      model.userData.crown.position.y = 1.85 + Math.sin(time * 2) * 0.05;
      model.userData.crown.rotation.y += delta * 0.8;
    }
  }

  // 暴露到全局
  return {
    createGeneralModel: createGeneralModel,
    createWeapon: createWeapon,
    updateIdleAnimation: updateIdleAnimation,
    playAttackAnimation: playAttackAnimation,
    playHitEffect: playHitEffect,
    playDeathAnimation: playDeathAnimation,
    applyEquipment: applyEquipment,
    applyAwakenedVisual: applyAwakenedVisual,
    updateAwakenAnimation: updateAwakenAnimation,
    inferWeaponType: inferWeaponType,
    RARITY_COLORS: RARITY_COLORS,
    FACTION_COLORS: FACTION_COLORS,
    WEAPON_TYPES: WEAPON_TYPES,
    QUALITY_COLORS: QUALITY_COLORS
  };

})();
