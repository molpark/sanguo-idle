/* ============================================================
   city3d.js - 主城 3D 背景
   古风宫殿 + 远山 + 天空，低帧率渲染
   ============================================================ */

var City3D = (function() {
  'use strict';

  var scene = null;
  var cityGroup = null;
  var clouds = [];
  var sunMesh = null;
  var timeOfDay = 0; // 0-1, 0=黎明, 0.5=正午, 1=黄昏

  // ---------- 初始化主城 ----------

  function initCity(scene3d) {
    if (!window.THREE) return;
    scene = scene3d;

    cityGroup = new THREE.Group();
    scene.add(cityGroup);

    // 天空渐变背景（通过雾效模拟）
    scene.fog = new THREE.Fog(0x1a1a2e, 30, 80);

    // 远山
    createMountains();

    // 地面
    createGround();

    // 宫殿主体
    createPalace();

    // 云朵
    createClouds();

    // 太阳
    createSun();

    // 装饰：飞鸟
    createBirds();
  }

  // ---------- 远山 ----------

  function createMountains() {
    var mountainColors = [0x2a2a3e, 0x1f1f30, 0x252538];
    var mountainPositions = [
      { x: -20, z: -25, scale: 1.2, color: 0 },
      { x: -10, z: -28, scale: 1.5, color: 1 },
      { x: 0, z: -30, scale: 1.8, color: 2 },
      { x: 12, z: -27, scale: 1.3, color: 0 },
      { x: 22, z: -24, scale: 1.0, color: 1 },
      { x: -25, z: -20, scale: 0.8, color: 2 },
      { x: 25, z: -22, scale: 0.9, color: 0 }
    ];

    mountainPositions.forEach(function(m) {
      var geo = new THREE.ConeGeometry(4 * m.scale, 8 * m.scale, 6);
      var mat = new THREE.MeshStandardMaterial({
        color: mountainColors[m.color],
        flatShading: true,
        roughness: 1
      });
      var mountain = new THREE.Mesh(geo, mat);
      mountain.position.set(m.x, 2 * m.scale, m.z);
      cityGroup.add(mountain);

      // 雪顶
      var snowGeo = new THREE.ConeGeometry(1.5 * m.scale, 2 * m.scale, 6);
      var snowMat = new THREE.MeshStandardMaterial({
        color: 0xccccdd,
        flatShading: true,
        roughness: 0.8
      });
      var snow = new THREE.Mesh(snowGeo, snowMat);
      snow.position.set(m.x, 7 * m.scale, m.z);
      cityGroup.add(snow);
    });
  }

  // ---------- 地面 ----------

  function createGround() {
    // 主地面
    var groundGeo = new THREE.PlaneGeometry(60, 40, 20, 15);
    var groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a2a1a,
      roughness: 0.9,
      flatShading: true
    });
    var ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    cityGroup.add(ground);

    // 台阶（通往宫殿）
    for (var i = 0; i < 5; i++) {
      var stepGeo = new THREE.BoxGeometry(12 - i * 0.5, 0.3, 2);
      var stepMat = new THREE.MeshStandardMaterial({
        color: 0x4a3a2a,
        roughness: 0.8
      });
      var step = new THREE.Mesh(stepGeo, stepMat);
      step.position.set(0, 0.15 + i * 0.3, -2 - i * 1.5);
      step.castShadow = true;
      step.receiveShadow = true;
      cityGroup.add(step);
    }
  }

  // ---------- 宫殿 ----------

  function createPalace() {
    var palace = new THREE.Group();

    // 台基
    var baseGeo = new THREE.BoxGeometry(10, 1.5, 6);
    var baseMat = new THREE.MeshStandardMaterial({
      color: 0x5a4030,
      roughness: 0.7
    });
    var base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.75;
    base.castShadow = true;
    base.receiveShadow = true;
    palace.add(base);

    // 主殿
    var hallGeo = new THREE.BoxGeometry(7, 3, 4);
    var hallMat = new THREE.MeshStandardMaterial({
      color: 0x8b2020,
      roughness: 0.6
    });
    var hall = new THREE.Mesh(hallGeo, hallMat);
    hall.position.y = 3;
    hall.castShadow = true;
    palace.add(hall);

    // 屋顶（双层歇山顶）
    var roofGeo = new THREE.ConeGeometry(5.5, 2, 4);
    var roofMat = new THREE.MeshStandardMaterial({
      color: 0xd4a01a,
      roughness: 0.5,
      metalness: 0.3
    });
    var roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 5.5;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    palace.add(roof);

    // 第二层屋顶（更小）
    var roof2Geo = new THREE.ConeGeometry(4, 1.5, 4);
    var roof2 = new THREE.Mesh(roof2Geo, roofMat);
    roof2.position.y = 4.8;
    roof2.rotation.y = Math.PI / 4;
    roof2.castShadow = true;
    palace.add(roof2);

    // 屋顶装饰（宝顶）
    var finialGeo = new THREE.SphereGeometry(0.3, 8, 6);
    var finialMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xffd700,
      emissiveIntensity: 0.3,
      metalness: 0.8,
      roughness: 0.3
    });
    var finial = new THREE.Mesh(finialGeo, finialMat);
    finial.position.y = 7;
    palace.add(finial);

    // 柱子（左右各两根）
    var pillarGeo = new THREE.CylinderGeometry(0.25, 0.3, 3, 8);
    var pillarMat = new THREE.MeshStandardMaterial({
      color: 0x6b1a1a,
      roughness: 0.7
    });
    var pillarPositions = [
      { x: -2.5, z: 1.5 },
      { x: 2.5, z: 1.5 },
      { x: -2.5, z: -1.5 },
      { x: 2.5, z: -1.5 }
    ];
    pillarPositions.forEach(function(p) {
      var pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(p.x, 3, p.z);
      pillar.castShadow = true;
      palace.add(pillar);
    });

    // 大门
    var doorGeo = new THREE.BoxGeometry(1.5, 2, 0.2);
    var doorMat = new THREE.MeshStandardMaterial({
      color: 0x3a1a0a,
      roughness: 0.8
    });
    var door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 2.2, 2.05);
    palace.add(door);

    // 门钉（金色）
    var studGeo = new THREE.SphereGeometry(0.08, 6, 6);
    var studMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.8,
      roughness: 0.3
    });
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 2; c++) {
        var stud = new THREE.Mesh(studGeo, studMat);
        stud.position.set(-0.4 + c * 0.8, 1.5 + r * 0.5, 2.15);
        palace.add(stud);
      }
    }

    // 匾额
    var plaqueGeo = new THREE.BoxGeometry(2.5, 0.8, 0.15);
    var plaqueMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      roughness: 0.5
    });
    var plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaque.position.set(0, 3.8, 2.05);
    palace.add(plaque);

    // 宫殿位置
    palace.position.set(0, 1.5, -8);
    cityGroup.add(palace);

    // 左右配殿
    createSidePalace(-7, -7, 0.8);
    createSidePalace(7, -7, 0.8);

    // 战旗
    createPalaceFlags(-5, 3, -6);
    createPalaceFlags(5, 3, -6);
  }

  // 配殿
  function createSidePalace(x, z, scale) {
    var palace = new THREE.Group();

    var baseGeo = new THREE.BoxGeometry(4 * scale, 1 * scale, 2.5 * scale);
    var baseMat = new THREE.MeshStandardMaterial({
      color: 0x4a3525,
      roughness: 0.7
    });
    var base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.5 * scale;
    base.castShadow = true;
    palace.add(base);

    var hallGeo = new THREE.BoxGeometry(3 * scale, 2 * scale, 1.8 * scale);
    var hallMat = new THREE.MeshStandardMaterial({
      color: 0x7a1a1a,
      roughness: 0.6
    });
    var hall = new THREE.Mesh(hallGeo, hallMat);
    hall.position.y = 2 * scale;
    hall.castShadow = true;
    palace.add(hall);

    var roofGeo = new THREE.ConeGeometry(2.5 * scale, 1.2 * scale, 4);
    var roofMat = new THREE.MeshStandardMaterial({
      color: 0xc4901a,
      roughness: 0.5,
      metalness: 0.2
    });
    var roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 3.6 * scale;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    palace.add(roof);

    palace.position.set(x, 1.5, z);
    cityGroup.add(palace);
  }

  // 宫殿旗帜
  function createPalaceFlags(x, y, z) {
    var poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 4, 6);
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x4a2a1a });
    var pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, y, z);
    cityGroup.add(pole);

    var flagGeo = new THREE.PlaneGeometry(1.2, 0.8);
    var flagMat = new THREE.MeshStandardMaterial({
      color: 0xd4a01a,
      side: THREE.DoubleSide,
      emissive: 0xd4a01a,
      emissiveIntensity: 0.1
    });
    var flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(x + 0.6, y + 1.5, z);
    flag.userData.baseX = x + 0.6;
    flag.userData.waveOffset = Math.random() * Math.PI * 2;
    cityGroup.add(flag);
    clouds.push({ type: 'flag', mesh: flag });
  }

  // ---------- 云朵 ----------

  function createClouds() {
    var cloudCount = 8;
    for (var i = 0; i < cloudCount; i++) {
      var cloudGroup = new THREE.Group();
      var puffCount = 3 + Math.floor(Math.random() * 3);

      for (var j = 0; j < puffCount; j++) {
        var size = 0.8 + Math.random() * 1.2;
        var puffGeo = new THREE.SphereGeometry(size, 8, 6);
        var puffMat = new THREE.MeshStandardMaterial({
          color: 0xeeeeff,
          transparent: true,
          opacity: 0.6,
          roughness: 1
        });
        var puff = new THREE.Mesh(puffGeo, puffMat);
        puff.position.set(
          (j - puffCount / 2) * 1.2,
          Math.random() * 0.5,
          Math.random() * 0.5
        );
        cloudGroup.add(puff);
      }

      cloudGroup.position.set(
        (Math.random() - 0.5) * 50,
        8 + Math.random() * 6,
        -20 - Math.random() * 15
      );

      cityGroup.add(cloudGroup);
      clouds.push({
        type: 'cloud',
        mesh: cloudGroup,
        speed: 0.1 + Math.random() * 0.2
      });
    }
  }

  // ---------- 太阳 ----------

  function createSun() {
    var sunGeo = new THREE.SphereGeometry(1.5, 16, 12);
    var sunMat = new THREE.MeshBasicMaterial({
      color: 0xffdd88
    });
    sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(15, 12, -35);
    cityGroup.add(sunMesh);

    // 太阳光晕
    var glowGeo = new THREE.SphereGeometry(2.5, 16, 12);
    var glowMat = new THREE.MeshBasicMaterial({
      color: 0xffdd88,
      transparent: true,
      opacity: 0.3
    });
    var glow = new THREE.Mesh(glowGeo, glowMat);
    sunMesh.add(glow);
  }

  // ---------- 飞鸟 ----------

  function createBirds() {
    var birdCount = 5;
    for (var i = 0; i < birdCount; i++) {
      var birdGroup = new THREE.Group();

      // 翅膀
      var wingGeo = new THREE.PlaneGeometry(0.4, 0.1);
      var wingMat = new THREE.MeshBasicMaterial({
        color: 0x222222,
        side: THREE.DoubleSide
      });
      var leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.x = -0.2;
      leftWing.userData.isWing = true;
      leftWing.userData.side = 'left';
      birdGroup.add(leftWing);

      var rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.x = 0.2;
      rightWing.userData.isWing = true;
      rightWing.userData.side = 'right';
      birdGroup.add(rightWing);

      birdGroup.position.set(
        (Math.random() - 0.5) * 30,
        6 + Math.random() * 4,
        -10 - Math.random() * 10
      );

      cityGroup.add(birdGroup);
      clouds.push({
        type: 'bird',
        mesh: birdGroup,
        speed: 0.5 + Math.random() * 0.5,
        wingPhase: Math.random() * Math.PI * 2,
        baseY: birdGroup.position.y
      });
    }
  }

  // ---------- 更新动画（低帧率） ----------

  function update(delta) {
    if (!cityGroup) return;

    // 云朵飘动
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      if (c.type === 'cloud') {
        c.mesh.position.x += c.speed * delta;
        if (c.mesh.position.x > 30) {
          c.mesh.position.x = -30;
        }
      } else if (c.type === 'flag') {
        // 旗帜飘动
        c.mesh.userData.waveOffset += delta * 3;
        var wave = Math.sin(c.mesh.userData.waveOffset) * 0.15;
        c.mesh.rotation.y = wave;
      } else if (c.type === 'bird') {
        // 飞鸟飞行
        c.mesh.position.x += c.speed * delta;
        c.wingPhase += delta * 8;
        var wingAngle = Math.sin(c.wingPhase) * 0.5;

        c.mesh.children.forEach(function(child) {
          if (child.userData.isWing) {
            if (child.userData.side === 'left') {
              child.rotation.z = wingAngle;
            } else {
              child.rotation.z = -wingAngle;
            }
          }
        });

        // 上下浮动
        c.mesh.position.y = c.baseY + Math.sin(c.mesh.position.x * 0.2) * 0.5;

        if (c.mesh.position.x > 20) {
          c.mesh.position.x = -20;
          c.baseY = 6 + Math.random() * 4;
        }
      }
    }

    // 太阳缓慢移动
    if (sunMesh) {
      timeOfDay += delta * 0.005;
      if (timeOfDay > 1) timeOfDay = 0;
      var angle = timeOfDay * Math.PI;
      sunMesh.position.x = Math.cos(angle) * 20;
      sunMesh.position.y = 8 + Math.sin(angle) * 8;
    }
  }

  // ---------- 销毁 ----------

  function dispose() {
    if (cityGroup && scene) {
      scene.remove(cityGroup);
      cityGroup.traverse(function(obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(function(m) { m.dispose(); });
          } else {
            obj.material.dispose();
          }
        }
      });
      cityGroup = null;
    }
    clouds = [];
    sunMesh = null;
    scene = null;
  }

  // ---------- 暴露到全局 ----------

  return {
    initCity: initCity,
    update: update,
    dispose: dispose
  };

})();
