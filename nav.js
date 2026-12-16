(() => {
  // Replace a demo item's copy with href to connect it to a real destination.
  const navigation = {
    Send: [
      { label: 'Transfer estimate', href: '#estimate' },
      { label: 'Cepa cards', href: '#cards' },
      { label: 'My recipients', copy: 'Your saved recipients will appear here.' },
      { label: 'Transfer activity', copy: 'Track your recent transfers here.' }
    ],
    Grow: [{label:'Business financing',copy:'Business financing is a preview.'}],
    Build: [{label:'Home financing',copy:'Home financing is a preview.'}]
  };

  const nav = document.querySelector('.topnav');
  // Keep white labels readable when the fixed bar passes over lighter content.
  const updateTint = () => nav.classList.toggle('is-scrolled', window.scrollY > 64);
  window.addEventListener('scroll', updateTint, {passive:true});
  updateTint();

  const groups = document.querySelector('#nav-groups');
  const toggle = nav.querySelector('.nav-toggle');
  const preview = document.querySelector('#nav-preview');
  const mobile = matchMedia('(max-width: 1120px)');
  const triggers = [];
  let focusAfterPreview;
  for (const [title, entries] of Object.entries(navigation)) {
    const group = document.createElement('div');
    group.className = 'nav-group';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'nav-trigger';
    trigger.textContent = {Send:'Send to your Cepa', Grow:'Business Loans', Build:'Buy your home'}[title];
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

document.querySelector('#join').onclick = () => document.querySelector('.signup').click();
document.querySelector('#edit').onclick = () => document.querySelector('#send').focus();
document.querySelector('#download').onclick = () => {
  document.querySelector('#nav-preview-title').textContent = 'Download app';
  document.querySelector('#nav-preview-copy').textContent = 'App store links are unavailable in this preview.';
  document.querySelector('#nav-preview').showModal();
};
