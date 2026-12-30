const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/4R974M8FM9';

// Add the label of the published link, never raw visitor parameters.
function withChecklistSource(lead) {
  if (typeof URLSearchParams !== 'function') return lead;
  const params = new URLSearchParams(location.search);
  const one = key => params.getAll(key).length === 1 ? params.get(key) : '';
  if (one('utm_campaign') !== 'start27') return lead;
  const labels = new Map([
    ["max_1/channel", "MAX · Смыслы жизни / Психология между строк"],
    ["max_2/channel", "MAX · Будет лучше. Психология и саморазвитие"],
    ["max_3/channel", "MAX · Психология без сладкой глазури"],
    ["max_4/channel", "MAX · Психология и саморазвитие · Astra"],
    ["qr/offline", "QR-код"],
    ["vk/post", "ВКонтакте"],
    ["partner/referral", "Партнёр"],
    ["maps/profile", "Карты"],
    ["message/reply", "Личное сообщение"],
    ["checklist/referral", "Памятка без метки площадки"]
  ]);
  const channel = labels.get(one('utm_source') + '/' + one('utm_medium'));
  return channel ? { ...lead, 'Метка источника': channel } : lead;
}

(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // два стула: расстояние меняет подпись
  const range = $('#range'), stage = $('.stage'), says = $('.say');
  if (!range || !stage || !says.length) return;
  let touched = false;
  const draw = () => {
    const v = +range.value;
    stage.style.setProperty('--v', v / 100);
    const i = Math.min(3, Math.floor(v / 25));
    says.forEach((s, k) => s.classList.toggle('on', k === i));
    range.setAttribute('aria-valuetext', says[i].querySelector('h3').textContent);
  };
  range.addEventListener('input', () => { touched = true; draw(); });
  draw();

  // один раз показываем, что стулья двигаются
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (!touched) { range.value = 22; draw(); } }, 500);
      setTimeout(() => { if (!touched) { range.value = 12; draw(); } }, 1100);
    }, { threshold: .8 });
    io.observe(stage);
  }

  // строки тем подсвечиваются по мере прокрутки
  const list = $('#lines'), items = $$('li', list);
  if (!reduce) {
    list.classList.add('live');
    let tick = false;
    const light = () => {
      tick = false;
      const mid = innerHeight * .55;
      let best = 0, dist = Infinity;
      items.forEach((li, i) => {
        const r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
        if (d < dist) { dist = d; best = i; }
      });
      items.forEach((li, i) => li.classList.toggle('on', i === best));
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(light); } }, { passive: true });
    light();
  }

  // появление при прокрутке (motion-kit)
  $$('main h2, .big, .q, .a, .flow li, .rules > div').forEach(el => el.setAttribute('data-reveal', ''));

  // форма
  const form = $('#leadForm'), status = $('#status');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;
    if (!data.name.trim() || !data.phone.trim()) { status.textContent = 'Укажите имя и Telegram или телефон.'; return; }
    if (!data.consent) { status.textContent = 'Отметьте согласие на обработку данных.'; return; }
    delete data.consent; delete data._gotcha;
    btn.disabled = true; status.textContent = 'Отправляем...';
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(withChecklistSource(data)) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      form.reset(); status.textContent = 'Заявка отправлена.';
    } catch (err) {
      status.textContent = 'Не отправилось. Напишите, пожалуйста, в Telegram или ВКонтакте по ссылкам ниже.';
    } finally { btn.disabled = false; }
  });


})();
