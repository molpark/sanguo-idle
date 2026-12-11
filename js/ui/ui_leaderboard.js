/* ============================================================
   ui_leaderboard.js - 排行榜 UI
   ============================================================ */

var UILeaderboard = (function() {
  'use strict';

  var currentType = 'power';

  function init() {
    bindEvents();
  }

  function bindEvents() {
    // 排行榜标签切换
    var tabs = document.querySelectorAll('.lb-tab');
    for (var i = 0; i < tabs.length; i++) {
      (function(tab) {
        tab.addEventListener('click', function() {
          var type = tab.getAttribute('data-type');
          currentType = type;
          updateTabActive();
          renderLeaderboard();
        });
      })(tabs[i]);
    }

    // 切换到排行榜标签页时刷新
    Events.on(Events.EVENT.TAB_CHANGED, function(data) {
      if (data.tab === 'leaderboard') {
        renderLeaderboard();
      }
    });
  }

  function updateTabActive() {
    var tabs = document.querySelectorAll('.lb-tab');
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute('data-type') === currentType) {
        tabs[i].classList.add('active');
      } else {
        tabs[i].classList.remove('active');
      }
    }
  }

  function renderLeaderboard() {
    if (!window.Leaderboard) return;

    var listEl = document.getElementById('leaderboard-list');
    var mineEl = document.getElementById('leaderboard-mine');
    if (!listEl || !mineEl) return;

    var data = Leaderboard.getLeaderboard(currentType);
    var list = data.list;

    listEl.innerHTML = '';

    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var div = document.createElement('div');
      div.className = 'lb-item' + (item.isPlayer ? ' is-player' : '');

      var rankClass = '';
      if (item.rank === 1) rankClass = ' rank-1';
      else if (item.rank === 2) rankClass = ' rank-2';
      else if (item.rank === 3) rankClass = ' rank-3';

      div.innerHTML =
        '<div class="lb-rank' + rankClass + '">' + item.rank + '</div>' +
        '<div class="lb-name">' + item.name + (item.isPlayer ? ' (我)' : '') + '</div>' +
        '<div class="lb-value">' + Leaderboard.formatValue(currentType, item.value) + '</div>';

      listEl.appendChild(div);
    }

    // 我的排名
    mineEl.innerHTML =
      '<div class="lb-mine-item">' +
      '  <div>' +
      '    <div class="lb-mine-label">我的排名</div>' +
      '    <div class="lb-mine-rank">第 ' + data.playerRank + ' 名</div>' +
      '  </div>' +
      '  <div class="lb-mine-value">' + Leaderboard.formatValue(currentType, data.playerValue) + '</div>' +
      '</div>';
  }

  return {
    init: init,
    render: renderLeaderboard
  };

})();
