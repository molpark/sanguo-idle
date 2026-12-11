/* ============================================================
   ui_tutorial.js - 新手引导
   首次进入游戏的步骤提示，高亮 + 气泡引导
   ============================================================ */

var UITutorial = (function() {
  'use strict';

  var STORAGE_KEY = 'sanguo_tutorial_done';
  var currentStep = 0;
  var steps = [];
  var overlay = null;
  var highlight = null;
  var tooltip = null;
  var isActive = false;

  // 引导步骤配置
  var TUTORIAL_STEPS = [
    {
      id: 'welcome',
      title: '欢迎来到三国·挂机版',
      desc: '这是一款轻松休闲的三国挂机游戏。让我带你快速了解一下游戏的核心玩法吧！',
      target: null,
      position: 'center',
      action: null
    },
    {
      id: 'idle',
      title: '🏠 内政系统',
      desc: '在内政线中，你可以安排武将执行各种任务：耕种获得铜钱、练兵提升经验、经商获取元宝。挂机也能获得收益哦！',
      target: '#nav-idle',
      position: 'right',
      action: function() { UI.switchTab('idle'); }
    },
    {
      id: 'generals',
      title: '👥 武将管理',
      desc: '在武将页面可以查看和管理你的武将。升级、升星、觉醒都在这里进行。强力的武将是征战天下的基础！',
      target: '#nav-generals',
      position: 'right',
      action: function() { UI.switchTab('generals'); }
    },
    {
      id: 'battle',
      title: '⚔️ 出征讨伐',
      desc: '出征是游戏的核心玩法！选择章节和关卡，击败敌人获取奖励。随着进度推进，敌人会越来越强哦。',
      target: '#nav-battle',
      position: 'right',
      action: function() { UI.switchTab('battle'); }
    },
    {
      id: 'recruit',
      title: '🎯 招贤纳士',
      desc: '在招贤馆中可以招募新武将。积攒元宝，抽取强力武将加入你的阵容吧！',
      target: '#nav-recruit',
      position: 'right',
      action: function() { UI.switchTab('recruit'); }
    },
    {
      id: 'formation',
      title: '🎖️ 排兵布阵',
      desc: '在武将页面的阵容中，你可以调整上阵武将和站位。合理的阵容搭配能让你以弱胜强！',
      target: '#nav-generals',
      position: 'right',
      action: function() { UI.switchTab('generals'); }
    },
    {
      id: 'achievements',
      title: '🏆 成就系统',
      desc: '完成各种成就可以获得丰厚奖励。记得经常来看看有没有可以领取的成就哦！',
      target: '#nav-achievements',
      position: 'right',
      action: function() { UI.switchTab('achievements'); }
    },
    {
      id: 'settings',
      title: '⚙️ 设置与存档',
      desc: '在设置中可以调整战斗速度、画质等选项。还可以导入导出存档，防止进度丢失！',
      target: '#nav-settings',
      position: 'right',
      action: function() { UI.switchTab('settings'); }
    },
    {
      id: 'done',
      title: '🎉 引导完成',
      desc: '恭喜你已经了解了游戏的基本玩法！现在开始你的三国征程吧！\n\n小提示：游戏是挂机类的，即使关闭页面也会持续获得收益哦~',
      target: null,
      position: 'center',
      action: null
    }
  ];

  function init() {
    // 检查是否已完成引导
    if (isTutorialDone()) return;

    // 等待游戏初始化完成后开始引导
    setTimeout(function() {
      startTutorial();
    }, 800);
  }

  function isTutorialDone() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function markTutorialDone() {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch (e) {
      // ignore
    }
  }

  function resetTutorial() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // ignore
    }
  }

  function startTutorial() {
    if (isActive) return;

    steps = TUTORIAL_STEPS;
    currentStep = 0;

    createElements();
    isActive = true;
    overlay.classList.add('active');

    showStep(0);
  }

  function createElements() {
    if (overlay) return;

    // 遮罩层
    overlay = document.createElement('div');
    overlay.className = 'tutorial-overlay';
    overlay.id = 'tutorial-overlay';

    // 高亮框
    highlight = document.createElement('div');
    highlight.className = 'tutorial-highlight';
    highlight.id = 'tutorial-highlight';

    // 提示气泡
    tooltip = document.createElement('div');
    tooltip.className = 'tutorial-tooltip';
    tooltip.id = 'tutorial-tooltip';

    overlay.appendChild(highlight);
    overlay.appendChild(tooltip);
    document.body.appendChild(overlay);

    // 点击遮罩层不关闭（防止误触）
    overlay.addEventListener('click', function(e) {
      e.stopPropagation();
    });
  }

  function showStep(index) {
    if (index < 0 || index >= steps.length) return;

    currentStep = index;
    var step = steps[index];

    // 执行步骤动作（如切换 tab）
    if (step.action && typeof step.action === 'function') {
      try {
        step.action();
      } catch (e) {
        console.warn('Tutorial step action failed:', e);
      }
    }

    // 延迟一下，等 tab 切换完成后再定位
    setTimeout(function() {
      positionStep(step);
    }, 100);
  }

  function positionStep(step) {
    var targetEl = step.target ? document.querySelector(step.target) : null;

    if (targetEl && step.position !== 'center') {
      // 有目标元素：高亮 + 气泡
      var rect = targetEl.getBoundingClientRect();
      var padding = 6;

      // 高亮框
      highlight.style.display = 'block';
      highlight.style.left = (rect.left - padding) + 'px';
      highlight.style.top = (rect.top - padding) + 'px';
      highlight.style.width = (rect.width + padding * 2) + 'px';
      highlight.style.height = (rect.height + padding * 2) + 'px';

      // 气泡位置
      positionTooltip(rect, step.position);
    } else {
      // 无目标元素：居中显示
      highlight.style.display = 'none';
      tooltip.style.left = '50%';
      tooltip.style.top = '50%';
      tooltip.style.transform = 'translate(-50%, -50%)';
      tooltip.className = 'tutorial-tooltip';
    }

    // 更新气泡内容
    renderTooltipContent(step);
  }

  function positionTooltip(targetRect, position) {
    tooltip.className = 'tutorial-tooltip position-' + position;

    var tooltipWidth = 300;
    var tooltipHeight = 150; // 估算
    var gap = 12;

    var left, top;

    switch (position) {
      case 'top':
        left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
        top = targetRect.top - tooltipHeight - gap;
        break;
      case 'bottom':
        left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
        top = targetRect.bottom + gap;
        break;
      case 'left':
        left = targetRect.left - tooltipWidth - gap;
        top = targetRect.top + targetRect.height / 2 - tooltipHeight / 2;
        break;
      case 'right':
        left = targetRect.right + gap;
        top = targetRect.top + targetRect.height / 2 - tooltipHeight / 2;
        break;
      default:
        left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
        top = targetRect.bottom + gap;
    }

    // 边界检测
    var viewportWidth = window.innerWidth;
    var viewportHeight = window.innerHeight;

    if (left < 10) left = 10;
    if (left + tooltipWidth > viewportWidth - 10) {
      left = viewportWidth - tooltipWidth - 10;
    }
    if (top < 10) top = 10;
    if (top + tooltipHeight > viewportHeight - 10) {
      top = viewportHeight - tooltipHeight - 10;
    }

    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
    tooltip.style.transform = 'none';
  }

  function renderTooltipContent(step) {
    var stepNum = currentStep + 1;
    var totalSteps = steps.length;
    var isFirst = currentStep === 0;
    var isLast = currentStep === steps.length - 1;

    var html = '';

    html += '<div class="tutorial-step">第 ' + stepNum + ' / ' + totalSteps + ' 步</div>';
    html += '<div class="tutorial-title">' + step.title + '</div>';
    html += '<div class="tutorial-desc">' + step.desc.replace(/\n/g, '<br>') + '</div>';
    html += '<div class="tutorial-actions">';

    if (!isFirst && !isLast) {
      html += '<button class="tutorial-skip" id="tutorial-skip-btn">跳过引导</button>';
    } else {
      html += '<span></span>';
    }

    html += '<div class="tutorial-btns">';

    if (!isFirst) {
      html += '<button class="tutorial-btn" id="tutorial-prev-btn">上一步</button>';
    }

    if (isLast) {
      html += '<button class="tutorial-btn primary" id="tutorial-next-btn">开始游戏</button>';
    } else {
      html += '<button class="tutorial-btn primary" id="tutorial-next-btn">下一步</button>';
    }

    html += '</div></div>';

    tooltip.innerHTML = html;

    // 绑定事件
    var nextBtn = document.getElementById('tutorial-next-btn');
    var prevBtn = document.getElementById('tutorial-prev-btn');
    var skipBtn = document.getElementById('tutorial-skip-btn');

    if (nextBtn) {
      nextBtn.addEventListener('click', function() {
        if (currentStep < steps.length - 1) {
          showStep(currentStep + 1);
        } else {
          finishTutorial();
        }
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function() {
        if (currentStep > 0) {
          showStep(currentStep - 1);
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', function() {
        finishTutorial();
      });
    }
  }

  function finishTutorial() {
    if (!isActive) return;

    isActive = false;
    markTutorialDone();

    if (overlay) {
      overlay.classList.remove('active');
      setTimeout(function() {
        if (overlay && overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
        overlay = null;
        highlight = null;
        tooltip = null;
      }, 300);
    }
  }

  // 窗口大小变化时重新定位
  function handleResize() {
    if (!isActive || !steps[currentStep]) return;
    positionStep(steps[currentStep]);
  }

  window.addEventListener('resize', handleResize);

  return {
    init: init,
    startTutorial: startTutorial,
    resetTutorial: resetTutorial,
    isTutorialDone: isTutorialDone
  };
})();
