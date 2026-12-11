(function () {
  'use strict';

  var entries = window.PORTAL_ENTRIES || [];
  var meta = window.PORTAL_META || { counts: {}, categories: [] };
  var state = { query: '', category: '全部' };

  var KIND_LABEL = {
    demo: '可运行示例',
    doc: '文档',
    note: '笔记',
    code: '源码',
    missing: '待核对'
  };

  var search = document.getElementById('search');
  var chips = document.getElementById('chips');
  var list = document.getElementById('list');
  var empty = document.getElementById('empty');
  var count = document.getElementById('count');

  function normalize(s) {
    return (s || '').toLowerCase().replace(/\s+/g, '');
  }

  function renderChips() {
    var names = ['全部'].concat(meta.categories || []);
    chips.innerHTML = '';
    names.forEach(function (name) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.category === name ? ' active' : '');
      btn.textContent = name;
      btn.addEventListener('click', function () {
        state.category = name;
        renderChips();
        renderList();
      });
      chips.appendChild(btn);
    });
  }

  function matches(entry) {
    var catOk = state.category === '全部' || entry.category === state.category;
    var q = normalize(state.query);
    var textOk = !q || normalize(entry.title + entry.path + entry.category).indexOf(q) !== -1;
    return catOk && textOk;
  }

  function renderList() {
    var visible = entries.filter(matches);
    count.textContent = '共 ' + visible.length + ' 条';

    var groups = {};
    visible.forEach(function (e) {
      (groups[e.category] = groups[e.category] || []).push(e);
    });

    list.innerHTML = '';
    Object.keys(groups).forEach(function (category) {
      var section = document.createElement('section');
      section.className = 'group';

      var h2 = document.createElement('h2');
      h2.textContent = category + ' · ' + groups[category].length;
      section.appendChild(h2);

      var grid = document.createElement('div');
      grid.className = 'grid';

      groups[category].forEach(function (e) {
        var card = document.createElement('a');
        card.className = 'card';
        card.href = e.href;
        card.target = e.href.indexOf('https://') === 0 ? '_blank' : '_self';
        if (card.target === '_blank') card.rel = 'noopener noreferrer';

        var h3 = document.createElement('h3');
        h3.textContent = e.title;

        var metaRow = document.createElement('div');
        metaRow.className = 'meta';
        var tag = document.createElement('span');
        tag.className = 'tag ' + e.kind;
        tag.textContent = KIND_LABEL[e.kind] || e.kind;
        metaRow.appendChild(tag);

        var path = document.createElement('div');
        path.className = 'path';
        path.textContent = e.path;

        card.appendChild(h3);
        card.appendChild(metaRow);
        card.appendChild(path);
        grid.appendChild(card);
      });

      section.appendChild(grid);
      list.appendChild(section);
    });

    empty.style.display = visible.length ? 'none' : 'block';
  }

  search.addEventListener('input', function () {
    state.query = search.value;
    renderList();
  });

  document.getElementById('stat-total').textContent = entries.length;
  document.getElementById('stat-demo').textContent = meta.counts.demo || 0;
  document.getElementById('stat-note').textContent =
    (meta.counts.note || 0) + (meta.counts.doc || 0) + (meta.counts.code || 0);
  document.getElementById('stat-cat').textContent = (meta.categories || []).length;

  renderChips();
  renderList();
})();
