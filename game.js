// Main Game Logic for «Тамагочи Нахал — Кот-Авитолог»
(() => {
  const SAVE_KEY = 'tamagotchi_nakhal_v1';
  const DATA = window.GAME_DATA;
  const audio = window.retroAudio;

  // DOM elements
  const canvas = document.getElementById('game-canvas');
  const renderer = new window.PixelRenderer(canvas);
  const overlay = document.getElementById('lcd-overlay');
  const lcdScreen = document.getElementById('lcd-screen');
  const deviceWrapper = document.getElementById('device-wrapper');
  const breakoutPaw = document.getElementById('breakout-paw');
  const shellLed = document.getElementById('shell-led');
  const buttonsRow = document.getElementById('buttons-row');
  const speechBubble = document.getElementById('speech-bubble');
  const speechText = document.getElementById('speech-text');
  const speechMood = document.getElementById('speech-mood');
  const barHunger = document.getElementById('bar-hunger');
  const barAudacity = document.getElementById('bar-audacity');
  const lcdMoney = document.getElementById('lcd-money');
  const lcdRating = document.getElementById('lcd-rating');
  const toastContainer = document.getElementById('avito-toast-container');
  const achGrid = document.getElementById('achievements-grid');
  const achCount = document.getElementById('ach-count');
  const topIcons = Array.from(document.querySelectorAll('.lcd-icon'));

  const lblA = document.getElementById('lbl-a');
  const lblB = document.getElementById('lbl-b');
  const lblC = document.getElementById('lbl-c');

  function defaultState() {
    return {
      hunger: 72,
      audacity: 58,
      money: 1500,
      rating: 4.2,
      mess: 0,
      owned: [],
      achievements: [],
      haggleWins: 0,
      selectedAction: 0,
      mood: 'idle',
      moodTimer: 0,
      catX: 80,
      catTargetX: 80,
      buttonsPranked: false,
      chatHistory: [
        { from: 'Барсик', text: 'Здарова, кожаный. Где лосось? Торг уместен.' }
      ]
    };
  }

  let state = loadState();
  let mode = 'main'; // main | food | shop | haggle | chat
  let menuIndex = 0;
  let tick = 0;
  let haggleState = null;
  let activeToast = null;
  let prankTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed, buttonsPranked: false };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      const toSave = { ...state, buttonsPranked: false };
      localStorage.setItem(SAVE_KEY, JSON.stringify(toSave));
    } catch {}
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function addChat(from, text) {
    state.chatHistory.unshift({ from, text });
    if (state.chatHistory.length > 12) state.chatHistory.pop();
  }

  function say(text, moodTag = null, isAngry = false) {
    speechText.textContent = text;
    speechBubble.classList.remove('pop', 'angry');
    void speechBubble.offsetWidth;
    speechBubble.classList.add('pop');
    if (isAngry) speechBubble.classList.add('angry');

    if (moodTag) {
      speechMood.textContent = moodTag;
    } else if (state.mood === 'fake_dead') {
      speechMood.textContent = 'притворяется';
    } else if (state.audacity >= 80) {
      speechMood.textContent = 'босс-перекуп';
    } else if (state.hunger < 30) {
      speechMood.textContent = 'голодный';
    } else if (state.rating >= 4.8) {
      speechMood.textContent = 'довольный';
    } else {
      speechMood.textContent = 'наглый';
    }

    speechMood.className = 'speech-mood';
    if (isAngry || state.audacity >= 80 || state.hunger < 30) {
      speechMood.classList.add('danger');
    } else if (state.rating >= 4.8 || state.mood === 'happy') {
      speechMood.classList.add('happy');
    }

    addChat('Барсик', text);
  }

  function setMood(mood, durationTicks = 120) {
    state.mood = mood;
    state.moodTimer = durationTicks;
  }

  function shakeDevice() {
    deviceWrapper.classList.remove('shake');
    void deviceWrapper.offsetWidth;
    deviceWrapper.classList.add('shake');
  }

  function unlockAchievement(id) {
    if (state.achievements.includes(id)) return;
    state.achievements.push(id);
    const ach = DATA.achievements.find(a => a.id === id);
    audio.fanfare();
    renderAchievements();
    if (ach) {
      spawnInfoToast(`🏆 Ачивка: ${ach.name}`, ach.desc);
    }
    saveState();
  }

  function checkAutoAchievements() {
    if (state.haggleWins >= 3) unlockAchievement('haggler');
    if (state.owned.includes('goldbox')) unlockAchievement('luxury');
    if (state.rating >= 5.0) unlockAchievement('five_stars');
  }

  function updateUI() {
    state.hunger = clamp(state.hunger, 0, 100);
    state.audacity = clamp(state.audacity, 0, 100);
    state.money = Math.max(0, Math.round(state.money));
    state.rating = clamp(Math.round(state.rating * 10) / 10, 1.0, 5.0);

    barHunger.style.width = `${state.hunger}%`;
    barAudacity.style.width = `${state.audacity}%`;
    lcdMoney.textContent = `${state.money}₽`;
    lcdRating.textContent = `${state.rating.toFixed(1)}★`;

    topIcons.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === state.selectedAction);
    });

    shellLed.className = 'shell-led';
    if (state.audacity >= 80 || state.hunger <= 25) {
      shellLed.classList.add('danger');
    } else if (state.audacity >= 60 || state.hunger <= 45) {
      shellLed.classList.add('warn');
    }

    checkAutoAchievements();
    saveState();
  }

  function renderAchievements() {
    achCount.textContent = `${state.achievements.length}/${DATA.achievements.length}`;
    achGrid.innerHTML = DATA.achievements.map(a => {
      const unlocked = state.achievements.includes(a.id);
      return `
        <div class="ach-item ${unlocked ? 'unlocked' : ''}">
          <div class="ach-ico">${a.ico}</div>
          <div class="ach-info">
            <div class="ach-name">${a.name}</div>
            <div class="ach-desc">${a.desc}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ===== FOURTH-WALL BREAKS =====
  function triggerPawBreakout(withButtonSwap = false) {
    const side = Math.random() < 0.5 ? 'slap-left' : 'slap-right';
    breakoutPaw.className = 'breakout-paw ' + side;
    audio.prank();
    shakeDevice();

    if (withButtonSwap && !state.buttonsPranked) {
      state.buttonsPranked = true;
      buttonsRow.classList.add('pranked');
      lblA.textContent = 'ОТМЕНА';
      lblC.textContent = 'ВЫБОР';
      say(DATA.pawPrankLines[2], 'пранк!', true);
      clearTimeout(prankTimer);
      prankTimer = setTimeout(() => {
        clearButtonPrank();
      }, 9000);
    } else {
      say(pick(DATA.pawPrankLines.slice(0, 2)), 'вылез!', true);
      // Paw nudges selection!
      state.selectedAction = (state.selectedAction + 1) % 6;
      updateUI();
    }

    setTimeout(() => {
      breakoutPaw.className = 'breakout-paw';
    }, 1400);
  }

  function clearButtonPrank() {
    state.buttonsPranked = false;
    buttonsRow.classList.remove('pranked');
    lblA.textContent = 'ВЫБОР';
    lblB.textContent = 'ОК';
    lblC.textContent = 'ОТМЕНА';
  }

  function spawnInfoToast(title, body) {
    const el = document.createElement('div');
    el.className = 'avito-toast';
    el.innerHTML = `
      <div class="toast-head"><span>🟢 Авито-Тамагочи</span><span>только что</span></div>
      <div class="toast-body"><strong>${title}</strong><br/>${body}</div>
    `;
    toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function spawnFakeAvitoToast() {
    if (activeToast) return;
    const listing = pick(DATA.fakeListings);
    audio.notify();
    shakeDevice();
    setMood('smug', 180);

    const el = document.createElement('div');
    el.className = 'avito-toast urgent';
    el.innerHTML = `
      <div class="toast-head"><span>🔴 Авито · Новое объявление!</span><span>Барсик</span></div>
      <div class="toast-body">Кот выставил на продажу:<br/><strong>«${listing.item}»</strong> за <strong>${listing.price}</strong></div>
      <div class="toast-actions">
        <button class="toast-btn" data-act="save">Снять с публикации!</button>
        <button class="toast-btn secondary" data-act="ignore">Пусть продаёт</button>
      </div>
    `;
    activeToast = el;
    toastContainer.appendChild(el);

    const expireTimer = setTimeout(() => {
      if (activeToast === el) {
        el.remove();
        activeToast = null;
        state.money = Math.max(0, state.money - 150);
        state.rating -= 0.2;
        say('Поздно! Забрали самовывозом! В следующий раз корми вовремя.', 'продал!', true);
        audio.angry();
        updateUI();
      }
    }, 12000);

    el.querySelector('[data-act="save"]').addEventListener('click', () => {
      clearTimeout(expireTimer);
      el.remove();
      activeToast = null;
      audio.confirm();
      state.audacity -= 10;
      say('Успел, шустрый… Ладно, диван остаётся. Но роутер я уже сфоткал!', 'пойман');
      unlockAchievement('saver');
      updateUI();
    });

    el.querySelector('[data-act="ignore"]').addEventListener('click', () => {
      clearTimeout(expireTimer);
      el.remove();
      activeToast = null;
      audio.prank();
      state.money = Math.max(0, state.money - 120);
      state.audacity += 8;
      say('ХА! Продано! Спасибо за щедрость, бизнес-партнёр.', 'перекуп', true);
      updateUI();
    });
  }

  function triggerFakeDeath() {
    if (state.mood === 'fake_dead' || mode !== 'main') return;
    state.mood = 'fake_dead';
    state.moodTimer = 99999;
    audio.fakeDeath();
    say('О нет… Барсик упал в голодный обморок (X_X). Нажми на кота или ● чтобы реанимировать!', 'X_X', true);
  }

  function revealFakeDeathPrank() {
    audio.prank();
    shakeDevice();
    setMood('smug', 180);
    const fee = Math.min(state.money, 180);
    state.money -= fee;
    state.audacity += 10;
    renderer.spawnParticles('coin', state.catX, 55, 8);
    say(`ХА! ПОВЁЛСЯ! Я просто репетировал для скидки на корм. С тебя ${fee}₽ за актёрскую игру!`, 'пранк!', true);
    unlockAchievement('pranked');
    updateUI();
  }

  // ===== OVERLAY MENUS =====
  function closeOverlay() {
    mode = 'main';
    haggleState = null;
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }

  function openFoodMenu() {
    mode = 'food';
    menuIndex = 0;
    renderFoodMenu();
  }

  function renderFoodMenu() {
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="ov-title"><span>🍗 ВЫБЕРИ КОРМ</span><span>${state.money}₽</span></div>
      <div class="ov-list">
        ${DATA.foods.map((f, i) => `
          <button class="ov-item ${i === menuIndex ? 'selected' : ''}" data-idx="${i}">
            <span>${f.name}</span>
            <span class="ov-item-price">${f.price}₽</span>
          </button>
        `).join('')}
      </div>
      <div class="ov-hint">◀ выбор · ● купить · ✖ назад</div>
    `;
    overlay.querySelectorAll('.ov-item').forEach(btn => {
      btn.addEventListener('click', () => {
        menuIndex = Number(btn.dataset.idx);
        buyFood(menuIndex);
      });
    });
  }

  function buyFood(idx) {
    const f = DATA.foods[idx];
    if (!f) return;
    if (state.money < f.price) {
      audio.angry();
      shakeDevice();
      say(`Не хватает денег на «${f.name}»! Иди в ТОРГ зарабатывать, нищеброд!`, 'нет денег', true);
      closeOverlay();
      return;
    }
    state.money -= f.price;
    state.hunger += f.hunger;
    state.audacity += f.audacity;
    state.rating += f.rating;
    audio.eat();
    setMood(f.id === 'premium' ? 'smug' : 'eating', 140);
    renderer.spawnParticles(f.id === 'cheap' ? 'dot' : 'heart', state.catX, 50, 7);
    say(pick(f.lines), f.id === 'premium' ? 'элита' : 'кушает', f.id === 'cheap');
    closeOverlay();
    updateUI();
  }

  function openShopMenu() {
    mode = 'shop';
    menuIndex = 0;
    renderShopMenu();
  }

  function renderShopMenu() {
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="ov-title"><span>🛋️ МАГАЗИН ПОНТОВ</span><span>${state.money}₽</span></div>
      <div class="ov-list">
        ${DATA.luxuries.map((item, i) => {
          const owned = state.owned.includes(item.id);
          return `
            <button class="ov-item ${i === menuIndex ? 'selected' : ''} ${owned ? 'owned' : ''}" data-idx="${i}">
              <span>${owned ? '✓ ' : ''}${item.name}</span>
              <span class="ov-item-price">${owned ? 'ЕСТЬ' : item.price + '₽'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="ov-hint">◀ выбор · ● купить · ✖ назад</div>
    `;
    overlay.querySelectorAll('.ov-item').forEach(btn => {
      btn.addEventListener('click', () => {
        menuIndex = Number(btn.dataset.idx);
        buyLuxury(menuIndex);
      });
    });
  }

  function buyLuxury(idx) {
    const item = DATA.luxuries[idx];
    if (!item) return;
    if (state.owned.includes(item.id)) {
      audio.cancel();
      say('Это у меня уже есть! Тащи что-нибудь подороже.', 'мало');
      return;
    }
    if (state.money < item.price) {
      audio.angry();
      shakeDevice();
      say(`На «${item.name}» надо ${item.price}₽! Иди поторгуйся со мной в ТОРГЕ.`, 'дорого', true);
      closeOverlay();
      return;
    }
    state.money -= item.price;
    state.owned.push(item.id);
    state.rating += item.rating;
    state.audacity += item.audacity;
    audio.fanfare();
    setMood('happy', 180);
    renderer.spawnParticles('heart', state.catX, 46, 12);
    say(item.line, item.id === 'goldbox' ? 'КОРОЛЬ!' : 'люкс');
    closeOverlay();
    updateUI();
  }

  // ===== HAGGLE MINIGAME =====
  function startHaggle() {
    mode = 'haggle';
    const scenario = pick(DATA.haggles);
    const zoneWidth = Math.max(18, 30 - Math.floor(state.audacity / 10));
    const zoneStart = 20 + Math.floor(Math.random() * (60 - zoneWidth));
    haggleState = {
      scenario,
      pos: 5,
      dir: 1,
      speed: 2.0 + (state.audacity / 100) * 1.4,
      zoneStart,
      zoneEnd: zoneStart + zoneWidth
    };
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="ov-title"><span>🤝 ТОРГ НА АВИТО</span><span>+${scenario.reward}₽</span></div>
      <div class="haggle-box">
        <div class="haggle-item-name">Лот: ${scenario.item}</div>
        <div class="haggle-cat-line">${scenario.catLine}</div>
        <div class="haggle-track">
          <div class="haggle-zone" style="left:${zoneStart}%;width:${zoneWidth}%;"></div>
          <div id="haggle-cursor" class="haggle-cursor" style="left:5%;"></div>
        </div>
        <button id="haggle-hit-btn" class="haggle-btn-inline">ЖМИ ● — СДЕЛКА!</button>
      </div>
    `;
    document.getElementById('haggle-hit-btn').addEventListener('click', resolveHaggle);
    audio.confirm();
  }

  function resolveHaggle() {
    if (!haggleState) return;
    const { pos, zoneStart, zoneEnd, scenario } = haggleState;
    const won = pos >= zoneStart && pos <= zoneEnd;
    if (won) {
      state.money += scenario.reward;
      state.rating += 0.2;
      state.audacity -= 6;
      state.haggleWins += 1;
      audio.coin();
      setMood('happy', 140);
      renderer.spawnParticles('coin', state.catX, 50, 10);
      say(`${scenario.winLine} (+${scenario.reward}₽)`, 'сделка!');
    } else {
      const loss = Math.min(state.money, scenario.penalty);
      state.money -= loss;
      state.audacity += 12;
      state.rating -= 0.15;
      audio.prank();
      shakeDevice();
      setMood('smug', 160);
      say(`${scenario.loseLine} (-${loss}₽)`, 'развёл!', true);
      unlockAchievement('scammed');
    }
    closeOverlay();
    updateUI();
  }

  // ===== CHAT & REVIEWS =====
  function openChat() {
    mode = 'chat';
    overlay.classList.remove('hidden');
    const reviewStars = '★'.repeat(Math.round(state.rating)) + '☆'.repeat(5 - Math.round(state.rating));
    const reviewText =
      state.rating >= 4.8 ? 'Топ хозяин! Тунец свежий, лоток с Wi-Fi, рекомендую!' :
      state.rating >= 3.5 ? 'Норм, но долго отвечает и жмотится на лосось.' :
      'Ужасный продавец! Кормит сухариками, ругается. Не советую!';
    overlay.innerHTML = `
      <div class="ov-title"><span>💬 ОТЗЫВ О ТЕБЕ</span><span>${reviewStars}</span></div>
      <div class="chat-log">
        <div class="chat-msg"><strong>⭐ Отзыв Барсика (${state.rating.toFixed(1)}★):</strong>${reviewText}</div>
        ${state.chatHistory.slice(0, 4).map(m => `
          <div class="chat-msg"><strong>${m.from}:</strong>${m.text}</div>
        `).join('')}
      </div>
      <div class="ov-hint">Нажми ✖ или ● чтобы закрыть</div>
    `;
  }

  // ===== DIRECT ACTIONS =====
  function doCare() {
    if (state.mess > 0) {
      state.mess = 0;
      state.rating += 0.15;
      state.audacity -= 5;
      audio.confirm();
      setMood('idle', 90);
      renderer.spawnParticles('heart', state.catX, 60, 5);
      say(pick(DATA.cleanLines), 'чисто');
    } else if (Math.random() < 0.55) {
      state.audacity -= 7;
      state.rating += 0.1;
      audio.meow();
      setMood('happy', 130);
      renderer.spawnParticles('heart', state.catX, 46, 8);
      say(pick(DATA.petGoodLines), 'мурр');
    } else {
      const fine = Math.min(state.money, 120);
      state.money -= fine;
      state.audacity += 8;
      audio.angry();
      shakeDevice();
      setMood('angry', 130);
      say(pick(DATA.petBadLines), 'КУСЬ!', true);
    }
    updateUI();
  }

  function doScold() {
    audio.angry();
    shakeDevice();
    if (state.buttonsPranked) {
      clearButtonPrank();
    }
    state.audacity -= 20;
    if (Math.random() < 0.35) state.rating -= 0.1;
    setMood('angry', 120);
    say(pick(DATA.scoldLines), 'осаждён');
    updateUI();
  }

  function executeSelectedAction() {
    if (state.mood === 'fake_dead') {
      revealFakeDeathPrank();
      return;
    }
    switch (state.selectedAction) {
      case 0: openFoodMenu(); break;
      case 1: startHaggle(); break;
      case 2: openShopMenu(); break;
      case 3: doCare(); break;
      case 4: doScold(); break;
      case 5: openChat(); break;
    }
  }

  // ===== HARDWARE BUTTON HANDLER (A / B / C) =====
  function handleKey(rawKey) {
    let key = rawKey;
    // If cat pranked the buttons, swap A and C!
    if (state.buttonsPranked) {
      if (rawKey === 'A') key = 'C';
      else if (rawKey === 'C') key = 'A';
    }

    if (mode === 'haggle') {
      if (key === 'B') resolveHaggle();
      else if (key === 'C') { audio.cancel(); closeOverlay(); }
      return;
    }

    if (mode === 'food') {
      if (key === 'A') {
        audio.click();
        menuIndex = (menuIndex + 1) % DATA.foods.length;
        renderFoodMenu();
      } else if (key === 'B') {
        buyFood(menuIndex);
      } else if (key === 'C') {
        audio.cancel();
        closeOverlay();
      }
      return;
    }

    if (mode === 'shop') {
      if (key === 'A') {
        audio.click();
        menuIndex = (menuIndex + 1) % DATA.luxuries.length;
        renderShopMenu();
      } else if (key === 'B') {
        buyLuxury(menuIndex);
      } else if (key === 'C') {
        audio.cancel();
        closeOverlay();
      }
      return;
    }

    if (mode === 'chat') {
      if (key === 'B' || key === 'C') {
        audio.cancel();
        closeOverlay();
      }
      return;
    }

    // Main screen mode
    if (key === 'A') {
      audio.click();
      state.selectedAction = (state.selectedAction + 1) % 6;
      updateUI();
    } else if (key === 'B') {
      audio.confirm();
      executeSelectedAction();
    } else if (key === 'C') {
      audio.click();
      if (state.mood === 'fake_dead') {
        revealFakeDeathPrank();
      } else {
        say(pick(DATA.idleLines));
        audio.meow();
      }
    }
  }

  // Wire physical buttons
  document.querySelectorAll('.hw-btn').forEach(btn => {
    btn.addEventListener('click', () => handleKey(btn.dataset.key));
  });

  // Wire direct clicks on LCD top icons
  topIcons.forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.action);
      if (mode !== 'main') closeOverlay();
      state.selectedAction = idx;
      updateUI();
      audio.confirm();
      executeSelectedAction();
    });
  });

  // Direct click on pixel canvas (poke the cat!)
  canvas.addEventListener('click', () => {
    if (mode !== 'main') return;
    if (state.mood === 'fake_dead') {
      revealFakeDeathPrank();
      return;
    }
    audio.meow();
    renderer.spawnParticles('dot', state.catX, 46, 5);
    if (state.audacity >= 75 && Math.random() < 0.45) {
      triggerPawBreakout(Math.random() < 0.5);
    } else {
      say(pick(DATA.idleLines));
    }
  });

  // Keyboard shortcuts (A/S/D or Arrows + Enter/Space + Esc)
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft' || k === 'arrowright') {
      e.preventDefault();
      handleKey('A');
    } else if (k === 's' || k === 'enter' || k === ' ') {
      e.preventDefault();
      handleKey('B');
    } else if (k === 'd' || k === 'escape' || k === 'backspace') {
      e.preventDefault();
      handleKey('C');
    }
  });

  // Top bar controls (Skins, Sound, Backlight, Reset)
  document.querySelectorAll('.skin-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.skin-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      document.body.className = dot.dataset.theme;
      audio.click();
    });
  });

  const btnSound = document.getElementById('btn-sound');
  btnSound.addEventListener('click', () => {
    audio.muted = !audio.muted;
    btnSound.textContent = audio.muted ? '🔇' : '🔊';
    if (!audio.muted) audio.confirm();
  });

  const btnBacklight = document.getElementById('btn-backlight');
  btnBacklight.addEventListener('click', () => {
    lcdScreen.classList.toggle('backlit');
    btnBacklight.classList.toggle('active');
    audio.click();
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    if (confirm('Начать новую жизнь с Барсиком-нахалом?')) {
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      clearButtonPrank();
      closeOverlay();
      if (activeToast) { activeToast.remove(); activeToast = null; }
      renderAchievements();
      updateUI();
      say('О, перезагрузил меня? Наивный! Я всё равно требую лосось.');
      audio.meow();
    }
  });

  // ===== MAIN ANIMATION & SIMULATION LOOPS =====
  function frameLoop() {
    tick++;

    // Cat wandering gently on screen
    if (state.mood !== 'fake_dead' && mode === 'main') {
      if (tick % 140 === 0) {
        state.catTargetX = 48 + Math.random() * 64;
      }
      state.catX += (state.catTargetX - state.catX) * 0.04;
    }

    if (state.moodTimer > 0 && state.mood !== 'fake_dead') {
      state.moodTimer--;
      if (state.moodTimer === 0) state.mood = 'idle';
    }

    // Haggle cursor movement
    if (mode === 'haggle' && haggleState) {
      haggleState.pos += haggleState.dir * haggleState.speed;
      if (haggleState.pos >= 96) { haggleState.pos = 96; haggleState.dir = -1; }
      if (haggleState.pos <= 4) { haggleState.pos = 4; haggleState.dir = 1; }
      const cursorEl = document.getElementById('haggle-cursor');
      if (cursorEl) cursorEl.style.left = `${haggleState.pos}%`;
    }

    renderer.render(state, tick);
    requestAnimationFrame(frameLoop);
  }

  // Periodic Needs & Cheeky Events (every 6 seconds)
  setInterval(() => {
    if (mode !== 'main') return;

    state.hunger = clamp(state.hunger - 2.5, 0, 100);
    state.audacity = clamp(state.audacity + 2, 0, 100);

    // Random mess
    if (state.mess < 2 && Math.random() < 0.14) {
      state.mess++;
      say('Упс… Я тут оставил «винтажный сюрприз». Убери через УХОД!', 'сюрприз');
    }

    // Cheeky fourth-wall events when audacity is high or hunger is low!
    if (state.mood !== 'fake_dead') {
      const roll = Math.random();
      if (state.audacity >= 72 && roll < 0.34) {
        spawnFakeAvitoToast();
      } else if (state.audacity >= 78 && roll < 0.52) {
        triggerPawBreakout(Math.random() < 0.55);
      } else if (state.hunger <= 35 && roll < 0.32) {
        triggerFakeDeath();
      } else if (roll < 0.22) {
        say(pick(DATA.idleLines));
      }
    }

    updateUI();
  }, 6000);

  // Boot
  renderAchievements();
  updateUI();
  requestAnimationFrame(frameLoop);
})();
