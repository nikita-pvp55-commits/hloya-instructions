(function () {
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  if (tg) {
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor('#120308');
      tg.setBackgroundColor('#120308');
    } catch (_) {}
  }

  const config = window.APP_CONFIG || {};
  const instructions = Array.isArray(window.INSTRUCTIONS) ? window.INSTRUCTIONS : [];

  const botAvatar = document.getElementById('botAvatar');
  const botAvatarFallback = document.getElementById('botAvatarFallback');
  if (config.botAvatar && botAvatar) {
    botAvatar.src = config.botAvatar;
    botAvatar.classList.remove('hidden');
    if (botAvatarFallback) botAvatarFallback.classList.add('hidden');
  }

  const listView = document.getElementById('listView');
  const detailView = document.getElementById('detailView');
  const cardsGrid = document.getElementById('cardsGrid');
  const emptyState = document.getElementById('emptyState');
  const countPill = document.getElementById('countPill');
  const searchInput = document.getElementById('searchInput');
  const categoryChips = document.getElementById('categoryChips');

  const backBtn = document.getElementById('backBtn');
  const detailStepBadge = document.getElementById('detailStepBadge');
  const videoPlayer = document.getElementById('videoPlayer');
  const videoPlaceholder = document.getElementById('videoPlaceholder');
  const placeholderPath = document.getElementById('placeholderPath');
  const detailCategory = document.getElementById('detailCategory');
  const detailDuration = document.getElementById('detailDuration');
  const detailTitle = document.getElementById('detailTitle');
  const detailDescription = document.getElementById('detailDescription');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  let currentIndex = -1;
  let activeCategory = 'Все';

  const sceneGradients = [
    'radial-gradient(circle at 20% 20%, rgba(255, 110, 150, 0.45), transparent 55%), linear-gradient(135deg, #3d0a1c 0%, #8f1239 55%, #e74d83 100%)',
    'radial-gradient(circle at 80% 20%, rgba(253, 164, 175, 0.35), transparent 55%), linear-gradient(135deg, #2a0712 0%, #7a1030 55%, #be1846 100%)',
    'radial-gradient(circle at 30% 80%, rgba(255, 140, 175, 0.4), transparent 55%), linear-gradient(135deg, #4a0a22 0%, #a3153f 50%, #e74d83 100%)',
    'radial-gradient(circle at 75% 75%, rgba(231, 77, 131, 0.45), transparent 55%), linear-gradient(135deg, #230510 0%, #6b0f2a 55%, #be1846 100%)'
  ];

  // Уникальный цвет для каждой карточки (по порядку), соседние не повторяются
  const accents = [
    '92, 140, 255',  // 1 синий
    '255, 138, 76',  // 2 оранжевый
    '192, 107, 255', // 3 фиолетовый
    '255, 194, 71',  // 4 золотой
    '52, 211, 153',  // 5 изумрудный
    '56, 214, 232',  // 6 голубой
    '240, 98, 230',  // 7 фуксия
    '163, 230, 53'   // 8 лайм
  ];
  const defaultAccent = '231, 77, 131';
  const accentFor = (idx) => accents[idx % accents.length] || defaultAccent;

  function haptic() {
    if (tg && tg.HapticFeedback) {
      try {
        tg.HapticFeedback.impactOccurred('light');
      } catch (_) {}
    }
  }

  function renderChips() {
    const categories = ['Все', ...new Set(instructions.map((i) => i.category).filter(Boolean))];
    categoryChips.innerHTML = '';

    categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${cat === activeCategory ? 'active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        haptic();
        activeCategory = cat;
        renderChips();
        renderGrid(searchInput.value);
      });
      categoryChips.appendChild(btn);
    });
  }

  function renderGrid(query = '') {
    const q = query.trim().toLowerCase();
    const filtered = instructions
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const matchesCat = activeCategory === 'Все' || item.category === activeCategory;
        if (!matchesCat) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q))
        );
      });

    countPill.textContent = `${filtered.length} видео`;
    cardsGrid.innerHTML = '';

    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');

    filtered.forEach(({ item, idx }) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.setAttribute('aria-label', item.title);
      card.style.setProperty('--accent', accentFor(idx));

      const gradient = item.gradient || sceneGradients[idx % sceneGradients.length];
      const coverHtml = item.cover
        ? `<img src="${item.cover}" alt="${escapeHtml(item.title)}" loading="lazy" />`
        : `<div class="cover-scene" style="background: ${gradient}">
             <div class="mini-mockup">
               <div class="mini-row">
                 <div class="mini-icon-box">${item.emoji || '🎬'}</div>
                 <div class="mini-lines">
                   <div class="mini-line"></div>
                   <div class="mini-line short"></div>
                 </div>
               </div>
               <div class="mini-pill">${escapeHtml(item.previewLabel || item.category || 'Гайд')}</div>
             </div>
           </div>`;

      card.innerHTML = `
        <div class="card-cover">
          ${coverHtml}
          <span class="card-number">#${idx + 1}</span>
          ${item.duration ? `<span class="card-duration">${escapeHtml(item.duration)}</span>` : ''}
          <span class="cover-play" aria-hidden="true">▶</span>
        </div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(item.title)}</div>
          <div class="card-footer">
            <span class="card-hint"><i class="hint-dot"></i>${escapeHtml(item.category || 'Инструкция')}</span>
            <span class="card-arrow">→</span>
          </div>
        </div>
      `;

      card.addEventListener('click', () => {
        haptic();
        openDetail(idx);
      });

      cardsGrid.appendChild(card);
    });
  }

  function openDetail(index) {
    if (index < 0 || index >= instructions.length) return;
    currentIndex = index;
    const item = instructions[index];

    listView.classList.add('hidden');
    detailView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });

    detailStepBadge.textContent = `${index + 1} / ${instructions.length}`;
    detailCategory.textContent = item.category || 'Инструкция';
    detailView.style.setProperty('--accent', accentFor(index));
    detailDuration.textContent = item.duration ? `⏱ ${item.duration}` : '';
    detailTitle.textContent = item.title;
    detailDescription.textContent = item.description || '';

    videoPlayer.pause();
    videoPlayer.removeAttribute('src');
    videoPlayer.poster = item.cover || '';
    videoPlaceholder.classList.add('hidden');
    videoPlayer.classList.remove('hidden');

    if (item.video) {
      videoPlayer.src = item.video;
      videoPlayer.load();
    } else {
      showPlaceholder('Файл видео не указан');
    }

    videoPlayer.onerror = () => {
      showPlaceholder(`Положите видео в: ${item.video || 'videos/'}`);
    };

    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === instructions.length - 1;

    if (tg && tg.BackButton) {
      tg.BackButton.show();
    }
  }

  function showPlaceholder(message) {
    videoPlayer.classList.add('hidden');
    videoPlaceholder.classList.remove('hidden');
    placeholderPath.textContent = message;
  }

  function closeDetail() {
    videoPlayer.pause();
    videoPlayer.removeAttribute('src');
    detailView.classList.add('hidden');
    listView.classList.remove('hidden');
    currentIndex = -1;

    if (tg && tg.BackButton) {
      tg.BackButton.hide();
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  backBtn.addEventListener('click', () => {
    haptic();
    closeDetail();
  });

  prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) {
      haptic();
      openDetail(currentIndex - 1);
    }
  });

  nextBtn.addEventListener('click', () => {
    if (currentIndex < instructions.length - 1) {
      haptic();
      openDetail(currentIndex + 1);
    }
  });

  searchInput.addEventListener('input', (e) => {
    renderGrid(e.target.value);
  });

  if (tg && tg.BackButton) {
    tg.BackButton.onClick(closeDetail);
  }

  renderChips();
  renderGrid();
})();
