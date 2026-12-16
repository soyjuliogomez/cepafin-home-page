// UN operational rates per USD, effective 2026-12-01.
// https://treasury.un.org/operationalrates/xsqlExRates.php
const destinations = [
  {name:'Mexico', es:'México', currency:'MXN', rate:19.513, flag:'assets/flags/mx.png'},
  {name:'Guatemala', currency:'GTQ', rate:7.645, flag:'assets/flags/gt.png'},
  {name:'Colombia', currency:'COP', rate:3501.78, flag:'assets/flags/co.png'},
  {name:'Honduras', currency:'HNL', rate:26.894, flag:'assets/flags/hn.png'},
  {name:'Dominican Republic', es:'Rep. Dominicana', currency:'DOP', rate:60.002, flag:'assets/flags/do.png'},
  {name:'El Salvador', currency:'USD', rate:1, flag:'assets/flags/sv.png'},
  {name:'Ecuador', currency:'USD', rate:1, flag:'assets/flags/ec.png'},
  {name:'Peru', es:'Perú', currency:'PEN', rate:3.47, flag:'assets/flags/pe.png'},
  {name:'Venezuela', currency:'VES', rate:919.822, flag:'assets/flags/ve.png'}
];
let destination = destinations.find(item => item.name === 'Ecuador');
const countryName = item => locale.text(item.name, item.es || item.name);

(() => {
  const button = document.getElementById('country');
  const list = document.getElementById('country-list');
  let activeIndex = destinations.indexOf(destination);
  let search = '', lastKey = 0;

  const options = destinations.map((item, index) => {
    const row = document.createElement('div');
    row.id = 'destination-option-' + index;
    row.setAttribute('role','option');
    row.setAttribute('aria-selected', String(item === destination));
    const flag = document.createElement('img');
    flag.alt = '';
    flag.src = item.flag;
    const code = document.createElement('small');
    code.textContent = item.currency;
    row.append(flag, document.createElement('span'), code);
    row.addEventListener('click', () => choose(index));
    list.append(row);
    return row;
  });

  function place() {
    if (list.hidden) return;
    const anchor = button.getBoundingClientRect();
    const ceiling = Math.max(8, document.querySelector('.topnav').getBoundingClientRect().bottom + 4);
    if (anchor.bottom < ceiling || anchor.top >= innerHeight) { close(); return; }
    const below = innerHeight - anchor.bottom - 14;
    const above = anchor.top - ceiling - 6;
    const upward = below < Math.min(365,list.scrollHeight + 2) && above > below;
    list.style.maxHeight = Math.max(48,Math.min(365,upward ? above : below)) + 'px';
    list.style.left = Math.max(8,Math.min(anchor.left,innerWidth - list.offsetWidth - 8)) + 'px';
    list.style.top = (upward ? anchor.top - list.offsetHeight - 6 : anchor.bottom + 6) + 'px';
  }

  function activate(index) {
    activeIndex = Math.max(0,Math.min(index,options.length-1));
    options.forEach((row,i) => row.dataset.active = String(i === activeIndex));
    const row = options[activeIndex];
    button.setAttribute('aria-activedescendant',row.id);
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }

  function open() {
    list.hidden = false;
    button.setAttribute('aria-expanded','true');
    place();
    if (!list.hidden) activate(destinations.indexOf(destination));
  }
  function close() {
    list.hidden = true;
    search = '';
    button.setAttribute('aria-expanded','false');
    button.removeAttribute('aria-activedescendant');
  }
  function showDestination() {
    const name = countryName(destination);
    document.getElementById('country-name').textContent = name;
    button.setAttribute('aria-label', locale.text('Destination country, ', 'País de destino, ') + name);
  }
  locale.onChange(() => {
    options.forEach((row,i) => { row.querySelector('span').textContent = countryName(destinations[i]); });
    showDestination();
  });
  function choose(index) {
    destination = destinations[index];
    options.forEach((row,i) => row.setAttribute('aria-selected', String(i === index)));
    document.getElementById('flag').src = destination.flag;
    showDestination();
    close();
    button.focus({preventScroll:true});
    button.dispatchEvent(new Event('change'));
  }

  button.addEventListener('click', () => list.hidden ? open() : close());
  button.addEventListener('keydown', event => {
    if (event.key === 'Escape' || event.key === 'Tab') { close(); return; }
    if (['Enter',' '].includes(event.key)) {
      event.preventDefault();
      if (list.hidden) open(); else choose(activeIndex);
      return;
    }
    const navKeys = ['ArrowDown','ArrowUp','Home','End'];
    if (navKeys.includes(event.key)) {
      event.preventDefault();
      if (list.hidden) open();
      if (event.key === 'Home') activate(0);
      else if (event.key === 'End') activate(options.length-1);
      else activate(activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
      return;
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    if (list.hidden) open();
    const now = performance.now();
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    search = (now - lastKey < 700 ? search : '') + normalize(event.key);
    lastKey = now;
    const index = destinations.findIndex(item => normalize(countryName(item)).startsWith(search));
    if (index >= 0) activate(index);
  });
  document.addEventListener('pointerdown', event => {
    if (!button.contains(event.target) && !list.contains(event.target)) close();
  });
  document.addEventListener('focusin',event => {
    if (event.target !== button && !list.contains(event.target)) close();
  });
  window.addEventListener('scroll',place,{passive:true});
  window.addEventListener('resize',place);
})();
