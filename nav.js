(() => {
  const {text} = locale;
  // The two strings in each pair are the English and Spanish versions.
  const navigation = {
    send: {
      title: ['Send to your Cepa', 'Envía a tu Cepa'],
      entries: [
        { label: ['Transfer estimate', 'Cotiza tu envío'], href: '#estimate' },
        { label: ['Cepa cards', 'Tarjetas Cepa'], href: '#cards' },
        { label: ['My recipients', 'Mis destinatarios'], copy: ['Your saved recipients will appear here.', 'Aquí verás los destinatarios que guardes.'] },
        { label: ['Transfer activity', 'Historial de envíos'], copy: ['Track your recent transfers here.', 'Aquí podrás consultar tus últimos envíos.'] }
      ]
    },
    grow: {
      title: ['Business Loans', 'Créditos para negocios'],
      entries: [{label:['Business financing', 'Financia tu negocio'], copy:['Business financing is a preview.', 'Esta es una vista previa del crédito para negocios.']}]
    },
    build: {
      title: ['Buy your home', 'Compra tu casa'],
      entries: [{label:['Home financing', 'Crédito hipotecario'], copy:['Home financing is a preview.', 'Esta es una vista previa del crédito hipotecario.']}]
    }
  };

  const nav = document.querySelector('.topnav');
  const updateTint = () => nav.classList.toggle('is-scrolled', window.scrollY > 64);
  window.addEventListener('scroll', updateTint, {passive:true});
  updateTint();

  const groups = document.querySelector('#nav-groups');
  const toggle = nav.querySelector('.nav-toggle');
  const preview = document.querySelector('#nav-preview');
  const mobile = matchMedia('(max-width: 1120px)');
  const language = nav.querySelector('#language-trigger');
  const picker = nav.querySelector('.language-picker');
  const options = [...picker.querySelectorAll('[data-locale]')];
  const triggers = [language];
  let focusAfterPreview;
  for (const [id, {title, entries}] of Object.entries(navigation)) {
    const group = document.createElement('div');
    group.className = 'nav-group';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'nav-trigger';
    const label = document.createElement('span');
    locale.onChange(() => { label.textContent = text(...title); });
    const icon = document.createElement('img');
    icon.src = 'assets/nav-chevron.svg';
    icon.alt = '';
    trigger.append(label, icon);
    const panel = document.createElement('div');
    panel.className = 'nav-panel';
    panel.id = 'submenu-' + id;
    panel.hidden = true;
    trigger.setAttribute('aria-controls', panel.id);
    trigger.setAttribute('aria-expanded', 'false');
    triggers.push(trigger);
    for (const item of entries) {
      const link = document.createElement(item.href ? 'a' : 'button');
      if (item.href) link.href = item.href;
      else {
        link.type = 'button';
        link.dataset.preview = '';
      }
      locale.onChange(() => {
        link.textContent = text(...item.label);
        if (item.copy) link.dataset.copy = text(...item.copy);
      });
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
    toggle.setAttribute('aria-label', open ? text('Close navigation','Cerrar menú') : text('Open navigation','Abrir menú'));
    openGroup(null);
  }
  locale.onChange(code => {
    mobileSignIn.textContent = nav.querySelector('.signin').textContent;
    language.querySelector('use').setAttribute('href', '#flag-' + code);
    for (const option of options) {
      option.setAttribute('aria-checked', String(option.dataset.locale === code));
    }
    setDrawer(false);
  });

  function openLanguages() {
    setDrawer(false);
    openGroup(language);
    picker.querySelector('[aria-checked="true"]').focus({preventScroll:true});
  }
  function showPreview(title, copy, returnTo) {
    focusAfterPreview = returnTo;
    document.getElementById('nav-preview-title').textContent = title;
    document.getElementById('nav-preview-copy').textContent = copy;
    setDrawer(false);
    preview.showModal();
  }
  nav.addEventListener('click', event => {
    const button = event.target.closest('button,a');
    if (!button) return;
    if (button === toggle) {
      setDrawer(toggle.getAttribute('aria-expanded') !== 'true');
    } else if (button === language) {
      if (language.getAttribute('aria-expanded') === 'true') openGroup(null);
      else openLanguages();
    } else if (options.includes(button)) {
      locale.set(button.dataset.locale);
      openGroup(null);
      language.focus({preventScroll:true});
    } else if (triggers.includes(button)) {
      openGroup(button.getAttribute('aria-expanded') === 'true' ? null : button);
    } else if (button.hasAttribute('data-preview')) {
      const trigger = button.closest('.nav-group')?.querySelector('.nav-trigger');
      const returnTo = mobile.matches && groups.contains(button) ? toggle : trigger || button;
      showPreview(button.textContent.trim(), button.dataset.copy || text('This account screen is a preview.', 'Esta es una vista previa de la cuenta.'), returnTo);
    } else {
      setDrawer(false);
      if (button.getAttribute('href') === '#estimate') document.getElementById('send').focus({preventScroll:true});
    }
  });
  preview.addEventListener('close', () => focusAfterPreview?.focus({preventScroll:true}));
  document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) setDrawer(false); });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setDrawer(false);
    else if (picker.contains(event.target) && event.relatedTarget && !picker.contains(event.relatedTarget)) openGroup(null);
  });
  nav.addEventListener('keydown', event => {
    const index = options.indexOf(event.target);
    if (event.target === language && ['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      openLanguages();
    } else if (index !== -1 && ['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 :
        (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options[next].focus({preventScroll:true});
    } else if (event.key === 'Tab' && index !== -1) {
      language.focus({preventScroll:true});
      openGroup(null);
    } else if (event.key === 'ArrowDown' && triggers.includes(event.target)) {
      event.preventDefault();
      openGroup(event.target);
      event.target.nextElementSibling.firstElementChild.focus();
    }
    if (event.key !== 'Escape') return;
    const selected = triggers.find(trigger => trigger.getAttribute('aria-expanded') === 'true');
    if (selected) { event.stopPropagation(); openGroup(null); selected.focus(); }
    else if (groups.classList.contains('mobile-open')) { setDrawer(false); toggle.focus(); }
  });
  mobile.addEventListener('change', () => setDrawer(false));

  document.querySelector('#join').onclick = () => document.querySelector('.signup').click();
  document.querySelector('#edit').onclick = () => document.querySelector('#send').focus();
  const download = document.querySelector('#download');
  download.onclick = () => showPreview(download.textContent.trim(),
    text('App store links are unavailable in this preview.', 'Los enlaces de descarga no están disponibles en esta vista previa.'), download);
})();
