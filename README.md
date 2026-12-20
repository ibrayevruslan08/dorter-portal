# Dörter Construction · портал агента

Статический сайт (GitHub Pages): витрина для агентов, подбор юнитов Arcadia, D'Estelle, Maki Hill Park, Olive Court, Olive Court II, Terra Life, Sakarya Green 2, Neo Residence, McKenzie 2 и 4Ever Green 3, калькулятор рассрочки и расходов покупателя, КП в PDF (с логотипом Dörter или под брендом агентства), отправка в WhatsApp. Пять языков: русский, английский, турецкий, польский, немецкий.

- `data.js` собирается скриптом `build/build_data.py` из `build/data.tpl.js` (тексты) и `build/units.json` (юниты из прайс-листов застройщика; `build/make_units.py` читает копии прайс-листов из папки `src/`, которая не попадает в репозиторий).
- `app.js` — интерфейс, `pdf.js` — КП на canvas, `style.css` — стили.
- `backend/` — сервер на Google Таблице и Apps Script (аккаунты агентов, КП, статусы юнитов, админка). Инструкция: `backend/SETUP.md`.
- `tests/` — проверки на Playwright с локальной копией сервера (`tests/mock/server.js`).
