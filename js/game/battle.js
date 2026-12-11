/* ============================================================
   battle.js - 战斗引擎
   回合制自动战斗：按敏捷排序，普攻+技能，伤害计算，胜负判定
   输出战斗日志和结果
   ============================================================ */

var Battle = (function() {
  'use strict';

  var MAX_ROUNDS = 30; // 最大回合数，防止死循环

  // 属性克制关系
  // 武力克敏捷，敏捷克智力，智力克统率，统率克武力
  var TYPE_ADVANTAGE = {
    force: 'agility',
    agility: 'intellect',
    intellect: 'command',
    command: 'force'
  };

  // ---------- 战斗单位 ----------

  // 创建战斗单位（从武将或敌人模板）
  function createUnit(source, isPlayer, position) {
    var stats;
    var template;
    var name;
    var icon;
    var rarity;
    var mainStat;
    var skills = [];

    if (isPlayer) {
      // 玩家武将
      template = General.getTemplate(source);
      stats = General.calcStats(source);
      name = template.name;
      icon = template.icon;
      rarity = source.rarity;
      mainStat = template.mainStat;
      // 获取所有技能（天生 + 已学习）
      if (window.SkillSystem) {
        skills = SkillSystem.getBattleSkills(source);
      } else if (template.skill) {
        skills = [template.skill];
      }
    } else {
      // 敌方单位
      template = ZoneData.getEnemyTemplate(source.template);
      if (!template) return null;
      stats = calcEnemyStats(template, source.level);
      name = template.name;
      icon = template.icon;
      rarity = template.rarity;
      mainStat = template.mainStat;
      if (template.skill) skills = [template.skill];
    }

    return {
      uid: Utils.uid('unit'),
      name: name,
      icon: icon,
      rarity: rarity,
      mainStat: mainStat,
      isPlayer: isPlayer,
      position: position, // 0-2 前排, 3-5 后排
      level: isPlayer ? source.level : source.level,

      // 属性
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      attack: stats.attack,
      defense: stats.defense,
      agility: stats.agility,
      intellect: stats.intellect,
      force: stats.force,
      command: stats.command,
      critRate: stats.critRate,
      dodgeRate: stats.dodgeRate,

      // 技能
      skills: skills,

      // 状态
      alive: true,
      buffs: [],
      debuffs: [],

      // 技能冷却
      skillCooldown: 0,

      // 统计
      damageDealt: 0,
      damageTaken: 0,
      healed: 0
    };
  }

  // 计算敌方属性
  function calcEnemyStats(template, level) {
    var rarityMult = GeneralData.getRarityMultiplier(template.rarity);
    var base = template.baseStats;
    var growth = template.growth;

    var force     = Math.floor((base.force     + growth.force     * (level - 1)) * rarityMult);
    var command   = Math.floor((base.command   + growth.command   * (level - 1)) * rarityMult);
    var intellect = Math.floor((base.intellect + growth.intellect * (level - 1)) * rarityMult);
    var agility   = Math.floor((base.agility   + growth.agility   * (level - 1)) * rarityMult);

    var maxHp = Math.floor(command * 10 + level * 20);
    var attack = template.mainStat === 'intellect'
      ? Math.floor(intellect * 1.2)
      : Math.floor(force * 1.0);
    var defense = Math.floor(command * 0.8);
    var critRate = Math.min(0.8, 0.05 + agility * 0.001);
    var dodgeRate = Math.min(0.5, 0.03 + agility * 0.0008);

    return {
      force: force,
      command: command,
      intellect: intellect,
      agility: agility,
      maxHp: maxHp,
      attack: attack,
      defense: defense,
      critRate: critRate,
      dodgeRate: dodgeRate
    };
  }

  // ---------- 执行战斗 ----------

  function simulateBattle(playerGenerals, enemyList) {
    var log = [];
    var animLog = []; // 结构化动画日志，供 battle3d.js 播放
    var round = 0;

    // 创建双方单位
    var playerUnits = [];
    var enemyUnits = [];

    // 计算羁绊加成
    var bondSpecial = { skillTriggerRate: 0, fireDamageBonus: 0, critDamageBonus: 0, regenPerTurn: 0 };
    if (window.BondSystem) {
      bondSpecial = window.BondSystem.calcBondSpecialEffects(playerGenerals);
    }

    // 计算阵型加成
    var formationBonus = {};
    if (window.Formation) {
      formationBonus = Formation.getCurrentBonus();
    }

    playerGenerals.forEach(function(gen) {
      var pos = gen._battlePosition !== undefined ? gen._battlePosition : 0;
      var unit = createUnit(gen, true, pos);
      if (unit) {
        // 应用羁绊属性加成
        if (window.BondSystem) {
          var bondStats = window.BondSystem.calcBondBonusStats(playerGenerals, gen.templateId);
          if (bondStats) {
            unit.maxHp = Math.floor(unit.maxHp * (1 + bondStats.hp));
            unit.hp = unit.maxHp; // 满血
            unit.attack = Math.floor(unit.attack * (1 + bondStats.atk));
            unit.defense = Math.floor(unit.defense * (1 + bondStats.def));
            unit.force = Math.floor(unit.force * (1 + bondStats.force));
            unit.intellect = Math.floor(unit.intellect * (1 + bondStats.intellect));
            unit.agility = Math.floor(unit.agility * (1 + bondStats.agility));
            unit.critRate = Math.min(0.8, unit.critRate + bondStats.critRate);
            unit.dodgeRate = Math.min(0.5, unit.dodgeRate + bondStats.dodgeRate);
          }
        }
        // 应用羁绊特殊效果
        unit._bondSkillBonus = bondSpecial.skillTriggerRate || 0;
        unit._bondFireBonus = bondSpecial.fireDamageBonus || 0;
        unit._bondCritDamageBonus = bondSpecial.critDamageBonus || 0;
        unit._bondRegen = bondSpecial.regenPerTurn || 0;

        // 应用阵型加成
        if (formationBonus && Object.keys(formationBonus).length > 0) {
          if (formationBonus.atk) unit.attack = Math.floor(unit.attack * (1 + formationBonus.atk));
          if (formationBonus.def) unit.defense = Math.floor(unit.defense * (1 + formationBonus.def));
          if (formationBonus.hp) {
            unit.maxHp = Math.floor(unit.maxHp * (1 + formationBonus.hp));
            unit.hp = unit.maxHp; // 重新满血
          }
          if (formationBonus.force) unit.force = Math.floor(unit.force * (1 + formationBonus.force));
          if (formationBonus.intellect) unit.intellect = Math.floor(unit.intellect * (1 + formationBonus.intellect));
          if (formationBonus.agility) unit.agility = Math.floor(unit.agility * (1 + formationBonus.agility));
          if (formationBonus.critRate) unit.critRate = Math.min(0.8, Math.max(0, unit.critRate + formationBonus.critRate));
          if (formationBonus.dodgeRate) unit.dodgeRate = Math.min(0.5, Math.max(0, unit.dodgeRate + formationBonus.dodgeRate));
        }

        // 应用可学习被动技能的属性加成
        applyPassiveSkillBonuses(unit);

        // 士兵 HP 加成
        if (window.Barracks) {
          var hpBonus = Barracks.getSoldierHpBonus();
          if (hpBonus > 0) {
            unit.maxHp = Math.floor(unit.maxHp * (1 + hpBonus));
            unit.hp = unit.maxHp;
          }
        }

        playerUnits.push(unit);
      }
    });

    enemyList.forEach(function(enemy, idx) {
      var unit = createUnit(enemy, false, idx);
      if (unit) enemyUnits.push(unit);
    });

    if (playerUnits.length === 0) {
      return { victory: false, log: [{ text: '没有上阵武将！', type: 'system' }], animLog: [], rounds: 0 };
    }

    addLog(log, '⚔️ 战斗开始！', 'system');
    addLog(log, '我方 ' + playerUnits.length + ' 人 vs 敌方 ' + enemyUnits.length + ' 人', 'system');

    // 战斗主循环
    while (round < MAX_ROUNDS) {
      round++;
      addLog(log, '', 'system');
      addLog(log, '—— 第 ' + round + ' 回合 ——', 'system');

      // 回合开始：羁绊回血效果
      playerUnits.forEach(function(u) {
        if (u.alive && u._bondRegen && u._bondRegen > 0) {
          var healAmt = Math.floor(u.maxHp * u._bondRegen);
          if (healAmt > 0) {
            u.hp = Math.min(u.maxHp, u.hp + healAmt);
            u.healed += healAmt;
          }
        }
      });

      // 按敏捷排序所有单位
      var allUnits = playerUnits.concat(enemyUnits).filter(function(u) { return u.alive; });
      allUnits.sort(function(a, b) { return b.agility - a.agility; });

      // 依次行动
      for (var i = 0; i < allUnits.length; i++) {
        var unit = allUnits[i];
        if (!unit.alive) continue;

        // 检查战斗是否结束
        if (!hasAlive(playerUnits) || !hasAlive(enemyUnits)) break;

        // 单位行动
        performAction(unit, playerUnits, enemyUnits, log, animLog, round);
      }

      // 检查胜负
      if (!hasAlive(playerUnits) || !hasAlive(enemyUnits)) break;
    }

    // 战斗结果
    var victory = hasAlive(playerUnits) && !hasAlive(enemyUnits);

    addLog(log, '', 'system');
    if (victory) {
      addLog(log, '🎉 战斗胜利！', 'system');
    } else if (!hasAlive(playerUnits)) {
      addLog(log, '💀 战斗失败...', 'system');
    } else {
      addLog(log, '⏱️ 战斗超时（' + MAX_ROUNDS + '回合），判定失败', 'system');
      victory = false;
    }

    // 统计
    var totalDamage = 0;
    var totalHealed = 0;
    playerUnits.forEach(function(u) {
      totalDamage += u.damageDealt;
      totalHealed += u.healed;
    });

    return {
      victory: victory,
      rounds: round,
      log: log,
      animLog: animLog,
      playerUnits: playerUnits,
      enemyUnits: enemyUnits,
      totalDamage: totalDamage,
      totalHealed: totalHealed
    };
  }

  // ---------- 被动技能属性加成 ----------

  function applyPassiveSkillBonuses(unit) {
    if (!unit.skills || unit.skills.length === 0) return;

    for (var i = 0; i < unit.skills.length; i++) {
      var skill = unit.skills[i];
      if (!skill.effect) continue;
      var eff = skill.effect;

      // 属性类被动
      if (eff.agilityBonus) {
        unit.agility = Math.floor(unit.agility * (1 + eff.agilityBonus));
      }
      if (eff.defBonus) {
        unit.defense = Math.floor(unit.defense * (1 + eff.defBonus));
      }
      if (eff.intellectBonus) {
        unit.intellect = Math.floor(unit.intellect * (1 + eff.intellectBonus));
      }
      if (eff.critBonus) {
        unit.critRate = Math.min(0.8, unit.critRate + eff.critBonus);
      }
      if (eff.dodgeBonus) {
        unit.dodgeRate = Math.min(0.5, unit.dodgeRate + eff.dodgeBonus);
      }
      if (eff.critDamageBonus) {
        unit._passiveCritDamageBonus = (unit._passiveCritDamageBonus || 0) + eff.critDamageBonus;
      }
      if (eff.physDamageReduction) {
        unit._passivePhysReduction = (unit._passivePhysReduction || 0) + eff.physDamageReduction;
      }
      if (eff.magicDamageBonus) {
        unit._passiveMagicBonus = (unit._passiveMagicBonus || 0) + eff.magicDamageBonus;
      }
      if (eff.regenPerTurn) {
        unit._passiveRegen = (unit._passiveRegen || 0) + eff.regenPerTurn;
      }
    }
  }

  // ---------- 单位行动 ----------

  function performAction(unit, playerUnits, enemyUnits, log, animLog, round) {
    var allies = unit.isPlayer ? playerUnits : enemyUnits;
    var enemies = unit.isPlayer ? enemyUnits : playerUnits;

    // 减少技能冷却
    if (unit.skillCooldown > 0) unit.skillCooldown--;

    // 检查是否释放技能
    var skillTriggered = checkSkillTrigger(unit, allies, enemies, log, animLog, round);

    // 普通攻击（如果没放技能，或技能不影响普攻）
    if (!skillTriggered || skillTriggered.allowNormalAttack) {
      normalAttack(unit, enemies, log, animLog);
    }
  }

  // ---------- 技能触发 ----------

  function checkSkillTrigger(unit, allies, enemies, log, animLog, round) {
    if (!unit.skills || unit.skills.length === 0) return { allowNormalAttack: true };

    var allowNormalAttack = true;

    // 遍历所有技能
    for (var i = 0; i < unit.skills.length; i++) {
      var skill = unit.skills[i];
      if (!skill || !skill.name || skill.name === '无') continue;

      var result = triggerSingleSkill(unit, skill, allies, enemies, log, animLog, round);
      if (result && result.allowNormalAttack === false) {
        allowNormalAttack = false;
      }
    }

    // 回合开始时的被动回血（归心等）
    if (unit._passiveRegen && unit.hp < unit.maxHp && unit.alive) {
      var regenAmount = Math.floor(unit.maxHp * unit._passiveRegen);
      if (regenAmount > 0) {
        unit.hp = Math.min(unit.maxHp, unit.hp + regenAmount);
        unit.healed = (unit.healed || 0) + regenAmount;
        addLog(log, '💚 ' + unit.name + ' 恢复了 ' + regenAmount + ' 点生命', 'heal');
      }
    }

    return { allowNormalAttack: allowNormalAttack };
  }

  // 单个技能触发逻辑
  function triggerSingleSkill(unit, skill, allies, enemies, log, animLog, round) {
    // 可学习的主动技能（通过 effect 字段判断）
    if (skill.effect) {
      var eff = skill.effect;

      // 威震：第1回合降低敌方全体攻击
      if (eff.atkDownAll && eff.triggerRound === round) {
        enemies.forEach(function(e) {
          if (e.alive) {
            e.attack = Math.floor(e.attack * (1 - eff.atkDownAll));
            e.debuffs.push({ name: '威震', type: 'attack_down', value: eff.atkDownAll, duration: eff.duration || 2 });
          }
        });
        addLog(log, '📢 ' + unit.name + ' 发动【' + skill.name + '】！敌方全体攻击-' + Math.floor(eff.atkDownAll * 100) + '%', 'skill');
        // 威震技能动画日志
        if (animLog) {
          var weiZhenTargets = enemies.filter(function(e) { return e.alive; }).map(function(e) { return { index: e.position, damage: 0 }; });
          addAnimLog(animLog, {
            type: 'skill',
            skillName: skill.name,
            attackerSide: unit.isPlayer ? 'player' : 'enemy',
            attackerIndex: unit.position,
            targetSide: unit.isPlayer ? 'enemy' : 'player',
            targets: weiZhenTargets
          });
        }
        return { allowNormalAttack: true };
      }

      // 战壁：第2回合提升我方全体防御
      if (eff.defUpAll && eff.triggerRound === round) {
        allies.forEach(function(a) {
          if (a.alive) {
            a.defense = Math.floor(a.defense * (1 + eff.defUpAll));
            a.buffs.push({ name: '战壁', type: 'defense_up', value: eff.defUpAll, duration: eff.duration || 2 });
          }
        });
        addLog(log, '🏰 ' + unit.name + ' 施展【' + skill.name + '】！我方全体防御+' + Math.floor(eff.defUpAll * 100) + '%', 'skill');
        // 战壁技能动画日志
        if (animLog) {
          var zhanBiTargets = allies.filter(function(a) { return a.alive; }).map(function(a) { return { index: a.position, damage: 0 }; });
          addAnimLog(animLog, {
            type: 'skill',
            skillName: skill.name,
            attackerSide: unit.isPlayer ? 'player' : 'enemy',
            attackerIndex: unit.position,
            targetSide: unit.isPlayer ? 'player' : 'enemy',
            targets: zhanBiTargets
          });
        }
        return { allowNormalAttack: true };
      }

      // 纯被动技能（属性类已经在 applyPassiveSkillBonuses 里处理了）
      return { allowNormalAttack: true };
    }

    // 天生技能（按名称匹配）
    switch (skill.name) {
      case '武圣':
        return { allowNormalAttack: true };

      case '咆哮':
        if (round === 1) {
          enemies.forEach(function(e) {
            if (e.alive) {
              e.defense = Math.floor(e.defense * 0.8);
              e.debuffs.push({ name: '破甲', type: 'defense_down', value: 0.2, duration: 2 });
            }
          });
          addLog(log, '💢 ' + unit.name + ' 发动【咆哮】！敌方全体防御-20%', 'skill');
          // 咆哮技能动画日志
          if (animLog) {
            var pxTargets = enemies.filter(function(e) { return e.alive; }).map(function(e) { return { index: e.position, damage: 0 }; });
            addAnimLog(animLog, {
              type: 'skill',
              skillName: '咆哮',
              attackerSide: unit.isPlayer ? 'player' : 'enemy',
              attackerIndex: unit.position,
              targetSide: unit.isPlayer ? 'enemy' : 'player',
              targets: pxTargets
            });
          }
          return { allowNormalAttack: true };
        }
        return { allowNormalAttack: true };

      case '空城':
        if (round === 1) {
          allies.forEach(function(a) {
            if (a.alive) {
              a.buffs.push({ name: '空城', type: 'damage_reduction', value: 0.6, duration: 1 });
            }
          });
          addLog(log, '🏯 ' + unit.name + ' 施展【空城】！我方全体减伤60%（1回合）', 'skill');
          // 空城技能动画日志
          if (animLog) {
            var kcTargets = allies.filter(function(a) { return a.alive; }).map(function(a) { return { index: a.position, damage: 0 }; });
            addAnimLog(animLog, {
              type: 'skill',
              skillName: '空城',
              attackerSide: unit.isPlayer ? 'player' : 'enemy',
              attackerIndex: unit.position,
              targetSide: unit.isPlayer ? 'player' : 'enemy',
              targets: kcTargets
            });
          }
          return { allowNormalAttack: true };
        }
        return { allowNormalAttack: true };

      case '龙胆':
        return { allowNormalAttack: true };

      case '神医':
        var target = findLowestHp(allies);
        if (target && target.alive && target.hp < target.maxHp) {
          var healAmount = Math.floor(unit.intellect * 2);
          healUnit(target, healAmount, unit, log, animLog);
          // 神医技能动画日志
          if (animLog) {
            addAnimLog(animLog, {
              type: 'skill',
              skillName: '神医',
              attackerSide: unit.isPlayer ? 'player' : 'enemy',
              attackerIndex: unit.position,
              targetSide: target.isPlayer ? 'player' : 'enemy',
              targets: [{ index: target.position, damage: 0, heal: healAmount }]
            });
          }
          return { allowNormalAttack: true };
        }
        return { allowNormalAttack: true };

      case '火攻':
      case '火烧连营':
        if (round % 3 === 0 && round > 0) {
          var fireDamage = Math.floor(unit.intellect * 1.5);
          if (unit._bondFireBonus) {
            fireDamage = Math.floor(fireDamage * (1 + unit._bondFireBonus));
          }
          var fireTargets = [];
          enemies.forEach(function(e) {
            if (e.alive) {
              var dmg = Math.max(1, Math.floor(fireDamage * (0.8 + Math.random() * 0.4)));
              dealDamage(e, dmg, unit, log, 'fire', animLog);
              fireTargets.push({ index: e.position, damage: dmg });
            }
          });
          addLog(log, '🔥 ' + unit.name + ' 释放【' + skill.name + '】！敌方全体受到灼烧伤害', 'skill');
          // 火攻技能动画日志
          if (animLog) {
            addAnimLog(animLog, {
              type: 'skill',
              skillName: skill.name,
              attackerSide: unit.isPlayer ? 'player' : 'enemy',
              attackerIndex: unit.position,
              targetSide: unit.isPlayer ? 'enemy' : 'player',
              targets: fireTargets
            });
          }
          return { allowNormalAttack: true };
        }
        return { allowNormalAttack: true };

      case '天雷':
        if (round % 2 === 0 && round > 0) {
          var tgt = pickRandomEnemy(enemies);
          if (tgt) {
            var dmg = Math.floor(unit.intellect * 2.5);
            dealDamage(tgt, dmg, unit, log, 'magic', animLog);
            addLog(log, '⚡ ' + unit.name + ' 施展【天雷】！对 ' + tgt.name + ' 造成巨额伤害', 'skill');
            // 天雷技能动画日志
            if (animLog) {
              addAnimLog(animLog, {
                type: 'skill',
                skillName: '天雷',
                attackerSide: unit.isPlayer ? 'player' : 'enemy',
                attackerIndex: unit.position,
                targetSide: unit.isPlayer ? 'enemy' : 'player',
                targets: [{ index: tgt.position, damage: dmg }]
              });
            }
          }
          return { allowNormalAttack: true };
        }
        return { allowNormalAttack: true };

      case '无双':
        if (Math.random() < 0.4) {
          var wushuangTargets = [];
          enemies.forEach(function(e) {
            if (e.alive) {
              var dmg = Math.floor(unit.attack * 0.7);
              dealDamage(e, dmg, unit, log, 'physical', animLog);
              wushuangTargets.push({ index: e.position, damage: dmg });
            }
          });
          addLog(log, '💥 ' + unit.name + ' 发动【无双】！对全体敌人造成伤害', 'skill');
          // 无双技能动画日志
          if (animLog) {
            addAnimLog(animLog, {
              type: 'skill',
              skillName: '无双',
              attackerSide: unit.isPlayer ? 'player' : 'enemy',
              attackerIndex: unit.position,
              targetSide: unit.isPlayer ? 'enemy' : 'player',
              targets: wushuangTargets
            });
          }
          return { allowNormalAttack: false };
        }
        return { allowNormalAttack: true };

      case '奸雄':
      case '四世三公':
        return { allowNormalAttack: true };

      default:
        return { allowNormalAttack: true };
    }
  }

  // ---------- 普通攻击 ----------

  function normalAttack(attacker, enemies, log, animLog) {
    // 选择目标：优先攻击前排，前排死光了打后排
    var target = pickTarget(enemies);
    if (!target) return;

    // 计算伤害
    var damage = calcDamage(attacker, target, 'physical');

    // 暴击判定
    var isCrit = Math.random() < attacker.critRate;
    if (isCrit) {
      var critMult = 1.5 + (attacker._bondCritDamageBonus || 0);
      damage = Math.floor(damage * critMult);
    }

    // 闪避判定
    var isDodge = Math.random() < target.dodgeRate;

    // 龙胆：HP低于30%时闪避+40%
    if (target.skill && target.skill.name === '龙胆' && target.hp / target.maxHp < 0.3) {
      if (Math.random() < 0.4) isDodge = true;
    }

    if (isDodge) {
      addLog(log, '💨 ' + target.name + ' 闪避了 ' + attacker.name + ' 的攻击！', 'system');
      // 闪避动画日志
      if (animLog) {
        addAnimLog(animLog, {
          type: 'attack',
          attackerSide: attacker.isPlayer ? 'player' : 'enemy',
          attackerIndex: attacker.position,
          targetSide: target.isPlayer ? 'player' : 'enemy',
          targetIndex: target.position,
          damage: 0,
          crit: false,
          dodged: true
        });
      }
      return;
    }

    // 武圣：30%概率双倍伤害
    var wushengTriggered = false;
    if (attacker.skill && attacker.skill.name === '武圣' && Math.random() < 0.3) {
      damage = Math.floor(damage * 2);
      wushengTriggered = true;
      addLog(log, '⚔️ ' + attacker.name + ' 【武圣】爆发！', 'skill');
    }

    // 减伤buff
    var dmgReduction = getDamageReduction(target);
    damage = Math.floor(damage * (1 - dmgReduction));

    // 造成伤害
    dealDamage(target, damage, attacker, log, isCrit ? 'crit' : 'normal', animLog);

    // 普攻动画日志
    if (animLog) {
      addAnimLog(animLog, {
        type: 'attack',
        attackerSide: attacker.isPlayer ? 'player' : 'enemy',
        attackerIndex: attacker.position,
        targetSide: target.isPlayer ? 'player' : 'enemy',
        targetIndex: target.position,
        damage: damage,
        crit: isCrit,
        dodged: false,
        skillName: wushengTriggered ? '武圣' : null
      });
    }
  }

  // ---------- 伤害计算 ----------

  function calcDamage(attacker, defender, damageType) {
    var attack = attacker.attack;
    var defense = defender.defense;

    // 属性克制
    var advantage = TYPE_ADVANTAGE[attacker.mainStat];
    var defenderMainStat = defender.mainStat;
    if (advantage === defenderMainStat) {
      attack = Math.floor(attack * 1.2); // 克制+20%
    } else if (TYPE_ADVANTAGE[defenderMainStat] === attacker.mainStat) {
      attack = Math.floor(attack * 0.85); // 被克制-15%
    }

    // 基础伤害 = 攻击 - 防御/2
    var baseDamage = attack - defense / 2;
    baseDamage = Math.max(1, baseDamage);

    // 随机浮动 ±10%
    var variance = 0.9 + Math.random() * 0.2;
    baseDamage = Math.floor(baseDamage * variance);

    return Math.max(1, baseDamage);
  }

  function dealDamage(target, damage, attacker, log, type, animLog) {
    damage = Math.max(1, damage);
    target.hp -= damage;
    target.damageTaken += damage;
    if (attacker) attacker.damageDealt += damage;

    var typeLabel = '';
    var logType = 'damage';
    if (type === 'crit') {
      typeLabel = ' 暴击！';
      logType = 'crit';
    } else if (type === 'magic') {
      typeLabel = ' 策略';
      logType = 'skill';
    } else if (type === 'fire') {
      typeLabel = ' 灼烧';
      logType = 'skill';
    }

    var attackerName = attacker ? attacker.name : '未知';
    addLog(log, attackerName + ' 对 ' + target.name + ' 造成 ' + damage + ' 点伤害' + typeLabel, logType);

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      addLog(log, '💀 ' + target.name + ' 被击败！', 'system');
      // 死亡动画日志
      if (animLog) {
        addAnimLog(animLog, {
          type: 'death',
          side: target.isPlayer ? 'player' : 'enemy',
          index: target.position
        });
      }

      // 奸雄：击杀后回复全体
      if (attacker && attacker.skill && attacker.skill.name === '奸雄') {
        var allies = attacker.isPlayer ? null : null; // 简化，暂不实现
      }
    }
  }

  // ---------- 治疗 ----------

  function healUnit(target, amount, healer, log, animLog) {
    var actualHeal = Math.min(amount, target.maxHp - target.hp);
    target.hp += actualHeal;
    target.healed += actualHeal;
    if (healer) healer.healed += actualHeal;

    addLog(log, '💚 ' + healer.name + ' 为 ' + target.name + ' 回复 ' + actualHeal + ' 点生命', 'heal');

    // 治疗动画日志
    if (animLog) {
      addAnimLog(animLog, {
        type: 'heal',
        healerSide: healer.isPlayer ? 'player' : 'enemy',
        healerIndex: healer.position,
        targetSide: target.isPlayer ? 'player' : 'enemy',
        targetIndex: target.position,
        amount: actualHeal
      });
    }
  }

  // ---------- 目标选择 ----------

  function pickTarget(enemies) {
    // 优先攻击前排（position 0-2）
    var frontRow = enemies.filter(function(e) { return e.alive && e.position < 3; });
    if (frontRow.length > 0) {
      return Utils.pickRandom(frontRow);
    }
    // 前排死光了打后排
    var backRow = enemies.filter(function(e) { return e.alive; });
    if (backRow.length > 0) {
      return Utils.pickRandom(backRow);
    }
    return null;
  }

  function pickRandomEnemy(enemies) {
    var alive = enemies.filter(function(e) { return e.alive; });
    if (alive.length === 0) return null;
    return Utils.pickRandom(alive);
  }

  function findLowestHp(units) {
    var lowest = null;
    var lowestPct = 1;
    units.forEach(function(u) {
      if (u.alive) {
        var pct = u.hp / u.maxHp;
        if (pct < lowestPct) {
          lowestPct = pct;
          lowest = u;
        }
      }
    });
    return lowest;
  }

  // ---------- 减伤计算 ----------

  function getDamageReduction(unit) {
    var reduction = 0;
    unit.buffs.forEach(function(buff) {
      if (buff.type === 'damage_reduction') {
        reduction += buff.value;
      }
    });
    return Math.min(0.8, reduction);
  }

  // ---------- 工具函数 ----------

  function hasAlive(units) {
    for (var i = 0; i < units.length; i++) {
      if (units[i].alive) return true;
    }
    return false;
  }

  function addLog(log, text, type) {
    log.push({ text: text, type: type || 'normal' });
  }

  // 添加结构化动画日志（供 battle3d.js 播放）
  function addAnimLog(animLog, entry) {
    animLog.push(entry);
  }

  // 获取单位在其阵营中的索引位置
  function getUnitSideIndex(unit, playerUnits, enemyUnits) {
    var units = unit.isPlayer ? playerUnits : enemyUnits;
    for (var i = 0; i < units.length; i++) {
      if (units[i].uid === unit.uid) return i;
    }
    return 0;
  }

  // ---------- 计算阵容战力 ----------

  function calcTeamPower(generals) {
    var total = 0;
    generals.forEach(function(g) {
      total += General.calcPower(g);
    });
    return total;
  }

  return {
    simulateBattle: simulateBattle,
    createUnit: createUnit,
    calcTeamPower: calcTeamPower
  };
})();
