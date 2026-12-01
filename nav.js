(() => {
  // Replace a demo item's copy with href to connect it to a real destination.
  const navigation = {
    Send: [
      { label: 'Transfer estimate', href: '#estimate' },
      { label: 'My recipients', copy: 'Your saved recipients will appear here.' },
      { label: 'Transfer activity', copy: 'Track your recent transfers here.' }
    ],
    Grow: [
      { label: 'Savings goals', copy: 'Create and follow a savings goal here.' },
      { label: 'Recurring savings', copy: 'Manage scheduled contributions here.' },
      { label: 'Savings activity', copy: 'Review contributions to your goals here.' }
    ],
    Build: [
      { label: 'Virtual card', copy: 'Your virtual card will appear here.' },
      { label: 'Spending limits', copy: 'Set spending limits for your card here.' },
      { label: 'Card activity', copy: 'Review recent card purchases here.' }
    ]
  };

  const nav = document.querySelector('.topnav');
  // Rebuild the capsule's normal map only when its dimensions change.
  if (window.ResizeObserver && CSS.supports('backdrop-filter', 'url(#nav-refraction)')) {
    new ResizeObserver(() => {
      const width = nav.clientWidth, height = nav.clientHeight;
      if (!width || !height) return;
      const map = document.createElement('canvas');
      map.width = width;
      map.height = height;
      const context = map.getContext('2d');
      if (!context) return;
      const data = context.createImageData(width, height);
      const radius = height / 2;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const dx = x - Math.max(radius, Math.min(x, width - radius));
          const dy = y - radius;
          const distance = Math.hypot(dx, dy);
          const rim = Math.max(0, 1 - Math.abs(radius - distance) / 12);
          const bend = 118 * rim * rim / (distance || 1);
          const i = 4 * (y * width + x);
          data.data[i] = 128 - bend * dx;
          data.data[i + 1] = 128 - bend * dy;
          data.data[i + 2] = 128;
          data.data[i + 3] = 255;
        }
      }
      context.putImageData(data, 0, 0);
      document.getElementById('nav-lens-map').setAttribute('href', map.toDataURL());
      nav.classList.add('has-refraction');
    }).observe(nav);
  }
  const groups = document.querySelector('#nav-groups');
  const toggle = nav.querySelector('.nav-toggle');
  const preview = document.querySelector('#nav-preview');
  const mobile = matchMedia('(max-width: 900px)');
  const triggers = [];
  let focusAfterPreview;
  for (const [title, entries] of Object.entries(navigation)) {
    const group = document.createElement('div');
    group.className = 'nav-group';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'nav-trigger';
    trigger.textContent = title;
    const icon = document.createElement('img');
    icon.src = 'assets/nav-chevron.svg';
    icon.alt = '';
    trigger.append(icon);
    const panel = document.createElement('div');
    panel.className = 'nav-panel';
    panel.id = 'submenu-' + title.toLowerCase();
    panel.hidden = true;
    trigger.setAttribute('aria-controls', panel.id);
    trigger.setAttribute('aria-expanded', 'false');
    triggers.push(trigger);
    for (const item of entries) {
      const link = document.createElement(item.href ? 'a' : 'button');
      link.textContent = item.label;
      if (item.href) link.href = item.href;
      else {
        link.type = 'button';
        link.dataset.preview = item.label;
        link.dataset.copy = item.copy;
      }
      panel.append(link);
    }
    group.append(trigger, panel);
    groups.append(group);
  }
  const mobileSignIn = nav.querySelector('.signin').cloneNode(true);
  mobileSignIn.className = 'mobile-signin';
  groups.append(mobileSignIn);

  function openGroup(selected) {
    for (const trigger of triggers) {
      const open = trigger === selected;
      trigger.setAttribute('aria-expanded', String(open));
      document.getElementById(trigger.getAttribute('aria-controls')).hidden = !open;
    }
  }
  function setDrawer(open) {
    groups.classList.toggle('mobile-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    openGroup(null);
  }
  nav.addEventListener('click', event => {
    const button = event.target.closest('button,a');
    if (!button) return;
    if (button === toggle) {
      setDrawer(toggle.getAttribute('aria-expanded') !== 'true');
    } else if (triggers.includes(button)) {
      openGroup(button.getAttribute('aria-expanded') === 'true' ? null : button);
    } else if (button.dataset.preview) {
      const trigger = button.closest('.nav-group')?.querySelector('.nav-trigger');
      focusAfterPreview = mobile.matches && groups.contains(button) ? toggle : trigger || button;
      document.getElementById('nav-preview-title').textContent = button.dataset.preview;
      document.getElementById('nav-preview-copy').textContent = button.dataset.copy || 'This account screen is a preview.';
      setDrawer(false);
      preview.showModal();
    } else {
      setDrawer(false);
      if (button.getAttribute('href') === '#estimate') document.getElementById('send').focus({preventScroll:true});
    }
  });
  preview.addEventListener('close', () => focusAfterPreview?.focus());
  document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) setDrawer(false); });
  nav.addEventListener('focusout', event => { if (event.relatedTarget && !nav.contains(event.relatedTarget)) setDrawer(false); });
  nav.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' && triggers.includes(event.target)) {
      event.preventDefault();
      openGroup(event.target);
      event.target.nextElementSibling.firstElementChild.focus();
    }
    if (event.key !== 'Escape') return;
    const selected = triggers.find(trigger => trigger.getAttribute('aria-expanded') === 'true');
    if (selected) { openGroup(null); selected.focus(); }
    else if (groups.classList.contains('mobile-open')) { setDrawer(false); toggle.focus(); }
  });
  mobile.addEventListener('change', () => setDrawer(false));
})();
