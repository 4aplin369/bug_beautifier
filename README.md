# Bug Beautifier

AI-инструмент для QA, который превращает сырой поток мыслей про баг в аккуратный баг-репорт для Jira, TestIT, Markdown или обычного copy-paste.

## Суть идеи

Тестировщик часто уже понимает баг, но всё равно тратит время на ручное оформление:

- придумать нормальный заголовок;
- разложить действия по шагам;
- отделить actual result от expected result;
- указать severity;
- вытащить environment;
- понять, каких данных не хватает;
- оформить всё так, чтобы это не выглядело как “ну там оно сломалось”.

Bug Beautifier решает именно эту боль:

> Я пишу одно кривое предложение. Инструмент отдаёт красивый баг-репорт.

## Пример

Input:

```text
на ios если открыть профиль потом свернуть приложение а потом включить vpn и вернуться то экран белый
```

Output:

```markdown
## Title
White screen appears after returning to the app with VPN enabled on iOS

## Steps to Reproduce
1. Open the profile screen on iOS.
2. Minimize the application.
3. Enable VPN.
4. Return to the application.

## Actual Result
The profile screen is replaced by a white screen.

## Expected Result
The profile screen should load correctly after returning to the app.

## Severity
Medium

## Environment
iOS

## Missing Information
- App version is not specified.
- iOS version is not specified.
- Reproducibility is not specified.
```

## Почему тут нужен AI

Без AI это быстро превращается в конструктор шаблонов: пользователь всё равно должен сам думать, куда что положить.

А магия продукта в другом:

- пользователь пишет как человек;
- AI структурирует как опытный QA;
- интерфейс помогает быстро скопировать результат туда, где он нужен.

То есть ядро MVP:

> messy input -> AI structured report -> one-click copy.

## Формат продукта

Начинаем с web app.

Почему не desktop:

- быстрее собрать;
- проще шарить;
- проще деплоить;
- не нужны установщики;
- не надо сразу думать про Windows/macOS сборки;
- API-ключ можно спрятать на backend route.

Desktop или browser extension можно делать позже, если появится реальная потребность.

## Первый экран

Идея интерфейса:

- слева сырой ввод бага;
- справа структурированный репорт;
- рядом quality/missing info панель;
- сверху или снизу быстрые actions: Beautify, Copy, Jira, Markdown, TestIT.

Вайб:

- не скучная корпоративная форма;
- скорее QA cockpit / incident terminal;
- визуально красиво, но практично;
- сразу открывается инструмент, а не landing page.

## MVP-функции

Обязательно:

- raw bug input;
- кнопка Beautify;
- mock AI response на первом этапе;
- потом реальный AI API route;
- structured preview;
- редактируемые поля результата;
- copy full report;
- copy Jira format;
- copy Markdown format;
- missing information list;
- история последних репортов в localStorage;
- нормальное состояние ошибки, если AI не ответил.

Хорошо бы добавить:

- выбор языка: RU / EN;
- tone mode: Corporate QA, Jira style, Startup, Minimal, Super detailed;
- bug quality score;
- severity assistant;
- reproducibility meter;
- screenshot drop zone.

Пока не делаем:

- авторизацию;
- оплату;
- team workspaces;
- browser extension;
- desktop app;
- сложную аналитику;
- кастомный template builder.

## AI-подход

Первый реалистичный вариант:

- Qwen через OpenRouter или DashScope/Alibaba Model Studio;
- backend route `/api/beautify-bug`;
- API key только на сервере;
- frontend получает уже готовый JSON;
- UI рендерит этот JSON в разные форматы.

Целевой JSON:

```json
{
  "title": "White screen appears after returning to the app with VPN enabled on iOS",
  "steps": [
    "Open the profile screen on iOS.",
    "Minimize the application.",
    "Enable VPN.",
    "Return to the application."
  ],
  "actualResult": "A white screen is displayed.",
  "expectedResult": "The profile screen should load correctly.",
  "severity": "Medium",
  "environment": "iOS",
  "reproducibility": "Not specified",
  "missingInfo": [
    "App version",
    "iOS version",
    "Reproducibility"
  ],
  "jiraText": "...",
  "testItText": "...",
  "markdownText": "..."
}
```

## Промпт-скелет

```text
You are a senior QA engineer.
Convert messy bug descriptions into clear structured bug reports.
Do not invent critical facts.
If information is missing, add it to missingInfo.
Return valid JSON only.
```

## Стек

Frontend:

- Next.js;
- React;
- TypeScript;
- Tailwind CSS;
- lucide-react icons.

Backend:

- Next.js API route;
- OpenAI-compatible SDK;
- Qwen model через OpenRouter или DashScope.

Storage:

- localStorage для MVP.

Позже:

- Supabase/Firebase;
- auth;
- сохранённые шаблоны;
- cloud history.

## План первых шагов

1. Создать Next.js приложение в этом репозитории.
2. Собрать основной cockpit UI без реального AI.
3. Описать TypeScript-схему баг-репорта.
4. Сделать mock beautifier, чтобы UI уже работал.
5. Добавить copy actions.
6. Добавить localStorage history.
7. Подключить backend route `/api/beautify-bug`.
8. Подключить Qwen/OpenRouter или DashScope.
9. Прогнать 10-20 реальных кривых описаний багов.
10. Дополировать quality score и missing info hints.

## Локальный запуск

```powershell
npm.cmd install
npm.cmd run dev
```

Приложение откроется на:

```text
http://127.0.0.1:3000
```

Если внешний браузер ругается на WebSocket/HMR или кнопки ведут себя странно, запускай стабильный локальный режим без dev-HMR:

```powershell
npm.cmd run start:local
```

## Настройка AI

Для реального AI-ответа нужен ключ OpenRouter.

1. Создать файл `.env.local`.
2. Заполнить его по примеру `.env.example`.

```env
OPENROUTER_API_KEY=your_key_here
OPENROUTER_MODEL=qwen/qwen3-next-80b-a3b-instruct:free
```

Если ключ не настроен или OpenRouter недоступен, приложение использует локальный mock-ответ, чтобы интерфейс не ломался.

## Первый milestone

Готово, когда:

1. Открываем приложение.
2. Вставляем одно messy bug description.
3. Жмём Beautify.
4. Получаем structured report.
5. Копируем Jira/Markdown output.
6. Репорт сохраняется в локальную историю.

## Рабочее название

Пока оставляем:

**Bug Beautifier**

Потом можно подумать над:

- Bugsmith;
- ReproKit;
- QA Signal;
- BugBrief;
- Repro Pilot.
