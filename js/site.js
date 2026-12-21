// J plus R stav: poptávkové formuláře.
// ENDPOINT: adresa služby, která formulář odešle e-mailem (např. Formspree nebo Web3Forms).
// Dokud je prázdná, formulář otevře e-mail s vyplněnou poptávkou.
const ENDPOINT = '';
const MAIL = 'renda.cajthaml@seznam.cz';
const PHONE = '602 295 845';

const telOk = (v) => v.replace(/[^\d+]/g, '').replace(/^\+?420/, '').length >= 9;
const mailOk = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function setBad(form, name, bad) {
  const err = form.querySelector(`[data-err="${name}"]`);
  if (!err) return;
  const box = err.closest('.field') || err.closest('fieldset');
  box.classList.toggle('is-bad', bad);
  const input = box.querySelector('input:not([type=radio]):not([type=checkbox])');
  if (input) input.setAttribute('aria-invalid', bad ? 'true' : 'false');
}

function check(form) {
  const d = new FormData(form);
  const bad = [];
  if (!d.getAll('sluzba').length) bad.push('sluzba');
  if (!String(d.get('obec') || '').trim()) bad.push('obec');
  if (!telOk(String(d.get('telefon') || ''))) bad.push('telefon');
  if (form.elements.email && !mailOk(String(d.get('email') || '').trim())) bad.push('email');
  ['sluzba', 'obec', 'telefon', 'email'].forEach((n) => setBad(form, n, bad.includes(n)));
  return bad;
}

function summary(form) {
  const d = new FormData(form);
  const rows = [
    ['Co potřebuji', d.getAll('sluzba').join(', ')],
    ['Plocha', d.get('plocha') ? `${d.get('plocha')} m²` : ''],
    ['Obec', d.get('obec')],
    ['Kdy', d.get('kdy')],
    ['Jméno', d.get('jmeno')],
    ['Telefon', d.get('telefon')],
    ['E-mail', d.get('email')],
    ['Popis', d.get('popis')],
  ];
  return rows.filter(([, v]) => v && String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`).join('\n');
}

function done(form, html) {
  const box = form.querySelector('.sent');
  box.innerHTML = html;
  box.hidden = false;
  box.setAttribute('tabindex', '-1');
  box.focus({ preventScroll: true });
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

document.querySelectorAll('form[data-form]').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = check(form);
    if (bad.length) {
      const first = form.querySelector('.is-bad input, .is-bad select');
      if (first) first.focus();
      return;
    }
    const tel = String(new FormData(form).get('telefon')).trim();
    const text = summary(form);
    const btn = form.querySelector('button[type=submit]');

    if (!ENDPOINT) {
      const subject = `Poptávka z webu: ${new FormData(form).getAll('sluzba').join(', ')}`;
      window.location.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      done(form, `<strong>Otevřel se vám e-mail s vyplněnou poptávkou.</strong><p>Stačí ho odeslat. Když se e-mail neotevřel, zavolejte na <a href="tel:+420602295845">${PHONE}</a>.</p>`);
      return;
    }

    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = 'Odesílám…';
    try {
      const body = new FormData(form);
      body.append('zprava', text);
      body.append('formular', form.dataset.form);
      const res = await fetch(ENDPOINT, { method: 'POST', body, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      done(form, `<strong>Poptávka odeslána.</strong><p>Zavoláme vám na číslo ${tel.replace(/</g, '')} a domluvíme prohlídku.</p>`);
    } catch {
      done(form, `<strong>Poptávku se nepodařilo odeslat.</strong><p>Zkuste to znovu, nebo zavolejte na <a href="tel:+420602295845">${PHONE}</a>.</p>`);
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });

  form.addEventListener('change', (e) => {
    if (e.target.name === 'sluzba') setBad(form, 'sluzba', false);
  });
  form.addEventListener('input', (e) => {
    const n = e.target.name;
    if (n === 'obec' && e.target.value.trim()) setBad(form, 'obec', false);
    if (n === 'telefon' && telOk(e.target.value)) setBad(form, 'telefon', false);
    if (n === 'email' && mailOk(e.target.value.trim())) setBad(form, 'email', false);
  });
});

// "Poptat příčku" a podobné odkazy předvyplní práci ve velkém formuláři.
document.querySelectorAll('[data-pick]').forEach((a) => {
  a.addEventListener('click', () => {
    const box = document.querySelector(`#full input[name="sluzba"][value="${a.dataset.pick}"]`);
    if (box) box.checked = true;
    setBad(document.getElementById('full'), 'sluzba', false);
  });
});

// Rychlý formulář: vybraná práce se přenese i do velkého formuláře, kdyby přešel tam.
document.querySelectorAll('#quick input[name="sluzba"]').forEach((r) => {
  r.addEventListener('change', () => {
    const box = document.querySelector(`#full input[name="sluzba"][value="${r.value}"]`);
    if (box) box.checked = true;
  });
});
