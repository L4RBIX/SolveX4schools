# Начальная школа: готовность к продакшну

Что проверено, чем и с какими цифрами. Всё измерено локально (Apple M2, 8 ядер,
16 ГБ, Node 24.14) на production-сборке (`node .next/standalone/server.js`) и
локальной PGlite. Ни один тест не ходил на прод и ни в какие платные API.

## 1. Хостинг редактора Scratch и библиотеки

### Что отдаём

| Что | На диске | Имена | Кэш |
|---|---|---|---|
| `public/scratch/library/` — костюмы, фоны, звуки | 57 МБ, 1371 файл | md5 содержимого | `max-age=31536000, immutable` |
| `public/scratch/static/assets/`, `chunks/` | ~80 МБ | webpack contenthash | `immutable` |
| `public/scratch/static/blocks-media/` | мало | постоянные | `max-age=86400` |
| `index.html`, `solvex.js` (17 МБ, gzip 5,7 МБ), `extension-worker.js` | | постоянные | `max-age=0` + ETag → 304 |

Заголовки заданы в `next.config.ts` (`headers()`), proxy (`proxy.ts`) на
`/scratch/*` больше не запускается: файлы редактора не вызывают API.

### Сколько качает один компьютер (замер в Chromium)

- Первое открытие задания Scratch с пустым кэшем: **5,8 МБ**, редактор готов
  за 2,2 с (на localhost).
- Следующий урок: ~0 МБ (один 304 на `solvex.js`, остальное из кэша), готов
  за 0,45 с.
- Библиотека скачивается не целиком: только картинки нужных проекту костюмов
  и превью, когда ребёнок открывает «Выбрать костюм».

На школьном канале: 25 компьютеров × 5,8 МБ ≈ 145 МБ в первые минуты первого
урока. На канале 20 Мбит/с это около минуты. **Перед первым уроком откройте
редактор один раз на каждом компьютере**, тогда браузерный кэш уже прогрет.

### Рекомендуемая схема для пилота

Один сервер (Docker, `output: "standalone"`, как в `Dockerfile`). Перед ним
обратный прокси (nginx или Caddy): TLS, сжатие и раздача `/scratch/` прямо с
диска.

Почему прокси. Next сжимает `solvex.js` gzip'ом на каждый запрос. При 100
одновременных открытиях это 4 с на ответ и 480% CPU (см. раздел 4). nginx
отдаёт заранее сжатый файл без затрат CPU.

```nginx
# заранее: find public/scratch -name '*.js' -o -name '*.json' -o -name '*.svg' | xargs gzip -k9
location /scratch/ {
    root /srv/solvex/public;          # тот же public/, что в образе
    gzip_static on;
    location /scratch/library/        { expires max; add_header Cache-Control "public, immutable"; }
    location /scratch/chunks/         { expires max; add_header Cache-Control "public, immutable"; }
    location /scratch/static/assets/  { expires max; add_header Cache-Control "public, immutable"; }
}
location / {
    proxy_pass http://127.0.0.1:3000;
    client_max_body_size 11m;          # проект Scratch до 10 МБ
}
```

Не для пилота:
- **CDN или объектное хранилище для `/scratch/`.** В этих файлах нет
  персональных данных, но iframe редактора и `postMessage` сейчас рассчитаны
  на тот же origin. Переносить имеет смысл, только если школ станет много.
- **Vercel.** Грейдеру нужны долгоживущий Node-процесс с worker-потоками и
  диск под PGlite. Плюс ~160 МБ статики упираются в лимиты размера деплоя.

### 1a. Как это развёрнуто на solvex4schools.com (Vercel Hobby + Cloudflare Pages)

Vercel Hobby принимает загрузку через CLI до 100 МБ, редактор весит ~160 МБ. Поэтому
редактор и библиотека живут отдельно, на Cloudflare Pages (`solvex4schools-scratch.pages.dev`,
тот же путь `/scratch/…`), а приложение знает их адрес из `NEXT_PUBLIC_SCRATCH_ORIGIN`
(значение подставляется при сборке). Cloudflare сам отдаёт `solvex.js` в brotli
(17 МБ → 5,4 МБ), так что nginx-рецепт выше для этого варианта не нужен.

Порядок (собирается локально: файлов Scratch и грейдера нет в git):

