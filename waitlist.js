(() => {
  'use strict';
  const form = document.querySelector('#card-waitlist');
  const input = form.elements.email;
  const fields = form.querySelector('.waitlist-field');
  const submit = form.querySelector('[type=submit]');
  const label = submit.querySelector('span');
  const note = form.querySelector('#waitlist-note');
  const error = form.querySelector('#waitlist-error');
  const confirmation = form.querySelector('.waitlist-success');
  const again = confirmation.querySelector('.waitlist-again');
  // The file and the editable review build must never submit a visitor's email.
  const preview = location.protocol === 'file:' || form.hasAttribute('data-preview-only');
  note.hidden = !preview;
  again.hidden = !preview;
  if (preview) input.autocomplete = 'off';

  const {text} = locale;
  let issue = '';
  function updateCopy() {
    label.textContent = submit.disabled ? text('Joining…','Enviando…') : text('Join the waitlist','Apuntarme');
    error.textContent = issue === 'invalid' ?
      text('Enter a valid email address, like name@example.com.', 'Ingresa un correo válido, como nombre@ejemplo.com.') :
      issue === 'unavailable' ? text('We couldn’t confirm your place. Please try again.', 'No pudimos confirmar tu inscripción. Vuelve a intentarlo.') : '';
    confirmation.querySelector('strong').textContent = preview ?
      text('Preview complete', 'Prueba completada') : text('You’re on the waitlist!', '¡Ya estás en la lista!');
    confirmation.querySelector('p').textContent = preview ?
      text('No email was sent or saved.', 'No se envió ni se guardó ningún correo.') :
      text('We’ll email you when you can order your card.', 'Te avisaremos por correo cuando puedas pedir tu tarjeta.');
  }
  locale.onChange(updateCopy);
  function invalidEmail() {
    input.setAttribute('aria-invalid', 'true');
    issue = 'invalid';
    updateCopy();
    if (!form.hidden) input.focus({preventScroll:true});
  }

  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    issue = '';
    error.textContent = '';
  });

  function complete() {
    fields.hidden = true;
    note.hidden = true;
    input.value = '';
    confirmation.hidden = false;
    if (!form.hidden) confirmation.focus({preventScroll:true});
  }

  again.addEventListener('click', () => {
    confirmation.hidden = true;
    fields.hidden = false;
    note.hidden = false;
    input.focus({preventScroll:true});
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || fields.hidden || form.hidden) return;
    const email = input.value.trim();
    const local = email.split('@')[0];
    if (!input.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(email) ||
        local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
      invalidEmail();
      return;
    }
    issue = '';
    error.textContent = '';
    input.removeAttribute('aria-invalid');
    if (preview) {
      complete();
      return;
    }

    form.setAttribute('aria-busy','true');
    input.readOnly = submit.disabled = true;
    updateCopy();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({email}), signal: controller.signal,
        mode: 'same-origin', redirect: 'error', credentials:'omit'
      });
      if (response.status === 422) {
        invalidEmail();
      } else if (response.ok && (await response.json()).joined === true) {
        complete();
      } else {
        throw new Error('Waitlist unavailable');
      }
    } catch {
      issue = 'unavailable';
    } finally {
      clearTimeout(timer);
      form.removeAttribute('aria-busy');
      input.readOnly = submit.disabled = false;
      updateCopy();
    }
  });
})();
