document.addEventListener('DOMContentLoaded', () => {
  // 1. Открытие и закрытие модальных окон
    const openButtons = document.querySelectorAll('[data-open-modal]');
  const closeButtons = document.querySelectorAll('[data-close-modal]');
  const overlays = document.querySelectorAll('.modal-overlay');
  const orderServiceSelect = document.querySelector('#modal-order select[name="service"]');

  openButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-open-modal');
      const modal = document.getElementById(modalId);
      if (!modal) return;

      // Если кнопка нажата из карточки услуги — подставляем эту услугу в список
      if (modalId === 'modal-order' && orderServiceSelect) {
        const presetService = btn.getAttribute('data-service') || '';
        orderServiceSelect.value = presetService;
      }

      modal.classList.add('is-open');
    });
  });


  closeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay').classList.remove('is-open');
    });
  });

  overlays.forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('is-open');
      }
    });
  });

  // 2. Живой пересчёт стоимости и сроков в калькуляторе
  const calcForm = document.getElementById('calcForm');
  const calcFormat = document.getElementById('calcFormat');
  const calcPriceEl = document.getElementById('calcPrice');
  const calcDaysEl = document.getElementById('calcDays');

  function updateCalculator() {
    if (!calcForm) return;

    const selectedOption = calcFormat.options[calcFormat.selectedIndex];
    let total = Number(selectedOption.value);
    let days = Number(selectedOption.getAttribute('data-days'));

    const volumeChecked = calcForm.querySelector('input[name="volume"]:checked');
    if (volumeChecked) {
      total += Number(volumeChecked.value);
      days += Number(volumeChecked.getAttribute('data-days'));
    }

    const extras = calcForm.querySelectorAll('.calc-extra:checked');
    extras.forEach(extra => {
      total += Number(extra.value);
      days += Number(extra.getAttribute('data-days'));
    });

    calcPriceEl.textContent = `Итого: ${total.toLocaleString('ru-RU')} ₽`;
    calcDaysEl.textContent = `Примерный срок: ${Math.max(2, days - 2)}–${days} дней`;
  }

  if (calcForm) {
    calcForm.addEventListener('change', updateCalculator);
    updateCalculator();
  }

  // 3. Переключение вкладок в окне демонстрации (автопоказ по кругу + ручной выбор)
  const tabButtons = document.querySelectorAll('.tab-btn');
  const demoImage = document.getElementById('demoImage');
  const mobilePreview = document.getElementById('mobilePreview');
  const phoneBurgerBtn = document.getElementById('phoneBurgerBtn');
  const phoneFrame = document.getElementById('phoneFrame');

  const tabImages = {
    figma: 'images/preview-figma.png',
    desktop: 'images/preview-desktop.png'
  };

  const modesOrder = ['figma', 'desktop', 'mobile'];
  let currentModeIndex = 0;
  let autoSwitchTimer = null;

  function setDemoMode(mode) {
    tabButtons.forEach(t => {
      t.classList.toggle('tab-btn--active', t.getAttribute('data-tab') === mode);
    });

    if (mode === 'mobile') {
      if (demoImage) demoImage.hidden = true;
      if (mobilePreview) mobilePreview.hidden = false;
    } else {
      if (mobilePreview) mobilePreview.hidden = true;
      if (demoImage) {
        demoImage.hidden = false;
        demoImage.src = tabImages[mode];
      }
    }
  }

  function stopAutoSwitch() {
    if (autoSwitchTimer) {
      clearInterval(autoSwitchTimer);
      autoSwitchTimer = null;
    }
  }

  // Запуск автопереключения вкладок каждые 4 секунды
  if (tabButtons.length > 0) {
    autoSwitchTimer = setInterval(() => {
      currentModeIndex = (currentModeIndex + 1) % modesOrder.length;
      setDemoMode(modesOrder[currentModeIndex]);
    }, 4000);
  }

  // Ручное переключение по клику (останавливает автопоказ)
  tabButtons.forEach(tab => {
    tab.addEventListener('click', () => {
      stopAutoSwitch();
      const mode = tab.getAttribute('data-tab');
      currentModeIndex = modesOrder.indexOf(mode);
      setDemoMode(mode);
    });
  });

  if (phoneBurgerBtn && phoneFrame) {
    phoneBurgerBtn.addEventListener('click', () => {
      stopAutoSwitch();
      phoneFrame.classList.toggle('is-menu-open');
    });
  }





  // 4. Отправка данных из обеих форм в Google Таблицу
  const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyPnjZT5ZX4hwpp0hKFO9dyMwomGQxOWeo7abbrISLyIgXonEFWBW4MDW8-DbLiNRUJPw/exec';
  const serviceNames = {
    '': 'Другое',
    'design': 'Дизайн макета в Figma',
    'code': 'Адаптивная вёрстка сайта',
    'turnkey': 'Сайт под ключ'
  };

  async function sendToGoogleSheet(payload, form, submitBtn) {
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправка...';

    try {
      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      alert('Спасибо! Ваша заявка отправлена.');
      form.reset();
      if (typeof updateCalculator === 'function') updateCalculator();
      form.closest('.modal-overlay').classList.remove('is-open');
    } catch (err) {
      alert('Ошибка при отправке. Попробуйте ещё раз или напишите на почту.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  // Отправка формы "Обсудить проект" -> вкладка "Заказы"
  const orderForm = document.getElementById('orderForm');
  if (orderForm) {
    orderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const serviceVal = orderForm.querySelector('[name="service"]').value;
      const payload = {
        formType: 'order',
        service: serviceNames[serviceVal] || 'Другое',
        name: orderForm.querySelector('[name="name"]').value.trim(),
        contact: orderForm.querySelector('[name="email"], [name="contact"]').value.trim(),
        phone: orderForm.querySelector('[name="phone"]').value.trim(),
        comment: orderForm.querySelector('[name="comment"]').value.trim()
      };
      sendToGoogleSheet(payload, orderForm, orderForm.querySelector('button[type="submit"]'));
    });
  }

  // Отправка формы "Рассчитать стоимость" -> вкладка "Сметы"
  if (calcForm) {
    calcForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formatText = calcFormat.options[calcFormat.selectedIndex].textContent.trim();
      const volumeInput = calcForm.querySelector('input[name="volume"]:checked');
      const volumeText = volumeInput ? volumeInput.parentElement.querySelector('span').textContent.trim() : '';

      const extrasArr = [];
      calcForm.querySelectorAll('.calc-extra:checked').forEach(cb => {
        extrasArr.push(cb.parentElement.querySelector('span').textContent.trim());
      });

      const payload = {
        formType: 'calc',
        format: formatText,
        volume: volumeText,
        extras: extrasArr.join(', '),
        days: calcDaysEl.textContent.replace('Примерный срок: ', '').trim(),
        price: calcPriceEl.textContent.replace('Итого: ', '').trim(),
        contact: calcForm.querySelector('[name="email"], [name="contact"]').value.trim()

      };
      sendToGoogleSheet(payload, calcForm, calcForm.querySelector('button[type="submit"]'));
    });
  }


    // Открытие и закрытие полноэкранного мобильного меню
  const burgerBtn = document.getElementById('burgerBtn');
  const mainNav = document.getElementById('mainNav');

  if (burgerBtn && mainNav) {
    burgerBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      burgerBtn.classList.toggle('is-active', isOpen);
      burgerBtn.setAttribute('aria-expanded', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mainNav.querySelectorAll('button, a').forEach(item => {
      item.addEventListener('click', () => {
        mainNav.classList.remove('is-open');
        burgerBtn.classList.remove('is-active');
        burgerBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // 5. Модальное окно: Политика конфиденциальности и Согласие на ПД
  const uiLegalTexts = {
    privacy: {
      title: 'Политика конфиденциальности',
      subtitle: 'Оператор персональных данных: Пульман Виктория (г. Санкт-Петербург) • pulmanvictoria@gmail.com',
      body: `
        <h3>1. Общие положения</h3>
        <p>Настоящая Политика регулирует обработку и защиту персональных данных пользователей сайта <strong>PULMAN.UI</strong> в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных».</p>
        <h3>2. Какие данные собираются</h3>
        <p>Оператор обрабатывает только те персональные данные, которые пользователь добровольно указывает в формах «Обсудить проект» и «Рассчитать стоимость»: имя, адрес электронной почты, номер телефона или контакт в мессенджере, а также параметры и описание задачи.</p>
        <h3>3. Цели обработки</h3>
        <ul>
          <li>Расчёт стоимости и сроков разработки, подготовка предложения и обратная связь по заявке.</li>
        </ul>
        <h3>4. Хранение и отзыв согласия</h3>
        <p>Данные из форм передаются Оператору (включая учёт обращений в защищённой таблице Google) и не передаются третьим лицам в рекламных целях. Вы можете запросить удаление данных или отозвать согласие, написав на <a href="mailto:pulmanvictoria@gmail.com">pulmanvictoria@gmail.com</a>.</p>
      `
    },
    consent: {
      title: 'Согласие на обработку персональных данных',
      subtitle: 'В соответствии с Федеральным законом № 152-ФЗ',
      body: `
        <p>Отправляя заявку через форму на сайте <strong>PULMAN.UI</strong>, я свободно, своей волей и в своём интересе даю согласие <strong>Пульман Виктории</strong> (г. Санкт-Петербург, email: pulmanvictoria@gmail.com) на обработку моих персональных данных: имени, адреса электронной почты, номера телефона / аккаунта в мессенджере и сведений о проекте.</p>
        <h3>Условия обработки</h3>
        <p>Обработка осуществляется в целях связи со мной, расчёта стоимости услуг и обсуждения проекта и включает сбор, запись, систематизацию, хранение, уточнение, использование и удаление данных с использованием средств автоматизации (включая инфраструктуру Google для учёта заявок).</p>
        <p>Согласие действует до достижения целей обработки и может быть отозвано в любой момент по письму на <a href="mailto:pulmanvictoria@gmail.com">pulmanvictoria@gmail.com</a>.</p>
      `
    }
  };

  const legalModalOverlay = document.createElement('div');
  legalModalOverlay.className = 'modal-overlay';
  legalModalOverlay.id = 'modal-legal';
  legalModalOverlay.innerHTML = `
    <div class="modal modal--legal">
      <button type="button" class="modal__close" aria-label="Закрыть">&times;</button>
      <h2 class="modal__title" id="uiLegalTitle"></h2>
      <p class="modal__subtitle" id="uiLegalSubtitle"></p>
      <div class="legal-scroll" id="uiLegalBody"></div>
    </div>
  `;
  document.body.appendChild(legalModalOverlay);

  legalModalOverlay.querySelector('.modal__close').addEventListener('click', () => {
    legalModalOverlay.classList.remove('is-open');
  });
  legalModalOverlay.addEventListener('click', (e) => {
    if (e.target === legalModalOverlay) legalModalOverlay.classList.remove('is-open');
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-legal]');
    if (!trigger) return;
    e.preventDefault();
    const doc = uiLegalTexts[trigger.getAttribute('data-legal')];
    if (!doc) return;
    document.getElementById('uiLegalTitle').textContent = doc.title;
    document.getElementById('uiLegalSubtitle').textContent = doc.subtitle;
    document.getElementById('uiLegalBody').innerHTML = doc.body;
    legalModalOverlay.classList.add('is-open');
  });

  
})

