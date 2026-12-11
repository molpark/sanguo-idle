/* ============================================================
   utils.js - 工具函数库
   ============================================================ */

var Utils = (function() {
  'use strict';

  // ---------- 随机数 ----------
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // 按权重随机选择 { key: weight }
  function weightedRandom(weightMap) {
    var total = 0;
    for (var key in weightMap) {
      if (weightMap.hasOwnProperty(key)) {
        total += weightMap[key];
      }
    }
    if (total <= 0) return null;

    var r = Math.random() * total;
    var acc = 0;
    for (var k in weightMap) {
      if (weightMap.hasOwnProperty(k)) {
        acc += weightMap[k];
        if (r < acc) return k;
      }
    }
    return null;
  }

  // 概率判定（0~1）
  function chance(probability) {
    return Math.random() < probability;
  }

  // ---------- 数值格式化 ----------
  function formatNumber(num) {
    if (num === undefined || num === null) return '0';
    num = Math.floor(num);
    if (num >= 100000000) {
      return (num / 100000000).toFixed(2) + '亿';
    }
    if (num >= 10000) {
      return (num / 10000).toFixed(2) + '万';
    }
    return num.toString();
  }

  // 时间格式化（秒 → 时分秒）
  function formatTime(seconds) {
    seconds = Math.max(0, Math.floor(seconds));
    if (seconds < 60) return seconds + '秒';
    if (seconds < 3600) {
      var m = Math.floor(seconds / 60);
      var s = seconds % 60;
      return m + '分' + (s > 0 ? s + '秒' : '');
    }
    var h = Math.floor(seconds / 3600);
    var m = Math.floor((seconds % 3600) / 60);
    return h + '小时' + (m > 0 ? m + '分' : '');
  }

  // 短时间格式（MM:SS 或 HH:MM:SS）
  function formatTimeShort(seconds) {
    seconds = Math.max(0, Math.floor(seconds));
    var h = Math.floor(seconds / 3600);
    var m = Math.floor((seconds % 3600) / 60);
    var s = seconds % 60;
    var pad = function(n) { return n < 10 ? '0' + n : n; };
    if (h > 0) return h + ':' + pad(m) + ':' + pad(s);
    return pad(m) + ':' + pad(s);
  }

  // ---------- 数值计算 ----------
  // 限制范围
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // 线性插值
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // 等级经验公式（通用：升级所需经验 = base * level^factor）
  function xpForLevel(level, base, factor) {
    base = base || 100;
    factor = factor || 1.5;
    return Math.floor(base * Math.pow(level, factor));
  }

  // ---------- 深拷贝 ----------
  function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
      return obj.map(function(item) { return deepClone(item); });
    }
    var result = {};
    for (var key in obj) {
      if (obj.hasOwnProperty(key)) {
        result[key] = deepClone(obj[key]);
      }
    }
    return result;
  }

  // ---------- 数组操作 ----------
  function shuffle(arr) {
    var result = arr.slice();
    for (var i = result.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = result[i];
      result[i] = result[j];
      result[j] = temp;
    }
    return result;
  }

  // 从数组随机选一个
  function pickRandom(arr) {
    if (!arr || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ---------- DOM 工具 ----------
  function $(selector) {
    return document.querySelector(selector);
  }

  function $$(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  // 创建元素
  function createEl(tag, className, parent) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (parent) parent.appendChild(el);
    return el;
  }

  // ---------- 存储工具 ----------
  // Base64 编码/解码（用于存档导入导出）
  function encodeBase64(str) {
    try {
      return btoa(unescape(encodeURIComponent(str)));
    } catch (e) {
      return '';
    }
  }

  function decodeBase64(str) {
    try {
      return decodeURIComponent(escape(atob(str)));
    } catch (e) {
      return '';
    }
  }

  // ---------- 稀有度工具 ----------
  var RARITY_ORDER = ['N', 'R', 'SR', 'SSR', 'UR'];

  function rarityIndex(rarity) {
    return RARITY_ORDER.indexOf(rarity);
  }

  function rarityCompare(a, b) {
    return rarityIndex(b) - rarityIndex(a);
  }

  function rarityClass(rarity) {
    return 'rarity-' + rarity.toLowerCase();
  }

  function rarityBgClass(rarity) {
    return 'rarity-bg-' + rarity.toLowerCase();
  }

  // ---------- 生成唯一ID ----------
  function uid(prefix) {
    prefix = prefix || 'id';
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
  }

  // ---------- 防抖 ----------
  function debounce(fn, delay) {
    var timer = null;
    return function() {
      var args = arguments;
      var context = this;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function() {
        fn.apply(context, args);
      }, delay);
    };
  }

  // ---------- 节流 ----------
  function throttle(fn, interval) {
    var lastTime = 0;
    return function() {
      var now = Date.now();
      if (now - lastTime >= interval) {
        lastTime = now;
        fn.apply(this, arguments);
      }
    };
  }

  return {
    rand: rand,
    randInt: randInt,
    weightedRandom: weightedRandom,
    chance: chance,
    formatNumber: formatNumber,
    formatTime: formatTime,
    formatTimeShort: formatTimeShort,
    clamp: clamp,
    lerp: lerp,
    xpForLevel: xpForLevel,
    deepClone: deepClone,
    shuffle: shuffle,
    pickRandom: pickRandom,
    $: $,
    $$: $$,
    createEl: createEl,
    encodeBase64: encodeBase64,
    decodeBase64: decodeBase64,
    RARITY_ORDER: RARITY_ORDER,
    rarityIndex: rarityIndex,
    rarityCompare: rarityCompare,
    rarityClass: rarityClass,
    rarityBgClass: rarityBgClass,
    uid: uid,
    debounce: debounce,
    throttle: throttle
  };
})();