```bash
node scripts/build-scratch-cdn.mjs
npx wrangler pages deploy .data/scratch-cdn --project-name solvex4schools-scratch --branch main
mv .env.local /tmp/env.local.bak   # иначе локальные значения попадут в сборку
vercel pull --environment production --yes   # NEXT_PUBLIC_SCRATCH_ORIGIN прописан в Vercel (обычная, не sensitive)
vercel build --prod
grep -rl solvex4schools-scratch.pages.dev .vercel/output/static/_next | head -1   # адрес вшит; пусто — стоп
rm -rf .vercel/output/static/scratch           # без этого > 100 МБ
vercel deploy --prebuilt --prod --skip-domain  # отдельная ссылка, домен не трогает
vercel curl /api/health --deployment <url>     # проверка; ссылка за SSO Vercel
vercel promote <dpl_id> --scope l4rbix1s-projects
```

Откат: `vercel rollback` (или `vercel promote` на прошлый деплой). Миграции при откате
остаются в базе; 0025–0028 только добавляют таблицы начальной школы.

## 2. Код ученика на сервере: безопасность и лимиты

Проект Scratch проверяется на сервере, в виртуальной машине Scratch в
отдельном worker-потоке. Программа — это блоки, а не JavaScript, поэтому
собственный код она выполнить не может. Ограничения такие.

| Угроза | Защита | Где | Тест |
|---|---|---|---|
| Огромный файл | ≤ 10 МБ тела запроса (и в Check, и в автосохранении) | route handlers | — |
| Zip-бомба (10 МБ → гигабайты) | Центральный каталог .sb3 читается до распаковки: ≤ 500 файлов, ≤ 50 МБ всего, project.json ≤ 20 МБ, без ZIP64 → 422 | `grader/sb3-limits.ts` | `grader-limits`, `check-route` |
| Память (строка удваивается 40 раз; «сказать» в цикле без обновления экрана) | Куча worker'а ≤ 256 МБ: V8 убивает **worker**, а не сервер. Запись событий ≤ 5000, штрихов пера ≤ 50 000, текст реплики ≤ 1000 символов | `grader/pool.ts`, `run.ts`, `headless-renderer.ts` | `grader-limits` (оба случая проверены на настоящем worker'е: `RangeError` за 155 мс; `ERR_WORKER_OUT_OF_MEMORY` за ~6 с, RSS сервера ~300 МБ) |
| Бесконечный цикл | Ложные часы: время сцены ≤ 1800 кадров; цикл «без обновления экрана» уступает по ложному таймеру; стена 5 с → worker перезапускается | `clock.ts`, `run.ts`, `pool.ts` | `pool`, `run-scenario` |
| Один «тяжёлый» проект блокирует класс | 2 worker'а (`SCRATCH_GRADER_WORKERS`, 1–8). Очередь ≤ 150 → «Проверка занята». У ученика, чья проверка упала или зависла: 2 подряд, дальше одна в 30 с | `pool.ts`, check route | `check-route` |
| Автокликер на «Проверить» | 10 подряд, дальше 20 в минуту на ребёнка (не на IP: весь класс за одним NAT) → 429 «Не спеши» | check route | `check-route` (мутация ловится) |
| Сеть из грейдера (блоки «Перевести», «Текст в речь» отправляют текст ребёнка наружу) | В worker'е нет `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`; заблокировано до загрузки VM | `grader/sandbox.ts`, `worker.ts` | `grader-limits` (и проверка, что собранный worker это содержит) |
| Секреты сервера | Worker запускается с пустым `env`: ни `DATABASE_URL`, ни ключей | `pool.ts` | `grader-limits` |

Скорость проверки (130 эталонных решений, тёплый worker): p50 4 мс, p95 38 мс,
максимум 80 мс. Холодный старт worker'а ~120 мс.

## 3. Изоляция данных

Каждое утверждение — тест на настоящей базе (PGlite в памяти) через настоящие
route handlers.

- **Учитель видит только свои классы, директор — классы своей школы.** Любой
  маршрут класса для чужого класса и для класса с тем же id в другой школе
  отдаёт 404. Ученик из другого класса — 404 даже в своём классе учителя.
  У ученика нет доступа к кабинету. → `teacher-routes.test.ts`
- **Карточки и двери.** Токен входит только своим учеником. Перевыпуск убивает
  старый. Ученик другого класса не войдёт в чужую дверь даже со своим кодом.
  Учитель картой не входит. Блокировка после 5 ошибок. На общем компьютере
  вход отзывает прежнюю сессию. → `roster.test.ts`, `sign-in-routes.test.ts`
- **Ученик.**
  - Проверяет только задания своего класса в открытых уроках; чужой класс и
    закрытый урок — 404.
  - Попытка пишется только от его имени, в его класс.
  - Автосохранение одноклассника и ученика другой школы ему не видно.
  - Предпросмотр учителя ничего не записывает.
  - → `check-route.test.ts`
- **CSV** без детей других классов, формулы Excel обезврежены. → `teacher-routes.test.ts`

## 4. Нагрузка (локально)

