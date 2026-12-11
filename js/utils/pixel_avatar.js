/* ============================================================
   pixel_avatar.js - 像素风格武将全身像生成器
   24x32 像素，包含头部、身体、武器、服饰
   根据武将的阵营、稀有度、主属性生成独特外观
   ============================================================ */

var PixelAvatar = (function() {
  'use strict';

  var WIDTH = 24;
  var HEIGHT = 32;

  // 阵营配色
  var FACTION_COLORS = {
    shu: {
      skin: '#f5d0a9',
      skinShadow: '#d4a574',
      hair: '#2d1b0e',
      outfit: '#2d5a27',       // 蜀绿
      outfitDark: '#1e3d1a',
      outfitLight: '#3d7a37',
      accent: '#c9a227',
      pants: '#3d2817'
    },
    wei: {
      skin: '#f0c9a0',
      skinShadow: '#c99570',
      hair: '#1a1a2e',
      outfit: '#1e3a5f',       // 魏蓝
      outfitDark: '#0d1f33',
      outfitLight: '#2d5a8a',
      accent: '#c0c0c0',
      pants: '#2a2a3a'
    },
    wu: {
      skin: '#e8c090',
      skinShadow: '#c49560',
      hair: '#3d1f0a',
      outfit: '#8b1a1a',       // 吴红
      outfitDark: '#5c0e0e',
      outfitLight: '#b82828',
      accent: '#e8d5b7',
      pants: '#4a2010'
    },
    qun: {
      skin: '#d4a574',
      skinShadow: '#a87850',
      hair: '#0f0f1a',
      outfit: '#4a1942',       // 群紫
      outfitDark: '#2d0f29',
      outfitLight: '#6a2962',
      accent: '#9ca3af',
      pants: '#1a1a2e'
    }
  };

  // 稀有度光晕
  var RARITY_GLOW = {
    N:   null,
    R:   '#3b82f6',
    SR:  '#a855f7',
    SSR: '#f5c518',
    UR:  '#ef4444'
  };

  // 武器类型（按主属性）
  var WEAPON_TYPES = {
    force: 'polearm',      // 武力型：长柄武器（刀/枪/戟）
    command: 'sword',      // 统率型：剑
    intellect: 'fan',      // 智力型：羽扇
    agility: 'bow',        // 敏捷型：弓
    balance: 'sword'       // 平衡型：剑
  };

  var cache = {};

  // ---------- 生成全身像 ----------

  function generate(templateId, options) {
    options = options || {};
    var scale = options.scale || 3;
    var cacheKey = templateId + '_' + scale;

    if (cache[cacheKey]) return cache[cacheKey];

    var template = GeneralData.getGeneral(templateId);
    if (!template) return null;

    var faction = template.faction || 'qun';
    var colors = FACTION_COLORS[faction] || FACTION_COLORS.qun;
    var rarity = template.rarity || 'N';
    var mainStat = template.mainStat || 'balance';
    var weaponType = WEAPON_TYPES[mainStat] || 'sword';

    // 用武将ID作为种子
    var seed = hashString(templateId);
    var rng = seededRandom(seed);

    var canvas = document.createElement('canvas');
    canvas.width = WIDTH * scale;
    canvas.height = HEIGHT * scale;
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // 像素绘制辅助函数
    function px(x, y, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }

    function rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    }

    // 1. 背景
    drawBackground(ctx, scale, rarity);

    // 2. 身体（躯干+腿）
    drawBody(px, rect, colors, mainStat, rng);

    // 3. 头部
    drawHead(px, rect, colors, mainStat, rng);

    // 4. 发型/头饰
    drawHair(px, rect, colors, mainStat, rng, template);

    // 5. 五官
    drawFace(px, rect, colors, mainStat, rng);

    // 6. 胡须
    drawFacialHair(px, rect, colors, template, rng);

    // 7. 武器
    drawWeapon(px, rect, colors, weaponType, mainStat, rng);

    // 8. 稀有度边框
    if (RARITY_GLOW[rarity]) {
      drawRarityBorder(ctx, scale, RARITY_GLOW[rarity]);
    }

    var dataUrl = canvas.toDataURL('image/png');
    cache[cacheKey] = dataUrl;
    return dataUrl;
  }

  // ---------- 背景 ----------

  function drawBackground(ctx, scale, rarity) {
    var gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT * scale);
    gradient.addColorStop(0, '#1a1a28');
    gradient.addColorStop(1, '#0a0a12');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH * scale, HEIGHT * scale);

    // 地面
    ctx.fillStyle = '#12121a';
    ctx.fillRect(0, (HEIGHT - 2) * scale, WIDTH * scale, 2 * scale);

    // 稀有度光晕
    var glowColor = RARITY_GLOW[rarity];
    if (glowColor) {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.ellipse(WIDTH * scale / 2, HEIGHT * scale * 0.6, 10 * scale, 14 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // ---------- 身体 ----------

  function drawBody(px, rect, colors, mainStat, rng) {
    var outfit = colors.outfit;
    var outfitDark = colors.outfitDark;
    var outfitLight = colors.outfitLight;
    var pants = colors.pants;
    var accent = colors.accent;

    // 躯干（宽10，高9）
    var bodyX = 7, bodyY = 13, bodyW = 10, bodyH = 9;

    // 身体主体
    rect(bodyX, bodyY, bodyW, bodyH, outfit);

    // 身体阴影（右侧）
    rect(bodyX + bodyW - 2, bodyY, 2, bodyH, outfitDark);

    // 身体高光（左侧）
    rect(bodyX, bodyY, 1, bodyH, outfitLight);

    // 腰带
    rect(bodyX - 1, bodyY + 6, bodyW + 2, 2, accent);

    // 手臂
    // 左臂
    rect(bodyX - 2, bodyY + 1, 2, 7, outfitDark);
    // 右臂
    rect(bodyX + bodyW, bodyY + 1, 2, 7, outfitDark);

    // 手
    px(bodyX - 2, bodyY + 8, colors.skin);
    px(bodyX + bodyW + 1, bodyY + 8, colors.skin);

    // 腿（左右各3宽）
    var legY = bodyY + bodyH;
    rect(bodyX + 1, legY, 3, 7, pants);
    rect(bodyX + bodyW - 4, legY, 3, 7, pants);

    // 腿的阴影
    rect(bodyX + 3, legY, 1, 7, shadeColor(pants, -20));
    rect(bodyX + bodyW - 2, legY, 1, 7, shadeColor(pants, -20));

    // 靴子
    rect(bodyX, legY + 6, 4, 2, '#1a1a1a');
    rect(bodyX + bodyW - 4, legY + 6, 4, 2, '#1a1a1a');

    // 领口/护心镜（根据主属性不同）
    if (mainStat === 'force') {
      // 武力型：铠甲护心镜
      rect(bodyX + 3, bodyY + 1, 4, 4, accent);
      rect(bodyX + 4, bodyY + 2, 2, 2, outfitLight);
    } else if (mainStat === 'intellect') {
      // 智力型：长袍宽袖
      rect(bodyX - 1, bodyY + 2, 1, 5, outfit);
      rect(bodyX + bodyW, bodyY + 2, 1, 5, outfit);
    } else if (mainStat === 'command') {
      // 统率型：披风
      rect(bodyX - 2, bodyY, 2, bodyH + 2, outfitDark);
      rect(bodyX + bodyW, bodyY, 2, bodyH + 2, outfitDark);
    }
  }

  // ---------- 头部 ----------

  function drawHead(px, rect, colors, mainStat, rng) {
    var skin = colors.skin;
    var skinShadow = colors.skinShadow;

    // 头部位置：x=8~15 (8宽), y=4~11 (8高)
    var hx = 8, hy = 4, hw = 8, hh = 8;

    // 脸部主体
    rect(hx + 1, hy, hw - 2, hh, skin);

    // 额头稍窄
    px(hx, hy + 1, skin);
    px(hx + hw - 1, hy + 1, skin);
    px(hx, hy + 2, skin);
    px(hx + hw - 1, hy + 2, skin);

    // 下巴稍窄
    px(hx, hy + hh - 2, skinShadow);
    px(hx + hw - 1, hy + hh - 2, skinShadow);
    px(hx + 1, hy + hh - 1, skinShadow);
    px(hx + hw - 2, hy + hh - 1, skinShadow);

    // 脸部右侧阴影
    rect(hx + hw - 2, hy + 2, 2, hh - 4, skinShadow);
  }

  // ---------- 发型 ----------

  function drawHair(px, rect, colors, mainStat, rng, template) {
    var hair = colors.hair;
    var accent = colors.accent;
    var hx = 8, hy = 4, hw = 8;

    var style = Math.floor(rng() * 5);

    if (style === 0) {
      // 束发+发冠（武将标准）
      rect(hx + 1, hy - 1, hw - 2, 3, hair);
      px(hx, hy, hair);
      px(hx + hw - 1, hy, hair);
      px(hx, hy + 1, hair);
      px(hx + hw - 1, hy + 1, hair);
      // 发冠
      rect(hx + 3, hy - 2, 2, 2, accent);
    } else if (style === 1) {
      // 头盔
      rect(hx, hy - 1, hw, 3, colors.outfitDark);
      rect(hx + 1, hy - 2, hw - 2, 1, colors.outfitDark);
      // 盔缨
      px(hx + 4, hy - 3, accent);
      px(hx + 3, hy - 2, accent);
      px(hx + 4, hy - 2, accent);
      px(hx + 5, hy - 2, accent);
    } else if (style === 2) {
      // 长发+头巾（谋士）
      rect(hx + 1, hy - 1, hw - 2, 2, hair);
      px(hx, hy, hair);
      px(hx + hw - 1, hy, hair);
      // 两侧长发
      rect(hx - 1, hy + 2, 1, 6, hair);
      rect(hx + hw, hy + 2, 1, 6, hair);
      // 头巾
      rect(hx, hy - 1, hw, 1, accent);
    } else if (style === 3) {
      // 短发/顶束发
      rect(hx + 1, hy - 1, hw - 2, 2, hair);
      px(hx + 1, hy, hair);
      px(hx + hw - 2, hy, hair);
      // 发髻
      rect(hx + 3, hy - 2, 2, 1, hair);
    } else {
      // 纶巾（诸葛亮式）
      rect(hx - 1, hy - 1, hw + 2, 2, colors.outfit);
      rect(hx, hy - 2, hw, 1, colors.outfitDark);
      // 头巾飘带
      px(hx - 1, hy + 1, colors.outfit);
      px(hx + hw, hy + 1, colors.outfit);
    }
  }

  // ---------- 五官 ----------

  function drawFace(px, rect, colors, mainStat, rng) {
    var hx = 8, hy = 4;

    // 眼睛 y=7
    var eyeY = hy + 3;
    var eyeStyle = Math.floor(rng() * 3);

    if (eyeStyle === 0) {
      // 普通眼
      px(hx + 2, eyeY, '#1a1a1a');
      px(hx + 5, eyeY, '#1a1a1a');
    } else if (eyeStyle === 1) {
      // 丹凤眼（细长）
      px(hx + 1, eyeY, '#1a1a1a');
      px(hx + 2, eyeY, '#1a1a1a');
      px(hx + 5, eyeY, '#1a1a1a');
      px(hx + 6, eyeY, '#1a1a1a');
    } else {
      // 大眼
      px(hx + 2, eyeY, '#1a1a1a');
      px(hx + 2, eyeY + 1, '#1a1a1a');
      px(hx + 5, eyeY, '#1a1a1a');
      px(hx + 5, eyeY + 1, '#1a1a1a');
    }

    // 眉毛 y=6
    var browY = hy + 2;
    px(hx + 1, browY, colors.hair);
    px(hx + 2, browY, colors.hair);
    px(hx + 5, browY, colors.hair);
    px(hx + 6, browY, colors.hair);

    // 鼻子 y=8
    px(hx + 3, hy + 4, colors.skinShadow);
    px(hx + 4, hy + 5, colors.skinShadow);

    // 嘴巴 y=10
    var mouthY = hy + 6;
    var mouthStyle = Math.floor(rng() * 3);
    if (mouthStyle === 0) {
      // 一字嘴
      rect(hx + 2, mouthY, 4, 1, '#8b4513');
    } else if (mouthStyle === 1) {
      // 微笑
      px(hx + 2, mouthY, '#8b4513');
      px(hx + 3, mouthY + 1, '#8b4513');
      px(hx + 4, mouthY + 1, '#8b4513');
      px(hx + 5, mouthY, '#8b4513');
    } else {
      // 严肃
      rect(hx + 3, mouthY, 2, 1, '#8b4513');
    }
  }

  // ---------- 胡须 ----------

  function drawFacialHair(px, rect, colors, template, rng) {
    var beardedGenerals = ['guanyu', 'zhangfei', 'caocao', 'zhoucang', 'xuchu',
                           'huangzhong', 'xiahoudun', 'zhangliao', 'luxun', 'guojia',
                           'liudian', 'hansui'];
    if (beardedGenerals.indexOf(template.id) < 0) return;

    var hair = colors.hair;
    var hx = 8, hy = 4, hw = 8;
    var beardType = Math.floor(rng() * 3);

    if (beardType === 0) {
      // 长须（关羽式）
      rect(hx + 2, hy + 7, 4, 2, hair);
      rect(hx + 3, hy + 9, 2, 2, hair);
    } else if (beardType === 1) {
      // 络腮胡（张飞式）
      rect(hx, hy + 6, hw, 4, hair);
      rect(hx + 1, hy + 10, hw - 2, 1, hair);
    } else {
      // 山羊胡
      rect(hx + 3, hy + 7, 2, 3, hair);
    }
  }

  // ---------- 武器 ----------

  function drawWeapon(px, rect, colors, weaponType, mainStat, rng) {
    var accent = colors.accent;
    var dark = '#3d2817';
    var metal = '#c0c0c0';
    var gold = '#f5c518';

    // 武器位置：身体右侧
    var handX = 17; // 右手位置
    var handY = 21;

    if (weaponType === 'polearm') {
      // 长柄武器（青龙偃月刀/方天画戟/蛇矛）
      // 杆
      for (var i = 0; i < 14; i++) {
        px(handX + 1, handY - i, dark);
      }
      // 刀刃
      px(handX + 1, handY - 14, metal);
      px(handX + 2, handY - 13, metal);
      px(handX + 2, handY - 12, metal);
      px(handX + 1, handY - 11, metal);
      // 金色装饰
      px(handX + 1, handY - 10, gold);
      px(handX + 1, handY - 3, gold);

    } else if (weaponType === 'sword') {
      // 剑
      // 剑身
      for (var j = 0; j < 10; j++) {
        px(handX + 1, handY - j, metal);
      }
      // 剑尖
      px(handX + 1, handY - 10, metal);
      px(handX + 1, handY - 11, '#e0e0e0');
      // 护手
      px(handX, handY, gold);
      px(handX + 1, handY, gold);
      px(handX + 2, handY, gold);
      // 剑柄
      px(handX + 1, handY + 1, dark);
      px(handX + 1, handY + 2, dark);

    } else if (weaponType === 'fan') {
      // 羽扇
      // 扇面
      px(handX, handY - 4, '#f5f5dc');
      px(handX + 1, handY - 5, '#f5f5dc');
      px(handX + 2, handY - 4, '#f5f5dc');
      px(handX + 1, handY - 4, '#f5f5dc');
      px(handX, handY - 3, '#f5f5dc');
      px(handX + 2, handY - 3, '#f5f5dc');
      // 扇柄
      px(handX + 1, handY - 2, dark);
      px(handX + 1, handY - 1, dark);
      px(handX + 1, handY, dark);

    } else if (weaponType === 'bow') {
      // 弓
      // 弓身（弧形）
      px(handX + 2, handY - 6, dark);
      px(handX + 3, handY - 5, dark);
      px(handX + 3, handY - 4, dark);
      px(handX + 3, handY - 3, dark);
      px(handX + 3, handY - 2, dark);
      px(handX + 3, handY - 1, dark);
      px(handX + 2, handY, dark);
      // 弓弦
      px(handX + 2, handY - 5, '#f5f5dc');
      px(handX + 2, handY - 4, '#f5f5dc');
      px(handX + 2, handY - 3, '#f5f5dc');
      px(handX + 2, handY - 2, '#f5f5dc');
      px(handX + 2, handY - 1, '#f5f5dc');
      // 箭
      px(handX - 2, handY - 3, metal);
      px(handX - 1, handY - 3, dark);
      px(handX, handY - 3, dark);
      px(handX + 1, handY - 3, dark);
    }
  }

  // ---------- 稀有度边框 ----------

  function drawRarityBorder(ctx, scale, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = scale;
    ctx.shadowColor = color;
    ctx.shadowBlur = 3 * scale;
    ctx.strokeRect(scale / 2, scale / 2, (WIDTH - 1) * scale, (HEIGHT - 1) * scale);
    ctx.shadowBlur = 0;
  }

  // ---------- 工具函数 ----------

  function hashString(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
      var char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  function seededRandom(seed) {
    var s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function shadeColor(color, percent) {
    var num = parseInt(color.replace('#', ''), 16);
    var amt = Math.round(2.55 * percent);
    var R = Math.max(0, Math.min(255, (num >> 16) + amt));
    var G = Math.max(0, Math.min(255, (num >> 8 & 0x00FF) + amt));
    var B = Math.max(0, Math.min(255, (num & 0x0000FF) + amt));
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }

  return {
    generate: generate,
    WIDTH: WIDTH,
    HEIGHT: HEIGHT
  };
})();
