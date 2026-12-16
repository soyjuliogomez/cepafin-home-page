// Static copy lives next to its Spanish translation in the markup. Dynamic
// components subscribe once and update in place so changing language is lossless.
const locale = (() => {
  const key = 'cepafin.language';
  let current = 'en';
  try {
    if (localStorage.getItem(key) === 'es') current = 'es';
  } catch { /* Storage may be disabled. Keep the choice for this page. */ }

  const initial = document.documentElement.dataset.initialLanguage;
  if (initial === 'en' || initial === 'es') current = initial;

  const subscribers = [];
  const text = (en, es) => current === 'es' ? es : en;
  const bindings = [];
  for (const [attribute, target] of [
    ['data-es', null], ['data-es-label', 'aria-label'],
    ['data-es-title', 'title'], ['data-es-placeholder', 'placeholder']
  ]) {
    for (const node of document.querySelectorAll('[' + attribute + ']')) {
      const en = target ? node.getAttribute(target) : node.textContent;
      const es = node.getAttribute(attribute);
      bindings.push(() => {
        if (target) node.setAttribute(target, text(en, es));
        else node.textContent = text(en, es);
      });
    }
  }

  function render() {
    document.documentElement.lang = current;
    for (const update of bindings) update();
    for (const notify of subscribers) notify(current);
  }
  render();
  return {
    text,
    onChange(notify) {
      subscribers.push(notify);
      notify(current);
    },
    set(value) {
      if (!['en','es'].includes(value) || value === current) return;
      current = value;
      try { localStorage.setItem(key, value); } catch { /* Optional preference. */ }
      render();
    }
  };
})();
