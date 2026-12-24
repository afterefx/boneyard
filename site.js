// Theme switch, domino drawing, and the short hand on the home page.
(function () {
  'use strict';

  var root = document.documentElement;
  var toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.addEventListener('click', function () {
    var dark = root.getAttribute('data-theme') !== 'dark';
    if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    try { localStorage.setItem('boneyard-theme', dark ? 'dark' : 'light'); } catch (e) {}
  });

  // Dominoes, drawn like the app's DominoTile.swift. One unit is the width of a tile.
  var COLORS = ['#3F5560', '#1673B1', '#2F7D3B', '#CB2F5E', '#7A4A35', '#C24A15', '#17508A'];
  var PIPS = [
    [], [[.5, .5]], [[.25, .3], [.75, .7]], [[.25, .25], [.5, .5], [.75, .75]],
    [[.25, .25], [.75, .25], [.25, .75], [.75, .75]],
    [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]],
    [[.25, .2], [.75, .2], [.25, .5], [.75, .5], [.25, .8], [.75, .8]]
  ];

  function pips(value, top, color) {
    return PIPS[value].map(function (p) {
      return '<circle cx="' + (.1 + p[0] * .8) + '" cy="' + (top + .1 + p[1] * .8) + '" r=".09" fill="' + (color || COLORS[value]) + '"/>';
    }).join('');
  }

  /** A standing tile in a 1 by 2 box, `a` on top. */
  function tile(a, b) {
    return '<rect width="1" height="2" rx=".2" fill="#D9D5CD"/>' +
      '<rect width="1" height="1.95" rx=".2" fill="#FFFBF2"/>' +
      '<path d="M.14 1H.86" stroke="#D3CFC7" stroke-width=".035" stroke-linecap="round"/>' +
      '<circle cx=".5" cy="1" r=".055" fill="#C79A3B"/>' + pips(a, 0) + pips(b, .95);
  }

  function standing(a, b) { return '<svg viewBox="0 0 1 2" aria-hidden="true">' + tile(a, b) + '</svg>'; }
  function lying(a, b) {
    return '<svg viewBox="0 0 2 1" aria-hidden="true"><g transform="translate(0 1) rotate(-90)">' + tile(a, b) + '</g></svg>';
  }

  // <span class="tile" data-tile="64">6-4</span>
  document.querySelectorAll('[data-tile]').forEach(function (el) {
    var t = el.getAttribute('data-tile');
    var label = el.textContent;
    el.innerHTML = (el.classList.contains('flat') ? lying : standing)(+t[0], +t[1]);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', label);
  });

  // The 14 rounds: a double painted in its own color.
  document.querySelectorAll('[data-round]').forEach(function (el) {
    var v = +el.getAttribute('data-round');
    el.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 1 2" aria-hidden="true"><rect width="1" height="2" rx=".2" fill="' + COLORS[v] + '"/>' +
      '<path d="M.14 1H.86" stroke="#fff" stroke-opacity=".3" stroke-width=".035" stroke-linecap="round"/>' +
      pips(v, 0, '#FFFBF2') + pips(v, 1, '#FFFBF2') + '</svg>');
  });

  // ---- The hand on the home page ----
  var board = document.getElementById('board');
  if (!board) return;
  var hand = document.getElementById('hand');
  var turn = document.getElementById('turn');

  // [end that touches the chain, other end, center x, center y, rotation]
  var MINE = [[6, 4, 0, 2, 0], [4, 1, 1.5, 2.5, -90], [1, 5, 3.5, 2.5, -90], [5, 5, 5, 2.5, 0]];
  var ENDS = [[0, 1.5], [1, 2.5], [3, 2.5], [5, 2.5]];
  var OTHERS = [
    [[6, 2, -1.5, 0, 90], [2, 2, -3, 0, 0], [2, 3, -3, 2, 0]],
    [[6, 3, 0, -2, 180], [3, 3, 0, -3.5, 90], [3, 1, -2, -3.5, 90]],
    [[6, 5, 1.5, 0, -90], [5, 4, 2, -1.5, 180], [4, 2, 3.5, -2, -90]]
  ];
  // Name, position, and which way the text runs.
  var SEATS = [['Rosa', -3.45, -1.75], ['Walt', 1.3, -3.6], ['June', 2.8, .05], ['You', -1.95, 2.35]];
  var DEALT = [2, 0, 3, 1];
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var done, timers = [];

  function place(t) {
    return '<g transform="translate(' + t[2] + ' ' + t[3] + ') rotate(' + t[4] + ') translate(-.5 -1)"><g class="placed">' + tile(t[0], t[1]) + '</g></g>';
  }

  function drawSeats(played) {
    board.querySelector('.seats').innerHTML = SEATS.map(function (s, i) {
      var bars = '';
      for (var n = 0; n < 4 - played[i]; n++) bars += '<rect class="left" x="' + (s[1] + n * .2) + '" y="' + (s[2] + .16) + '" width=".14" height=".28" rx=".04"/>';
      return '<text x="' + s[1] + '" y="' + s[2] + '">' + s[0] + '</text>' + bars;
    }).join('');
  }

  function drawEnd() {
    var e = ENDS[done];
    board.querySelector('.end').innerHTML = !e ? '' :
      '<rect x="' + (e[0] - .38) + '" y="' + (e[1] - .38) + '" width=".76" height=".76" rx=".2"/>' +
      '<text x="' + e[0] + '" y="' + (e[1] + .18) + '">' + MINE[done][0] + '</text>';
  }

  function add(t) { board.querySelector('.tiles').insertAdjacentHTML('beforeend', place(t)); }

  function name(i) { return Math.max(MINE[i][0], MINE[i][1]) + '-' + Math.min(MINE[i][0], MINE[i][1]); }

  /** How many tiles each opponent has played since the start: they knock on the third turn. */
  function others(turns) { return Math.max(0, Math.min(2, turns)); }

  function play(i, button) {
    if (hand.getAttribute('aria-busy') === 'true') return;
    var need = MINE[done][0];
    if (i !== done) {
      turn.textContent = 'The ' + name(i) + ' has no ' + need + '. Try another tile.';
      button.classList.remove('no'); void button.offsetWidth; button.classList.add('no');
      return;
    }
    var hadFocus = document.activeElement === button;
    add(MINE[i]);
    // Its slot stays empty, so the other tiles stay where they are.
    var slot = document.createElement('span');
    slot.className = 'slot';
    button.replaceWith(slot);
    done++;
    drawEnd();
    drawSeats([others(done - 1), others(done - 1), others(done - 1), done]);
    if (done === MINE.length) {
      turn.textContent = 'You’re out, so you score 0. The others score the dots they still hold.';
      hand.innerHTML = '<button type="button" class="again">Play it again</button>';
      hand.firstChild.addEventListener('click', function () { deal(true); });
      if (hadFocus) hand.firstChild.focus();
      return;
    }
    if (hadFocus) hand.querySelector('button').focus();
    if (done > 2) {
      turn.textContent = 'Nothing fits for the others, so all three knock. You need a ' + MINE[done][0] + '.';
      return;
    }
    hand.setAttribute('aria-busy', 'true');
    turn.textContent = 'Rosa, Walt and June play on their own chains.';
    var gap = calm.matches ? 0 : 380;
    OTHERS.forEach(function (chain, seat) {
      timers.push(setTimeout(function () {
        add(chain[done]);
        drawSeats([0, 1, 2].map(function (s) { return s <= seat ? done : done - 1; }).concat(done));
      }, gap * (seat + 1)));
    });
    timers.push(setTimeout(function () {
      hand.removeAttribute('aria-busy');
      turn.textContent = 'Your turn. Your chain needs a ' + MINE[done][0] + ' now.';
    }, gap * 4));
  }

  function deal(focus) {
    timers.forEach(clearTimeout); timers = [];
    done = 0;
    board.innerHTML = '<g class="tiles">' + [[6, 6, 0, 0, 0]].concat(OTHERS.map(function (c) { return c[0]; })).map(place).join('') + '</g><g class="seats"></g><g class="end"></g>';
    drawSeats([0, 0, 0, 0]);
    drawEnd();
    turn.textContent = 'Your chain needs a 6. Tap a tile.';
    hand.removeAttribute('aria-busy');
    hand.innerHTML = '';
    DEALT.forEach(function (i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile-button';
      b.setAttribute('aria-label', 'Play the ' + name(i));
      b.innerHTML = standing(MINE[i][0], MINE[i][1]);
      b.addEventListener('click', function () { play(i, b); });
      hand.appendChild(b);
    });
    if (focus) hand.firstChild.focus();
  }
  deal(false);
}());
