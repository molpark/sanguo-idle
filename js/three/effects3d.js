/* ============================================================
   effects3d.js - 3D 特效系统
   伤害飘字、技能特效、闪避、治疗等视觉效果
   ============================================================ */

var Effects3D = (function() {
  'use strict';

  var scene = null;
  var activeEffects = [];

  // 初始化
  function init(scene3d) {
    scene = scene3d;
  }

  // ---------- 伤害飘字 ----------

  function showDamageText(targetUnit, damage, type) {
    if (!scene || !window.THREE || !targetUnit) return;

    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var text = '-' + Math.floor(damage);
    var color, strokeColor, fontSize;

    switch (type) {
      case 'crit':
        color = '#ff6b35';
        strokeColor = '#8b0000';
        fontSize = 56;
        text = '暴击! ' + text;
        break;
      case 'heal':
        color = '#22c55e';
        strokeColor = '#14532d';
        fontSize = 44;
        text = '+' + Math.floor(damage);
        break;
      case 'dodge':
        color = '#60a5fa';
        strokeColor = '#1e3a8a';
        fontSize = 40;
        text = '闪避!';
        break;
      default:
        color = '#ffffff';
        strokeColor = '#000000';
        fontSize = 44;
    }

    ctx.font = 'bold ' + fontSize + 'px Arial';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 6;
    ctx.strokeText(text, 128, 64);
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 64);

    var texture = new THREE.CanvasTexture(canvas);
    var spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    });
    var sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(2, 1, 1);

    // 位置：目标头顶上方
    var pos = targetUnit.position.clone();
    pos.y += 2.2;
    pos.x += (Math.random() - 0.5) * 0.5;
    pos.z += (Math.random() - 0.5) * 0.5;
    sprite.position.copy(pos);

    scene.add(sprite);

    var effect = {
      type: 'damageText',
      sprite: sprite,
      startY: pos.y,
      endY: pos.y + 1.5,
      startTime: Date.now(),
      duration: 1000,
      update: function() {
        var elapsed = Date.now() - this.startTime;
        var t = Math.min(1, elapsed / this.duration);

        // 上升
        this.sprite.position.y = this.startY + (this.endY - this.startY) * t;

        // 淡出
        if (t > 0.6) {
          this.sprite.material.opacity = 1 - (t - 0.6) / 0.4;
        }

        // 放大（暴击效果）
        if (type === 'crit' && t < 0.3) {
          var scale = 1 + t * 1.5;
          this.sprite.scale.set(2 * scale, 1 * scale, 1);
        }

        return t < 1;
      },
      dispose: function() {
        scene.remove(this.sprite);
        this.sprite.material.map.dispose();
        this.sprite.material.dispose();
      }
    };

    activeEffects.push(effect);
  }

  // 闪避文字
  function showDodgeText(targetUnit) {
    showDamageText(targetUnit, 0, 'dodge');
  }

  // 治疗文字
  function showHealText(targetUnit, amount) {
    showDamageText(targetUnit, amount, 'heal');
  }

  // ---------- 技能特效 ----------

  function playSkillEffect(skillName, caster, targets) {
    if (!scene || !window.THREE) return;

    switch (skillName) {
      case '火攻':
      case '火烧连营':
      case '赤壁烈焰':
        playFireEffect(targets);
        break;
      case '空城':
      case '遁甲天书':
        playShieldEffect(targets);
        break;
      case '无双':
      case '武圣':
        playSlashEffect(caster, targets);
        break;
      case '天雷':
        playLightningEffect(targets);
        break;
      case '咆哮':
      case '狂暴':
        playBerserkEffect(caster);
        break;
      case '龙胆':
      case '忍者':
        playNinjaEffect(caster);
        break;
      case '神医':
      case '归心':
        playHealEffect(targets);
        break;
      case '威震':
      case '奸雄':
        playJianxiongEffect(caster, targets);
        break;
      case '战壁':
      case '铁壁':
        playIronWallEffect(targets);
        break;
      case '连营':
        playLianyingEffect(caster, targets);
        break;
      case '江东虎臣':
        playJiangdongEffect(targets);
        break;
      case '神速':
        playShensuEffect(caster);
        break;
      case '谋断':
        playStrategyEffect(caster);
        break;
      case '影袭':
        playShadowStrikeEffect(caster, targets);
        break;
      default:
        playGenericSkillEffect(caster);
    }
  }

  // 火焰特效
  function playFireEffect(targets) {
    if (!targets || targets.length === 0) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      // 火焰粒子
      var fireCount = 15;
      for (var j = 0; j < fireCount; j++) {
        createFireParticle(target.position.clone());
      }
    }
  }

  function createFireParticle(pos) {
    var geo = new THREE.SphereGeometry(0.1 + Math.random() * 0.1, 6, 6);
    var mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(0.05 + Math.random() * 0.1, 1, 0.5 + Math.random() * 0.3),
      transparent: true,
      opacity: 0.9
    });
    var particle = new THREE.Mesh(geo, mat);
    particle.position.set(
      pos.x + (Math.random() - 0.5) * 0.8,
      pos.y + 0.5 + Math.random() * 0.5,
      pos.z + (Math.random() - 0.5) * 0.8
    );
    scene.add(particle);

    var effect = {
      type: 'fireParticle',
      mesh: particle,
      startTime: Date.now(),
      duration: 600 + Math.random() * 400,
      startY: particle.position.y,
      update: function() {
        var elapsed = Date.now() - this.startTime;
        var t = Math.min(1, elapsed / this.duration);

        this.mesh.position.y = this.startY + t * 1.5;
        this.mesh.material.opacity = 0.9 * (1 - t);
        this.mesh.scale.setScalar(1 - t * 0.5);

        return t < 1;
      },
      dispose: function() {
        scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
      }
    };

    activeEffects.push(effect);
  }

  // 护盾特效
  function playShieldEffect(targets) {
    if (!targets || targets.length === 0) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      var shieldGeo = new THREE.TorusGeometry(0.6, 0.05, 8, 24);
      var shieldMat = new THREE.MeshBasicMaterial({
        color: 0x66ccff,
        transparent: true,
        opacity: 0.8
      });
      var shield = new THREE.Mesh(shieldGeo, shieldMat);
      shield.position.copy(target.position);
      shield.position.y += 1;
      shield.rotation.x = Math.PI / 2;
      scene.add(shield);

      var effect = {
        type: 'shield',
        mesh: shield,
        startTime: Date.now(),
        duration: 800,
        update: function() {
          var elapsed = Date.now() - this.startTime;
          var t = Math.min(1, elapsed / this.duration);

          this.mesh.scale.setScalar(1 + t * 0.5);
          this.mesh.material.opacity = 0.8 * (1 - t);

          return t < 1;
        },
        dispose: function() {
          scene.remove(this.mesh);
          this.mesh.geometry.dispose();
          this.mesh.material.dispose();
        }
      };

      activeEffects.push(effect);
    }
  }

  // 斩击特效
  function playSlashEffect(caster, targets) {
    if (!caster || !targets || targets.length === 0) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      var slashGeo = new THREE.PlaneGeometry(1.5, 0.3);
      var slashMat = new THREE.MeshBasicMaterial({
        color: 0xffdd44,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      var slash = new THREE.Mesh(slashGeo, slashMat);
      slash.position.copy(target.position);
      slash.position.y += 1;
      slash.rotation.y = Math.PI / 2;
      slash.rotation.z = Math.PI / 4;
      scene.add(slash);

      var effect = {
        type: 'slash',
        mesh: slash,
        startTime: Date.now(),
        duration: 400,
        update: function() {
          var elapsed = Date.now() - this.startTime;
          var t = Math.min(1, elapsed / this.duration);

          this.mesh.scale.setScalar(1 + t);
          this.mesh.material.opacity = 0.9 * (1 - t);

          return t < 1;
        },
        dispose: function() {
          scene.remove(this.mesh);
          this.mesh.geometry.dispose();
          this.mesh.material.dispose();
        }
      };

      activeEffects.push(effect);
    }
  }

  // 雷电特效
  function playLightningEffect(targets) {
    if (!targets || targets.length === 0) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      // 闪电柱
      var points = [];
      var startY = 8;
      var endY = 0;
      var segments = 10;
      for (var j = 0; j <= segments; j++) {
        var y = startY - (startY - endY) * (j / segments);
        var x = target.position.x + (Math.random() - 0.5) * 0.5;
        var z = target.position.z + (Math.random() - 0.5) * 0.5;
        points.push(new THREE.Vector3(x, y, z));
      }

      var lightningGeo = new THREE.BufferGeometry().setFromPoints(points);
      var lightningMat = new THREE.LineBasicMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 1
      });
      var lightning = new THREE.Line(lightningGeo, lightningMat);
      scene.add(lightning);

      var effect = {
        type: 'lightning',
        mesh: lightning,
        startTime: Date.now(),
        duration: 300,
        update: function() {
          var elapsed = Date.now() - this.startTime;
          var t = Math.min(1, elapsed / this.duration);

          this.mesh.material.opacity = 1 - t;

          return t < 1;
        },
        dispose: function() {
          scene.remove(this.mesh);
          this.mesh.geometry.dispose();
          this.mesh.material.dispose();
        }
      };

      activeEffects.push(effect);
    }
  }

  // 咆哮特效
  function playRoarEffect(caster) {
    if (!caster) return;

    var roarGeo = new THREE.RingGeometry(0.5, 0.7, 32);
    var roarMat = new THREE.MeshBasicMaterial({
      color: 0xff6644,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    var roar = new THREE.Mesh(roarGeo, roarMat);
    roar.position.copy(caster.position);
    roar.position.y += 1;
    roar.rotation.x = -Math.PI / 2;
    scene.add(roar);

    var effect = {
      type: 'roar',
      mesh: roar,
      startTime: Date.now(),
      duration: 600,
      update: function() {
        var elapsed = Date.now() - this.startTime;
        var t = Math.min(1, elapsed / this.duration);

        this.mesh.scale.setScalar(1 + t * 3);
        this.mesh.material.opacity = 0.8 * (1 - t);

        return t < 1;
      },
      dispose: function() {
        scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
      }
    };

    activeEffects.push(effect);
  }

  // 闪避光环
  function playDodgeAuraEffect(caster) {
    if (!caster) return;

    var auraGeo = new THREE.TorusGeometry(0.7, 0.05, 8, 24);
    var auraMat = new THREE.MeshBasicMaterial({
      color: 0x88aaff,
      transparent: true,
      opacity: 0.7
    });
    var aura = new THREE.Mesh(auraGeo, auraMat);
    aura.position.copy(caster.position);
    aura.position.y += 0.5;
    aura.rotation.x = Math.PI / 2;
    scene.add(aura);

    var effect = {
      type: 'dodgeAura',
      mesh: aura,
      startTime: Date.now(),
      duration: 800,
      update: function() {
        var elapsed = Date.now() - this.startTime;
        var t = Math.min(1, elapsed / this.duration);

        this.mesh.position.y += 0.02;
        this.mesh.material.opacity = 0.7 * (1 - t);

        return t < 1;
      },
      dispose: function() {
        scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
      }
    };

    activeEffects.push(effect);
  }

  // 治疗特效
  function playHealEffect(targets) {
    if (!targets || targets.length === 0) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      // 绿色粒子上升
      for (var j = 0; j < 10; j++) {
        var pGeo = new THREE.SphereGeometry(0.08, 6, 6);
        var pMat = new THREE.MeshBasicMaterial({
          color: 0x44ff66,
          transparent: true,
          opacity: 0.8
        });
        var particle = new THREE.Mesh(pGeo, pMat);
        particle.position.set(
          target.position.x + (Math.random() - 0.5) * 0.6,
          target.position.y + 0.3,
          target.position.z + (Math.random() - 0.5) * 0.6
        );
        scene.add(particle);

        var startY = particle.position.y;
        var effect = {
          type: 'healParticle',
          mesh: particle,
          startTime: Date.now(),
          duration: 800 + Math.random() * 400,
          startY: startY,
          update: function() {
            var elapsed = Date.now() - this.startTime;
            var t = Math.min(1, elapsed / this.duration);

            this.mesh.position.y = this.startY + t * 1.2;
            this.mesh.material.opacity = 0.8 * (1 - t);

            return t < 1;
          },
          dispose: function() {
            scene.remove(this.mesh);
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
          }
        };

        activeEffects.push(effect);
      }
    }
  }

  // BUFF 特效
  function playBuffEffect(targets, color) {
    if (!targets || targets.length === 0) return;
    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;
      playShieldEffect([target]);
    }
  }

  // DEBUFF 特效
  function playDebuffEffect(targets, color) {
    if (!targets || targets.length === 0) return;
    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;
      // 简单用红色粒子表示
      for (var j = 0; j < 8; j++) {
        var pGeo = new THREE.SphereGeometry(0.06, 6, 6);
        var pMat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.7 });
        var particle = new THREE.Mesh(pGeo, pMat);
        particle.position.set(
          target.position.x + (Math.random() - 0.5) * 0.6,
          target.position.y + 1 + Math.random() * 0.5,
          target.position.z + (Math.random() - 0.5) * 0.6
        );
        scene.add(particle);

        var startY = particle.position.y;
        var effect = {
          type: 'debuffParticle',
          mesh: particle,
          startTime: Date.now(),
          duration: 600,
          startY: startY,
          update: function() {
            var elapsed = Date.now() - this.startTime;
            var t = Math.min(1, elapsed / this.duration);
            this.mesh.position.y = this.startY - t * 0.5;
            this.mesh.material.opacity = 0.7 * (1 - t);
            return t < 1;
          },
          dispose: function() {
            scene.remove(this.mesh);
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
          }
        };
        activeEffects.push(effect);
      }
    }
  }

  // 连营特效（陆逊 - 多道火焰波扩散）
  function playLianyingEffect(caster, targets) {
    if (!caster) return;
    var scene = getScene();
    if (!scene) return;

    var casterPos = new THREE.Vector3();
    caster.getWorldPosition(casterPos);

    // 3 圈扩散的火焰环
    for (var ring = 0; ring < 3; ring++) {
      (function(r) {
        setTimeout(function() {
          var ringGeo = new THREE.TorusGeometry(0.3, 0.05, 8, 24);
          var ringMat = new THREE.MeshBasicMaterial({
            color: 0xff6600,
            transparent: true,
            opacity: 0.8
          });
          var ringMesh = new THREE.Mesh(ringGeo, ringMat);
          ringMesh.rotation.x = -Math.PI / 2;
          ringMesh.position.copy(casterPos);
          ringMesh.position.y = 0.1;
          scene.add(ringMesh);

          var startTime = Date.now();
          var duration = 800;
          var maxRadius = 3 + r * 1.5;

          var effect = {
            update: function(delta) {
              var elapsed = Date.now() - startTime;
              var t = elapsed / duration;
              if (t >= 1) return false;
              var scale = 0.3 + t * maxRadius;
              ringMesh.scale.set(scale, scale, scale);
              ringMesh.material.opacity = 0.8 * (1 - t);
              return true;
            },
            dispose: function() {
              scene.remove(ringMesh);
              ringGeo.dispose();
              ringMat.dispose();
            }
          };
          activeEffects.push(effect);
        }, r * 150);
      })(ring);
    }

    // 对目标释放火焰
    playFireEffect(targets);
  }

  // 神速特效（速度线 + 残影）
  function playShensuEffect(caster) {
    if (!caster) return;
    var scene = getScene();
    if (!scene) return;

    var casterPos = new THREE.Vector3();
    caster.getWorldPosition(casterPos);

    // 速度线粒子
    for (var i = 0; i < 12; i++) {
      var lineGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.6, 4);
      var lineMat = new THREE.MeshBasicMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 0.7
      });
      var line = new THREE.Mesh(lineGeo, lineMat);
      line.rotation.z = Math.PI / 2;
      var angle = (i / 12) * Math.PI * 2;
      line.position.set(
        casterPos.x + Math.cos(angle) * 0.8,
        casterPos.y + 0.5 + Math.random() * 0.5,
        casterPos.z + Math.sin(angle) * 0.8
      );
      line.rotation.y = angle;
      scene.add(line);

      var startTime = Date.now();
      var duration = 500;

      var effect = {
        update: function(delta) {
          var elapsed = Date.now() - startTime;
          var t = elapsed / duration;
          if (t >= 1) return false;
          line.material.opacity = 0.7 * (1 - t);
          line.scale.x = 1 + t * 2;
          return true;
        },
        dispose: function() {
          scene.remove(line);
          lineGeo.dispose();
          lineMat.dispose();
        }
      };
      activeEffects.push(effect);
    }
  }

  // 影袭特效（暗影冲击）
  function playShadowStrikeEffect(caster, targets) {
    if (!caster || !targets || targets.length === 0) return;
    var scene = getScene();
    if (!scene) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      var targetPos = new THREE.Vector3();
      target.getWorldPosition(targetPos);

      // 暗影球
      var shadowGeo = new THREE.SphereGeometry(0.25, 10, 10);
      var shadowMat = new THREE.MeshBasicMaterial({
        color: 0x440066,
        transparent: true,
        opacity: 0.9
      });
      var shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.copy(targetPos);
      shadow.position.y += 1;
      scene.add(shadow);

      // 暗影触手
      for (var j = 0; j < 5; j++) {
        var tentacleGeo = new THREE.CylinderGeometry(0.02, 0.05, 0.8, 4);
        var tentacleMat = new THREE.MeshBasicMaterial({
          color: 0x660099,
          transparent: true,
          opacity: 0.7
        });
        var tentacle = new THREE.Mesh(tentacleGeo, tentacleMat);
        var angle = (j / 5) * Math.PI * 2;
        tentacle.position.set(
          targetPos.x + Math.cos(angle) * 0.3,
          targetPos.y + 0.5,
          targetPos.z + Math.sin(angle) * 0.3
        );
        tentacle.rotation.z = Math.PI / 6;
        tentacle.rotation.y = angle;
        scene.add(tentacle);

        (function(tent) {
          var startTime = Date.now();
          var duration = 700;
          var effect = {
            update: function(delta) {
              var elapsed = Date.now() - startTime;
              var t = elapsed / duration;
              if (t >= 1) return false;
              tent.material.opacity = 0.7 * (1 - t);
              tent.scale.y = 1 + t * 0.5;
              return true;
            },
            dispose: function() {
              scene.remove(tent);
              tent.geometry.dispose();
              tent.material.dispose();
            }
          };
          activeEffects.push(effect);
        })(tentacle);
      }

      (function(ball) {
        var startTime = Date.now();
        var duration = 700;
        var effect = {
          update: function(delta) {
            var elapsed = Date.now() - startTime;
            var t = elapsed / duration;
            if (t >= 1) return false;
            ball.material.opacity = 0.9 * (1 - t);
            ball.scale.setScalar(1 + t * 1.5);
            return true;
          },
          dispose: function() {
            scene.remove(ball);
            ball.geometry.dispose();
            ball.material.dispose();
          }
        };
        activeEffects.push(effect);
      })(shadow);
    }
  }

  // 狂暴特效（红色怒气爆发）
  function playBerserkEffect(caster) {
    if (!caster) return;
    var scene = getScene();
    if (!scene) return;

    var casterPos = new THREE.Vector3();
    caster.getWorldPosition(casterPos);

    // 怒气爆发环
    var burstGeo = new THREE.TorusGeometry(0.2, 0.08, 10, 32);
    var burstMat = new THREE.MeshBasicMaterial({
      color: 0xff2222,
      transparent: true,
      opacity: 0.9
    });
    var burst = new THREE.Mesh(burstGeo, burstMat);
    burst.rotation.x = -Math.PI / 2;
    burst.position.copy(casterPos);
    burst.position.y = 0.3;
    scene.add(burst);

    // 怒气粒子
    for (var i = 0; i < 15; i++) {
      var particleGeo = new THREE.SphereGeometry(0.04 + Math.random() * 0.03, 6, 6);
      var particleMat = new THREE.MeshBasicMaterial({
        color: 0xff4422,
        transparent: true,
        opacity: 0.8
      });
      var particle = new THREE.Mesh(particleGeo, particleMat);
      var angle = Math.random() * Math.PI * 2;
      var radius = Math.random() * 0.3;
      particle.position.set(
        casterPos.x + Math.cos(angle) * radius,
        casterPos.y + 0.3 + Math.random() * 0.8,
        casterPos.z + Math.sin(angle) * radius
      );
      scene.add(particle);

      (function(p, a, r) {
        var startTime = Date.now();
        var duration = 800 + Math.random() * 400;
        var riseSpeed = 1 + Math.random();
        var effect = {
          update: function(delta) {
            var elapsed = Date.now() - startTime;
            var t = elapsed / duration;
            if (t >= 1) return false;
            p.position.y += delta * riseSpeed;
            p.material.opacity = 0.8 * (1 - t);
            p.scale.setScalar(1 + t * 0.5);
            return true;
          },
          dispose: function() {
            scene.remove(p);
            p.geometry.dispose();
            p.material.dispose();
          }
        };
        activeEffects.push(effect);
      })(particle, angle, radius);
    }

    var startTime = Date.now();
    var duration = 600;
    var effect = {
      update: function(delta) {
        var elapsed = Date.now() - startTime;
        var t = elapsed / duration;
        if (t >= 1) return false;
        var scale = 0.2 + t * 4;
        burst.scale.set(scale, scale, scale);
        burst.material.opacity = 0.9 * (1 - t);
        return true;
      },
      dispose: function() {
        scene.remove(burst);
        burstGeo.dispose();
        burstMat.dispose();
      }
    };
    activeEffects.push(effect);
  }

  // 铁壁特效（金色护盾 + 金属质感）
  function playIronWallEffect(targets) {
    if (!targets || targets.length === 0) return;
    var scene = getScene();
    if (!scene) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      var targetPos = new THREE.Vector3();
      target.getWorldPosition(targetPos);

      // 六边形护盾
      var shieldGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 6, 1, true);
      var shieldMat = new THREE.MeshBasicMaterial({
        color: 0xffd700,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide
      });
      var shield = new THREE.Mesh(shieldGeo, shieldMat);
      shield.position.copy(targetPos);
      shield.position.y += 0.6;
      scene.add(shield);

      // 护盾边框
      var edgeGeo = new THREE.TorusGeometry(0.5, 0.02, 6, 6);
      var edgeMat = new THREE.MeshBasicMaterial({
        color: 0xffd700,
        transparent: true,
        opacity: 0.8
      });
      var topEdge = new THREE.Mesh(edgeGeo, edgeMat);
      topEdge.rotation.x = -Math.PI / 2;
      topEdge.position.copy(targetPos);
      topEdge.position.y += 1.2;
      scene.add(topEdge);

      var bottomEdge = new THREE.Mesh(edgeGeo, edgeMat.clone());
      bottomEdge.rotation.x = -Math.PI / 2;
      bottomEdge.position.copy(targetPos);
      bottomEdge.position.y += 0;
      scene.add(bottomEdge);

      (function(sh, te, be) {
        var startTime = Date.now();
        var duration = 1500;
        var effect = {
          update: function(delta) {
            var elapsed = Date.now() - startTime;
            var t = elapsed / duration;
            if (t >= 1) return false;
            sh.rotation.y += delta * 0.5;
            sh.material.opacity = 0.4 * (1 - t * 0.5);
            te.material.opacity = 0.8 * (1 - t);
            be.material.opacity = 0.8 * (1 - t);
            return true;
          },
          dispose: function() {
            scene.remove(sh);
            scene.remove(te);
            scene.remove(be);
            sh.geometry.dispose();
            sh.material.dispose();
            te.geometry.dispose();
            te.material.dispose();
            be.geometry.dispose();
            be.material.dispose();
          }
        };
        activeEffects.push(effect);
      })(shield, topEdge, bottomEdge);
    }
  }

  // 谋断特效（蓝色智慧光环 + 符文旋转）
  function playStrategyEffect(caster) {
    if (!caster) return;
    var scene = getScene();
    if (!scene) return;

    var casterPos = new THREE.Vector3();
    caster.getWorldPosition(casterPos);

    // 头顶智慧光环
    var haloGeo = new THREE.TorusGeometry(0.35, 0.02, 8, 24);
    var haloMat = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.8
    });
    var halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.copy(casterPos);
    halo.position.y += 1.8;
    halo.rotation.x = Math.PI / 6;
    scene.add(halo);

    // 符文粒子
    for (var i = 0; i < 8; i++) {
      var runeGeo = new THREE.BoxGeometry(0.04, 0.12, 0.02);
      var runeMat = new THREE.MeshBasicMaterial({
        color: 0x66aaff,
        transparent: true,
        opacity: 0.7
      });
      var rune = new THREE.Mesh(runeGeo, runeMat);
      var angle = (i / 8) * Math.PI * 2;
      rune.position.set(
        casterPos.x + Math.cos(angle) * 0.5,
        casterPos.y + 1.8,
        casterPos.z + Math.sin(angle) * 0.5
      );
      scene.add(rune);

      (function(r, a) {
        var startTime = Date.now();
        var duration = 1500;
        var effect = {
          update: function(delta) {
            var elapsed = Date.now() - startTime;
            var t = elapsed / duration;
            if (t >= 1) return false;
            var curAngle = a + t * Math.PI;
            r.position.x = casterPos.x + Math.cos(curAngle) * 0.5;
            r.position.z = casterPos.z + Math.sin(curAngle) * 0.5;
            r.position.y = casterPos.y + 1.8 + Math.sin(t * Math.PI * 3) * 0.15;
            r.material.opacity = 0.7 * (1 - t);
            r.rotation.y = curAngle;
            return true;
          },
          dispose: function() {
            scene.remove(r);
            r.geometry.dispose();
            r.material.dispose();
          }
        };
        activeEffects.push(effect);
      })(rune, angle);
    }

    (function(h) {
      var startTime = Date.now();
      var duration = 1500;
      var effect = {
        update: function(delta) {
          var elapsed = Date.now() - startTime;
          var t = elapsed / duration;
          if (t >= 1) return false;
          h.rotation.z += delta * 1.5;
          h.material.opacity = 0.8 * (1 - t);
          h.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.2);
          return true;
        },
        dispose: function() {
          scene.remove(h);
          h.geometry.dispose();
          h.material.dispose();
        }
      };
      activeEffects.push(effect);
    })(halo);
  }

  // 忍者特效（烟雾弹 + 消失出现）
  function playNinjaEffect(caster) {
    if (!caster) return;
    var scene = getScene();
    if (!scene) return;

    var casterPos = new THREE.Vector3();
    caster.getWorldPosition(casterPos);

    // 烟雾粒子
    for (var i = 0; i < 20; i++) {
      var smokeGeo = new THREE.SphereGeometry(0.08 + Math.random() * 0.06, 6, 6);
      var smokeMat = new THREE.MeshBasicMaterial({
        color: 0x555555,
        transparent: true,
        opacity: 0.6
      });
      var smoke = new THREE.Mesh(smokeGeo, smokeMat);
      var angle = Math.random() * Math.PI * 2;
      var radius = Math.random() * 0.4;
      smoke.position.set(
        casterPos.x + Math.cos(angle) * radius,
        casterPos.y + 0.3 + Math.random() * 0.6,
        casterPos.z + Math.sin(angle) * radius
      );
      scene.add(smoke);

      (function(s) {
        var startTime = Date.now();
        var duration = 1000 + Math.random() * 500;
        var riseSpeed = 0.5 + Math.random() * 0.5;
        var effect = {
          update: function(delta) {
            var elapsed = Date.now() - startTime;
            var t = elapsed / duration;
            if (t >= 1) return false;
            s.position.y += delta * riseSpeed;
            s.material.opacity = 0.6 * (1 - t);
            s.scale.setScalar(1 + t * 1.5);
            return true;
          },
          dispose: function() {
            scene.remove(s);
            s.geometry.dispose();
            s.material.dispose();
          }
        };
        activeEffects.push(effect);
      })(smoke);
    }

    // 闪光
    var flashGeo = new THREE.SphereGeometry(0.3, 8, 8);
    var flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9
    });
    var flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.copy(casterPos);
    flash.position.y += 0.8;
    scene.add(flash);

    var startTime = Date.now();
    var duration = 300;
    var effect = {
      update: function(delta) {
        var elapsed = Date.now() - startTime;
        var t = elapsed / duration;
        if (t >= 1) return false;
        flash.material.opacity = 0.9 * (1 - t);
        flash.scale.setScalar(1 + t * 2);
        return true;
      },
      dispose: function() {
        scene.remove(flash);
        flashGeo.dispose();
        flashMat.dispose();
      }
    };
    activeEffects.push(effect);
  }

  // 江东虎臣特效（群体攻击增益 + 火焰纹）
  function playJiangdongEffect(targets) {
    if (!targets || targets.length === 0) return;
    var scene = getScene();
    if (!scene) return;

    for (var i = 0; i < targets.length; i++) {
      var target = targets[i];
      if (!target || target.userData.animState.isDead) continue;

      var targetPos = new THREE.Vector3();
      target.getWorldPosition(targetPos);

      // 武器火焰附魔
      var fireGeo = new THREE.ConeGeometry(0.08, 0.25, 6);
      var fireMat = new THREE.MeshBasicMaterial({
        color: 0xff6600,
        transparent: true,
        opacity: 0.8
      });
      var fire = new THREE.Mesh(fireGeo, fireMat);
      fire.position.copy(targetPos);
      fire.position.y += 1.2;
      fire.position.x += 0.3;
      scene.add(fire);

      (function(f) {
        var startTime = Date.now();
        var duration = 1200;
        var effect = {
          update: function(delta) {
            var elapsed = Date.now() - startTime;
            var t = elapsed / duration;
            if (t >= 1) return false;
            f.material.opacity = 0.8 * (1 - t * 0.5);
            f.scale.y = 1 + Math.sin(t * Math.PI * 4) * 0.2;
            return true;
          },
          dispose: function() {
            scene.remove(f);
            f.geometry.dispose();
            f.material.dispose();
          }
        };
        activeEffects.push(effect);
      })(fire);
    }

    playBuffEffect(targets, 0xff6600);
  }

  // 奸雄特效（霸气 + 红色威压）
  function playJianxiongEffect(caster, targets) {
    if (!caster) return;
    var scene = getScene();
    if (!scene) return;

    var casterPos = new THREE.Vector3();
    caster.getWorldPosition(casterPos);

    // 红色威压波
    for (var wave = 0; wave < 2; wave++) {
      (function(w) {
        setTimeout(function() {
          var waveGeo = new THREE.TorusGeometry(0.3, 0.06, 10, 32);
          var waveMat = new THREE.MeshBasicMaterial({
            color: 0xcc0000,
            transparent: true,
            opacity: 0.7
          });
          var waveMesh = new THREE.Mesh(waveGeo, waveMat);
          waveMesh.rotation.x = -Math.PI / 2;
          waveMesh.position.copy(casterPos);
          waveMesh.position.y = 0.2;
          scene.add(waveMesh);

          var startTime = Date.now();
          var duration = 900;
          var effect = {
            update: function(delta) {
              var elapsed = Date.now() - startTime;
              var t = elapsed / duration;
              if (t >= 1) return false;
              var scale = 0.3 + t * 5;
              waveMesh.scale.set(scale, scale, scale);
              waveMesh.material.opacity = 0.7 * (1 - t);
              return true;
            },
            dispose: function() {
              scene.remove(waveMesh);
              waveGeo.dispose();
              waveMat.dispose();
            }
          };
          activeEffects.push(effect);
        }, w * 200);
      })(wave);
    }

    // 对目标释放减益
    playDebuffEffect(targets, 0xcc0000);
  }

  // 通用技能特效
  function playGenericSkillEffect(caster) {
    if (!caster) return;
    playRoarEffect(caster);
  }

  // ---------- 更新 ----------

  function update(delta) {
    if (activeEffects.length === 0) return;

    for (var i = activeEffects.length - 1; i >= 0; i--) {
      var effect = activeEffects[i];
      try {
        var alive = effect.update(delta);
        if (!alive) {
          effect.dispose();
          activeEffects.splice(i, 1);
        }
      } catch (e) {
        console.error('Effects3D update error:', e);
        effect.dispose();
        activeEffects.splice(i, 1);
      }
    }
  }

  // 清理所有特效
  function clearAll() {
    for (var i = 0; i < activeEffects.length; i++) {
      activeEffects[i].dispose();
    }
    activeEffects = [];
  }

  // 暴露到全局
  return {
    init: init,
    showDamageText: showDamageText,
    showDodgeText: showDodgeText,
    showHealText: showHealText,
    playSkillEffect: playSkillEffect,
    playFireEffect: playFireEffect,
    playShieldEffect: playShieldEffect,
    playSlashEffect: playSlashEffect,
    playLightningEffect: playLightningEffect,
    playRoarEffect: playRoarEffect,
    playHealEffect: playHealEffect,
    playBerserkEffect: playBerserkEffect,
    playIronWallEffect: playIronWallEffect,
    playLianyingEffect: playLianyingEffect,
    playShensuEffect: playShensuEffect,
    playShadowStrikeEffect: playShadowStrikeEffect,
    playStrategyEffect: playStrategyEffect,
    playNinjaEffect: playNinjaEffect,
    playJiangdongEffect: playJiangdongEffect,
    playJianxiongEffect: playJianxiongEffect,
    update: update,
    clearAll: clearAll
  };

})();
