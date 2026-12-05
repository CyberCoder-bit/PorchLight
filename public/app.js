// Small progressive enhancements. The site works fully without this file.

document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;

  // 1. Prevent double-submits and show progress ("Asking Gemini…").
  document.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      const button = event.submitter || form.querySelector('button[type="submit"]');
      if (!button) return;
      // Let the browser read the clicked button's name/value before disabling it.
      setTimeout(() => {
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        if (form.dataset.busyText) button.textContent = form.dataset.busyText;
      }, 0);
    });
  });
  // Coming back with the browser's Back button, a page kept in memory would
  // still show its button waiting. Wake them up.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    document.querySelectorAll('button[aria-busy="true"]').forEach((button) => {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    });
  });

  // 2. If a form came back with errors, move focus to the error summary so
  //    screen reader users hear what to fix.
  const summary = document.getElementById('error-summary');
  if (summary) summary.focus();

  // 3. After generating sparks, move focus to the results.
  if (location.hash === '#sparks') {
    const sparks = document.getElementById('sparks');
    if (sparks) sparks.focus();
  }

  // 4. The header's menus: Accessibility, Language, and Menu (the nav on narrow
  //    screens). All are native <details>, so they already open and close
  //    with Enter, Space, or a click. Here we add: only one is open at a time;
  //    Escape closes the open one and puts focus back on its button; a click
  //    outside closes it; and tabbing out closes it, so focus never lands on
  //    something hidden under a panel. Menu's page list is the <nav> right
  //    after its <details> (styles.css shows it while Menu is open; the
  //    summary's aria-controls names it), so that nav counts as part of Menu.
  const menus = [...document.querySelectorAll('.a11y-menu, .lang-menu, .site-menu')].map((details) => {
    const toggle = details.querySelector('summary');
    const panel = document.getElementById(toggle.getAttribute('aria-controls') || '');
    return { details, toggle, parts: panel ? [details, panel] : [details] };
  });
  const isInside = (m, node) => node instanceof Node && m.parts.some((part) => part.contains(node));

  menus.forEach((m) => {
    m.details.addEventListener('toggle', () => {
      if (m.details.open) menus.forEach((other) => { if (other !== m) other.details.open = false; });
    });
    m.parts.forEach((part) => part.addEventListener('focusout', (event) => {
      if (m.details.open && event.relatedTarget && !isInside(m, event.relatedTarget)) m.details.open = false;
    }));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    menus.forEach((m) => {
      if (!m.details.open) return;
      m.details.open = false;
      m.toggle.focus();
    });
  });
  document.addEventListener('click', (event) => {
    menus.forEach((m) => { if (m.details.open && !isInside(m, event.target)) m.details.open = false; });
  });

  // 5. The nav bar rides along with a long page (styles.css, "nav-rides").
  //    Only where it helps and costs little: the bar is showing (not the Menu
  //    button), the window is tall, the text is not extra large, and the bar
  //    takes one or two rows. The header sticks with its top band scrolled
  //    away, so we tell the stylesheet how tall that band is.
  const header = document.querySelector('.site-header');
  const topBand = header && header.querySelector('.header-top');
  const bar = header && header.querySelector(':scope > .site-nav');
  const ride = () => {
    if (!topBand || !bar) return;
    const barHeight = bar.getClientRects().length ? bar.offsetHeight : 0;
    const rides = barHeight > 0 && window.innerHeight >= 600 && barHeight <= window.innerHeight * 0.16
      && !root.classList.contains('text-xlarge');
    root.classList.toggle('nav-rides', rides);
    if (!rides) return;
    root.style.setProperty('--header-top-height', `${topBand.offsetHeight}px`);
    root.style.setProperty('--nav-height', `${barHeight}px`);
  };
  ride();
  window.addEventListener('resize', ride);
  if (topBand && 'ResizeObserver' in window) new ResizeObserver(ride).observe(topBand);
  // The bar turns see-through only once the top band has scrolled away and
  // the page is passing under it.
  if (topBand && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      root.classList.toggle('nav-stuck', !entry.isIntersecting && root.classList.contains('nav-rides'));
    }).observe(topBand);
  }

  // 6. "Copy" buttons: a button with data-copy="<id>" copies that element's
  //    text and says so. The button is hidden until this script shows it, so
  //    without JavaScript (or without clipboard access) the page still tells
  //    people to select and copy by hand.
  if (navigator.clipboard && navigator.clipboard.writeText) {
    document.querySelectorAll('button[data-copy]').forEach((button) => {
      const source = document.getElementById(button.dataset.copy);
      if (!source) return;
      button.hidden = false;
      const label = button.textContent;
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText('value' in source ? source.value : source.textContent);
          button.textContent = button.dataset.copied || label;
          setTimeout(() => { button.textContent = label; }, 2500);
        } catch { /* the page's own instructions still apply */ }
      });
    });
  }

  // After a choice made in Accessibility with the keyboard, focus comes back
  // to its button on the reloaded page instead of starting over at the top.
  const menu = document.querySelector('.a11y-menu');
  if (!menu) return;
  const toggle = menu.querySelector('summary');
  const FOCUS_KEY = 'porchlight-a11y-focus';
  menu.querySelectorAll('.pref-option').forEach((button) => {
    button.addEventListener('click', (event) => {
      // detail is 0 when Enter or Space pressed the button, 1+ for a mouse or tap.
      if (event.detail !== 0) return;
      try { sessionStorage.setItem(FOCUS_KEY, '1'); } catch { /* storage may be off */ }
    });
  });
  try {
    if (sessionStorage.getItem(FOCUS_KEY)) {
      sessionStorage.removeItem(FOCUS_KEY);
      toggle.focus();
    }
  } catch { /* storage may be off */ }
});
