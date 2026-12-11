/* ============================================================
   ui_settings.js - 设置页面 UI
   ============================================================ */

var UISettings = (function() {
  'use strict';

  function init() {
    bindEvents();
  }

  function bindEvents() {
    // 战斗速度设置
    var speedBtns = document.querySelectorAll('.speed-btn[data-speed]');
    for (var si = 0; si < speedBtns.length; si++) {
      (function(btn) {
        btn.addEventListener('click', function() {
          var speed = parseFloat(btn.getAttribute('data-speed'));
          State.setSetting('battleSpeed', speed);
          updateSpeedButtons();
          // 如果战斗 3D 场景存在，同步更新速度
          if (window.Battle3D && Battle3D.setSpeed) {
            Battle3D.setSpeed(speed);
          }
        });
      })(speedBtns[si]);
    }

    // 画质设置
    var qualityBtns = document.querySelectorAll('.quality-btn[data-quality]');
    for (var qi = 0; qi < qualityBtns.length; qi++) {
      (function(btn) {
        btn.addEventListener('click', function() {
          var quality = btn.getAttribute('data-quality');
          State.setSetting('graphicsQuality', quality);
          updateQualityButtons();
          UI.addLog('🖼️ 画质已设置为: ' + getQualityLabel(quality), 'system');
        });
      })(qualityBtns[qi]);
    }

    // 音效开关
    var soundToggle = Utils.$('#setting-sound');
    if (soundToggle) {
      soundToggle.addEventListener('change', function() {
        State.setSetting('soundEnabled', soundToggle.checked);
        UI.addLog('🔊 音效: ' + (soundToggle.checked ? '开启' : '关闭'), 'system');
      });
    }

    // 音乐开关
    var musicToggle = Utils.$('#setting-music');
    if (musicToggle) {
      musicToggle.addEventListener('change', function() {
        State.setSetting('musicEnabled', musicToggle.checked);
        UI.addLog('🎵 音乐: ' + (musicToggle.checked ? '开启' : '关闭'), 'system');
      });
    }

    // 性能监控开关
    var perfToggle = Utils.$('#setting-perf-monitor');
    if (perfToggle) {
      perfToggle.addEventListener('change', function() {
        State.setSetting('showPerfMonitor', perfToggle.checked);
        if (window.PerfMonitor && PerfMonitor.toggle) {
          PerfMonitor.toggle();
        }
        UI.addLog('📊 性能监控: ' + (perfToggle.checked ? '开启' : '关闭'), 'system');
      });
    }

    // 测试模式
    var testBtn = Utils.$('#btn-test-mode');
    if (testBtn) {
      testBtn.addEventListener('click', function() {
        if (confirm('确定启用测试模式？所有资源和武将将被拉满。')) {
          // 调用 main.js 里的测试模式函数
          if (window.Game && window.Game.enableTestMode) {
            window.Game.enableTestMode();
            UI.refreshAll();
          }
        }
      });
    }

    // 导出存档
    var exportBtn = Utils.$('#btn-export-save');
    if (exportBtn) {
      exportBtn.addEventListener('click', function() {
        var data = Save.exportSave();
        var textarea = document.createElement('textarea');
        textarea.value = data;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        UI.addLog('📋 存档已复制到剪贴板', 'system');
      });
    }

    // 导入存档
    var importBtn = Utils.$('#btn-import-save');
    if (importBtn) {
      importBtn.addEventListener('click', function() {
        var data = prompt('请粘贴存档数据：');
        if (data && data.trim()) {
          if (Save.importSave(data.trim())) {
            UI.addLog('✅ 存档导入成功，页面即将刷新', 'system');
            setTimeout(function() { location.reload(); }, 1000);
          } else {
            UI.addLog('❌ 存档导入失败，数据格式错误', 'system');
          }
        }
      });
    }

    // 重置存档
    var resetBtn = Utils.$('#btn-reset-save');
    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        if (confirm('确定重置存档？所有进度将丢失，不可恢复！')) {
          Save.clearSave();
          location.reload();
        }
      });
    }

    // 转生按钮
    var prestigeBtn = Utils.$('#btn-prestige');
    if (prestigeBtn) {
      prestigeBtn.addEventListener('click', function() {
        if (window.Prestige && Prestige.doPrestige()) {
          UI.addLog('🌟 转生成功！重新开始你的征程吧！', 'system');
          setTimeout(function() { location.reload(); }, 1500);
        }
      });
    }

    // 切换到设置页时刷新信息
    Events.on(Events.EVENT.TAB_CHANGED, function(data) {
      if (data.tab === 'settings') {
        refreshSettings();
        refreshInfo();
        refreshPrestigeInfo();
      }
    });
  }

  // 刷新设置面板状态
  function refreshSettings() {
    updateSpeedButtons();
    updateQualityButtons();

    var soundToggle = Utils.$('#setting-sound');
    if (soundToggle) soundToggle.checked = State.getSetting('soundEnabled');

    var musicToggle = Utils.$('#setting-music');
    if (musicToggle) musicToggle.checked = State.getSetting('musicEnabled');

    var perfToggle = Utils.$('#setting-perf-monitor');
    if (perfToggle) perfToggle.checked = State.getSetting('showPerfMonitor');
  }

  function updateSpeedButtons() {
    var currentSpeed = State.getSetting('battleSpeed') || 1;
    var btns = document.querySelectorAll('.speed-btn[data-speed]');
    for (var i = 0; i < btns.length; i++) {
      var speed = parseFloat(btns[i].getAttribute('data-speed'));
      if (Math.abs(speed - currentSpeed) < 0.01) {
        btns[i].classList.add('active');
      } else {
        btns[i].classList.remove('active');
      }
    }
  }

  function updateQualityButtons() {
    var currentQuality = State.getSetting('graphicsQuality') || 'medium';
    var btns = document.querySelectorAll('.quality-btn[data-quality]');
    for (var j = 0; j < btns.length; j++) {
      if (btns[j].getAttribute('data-quality') === currentQuality) {
        btns[j].classList.add('active');
      } else {
        btns[j].classList.remove('active');
      }
    }
  }

  function getQualityLabel(q) {
    var map = { low: '低', medium: '中', high: '高' };
    return map[q] || q;
  }

  function refreshPrestigeInfo() {
    var infoEl = Utils.$('#prestige-info');
    var btn = Utils.$('#btn-prestige');
    if (!infoEl || !window.Prestige) return;

    var info = Prestige.getPrestigeInfo();
    var state = State.getState();

    var html = '';
    html += '<div>当前周目: <strong style="color:var(--accent-gold);">第 ' + info.currentLevel + ' 周</strong> / ' + info.maxLevel + '</div>';
    html += '<div>永久属性加成: <strong style="color:var(--success);">+' + Math.floor(info.statBonus * 100) + '%</strong></div>';

    if (info.currentLevel < info.maxLevel) {
      html += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);">';
      html += '<div style="color:var(--text-primary);margin-bottom:4px;">下次转生奖励：</div>';
      html += '<div>• 属性加成: +' + Math.floor(info.nextStatBonus * 100) + '%（累计 +' + Math.floor((info.statBonus + info.nextStatBonus) * 100) + '%）</div>';
      html += '<div>• 💎 元宝 x' + info.gemReward + '</div>';
      html += '<div>• 💰 金币 x' + Utils.formatNumber(info.coinReward) + '</div>';
      html += '</div>';

      html += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);">';
      html += '<div style="color:var(--text-primary);margin-bottom:4px;">转生条件：</div>';
      var zoneOk = state.maxClearedZone >= info.requirements.zone;
      var levelOk = state.playerLevel >= info.requirements.playerLevel;
      html += '<div style="color:' + (zoneOk ? 'var(--success)' : 'var(--text-dim)') + ';">' + (zoneOk ? '✅' : '⬜') + ' 通关第 ' + info.requirements.zone + ' 章（当前: ' + state.maxClearedZone + '）</div>';
      html += '<div style="color:' + (levelOk ? 'var(--success)' : 'var(--text-dim)') + ';">' + (levelOk ? '✅' : '⬜') + ' 主帅等级 ≥ ' + info.requirements.playerLevel + '（当前: ' + state.playerLevel + '）</div>';
      html += '</div>';
    } else {
      html += '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);color:var(--accent-gold);">';
      html += '🏆 已达最高周目！';
      html += '</div>';
    }

    infoEl.innerHTML = html;

    // 更新按钮状态
    if (btn) {
      btn.disabled = !info.canPrestige;
      if (info.currentLevel >= info.maxLevel) {
        btn.textContent = '已满周目';
        btn.disabled = true;
      }
    }
  }

  function refreshInfo() {
    var state = State.getState();

    var playTimeEl = Utils.$('#play-time-info');
    if (playTimeEl && state.playTime) {
      playTimeEl.textContent = '游戏时长: ' + Utils.formatTime(state.playTime / 1000);
    }

    var saveTimeEl = Utils.$('#save-time-info');
    if (saveTimeEl && state.lastSaveTime) {
      var d = new Date(state.lastSaveTime);
      saveTimeEl.textContent = '上次保存: ' +
        d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0') + ' ' +
        String(d.getHours()).padStart(2, '0') + ':' +
        String(d.getMinutes()).padStart(2, '0');
    }
  }

  return {
    init: init,
    refreshInfo: refreshInfo
  };
})();