`scripts/primary-load.ts` против production-сборки. Каждый «ребёнок»:
1. в первые 5 секунд (звонок) входит по QR-карточке;
2. открывает /primary и урок;
3. с пустым кэшем качает редактор (`index.html` + `solvex.js` gzip);
4. читает автосохранение;
5. дальше 60 с в темпе в несколько раз быстрее реального урока:
   - автосохранение каждые ~3 с;
   - «Проверить» Scratch каждые ~12 с, попеременно неверный и верный проект;
   - вопрос с выбором каждые ~20 с.

Учитель каждого класса опрашивает прогресс раз в 15 с.

| | 25 детей (1 класс) | 50 (2 класса) | 100 (4 класса) |
|---|---|---|---|
| Ошибок / 429 / 503 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Неверных вердиктов грейдера | 0 из 107 | 0 из 215 | 0 из 404 |
| Вход по карточке p95 | 12 мс | 7 мс | 11 мс |
| Страница урока p95 | 12 мс | 17 мс | 75 мс |
| Автосохранение p95 (запросов) | 13 мс (458) | 12 мс (926) | 11 мс (1736) |
| Check Scratch p95 / max | 23 / 138 мс | 23 / 29 мс | 21 / 29 мс |
| Check выбор p95 | 16 мс | 14 мс | 14 мс |
| Опрос учителя p95 | 21 мс | 24 мс | 35 мс |
| `solvex.js` gzip p50 / p95 | 0,36 / 0,43 с | 0,59 / 0,93 с | **3,97 / 4,52 с** |

Пик сервера при 100: RSS 775 МБ (с двумя worker'ами), CPU до 480%. Почти всё
это — сжатие `solvex.js` на лету. Отсюда рекомендация отдавать `/scratch/`
через nginx (раздел 1).

Ограничения замера:
- **Сеть — loopback.** Время `solvex.js` здесь — это CPU сервера, а не канал
  школы (про канал см. раздел 1).
- **База — PGlite в одном процессе (один писатель).** В проде Postgres, и
  записи будут не медленнее.
- **Один процесс Node.** Горизонтально не масштабировали: для одной школы не нужно.

## 5. E2E в браузере: 1–5 классы, ru и kk

`scripts/primary-e2e.mjs`: настоящий Chromium против production-сборки. Для
каждого класса и языка отдельный ребёнок проходит такие шаги.

1. Ссылка QR-карточки ведёт на /primary. Токен стёрт из адреса, интерфейс на
   своём языке, нет горизонтальной прокрутки на 1366 px.
2. Урок открывается с названием на своём языке.
3. Задание с выбором:
   - неверный ответ → «Почти!» и подсказка этого задания;
   - верный → «Молодец!».
4. Задание Scratch:
   - редактор загрузился;
   - «Проверить» на заготовке → «Почти!»;
   - в редактор загружена готовая программа → «Проверить» → «Молодец!».
5. API учителя показывает оба задания этого ребёнка: выполнено со 2-й попытки.
6. «Выйти» → /primary больше не открывается. Ошибок на странице нет.

Результат: **170/170 проверок** (5 классов × 2 языка).

## 6. Как повторить

```bash
npm run build
ln -s ../../public .next/standalone/public && ln -s ../../static .next/standalone/.next/static

# нагрузка
npx tsx scripts/primary-load-seed.ts
(cd .next/standalone && NODE_ENV=production PORT=3212 HOSTNAME=127.0.0.1 LEARNING_DATA_DIR=$PWD/../../.data/load \
  SCHOOL_ID=load-test EXEC_PROVIDER=none LEARNING_ATTESTATION_SECRET=$(openssl rand -hex 32) node server.js) &
for n in 25 50 100; do npx tsx scripts/primary-load.ts --base http://127.0.0.1:3212 --users $n --seconds 60; done

# E2E
npx tsx scripts/primary-load-seed.ts --data-dir .data/e2e --school e2e-test --grades 1,2,3,4,5 --students 4
(cd .next/standalone && NODE_ENV=production PORT=3213 HOSTNAME=127.0.0.1 LEARNING_DATA_DIR=$PWD/../../.data/e2e \
  SCHOOL_ID=e2e-test EXEC_PROVIDER=none LEARNING_ATTESTATION_SECRET=$(openssl rand -hex 32) node server.js) &
node scripts/primary-e2e.mjs
```

Production-сервер без `LEARNING_ATTESTATION_SECRET`, с относительным путём к
данным или с `EXEC_PROVIDER=local` отказывается стартовать. Это защита
`schools/config.ts`, и для локального прогона ей дают локальные значения.
`EXEC_PROVIDER=none` — штатный режим «без судьи кода 9-го класса». Платные
API не трогаются.
