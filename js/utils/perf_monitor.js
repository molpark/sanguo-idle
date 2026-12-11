/* ============================================================
   perf_monitor.js - 性能监控工具
   实时显示 FPS、内存使用、DOM 节点数
   ============================================================ */

var PerfMonitor = (function() {
  'use strict';

  var container = null;
  var fpsEl = null;
  var memEl = null;
  var domEl = null;
  var isRunning = false;

  // FPS 计算
  var frameCount = 0;
  var lastFpsTime = 0;
  var currentFps = 0;
  var rafId = null;

  // 内存采样
  var lastMemTime = 0;
  var currentMem = 0;

  // DOM 采样（节流）
  var lastDomTime = 0;
  var currentDom = 0;

  function init() {
    // 检查设置中是否开启
    if (!State.getSetting('showPerfMonitor')) return;
    show();
  }

  function show() {
    if (isRunning) return;

    createElements();
    isRunning = true;
    lastFpsTime = performance.now();
    loop();
  }

  function hide() {
    if (!isRunning) return;

    isRunning = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (container && container.parentNode) {
      container.parentNode.removeChild(container);
    }
    container = null;
    fpsEl = null;
    memEl = null;
    domEl = null;
  }

  function toggle() {
    if (isRunning) {
      hide();
    } else {
      show();
    }
  }

  function createElements() {
    if (container) return;

    container = document.createElement('div');
    container.id = 'perf-monitor';
    container.className = 'perf-monitor';
    container.innerHTML =
      '<div class="perf-item" id="perf-fps">FPS: --</div>' +
      '<div class="perf-item" id="perf-mem">MEM: --</div>' +
      '<div class="perf-item" id="perf-dom">DOM: --</div>';

    document.body.appendChild(container);

    fpsEl = document.getElementById('perf-fps');
    memEl = document.getElementById('perf-mem');
    domEl = document.getElementById('perf-dom');
  }

  function loop() {
    if (!isRunning) return;

    var now = performance.now();
    frameCount++;

    // 每秒更新一次 FPS
    if (now - lastFpsTime >= 1000) {
      currentFps = Math.round(frameCount * 1000 / (now - lastFpsTime));
      frameCount = 0;
      lastFpsTime = now;

      if (fpsEl) {
        fpsEl.textContent = 'FPS: ' + currentFps;
        fpsEl.className = 'perf-item ' + getFpsClass(currentFps);
      }
    }

    // 每 2 秒更新一次内存
    if (now - lastMemTime >= 2000) {
      lastMemTime = now;
      updateMemory();
    }

    // 每 3 秒更新一次 DOM 节点数
    if (now - lastDomTime >= 3000) {
      lastDomTime = now;
      updateDomCount();
    }

    rafId = requestAnimationFrame(loop);
  }

  function getFpsClass(fps) {
    if (fps >= 55) return 'fps-good';
    if (fps >= 30) return 'fps-ok';
    return 'fps-bad';
  }

  function updateMemory() {
    if (!memEl) return;

    // Chrome 支持 performance.memory
    if (performance.memory && performance.memory.usedJSHeapSize) {
      var usedMB = (performance.memory.usedJSHeapSize / 1048576).toFixed(1);
      var totalMB = (performance.memory.jsHeapSizeLimit / 1048576).toFixed(0);
      currentMem = usedMB;
      memEl.textContent = 'MEM: ' + usedMB + 'MB / ' + totalMB + 'MB';
      memEl.className = 'perf-item ' + getMemClass(usedMB, totalMB);
    } else {
      memEl.textContent = 'MEM: N/A';
      memEl.className = 'perf-item';
    }
  }

  function getMemClass(usedMB, totalMB) {
    var ratio = usedMB / totalMB;
    if (ratio < 0.5) return 'mem-good';
    if (ratio < 0.8) return 'mem-ok';
    return 'mem-bad';
  }

  function updateDomCount() {
    if (!domEl) return;

    var count = document.getElementsByTagName('*').length;
    currentDom = count;
    domEl.textContent = 'DOM: ' + count;
    domEl.className = 'perf-item ' + getDomClass(count);
  }

  function getDomClass(count) {
    if (count < 1500) return 'dom-good';
    if (count < 3000) return 'dom-ok';
    return 'dom-bad';
  }

  function getFps() { return currentFps; }
  function getMemoryMB() { return currentMem; }
  function getDomCount() { return currentDom; }

  return {
    init: init,
    show: show,
    hide: hide,
    toggle: toggle,
    getFps: getFps,
    getMemoryMB: getMemoryMB,
    getDomCount: getDomCount,
    isRunning: function() { return isRunning; }
  };
})();
