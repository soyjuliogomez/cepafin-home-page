'use strict';
const byId = id => document.getElementById(id);
const send = byId('send');
const country = byId('country');
const summary = byId('summary');
const display = new Intl.NumberFormat('en-US', {minimumFractionDigits:2,maximumFractionDigits:2});
const money = cents => display.format(cents / 100);
const BASE_FEE_CENTS = 428;

function quoteFor(cents, base = BASE_FEE_CENTS) {
  const service = Math.round(cents * 3 / 100);
  // Rates have at most three decimal places. Round once in destination cents.
  const perThousand = BigInt(Math.round(destination.rate * 1000));
  const localCents = (BigInt(cents) * perThousand + 500n) / 1000n;
  const received = (localCents / 100n).toLocaleString('en-US') + '.' + String(localCents % 100n).padStart(2,'0');
  return {received, base, service, fees:base + service, total:cents + base + service};
}

function readCents(value) {
  const match = /^((?:\d{1,3}(?:,\d{3})+|\d+)?)(?:\.(\d{0,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1].replaceAll(',', '')) * 100 + Number((match[2] || '').padEnd(2,'0'));
  return cents > 0 && Number.isSafeInteger(cents * 103) ? cents : null;
}

function updateSendWidth() {
  send.style.setProperty('--amount-width', Math.max(1, send.value.length) + 'ch');
}

function refresh() {
  const cents = readCents(send.value);
  const quote = cents === null ? null : quoteFor(cents);
  byId('review').disabled = !quote;
  byId('error').hidden = Boolean(quote) || send.value === '';
  send.setAttribute('aria-invalid', String(!byId('error').hidden));
  for (const key of ['base','service','fees','total']) {
    byId(key).textContent = quote ? money(quote[key]) + ' USD' : '—';
  }
  byId('received').textContent = quote ? quote.received.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') : '—';
  byId('received').toggleAttribute('data-wide', byId('received').textContent.length > 7);
  byId('receive-currency').textContent = destination.currency;
  byId('exchange-rate').textContent = '1 USD = ' + destination.rate.toLocaleString('en-US') + ' ' + destination.currency +
    locale.text(' · Reference rate, Dec 1, 2026', ' · Tasa de referencia, 1 dic 2026');
  updateSendWidth();
}

send.addEventListener('input', refresh);
send.addEventListener('focus', () => {
  if (readCents(send.value) !== null) send.value = send.value.replaceAll(',', '');
  updateSendWidth();
});
send.addEventListener('blur', () => {
  const cents = readCents(send.value);
  if (cents !== null) send.value = money(cents);
  refresh();
});
document.querySelectorAll('[data-amount]').forEach(button => button.addEventListener('click', () => {
  send.value = money(Number(button.dataset.amount) * 100);
  refresh();
}));
country.addEventListener('change', refresh);
byId('review').addEventListener('click', () => {
  const cents = readCents(send.value);
  if (cents === null) return;
  byId('route').textContent = locale.text('United States', 'Estados Unidos') + ' → ' + countryName(destination);
  const rows = byId('summary-values');
  rows.replaceChildren();
  const quote = quoteFor(cents);
  for (const [label,value] of [
    [locale.text('They receive','Recibe'), quote.received + ' ' + destination.currency],
    [locale.text('Total fees','Total de comisiones'), money(quote.fees) + ' USD'],
    [locale.text('You pay','Pagas'), money(quote.total) + ' USD']
  ]) {
    const row = document.createElement('div');
    const title = document.createElement('span');
    const amount = document.createElement('strong');
    title.textContent = label;
    amount.textContent = value;
    row.append(title,amount);
    rows.append(row);
  }
  summary.showModal();
});
locale.onChange(refresh);
