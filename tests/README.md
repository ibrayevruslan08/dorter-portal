# Проверки портала

Нужны Node и Playwright (Chromium).

```bash
python3 -m http.server 8765            # из корня сайта
node tests/mock/server.js backend/Code.gs 8790   # Code.gs в Node, таблица в памяти
node tests/agent-flow.js               # агент без сервера: регистрация, фильтры, все карточки, КП, PDF, WhatsApp, мобильные ширины
node tests/kp-flow.js                 # панель КП: добавление, автосохранение, переключатели, отправка во все каналы, реестр (ONLY=computer|phone — одна часть)
node tests/sends-server.test.js        # реестр отправок на сервере (без браузера)
node tests/server-flow.js              # с сервером: вход с двух устройств, дубли, админка, «продано», сброс пароля, блокировка
node tests/google-server.test.js        # вход через Google на сервере: поддельные и чужие токены, привязка, блокировка (сам запускает сервер)
GOOGLE_CLIENT_ID=123-abc.apps.googleusercontent.com node tests/mock/server.js backend/Code.gs 8791 &
node tests/google-flow.js              # вход через Google в браузере (вместо кнопки Google подставная)
node tests/fx.test.js                  # валюты КП: пересчёт сумм, курс, текст WhatsApp (без браузера)
```

Каждая строка выводит `OK` или `FAIL`. В `server-flow.js` логин и пароль админа — значения по умолчанию из `backend/Code.gs`.

## Languages
- `node tests/i18n-collect.js` — walks every screen, PDF and WhatsApp text in one language (LANG=en) and lists Russian texts with no translation (`/tmp/shots/missing-<lang>.json`).
- `node tests/i18n-check.js` — EN/TR/PL/DE: no Russian left, no overflow on desktop and phone, PDF pages and WhatsApp text saved for review.
Translations live in `i18n/dict.js` (and `i18n/kp.js` for the offer panel) as `[Russian template, en, tr, pl, de]`; numbers are `{0}`, `{1}`….
