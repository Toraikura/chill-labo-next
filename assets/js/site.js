(() => {
  const en = document.documentElement.lang === 'en';
  const menu = document.querySelector('.mobile-menu');
  const menuButton = menu?.querySelector('summary');
  const closeMenu = (restoreFocus = false) => {
    if (!menu?.open) return;
    menu.open = false;
    if (restoreFocus) menuButton.focus();
  };
  menu?.addEventListener('toggle', () => {
    menuButton.setAttribute('aria-label', menu.open ? (en ? 'Close menu' : 'メニューを閉じる') : (en ? 'Open menu' : 'メニューを開く'));
  });
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
  document.addEventListener('click', event => { if (!menu?.contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(true); });
  document.querySelectorAll('.language-link:not([data-home-link])').forEach(link => {
    link.addEventListener('click', () => {
      const sections = [...document.querySelectorAll('main section[id]')];
      const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
      // A tall screen may show the start of the story below the bottle on first load.
      if (link.classList.contains('sat-language') && scrollY <= headerBottom) {
        link.hash = '';
        return;
      }
      const current = sections.map(section => {
        const rect = section.getBoundingClientRect();
        return { section, visible: Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, headerBottom)) };
      }).filter(item => item.visible > 0).sort((a, b) => b.visible - a.visible)[0]?.section;
      // On phones the hours and booking form can be several screens below #access.
      const readingLine = headerBottom + (innerHeight - headerBottom) / 4;
      const detail = ['hours', 'booking', 'in-store', 'pickup'].map(id => document.getElementById(id)).find(element => {
        if (!element) return false;
        const rect = element.getBoundingClientRect();
        return rect.top <= readingLine && readingLine < rect.bottom;
      });
      link.hash = (detail || current)?.id || '';
    });
  });
  const copyButton = document.querySelector('#copy-message');
  if (copyButton) {
    copyButton.hidden = false;
    copyButton.addEventListener('click', async () => {
      const message = document.querySelector('#dm-message');
      const status = document.querySelector('.copy-status');
      try {
        await navigator.clipboard.writeText(message.textContent);
        status.textContent = en ? 'Message copied. Add your date, time and party size before sending.' : 'コピーしました。日付・時間・人数を書き替えてお送りください。';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(message);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = en ? 'Please select and copy the message above.' : '上のメッセージを選択してコピーしてください。';
      }
    });
  }
  const sticky = document.querySelector('.sticky-actions');
  const strip = document.querySelector('.service-strip');
  const mobile = window.matchMedia('(max-width: 900px)');
  const visibleActions = new Set();
  let passedStrip = false;
  const updateSticky = () => {
    if (!sticky) return;
    sticky.hidden = !mobile.matches || !passedStrip || visibleActions.size > 0 || menu?.open;
    if (sticky.hidden) sticky.querySelector('.booking-chooser[open]')?.removeAttribute('open');
  };
  if (sticky && strip && 'IntersectionObserver' in window) {
    const actionObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleActions.add(entry.target);
        else visibleActions.delete(entry.target);
      }
      updateSticky();
    }, { threshold: 0 });
    document.querySelectorAll('.inline-actions, #sat-intro, #discover').forEach(target => actionObserver.observe(target));
    const stripObserver = new IntersectionObserver(entries => {
      passedStrip = entries[0].boundingClientRect.bottom <= 0;
      updateSticky();
    }, { threshold: 0 });
    stripObserver.observe(strip);
    mobile.addEventListener('change', updateSticky);
    menu?.addEventListener('toggle', updateSticky);
  }
  // Explicit intent events supplement GA4's automatic page-view and outbound-click collection.
  // These clicks indicate navigation intent only; they are not treated as completed reservations or visits.
  const sendAnalytics = (eventName, parameters = {}) => {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, { language: en ? 'en' : 'ja', ...parameters });
    }
    if (typeof window.clarity === 'function') {
      window.clarity('event', eventName);
    }
  };
  const placement = element => {
    const area = element.closest('#booking, section, header, aside, footer');
    return area?.id || area?.classList[0] || 'page';
  };
  document.querySelectorAll('[data-track]').forEach(link => {
    link.addEventListener('click', () => {
      sendAnalytics(link.dataset.track, { link_url: link.href, placement: placement(link) });
    });
  });

  const bookingChoosers = [...document.querySelectorAll('.booking-chooser')];
  const header = document.querySelector('.site-header');
  const positionChooser = chooser => {
    chooser.classList.remove('is-compact');
    delete chooser.dataset.side;
    chooser.style.removeProperty('--booking-room');
    if (!chooser.open || !mobile.matches || !chooser.getClientRects().length) return;
    const trigger = chooser.querySelector('summary').getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    // Allow 8px between trigger and panel and 4px at the viewport edge.
    const above = trigger.top - Math.max(top, header.getBoundingClientRect().bottom) - 12;
    const below = top + (viewport?.height ?? innerHeight) - trigger.bottom - 12;
    const height = chooser.querySelector('.booking-chooser-panel').offsetHeight;
    const up = below < height && above > below;
    const room = Math.floor(up ? above : below);
    chooser.dataset.side = up ? 'above' : 'below';
    chooser.classList.toggle('is-compact', room < height);
    chooser.style.setProperty('--booking-room', Math.max(44, room) + 'px');
  };
  const resizeChooser = () => {
    for (const chooser of bookingChoosers) if (chooser.open) positionChooser(chooser);
  };
  if (bookingChoosers.length) {
    window.addEventListener('resize', resizeChooser);
    window.visualViewport?.addEventListener('resize', resizeChooser);
  }
  bookingChoosers.forEach(chooser => {
    chooser.addEventListener('toggle', () => {
      positionChooser(chooser);
      if (chooser.open) sendAnalytics('booking_menu_open', { placement: placement(chooser) });
    });
    chooser.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { chooser.open = false; }));
  });
  document.addEventListener('click', event => {
    bookingChoosers.forEach(chooser => {
      if (chooser.open && !chooser.contains(event.target)) chooser.open = false;
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    bookingChoosers.forEach(chooser => {
      if (!chooser.open) return;
      chooser.open = false;
      chooser.querySelector('summary').focus({ preventScroll: true });
    });
  });
})();
