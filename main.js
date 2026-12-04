/* =========================================
   LIVE ARK ODYSSEY 2026 — V2 Main JS
   ========================================= */

(function () {
  'use strict';

  /* -----------------------------------------
     1. COUNTDOWN
     ----------------------------------------- */
  function initCountdown() {
    const box = document.getElementById('countdown');
    const el = document.getElementById('countdownDays');
    if (!box || !el) return;

    const DEPART = new Date('2026-08-10T00:00:00+09:00');
    const FINAL_END = new Date('2026-12-27T00:00:00+09:00');
    const labelEl = box.querySelector('.countdown__label');
    const unitEl = box.querySelector('.countdown__unit');
    const DAY_MS = 1000 * 60 * 60 * 24;

    // ツアー公演リスト（次の寄港地表示用）— shows.json ロード後に埋まる
    let ports = [];

    function setNextPort(html) {
      let np = box.querySelector('.countdown__next-port');
      if (!np) {
        np = document.createElement('div');
        np.className = 'countdown__next-port';
        box.appendChild(np);
      }
      np.innerHTML = html;
    }

    function update() {
      const now = new Date();

      // ① 出発前：出発まで N DAYS
      if (now < DEPART) {
        labelEl.textContent = '出発まで';
        unitEl.textContent = 'DAYS';
        el.textContent = String(Math.ceil((DEPART - now) / DAY_MS));
        return;
      }

      // ③ 全公演終了後：完走表示
      if (now >= FINAL_END) {
        labelEl.textContent = 'THE VOYAGE IS COMPLETE';
        el.textContent = '';
        unitEl.textContent = '';
        setNextPort('全20港、寄港。ありがとうございました。');
        return;
      }

      // ② ツアー中：旅路 N 日目 ＋ 次の寄港地
      const dayN = Math.floor((now - DEPART) / DAY_MS) + 1;
      labelEl.textContent = '旅路';
      el.textContent = String(dayN);
      unitEl.textContent = '日目';

      if (!ports.length) return;
      const today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
      const next = ports.find(p => p.num >= today);
      if (!next) return;
      const isFinal = next === ports[ports.length - 1];
      const portLabel = isFinal ? 'FINAL PORT' : 'NEXT PORT';
      if (next.num === today) {
        setNextPort(`<span class="countdown__port-label">${portLabel}</span> 本日寄港：${next.city}`);
      } else {
        const days = Math.round((next.date - now) / DAY_MS + 0.5);
        setNextPort(`<span class="countdown__port-label">${portLabel}</span> ${next.city} まで ${days} DAYS`);
      }
    }

    // shows.json から寄港地リストを取得
    fetch('shows.json')
      .then(res => res.json())
      .then(shows => {
        ports = shows.map(s => {
          const d = new Date(s.date + 'T00:00:00+09:00');
          return {
            date: d,
            num: d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(),
            city: s.city,
          };
        }).sort((a, b) => a.date - b.date);
        update();
      })
      .catch(() => {});

    update();
    setInterval(update, 60000);
  }

  /* -----------------------------------------
     2. SCHEDULE — Load from shows.json
     ----------------------------------------- */
  const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土'];

  // Phase 2 ゲスト発表フラグ — 6/20（土）20:00 に true へ切替
  // shows.json に guests データはあるが、発表日まで非表示にする
  const SHOW_ZEPP_GUESTS = true;

  // Store loaded shows for modal access
  let allShows = [];

  function formatDate(dateStr, isHoliday) {
    const d = new Date(dateStr + 'T00:00:00');
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const dowIdx = d.getDay();
    const dow = DAY_NAMES[dowIdx];
    const suffix = isHoliday ? '祝' : '';

    // Day type for colour
    let dayType = '';
    if (isHoliday) dayType = 'holiday';
    else if (dowIdx === 0) dayType = 'sun';
    else if (dowIdx === 6) dayType = 'sat';

    return { display: `${m}.${day}`, dow: `(${dow}${suffix})`, dayType };
  }

  function createScheduleItem(show) {
    const li = document.createElement('li');
    li.className = 'schedule__item'
      + (show.phase === 2 ? ' schedule__item--zepp' : '')
      + (show.status === 'soldout' ? ' schedule__item--soldout' : '');

    const { display, dow, dayType } = formatDate(show.date, show.holiday);
    const dayClass = dayType ? ` schedule__day--${dayType}` : '';

    let guestsHTML = '';
    if (SHOW_ZEPP_GUESTS && show.guests && show.guests.length > 0) {
      const names = show.guests.map(g => g.name).join(' / ');
      guestsHTML = `<span class="schedule__guests">Guest: ${names}</span>`;
    }

    // ソロ公演バッジは Phase 2 ゲスト発表前は出さない（出すと他公演にゲストありが推測されるため）
    let soloHTML = '';
    if (SHOW_ZEPP_GUESTS && show.solo) {
      soloHTML = '<span class="schedule__solo-badge">ONE MAN</span>';
    }

    // FINAL バッジ — ツアー最終公演（ゲスト解禁と同じタイミングで出す）
    let finalHTML = '';
    if (SHOW_ZEPP_GUESTS && show.final) {
      finalHTML = '<span class="schedule__final-badge">FINAL</span>';
    }

    // SOLD OUT バッジ
    const soldoutHTML = show.status === 'soldout'
      ? '<span class="schedule__soldout-badge">SOLD OUT</span>'
      : '';

    li.innerHTML = `
      <div class="schedule__date-col">
        <span class="schedule__date">${display}</span>
        <span class="schedule__day${dayClass}">${dow}</span>
        <span class="schedule__city">${show.city}</span>
      </div>
      <div class="schedule__venue-col">
        <span class="schedule__venue">${show.venue}</span>
        ${guestsHTML}
        ${soloHTML}
        ${finalHTML}
      </div>
      <div class="schedule__time-col">
        OPEN ${show.open || '—'} / START ${show.start || '—'}
      </div>
      <button class="schedule__detail-btn" data-show-id="${show.id}" aria-label="詳細">+</button>
      ${soldoutHTML}
    `;

    return li;
  }

  function createPhaseHeader(label, sub) {
    const li = document.createElement('li');
    li.className = 'schedule__phase-header';
    li.setAttribute('aria-hidden', 'true');
    const subHTML = sub ? `<span class="schedule__phase-sub">${sub}</span>` : '';
    li.innerHTML = `
      <span class="schedule__phase-label">${label}</span>
      ${subHTML}
    `;
    return li;
  }

  // 終了したフェーズの見出し（押すとそのフェーズの公演を開閉）
  function createPhaseToggle(label) {
    const li = document.createElement('li');
    li.className = 'schedule__phase-header schedule__phase-header--toggle';
    li.innerHTML = `
      <button type="button" class="schedule__phase-toggle" aria-expanded="false">
        <span class="schedule__phase-label">${label}</span>
        <span class="schedule__phase-icon" aria-hidden="true"></span>
      </button>
    `;
    const btn = li.querySelector('button');
    btn.addEventListener('click', () => {
      const list = li.parentElement;
      const open = list.classList.toggle('is-phase1-collapsed') === false;
      btn.setAttribute('aria-expanded', String(open));
    });
    return li;
  }

  async function loadSchedule() {
    const list = document.getElementById('scheduleList');
    if (!list) return;

    try {
      const res = await fetch('shows.json');
      if (!res.ok) throw new Error('Failed to load shows.json');
      allShows = await res.json();

      const phase1 = allShows.filter(s => s.phase === 1);
      const phase2 = allShows.filter(s => s.phase === 2);

      if (phase1.length > 0) {
        list.appendChild(createPhaseToggle('PHASE 1 — LIVEHOUSE TOUR'));
        phase1.forEach(show => {
          const item = createScheduleItem(show);
          item.classList.add('schedule__item--phase1');
          list.appendChild(item);
        });
        list.classList.add('is-phase1-collapsed');
      }

      if (phase2.length > 0) {
        list.appendChild(createPhaseHeader('PHASE 2 — ZEPP TOUR', ''));
        phase2.forEach(show => list.appendChild(createScheduleItem(show)));
      }

      renderGuestSection(phase2);
    } catch (err) {
      list.innerHTML = '<li style="color: var(--color-sub-text);">スケジュールを読み込めませんでした。</li>';
    }
  }

  function renderGuestSection(phase2Shows) {
    const section = document.getElementById('guest');
    const guestList = document.getElementById('guestList');
    const navLink = document.querySelector('.nav-overlay__link[href="#guest"]');
    if (!section || !guestList) return;

    // ゲスト発表前は GUEST セクション & nav リンクごと非表示
    if (!SHOW_ZEPP_GUESTS) {
      section.style.display = 'none';
      if (navLink) navLink.parentElement.style.display = 'none';
      return;
    }

    const { display: _d } = {}; // satisfy lint placeholder
    guestList.innerHTML = '';

    phase2Shows.forEach(show => {
      const { display, dow, dayType } = formatDate(show.date, show.holiday);
      const dayClass = dayType ? ` schedule__day--${dayType}` : '';

      const isSolo = !!show.solo;
      const cardClass = 'guest-card fade-item' + (isSolo ? ' guest-card--solo' : '');

      let bodyHTML = '';
      if (isSolo) {
        const finalLabel = show.final ? ' &nbsp;/&nbsp; FINAL' : '';
        bodyHTML = `<div class="guest-card__solo-mark">ONE MAN LIVE${finalLabel}</div>`;
      } else if (show.guests && show.guests.length > 0) {
        const xIconSVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
        bodyHTML = '<div class="guest-card__people">'
          + show.guests.map(g => {
              const photo = g.photo
                ? `<img src="${g.photo}" alt="${g.name}" loading="lazy" class="guest-card__photo">`
                : '<div class="guest-card__photo guest-card__photo--placeholder"></div>';
              const xLink = g.x_url
                ? `<a href="${g.x_url}" target="_blank" rel="noopener" class="guest-card__x" aria-label="${g.name}のX">${xIconSVG}</a>`
                : '';
              return `<div class="guest-card__person">${photo}<div class="guest-card__name-row"><span class="guest-card__name">${g.name}</span>${xLink}</div></div>`;
            }).join('')
          + '</div>';
      }

      const card = document.createElement('div');
      card.className = cardClass;
      card.innerHTML = `
        <div class="guest-card__header">
          <span class="guest-card__date">${display}</span>
          <span class="guest-card__day${dayClass}">${dow}</span>
          <span class="guest-card__city">${show.city}</span>
          <span class="guest-card__venue">${show.venue}</span>
        </div>
        ${bodyHTML}
      `;
      guestList.appendChild(card);
    });

    observeNewFadeItems(guestList);
  }

  /* -----------------------------------------
     2b. SCHEDULE DETAIL MODAL
     ----------------------------------------- */
  /* -----------------------------------------
     ページ内アンカーへの誘導（モーダル内リンク共用）
     折りたたまれたセクション・アコーディオンを開いてからスクロールする
     ----------------------------------------- */
  function navigateToAnchor(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const section = target.closest('.section');
    const toggle = section ? section.querySelector('.section__toggle') : null;
    if (toggle && toggle.getAttribute('aria-expanded') !== 'true') {
      toggle.setAttribute('aria-expanded', 'true');
      const collapse = document.getElementById(toggle.getAttribute('aria-controls'));
      if (collapse) collapse.classList.remove('is-collapsed');
    }
    // ターゲット自体がアコーディオンなら中身も開く
    const trigger = target.classList.contains('accordion') ? target.querySelector('.accordion__trigger') : null;
    if (trigger && trigger.getAttribute('aria-expanded') !== 'true') trigger.click();
    // スムーススクロールはアコーディオン展開や画像読み込みのレイアウト変動で
    // 中断されることがあるため、即時ジャンプ＋落ち着いた後の再スナップで確実に合わせる
    const snap = () => target.scrollIntoView({ behavior: 'auto', block: 'start' });
    setTimeout(snap, 150);
    setTimeout(snap, 900);
  }

  function initScheduleModal() {
    const modal = document.getElementById('scheduleModal');
    const closeBtn = document.getElementById('scheduleModalClose');
    const backdrop = modal ? modal.querySelector('.modal__backdrop') : null;
    const content = document.getElementById('scheduleModalContent');
    if (!modal || !closeBtn || !content) return;

    function open(showId) {
      const show = allShows.find(s => s.id === showId);
      if (!show) return;

      const { display, dow, dayType } = formatDate(show.date, show.holiday);
      const dayClass = dayType ? ` schedule__day--${dayType}` : '';

      let guestsHTML = '';
      if (SHOW_ZEPP_GUESTS && show.guests && show.guests.length > 0) {
        const names = show.guests.map(g => g.name).join(' / ');
        guestsHTML = `<p class="schedule-detail__guests">Guest: ${names}</p>`;
      }
      if (SHOW_ZEPP_GUESTS && show.solo) {
        const finalLabel = show.final ? ' / FINAL' : '';
        guestsHTML = `<p class="schedule-detail__guests" style="color: var(--color-accent);">ONE MAN LIVE${finalLabel}</p>`;
      } else if (SHOW_ZEPP_GUESTS && show.final) {
        guestsHTML += '<p class="schedule-detail__guests" style="color: var(--color-accent);">FINAL</p>';
      }

      let bandHTML = '';
      if (show.band && show.band.length > 0) {
        const members = show.band.map(m => `${m.part}.${m.name}`).join(' / ');
        bandHTML = `<p class="schedule-detail__band"><span class="schedule-detail__label">BAND</span>${members}</p>`;
      }

      let contactHTML = '';
      if (show.contact) {
        const linked = show.contact
          .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
        contactHTML = `<p class="schedule-detail__contact"><span class="schedule-detail__label">CONTACT</span>${linked}</p>`;
      }

      let mapHTML = '';
      if (show.map_url) {
        mapHTML = `<a href="${show.map_url}" target="_blank" rel="noopener" class="schedule-detail__map-link">Google Map</a>`;
      }

      // 12/26 FINAL公演の生配信リンク（2026-10-04 20:00 解禁）
      let streamHTML = '';
      if (show.final && Date.now() >= new Date('2026-10-04T20:00:00+09:00').getTime()) {
        streamHTML = '<a href="https://sheeta.jp/live-stream/live/smQe2CQNfuFtkV9ZxNAErvF4" target="_blank" rel="noopener" class="schedule-detail__map-link">生配信はこちら</a>';
      }

      content.innerHTML = `
        <p class="schedule-detail__date">${display} <span class="${dayClass}">${dow}</span></p>
        <p class="schedule-detail__venue">${show.city} / ${show.venue}</p>
        <dl class="schedule-detail__info">
          <dt>OPEN </dt><dd>${show.open || 'TBA'}</dd>
          <dt>START </dt><dd>${show.start || 'TBA'}</dd>
        </dl>
        ${mapHTML}
        <a href="#butsuhan-times" class="schedule-detail__map-link">物販情報はこちら</a>
        ${streamHTML}
        ${guestsHTML}
        ${bandHTML}
        ${contactHTML}
      `;

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    // 行全体クリックでモーダル（+ボタン含む）
    document.addEventListener('click', e => {
      const item = e.target.closest('.schedule__item');
      if (item) {
        const btn = item.querySelector('.schedule__detail-btn');
        const id = btn ? parseInt(btn.dataset.showId) : NaN;
        if (!isNaN(id)) open(id);
      }
    });

    closeBtn.addEventListener('click', close);
    if (backdrop) backdrop.addEventListener('click', close);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });

    // モーダル本文内のアンカーリンク: モーダルを閉じてから該当箇所へ
    content.addEventListener('click', e => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      close();
      navigateToAnchor(link.getAttribute('href').slice(1));
    });
  }

  /* -----------------------------------------
     3. HAMBURGER MENU
     ----------------------------------------- */
  function initHamburger() {
    const btn = document.getElementById('hamburger');
    const overlay = document.getElementById('navOverlay');
    if (!btn || !overlay) return;

    function toggle() {
      const isOpen = btn.classList.toggle('is-open');
      overlay.classList.toggle('is-open', isOpen);
      overlay.setAttribute('aria-hidden', String(!isOpen));
      btn.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    btn.addEventListener('click', toggle);

    overlay.querySelectorAll('.nav-overlay__link').forEach(link => {
      link.addEventListener('click', () => {
        if (btn.classList.contains('is-open')) toggle();
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && btn.classList.contains('is-open')) toggle();
    });
  }

  /* -----------------------------------------
     5. LOGO HOME (scroll to top + replay animations)
     ----------------------------------------- */
  function initLogoHome() {
    const logo = document.getElementById('logoHome');
    if (!logo) return;

    logo.addEventListener('click', e => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // After scroll completes, replay hero animations
      setTimeout(() => {
        replayHeroAnimations();
      }, 600);
    });
  }

  function replayHeroAnimations() {
    if (typeof gsap === 'undefined') return;

    // Replay char-reveal on hero elements
    document.querySelectorAll('.hero .char').forEach(ch => {
      gsap.fromTo(ch,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.04, ease: 'power2.out' }
      );
    });

    // Replay hero logo
    const logo = document.querySelector('.hero__logo');
    if (logo) {
      gsap.fromTo(logo,
        { opacity: 0, scale: 0.9 },
        { opacity: 1, scale: 1, duration: 0.8, ease: 'power2.out' }
      );
    }

    // Replay scroll hint
    const hint = document.querySelector('.hero__scroll-hint');
    if (hint) {
      gsap.fromTo(hint,
        { opacity: 0 },
        { opacity: 0.75, duration: 0.6, delay: 0.8 }
      );
    }
  }

  /* -----------------------------------------
     6. ACCORDION
     ----------------------------------------- */
  /* 折りたたみセクション（SCHEDULE / GUEST） */
  function initSectionCollapse() {
    const toggles = document.querySelectorAll('.section__toggle');
    if (!toggles.length) return;

    function setExpanded(toggle, expanded) {
      toggle.setAttribute('aria-expanded', String(expanded));
      const target = document.getElementById(toggle.getAttribute('aria-controls'));
      if (target) target.classList.toggle('is-collapsed', !expanded);
      // 開閉で高さが変わるので ScrollTrigger を再計算
      if (window.ScrollTrigger) {
        setTimeout(() => window.ScrollTrigger.refresh(), 600);
      }
    }

    toggles.forEach(toggle => {
      // 見出し帯のどこを押しても開閉できるように、リスナーは帯(h2)側に付ける
      const heading = toggle.closest('.section__heading') || toggle;
      heading.style.cursor = 'pointer';
      heading.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        setExpanded(toggle, !expanded);
      });
    });

    // ナビ（PC/オーバーレイ）からのアンカー遷移時は自動で開く
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', () => {
        const id = link.getAttribute('href').slice(1);
        const section = document.getElementById(id);
        if (!section) return;
        const toggle = section.querySelector('.section__toggle');
        if (toggle && toggle.getAttribute('aria-expanded') !== 'true') {
          setExpanded(toggle, true);
        }
      });
    });
  }

  function initAccordions() {
    document.querySelectorAll('.accordion__trigger').forEach(trigger => {
      trigger.addEventListener('click', () => {
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', String(!expanded));

        // Lazy-load iframe on first open
        if (!expanded) {
          const content = trigger.nextElementSibling;
          if (content) {
            const iframe = content.querySelector('iframe[data-src]');
            if (iframe && !iframe.src) {
              iframe.src = iframe.dataset.src;
            }
          }
        }
      });
    });
  }

  /* -----------------------------------------
     6b. 時限公開 — data-reveal / news.json の reveal
     ----------------------------------------- */
  function isRevealed(isoString) {
    return new Date(isoString).getTime() <= Date.now();
  }

  function initTimedReveal() {
    document.querySelectorAll('[data-reveal]').forEach(el => {
      if (isRevealed(el.dataset.reveal)) {
        el.hidden = false;
        return;
      }
      el.hidden = true;
      // 開きっぱなしのタブでも時刻到達で自動表示（最大24時間先まで予約）
      const delay = new Date(el.dataset.reveal).getTime() - Date.now();
      if (delay < 24 * 60 * 60 * 1000) {
        setTimeout(() => { el.hidden = false; }, delay);
      }
    });

    // 時限非表示 — 指定時刻を過ぎたら要素を隠す（受付終了した先行の自動撤去用）
    document.querySelectorAll('[data-hide-at]').forEach(el => {
      if (isRevealed(el.dataset.hideAt)) {
        el.hidden = true;
        return;
      }
      const delay = new Date(el.dataset.hideAt).getTime() - Date.now();
      if (delay < 24 * 60 * 60 * 1000) {
        setTimeout(() => { el.hidden = true; }, delay);
      }
    });
  }

  /* -----------------------------------------
     7. NEWS — Load from news.json + Modal
     ----------------------------------------- */
  let newsData = [];

  async function loadNews() {
    const list = document.getElementById('newsList');
    if (!list) return;

    try {
      const res = await fetch('news.json');
      if (!res.ok) throw new Error('Failed to load news.json');
      newsData = await res.json();

      // reveal 時刻が未来の記事は表示しない
      newsData = newsData.filter(item => !item.reveal || isRevealed(item.reveal));

      list.innerHTML = '';
      newsData.forEach(item => {
        const li = document.createElement('li');
        li.className = 'news__item';
        li.dataset.modal = item.id;
        li.innerHTML = `
          <time class="news__date">${item.date}</time>
          <span class="news__title">${item.title}</span>
        `;
        list.appendChild(li);
      });
    } catch (err) {
      console.error('News load error:', err);
      list.innerHTML = '<li style="color: var(--color-sub-text);">ニュースを読み込めませんでした。</li>';
    }
  }

  function initNewsModal() {
    const modal = document.getElementById('newsModal');
    const closeBtn = document.getElementById('modalClose');
    const backdrop = modal ? modal.querySelector('.modal__backdrop') : null;
    if (!modal || !closeBtn) return;

    const dateEl = document.getElementById('modalDate');
    const titleEl = document.getElementById('modalTitle');
    const bodyEl = document.getElementById('modalBody');

    function open(newsId) {
      const item = newsData.find(n => n.id === newsId);
      if (!item) return;
      dateEl.textContent = item.date;
      titleEl.textContent = item.title;
      bodyEl.innerHTML = item.body;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    // Event delegation — works with dynamically generated items
    document.addEventListener('click', e => {
      const item = e.target.closest('.news__item[data-modal]');
      if (item) open(item.dataset.modal);
    });

    closeBtn.addEventListener('click', close);
    if (backdrop) backdrop.addEventListener('click', close);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });

    // モーダル本文内のアンカーリンク: モーダルを閉じてから該当箇所へ
    bodyEl.addEventListener('click', e => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      close();
      navigateToAnchor(link.getAttribute('href').slice(1));
    });
  }

  /* -----------------------------------------
     8. MOVIE CAROUSEL
     ----------------------------------------- */
  function initMovieCarousel() {
    const carousel = document.getElementById('movieCarousel');
    const track = document.getElementById('movieTrack');
    if (!carousel || !track) return;

    const slides = track.querySelectorAll('.movie-item');
    const prevBtn = carousel.querySelector('.movie-carousel__nav--prev');
    const nextBtn = carousel.querySelector('.movie-carousel__nav--next');
    const dots = carousel.querySelectorAll('.movie-carousel__dot');

    if (slides.length <= 1) {
      if (prevBtn) prevBtn.style.display = 'none';
      if (nextBtn) nextBtn.style.display = 'none';
      dots.forEach(d => d.style.display = 'none');
      return;
    }

    let current = 0;

    function goTo(index) {
      current = Math.max(0, Math.min(index, slides.length - 1));
      track.style.transform = `translateX(-${current * 100}%)`;
      dots.forEach((dot, i) => {
        dot.setAttribute('aria-selected', i === current ? 'true' : 'false');
      });
      if (prevBtn) prevBtn.disabled = current === 0;
      if (nextBtn) nextBtn.disabled = current === slides.length - 1;
    }

    if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

    let touchStartX = 0;
    let touchDeltaX = 0;
    track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; touchDeltaX = 0; }, { passive: true });
    track.addEventListener('touchmove', e => { touchDeltaX = e.touches[0].clientX - touchStartX; }, { passive: true });
    track.addEventListener('touchend', () => {
      if (Math.abs(touchDeltaX) > 50) goTo(current + (touchDeltaX > 0 ? -1 : 1));
      touchDeltaX = 0;
    });

    goTo(0);
  }

  /* -----------------------------------------
     9. JOURNAL (V1 port — 3D Fan Carousel + Lightbox)
     ----------------------------------------- */
  let allJournalPhotos = [];

  const CAROUSEL_VISIBLE_RANGE = 2.5;
  const CAROUSEL_CARD_WIDTH = 260;

  function initJournal() {
    const container = document.getElementById('journalSections');
    if (!container) return;

    const journalData = {
      sections: [
        {
          id: 'past',
          title: '',
          subtitle: 'PAST LIVE PHOTOS',
          photos: [
            { src: 'img/journal/past/1.webp', caption: '', order: 1 },
            { src: 'img/journal/past/2.webp', caption: '', order: 2 },
            { src: 'img/journal/past/3.webp', caption: '', order: 3 },
            { src: 'img/journal/past/4.webp', caption: '', order: 4 },
            { src: 'img/journal/past/5.webp', caption: '', order: 5 },
            { src: 'img/journal/past/6.webp', caption: '', order: 6 },
            { src: 'img/journal/past/7.webp', caption: '', order: 7 },
            { src: 'img/journal/past/8.webp', caption: '', order: 8 },
            { src: 'img/journal/past/9.webp', caption: '', order: 9 },
            { src: 'img/journal/past/10.webp', caption: '', order: 10 }
          ]
        }
      ]
    };

    if (!journalData.sections || journalData.sections.length === 0) {
      container.innerHTML = '<p class="journal__placeholder-note">写真は準備中です</p>';
      return;
    }

    allJournalPhotos = [];
    journalData.sections.forEach(section => {
      section.photos.sort((a, b) => (a.order || 0) - (b.order || 0));
      section.photos.forEach(photo => allJournalPhotos.push(photo));
    });

    container.innerHTML = '';
    journalData.sections.forEach(section => {
      if (section.photos.length === 0) return;
      const sectionEl = createJournalSection(section);
      container.appendChild(sectionEl);
    });

    initLightbox();

    // Init carousel controls after DOM is built (slight delay for layout)
    setTimeout(() => {
      container.querySelectorAll('.fan-carousel').forEach(initFanCarouselControls);
    }, 100);
  }

  function createJournalSection(section) {
    const wrapper = document.createElement('div');
    wrapper.className = 'journal__section';
    wrapper.dataset.sectionId = section.id;

    // Section header
    const header = document.createElement('div');
    header.className = 'journal__section-header';
    header.innerHTML = `
      <span class="journal__section-subtitle">${section.subtitle || ''}</span>
      <h3 class="journal__section-title">${section.title}</h3>
    `;
    wrapper.appendChild(header);

    // 3D Fan Carousel
    const carousel = document.createElement('div');
    carousel.className = 'fan-carousel';

    const containerEl = document.createElement('div');
    containerEl.className = 'fan-carousel__container';

    const inner = document.createElement('div');
    inner.className = 'fan-carousel__inner';

    // Layer A: Invisible scroll layer
    const scrollLayer = document.createElement('div');
    scrollLayer.className = 'fan-carousel__scroll';

    const spacerStart = document.createElement('div');
    spacerStart.className = 'fan-carousel__spacer';
    scrollLayer.appendChild(spacerStart);

    section.photos.forEach((photo, i) => {
      // Snap target
      const snap = document.createElement('div');
      snap.className = 'fan-carousel__snap';
      scrollLayer.appendChild(snap);

      // Visual card (absolute)
      const slide = document.createElement('div');
      slide.className = 'fan-carousel__slide';
      const globalIdx = allJournalPhotos.indexOf(photo);
      slide.dataset.globalIndex = globalIdx;
      slide.dataset.localIndex = i;

      const cardLink = document.createElement('div');
      cardLink.className = 'fan-carousel__card-link';

      const img = document.createElement('img');
      img.className = 'fan-carousel__img';
      img.src = photo.src;
      img.alt = photo.caption || '';
      img.loading = 'lazy';

      if (photo.caption) {
        const overlay = document.createElement('div');
        overlay.className = 'fan-carousel__card-overlay';
        overlay.innerHTML = `<h3>${photo.caption}</h3>`;
        cardLink.appendChild(overlay);
      }

      cardLink.appendChild(img);
      slide.appendChild(cardLink);
      inner.appendChild(slide);
    });

    const spacerEnd = document.createElement('div');
    spacerEnd.className = 'fan-carousel__spacer';
    scrollLayer.appendChild(spacerEnd);

    inner.appendChild(scrollLayer);
    containerEl.appendChild(inner);
    carousel.appendChild(containerEl);

    // Navigation row
    const navRow = document.createElement('div');
    navRow.className = 'fan-carousel__nav-row';

    const arrowSvgPrev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
    const arrowSvgNext = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'fan-carousel__arrow fan-carousel__arrow--prev';
    prevBtn.setAttribute('aria-label', '前へ');
    prevBtn.innerHTML = arrowSvgPrev;

    const dotsContainer = document.createElement('div');
    dotsContainer.className = 'fan-carousel__dots';
    section.photos.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'fan-carousel__dot';
      dot.dataset.index = i;
      dotsContainer.appendChild(dot);
    });

    const nextBtn = document.createElement('button');
    nextBtn.className = 'fan-carousel__arrow fan-carousel__arrow--next';
    nextBtn.setAttribute('aria-label', '次へ');
    nextBtn.innerHTML = arrowSvgNext;

    navRow.appendChild(prevBtn);
    navRow.appendChild(dotsContainer);
    navRow.appendChild(nextBtn);
    carousel.appendChild(navRow);

    wrapper.appendChild(carousel);
    return wrapper;
  }

  /**
   * 3D Fan Carousel controls — direct port of V1
   * Transform values:
   *   offset 0:  tx=0,   rotateY=0°,  scale=1.0, opacity=1.0, z=30
   *   offset ±1: tx=±220, rotateY=∓21°, scale=0.8, opacity=1.0, z=20
   *   offset ±2: tx=±380, rotateY=∓25°, scale=0.7, opacity=0.6, z=10
   */
  function initFanCarouselControls(carousel) {
    const scrollEl = carousel.querySelector('.fan-carousel__scroll');
    const cardEls = carousel.querySelectorAll('.fan-carousel__slide');
    const prevBtn = carousel.querySelector('.fan-carousel__arrow--prev');
    const nextBtn = carousel.querySelector('.fan-carousel__arrow--next');
    if (!scrollEl || cardEls.length === 0) return;

    const innerEl = carousel.querySelector('.fan-carousel__inner');
    const containerW = innerEl.offsetWidth;
    if (containerW === 0) return;

    const isMobile = window.innerWidth <= 768;
    const cardW = isMobile ? 150 : CAROUSEL_CARD_WIDTH;
    const spacerW = Math.floor(containerW / 2 - cardW / 2);

    // Set spacer widths
    carousel.querySelectorAll('.fan-carousel__spacer').forEach(s => {
      s.style.width = spacerW + 'px';
    });

    // Set snap widths
    carousel.querySelectorAll('.fan-carousel__snap').forEach(s => {
      s.style.width = cardW + 'px';
    });

    // Set card dimensions
    const cardH = isMobile ? 150 : 260;
    cardEls.forEach(card => {
      card.style.cssText = `width:${cardW}px; height:${cardH}px; left:calc(50% - ${cardW / 2}px);`;
    });

    const dots = carousel.querySelectorAll('.fan-carousel__dot');

    function updateCards() {
      const mobile = window.innerWidth <= 768;
      const cw = mobile ? 150 : CAROUSEL_CARD_WIDTH;
      const scrollLeft = scrollEl.scrollLeft;
      const activeIndex = Math.round(scrollLeft / cw);

      cardEls.forEach((card, i) => {
        const offset = i - scrollLeft / cw;
        const absO = Math.abs(offset);
        const sign = offset >= 0 ? 1 : -1;

        if (absO > CAROUSEL_VISIBLE_RANGE) {
          card.style.opacity = '0';
          card.style.zIndex = '0';
          return;
        }

        const baseTx = mobile ? 130 : 200;
        const extraTx = mobile ? 90 : 140;
        const tx = sign * (baseTx * Math.min(absO, 1) + extraTx * Math.max(0, absO - 1));
        const ryDeg = -sign * (21 * Math.min(absO, 1) + 4 * Math.max(0, absO - 1));
        const ry = ryDeg * Math.PI / 180;
        const s = Math.max(0.5, 1.0 - 0.2 * Math.min(absO, 1) - 0.1 * Math.max(0, absO - 1));
        const op = absO <= 1.5 ? 1.0 : Math.max(0, 1.0 - (absO - 1.5) * 0.8);
        const z = Math.max(0, 30 - Math.round(absO) * 10);

        const cosR = Math.cos(ry);
        const sinR = Math.sin(ry);
        card.style.transform = `matrix3d(${(s * cosR).toFixed(6)},0,${(-sinR).toFixed(6)},0,0,${s.toFixed(6)},0,0,${(sinR * s).toFixed(6)},0,${cosR.toFixed(6)},0,${tx.toFixed(2)},0,0,1)`;
        card.style.opacity = op.toFixed(4);
        card.style.zIndex = z.toString();
      });

      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('is-active', i === activeIndex);
      }
    }

    function getCurrentCardW() {
      return window.innerWidth <= 768 ? 150 : CAROUSEL_CARD_WIDTH;
    }

    function onScroll() {
      requestAnimationFrame(updateCards);
    }

    if (!carousel._eventsBound) {
      carousel._eventsBound = true;

      scrollEl.addEventListener('scroll', onScroll, { passive: true });

      // Card click → lightbox (center) or scroll (side)
      scrollEl.addEventListener('click', e => {
        const cw = getCurrentCardW();
        const centerIdx = Math.round(scrollEl.scrollLeft / cw);
        const clampedIdx = Math.max(0, Math.min(cardEls.length - 1, centerIdx));
        const mobile = window.innerWidth <= 768;

        if (!mobile) {
          const rect = innerEl.getBoundingClientRect();
          const clickOffset = (e.clientX - rect.left - rect.width / 2) / cw;
          const targetIdx = Math.round(clampedIdx + clickOffset);
          const finalIdx = Math.max(0, Math.min(cardEls.length - 1, targetIdx));

          if (Math.abs(finalIdx - clampedIdx) >= 1) {
            scrollEl.scrollTo({ left: finalIdx * cw, behavior: 'smooth' });
            return;
          }
        }

        const slide = cardEls[clampedIdx];
        if (slide) {
          const globalIdx = parseInt(slide.dataset.globalIndex);
          if (!isNaN(globalIdx)) openLightbox(globalIdx);
        }
      });

      if (prevBtn) prevBtn.addEventListener('click', () => {
        const cw = getCurrentCardW();
        scrollEl.scrollBy({ left: -cw, behavior: 'smooth' });
      });
      if (nextBtn) nextBtn.addEventListener('click', () => {
        const cw = getCurrentCardW();
        scrollEl.scrollBy({ left: cw, behavior: 'smooth' });
      });

      dots.forEach(dot => {
        dot.addEventListener('click', () => {
          const cw = getCurrentCardW();
          const idx = parseInt(dot.dataset.index);
          scrollEl.scrollTo({ left: idx * cw, behavior: 'smooth' });
        });
      });
    }

    // Start at 3rd card (index 2) so the fan shape is visible by default
    const initialIndex = Math.min(2, cardEls.length - 1);
    scrollEl.scrollLeft = initialIndex * cardW;
    updateCards();
  }

  /* -----------------------------------------
     9b. LIGHTBOX
     ----------------------------------------- */
  let lightboxIndex = 0;

  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;

    const lbClose = lightbox.querySelector('.lightbox__close-bottom');
    const lbPrev = lightbox.querySelector('.lightbox__arrow--prev');
    const lbNext = lightbox.querySelector('.lightbox__arrow--next');

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', () => lightboxNav(-1));
    if (lbNext) lbNext.addEventListener('click', () => lightboxNav(1));

    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', e => {
      if (!lightbox.classList.contains('is-active')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') lightboxNav(-1);
      if (e.key === 'ArrowRight') lightboxNav(1);
    });
  }

  function openLightbox(index) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    if (!lightbox || !lightboxImg || index < 0 || index >= allJournalPhotos.length) return;

    lightboxIndex = index;
    const photo = allJournalPhotos[index];
    lightboxImg.src = photo.src;
    if (lightboxCaption) {
      lightboxCaption.textContent = photo.caption || '';
      lightboxCaption.style.display = photo.caption ? 'block' : 'none';
    }
    lightbox.classList.add('is-active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;
    lightbox.classList.remove('is-active');
    lightbox.classList.remove('lightbox--single');
    document.body.style.overflow = '';
  }

  /* 単画像ライトボックス（FCピクチャーチケット等、Journal以外から使う） */
  function openSingleLightbox(src, caption) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    if (!lightbox || !lightboxImg) return;

    lightboxImg.src = src;
    if (lightboxCaption) {
      lightboxCaption.textContent = caption || '';
      lightboxCaption.style.display = caption ? 'block' : 'none';
    }
    lightbox.classList.add('lightbox--single');
    lightbox.classList.add('is-active');
    document.body.style.overflow = 'hidden';
  }

  function initFcTicketLightbox() {
    const btn = document.getElementById('fcTicketImg');
    if (!btn) return;
    btn.addEventListener('click', () => {
      openSingleLightbox('img/Replica-Ticket.png', 'ピクチャーチケット（SAMPLE）');
    });
  }

  function lightboxNav(dir) {
    const newIdx = (lightboxIndex + dir + allJournalPhotos.length) % allJournalPhotos.length;
    openLightbox(newIdx);
  }

  /* -----------------------------------------
     10. INTERSECTION OBSERVER (fade-item)
     ----------------------------------------- */
  let fadeObserver = null;

  function initFadeObserver() {
    fadeObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          fadeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    document.querySelectorAll('.fade-item').forEach(el => fadeObserver.observe(el));
  }

  // 動的生成された fade-item を後から observe する
  function observeNewFadeItems(root) {
    if (!fadeObserver) return;
    (root || document).querySelectorAll('.fade-item:not(.is-visible)').forEach(el => fadeObserver.observe(el));
  }

  /* -----------------------------------------
     11. GSAP ANIMATIONS
     ----------------------------------------- */
  function initGSAP() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    // --- Heading reveal (clip-path) ---
    gsap.utils.toArray('.reveal-heading').forEach(heading => {
      gsap.fromTo(heading,
        { clipPath: 'inset(0 100% 0 0)' },
        {
          clipPath: 'inset(0 0% 0 0)',
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: heading,
            start: 'top 80%',
            once: true
          }
        }
      );
    });

    // --- Character reveal (hero) ---
    document.querySelectorAll('.char-reveal').forEach(el => {
      splitChars(el);
      gsap.fromTo(el.querySelectorAll('.char'),
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.04,
          ease: 'power2.out',
          delay: 0.6
        }
      );
    });

    // --- Hero logo entrance ---
    const heroLogo = document.querySelector('.hero__logo');
    if (heroLogo) {
      gsap.fromTo(heroLogo,
        { opacity: 0, scale: 0.9 },
        { opacity: 1, scale: 1, duration: 1, ease: 'power2.out', delay: 0.2 }
      );
    }

    // --- Stagger list items ---
    gsap.utils.toArray('.stagger-list').forEach(list => {
      const items = list.querySelectorAll('li');
      if (items.length === 0) return;

      gsap.fromTo(items,
        { opacity: 0, y: 20, filter: 'blur(6px)' },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 0.5,
          stagger: 0.06,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: list,
            start: 'top 80%',
            once: true
          }
        }
      );
    });

    // --- Hero scroll hint fade out on scroll ---
    const scrollHint = document.querySelector('.hero__scroll-hint');
    if (scrollHint) {
      gsap.to(scrollHint, {
        opacity: 0,
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: '+=200',
          scrub: true
        }
      });
    }
  }

  /* -----------------------------------------
     UTIL: Split text into individual chars
     ----------------------------------------- */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-label', text);

    text.split('').forEach(char => {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = char === ' ' ? '\u00A0' : char;
      span.setAttribute('aria-hidden', 'true');
      el.appendChild(span);
    });
  }

  /* -----------------------------------------
     INIT
     ----------------------------------------- */
  /* -----------------------------------------
     ハッシュ付きURL着地位置の補正
     ブラウザはJSのリスト生成や画像読み込みの前にアンカーへジャンプするため、
     その後のレイアウト変動でターゲットが下にずれる。全読み込み後にスクロールし直す。
     ----------------------------------------- */
  // ハッシュ付きで開いた場合、ブラウザのスクロール位置復元がアンカー位置を上書きするのを防ぐ
  if (location.hash && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  function initHashScroll() {
    if (!location.hash) return;
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;

    // 読み込み直後はアコーディオン初期化や画像で数秒レイアウトが動き続けるため、
    // 落ち着くまでターゲットに追従し続ける。ユーザーが操作したら即解除。
    const snap = () => target.scrollIntoView();
    let ro = null;
    const stop = () => {
      if (ro) { ro.disconnect(); ro = null; }
      ['wheel', 'touchstart', 'keydown'].forEach(ev => window.removeEventListener(ev, stop));
    };
    const start = () => {
      snap();
      ro = new ResizeObserver(snap);
      ro.observe(document.body);
      ['wheel', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, stop, { passive: true }));
      setTimeout(() => { if (ro) { snap(); } stop(); }, 3000);
    };
    if (document.readyState === 'complete') {
      start();
    } else {
      window.addEventListener('load', start, { once: true });
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    // Core
    initCountdown();
    initLogoHome();

    // Data (parallel fetch)
    await Promise.all([loadSchedule(), loadNews()]);

    // Interactions
    initHamburger();
    initSectionCollapse();
    initTimedReveal();
    initFcTicketLightbox();
    initAccordions();
    initNewsModal();
    initScheduleModal();
    initMovieCarousel();
    initJournal();

    // Animations
    initFadeObserver();
    initGSAP();

    initHashScroll();
  });

})();
