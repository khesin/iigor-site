// ============================================================
// ИИгор.РФ — клиентский скрипт.
// Задача 4.5: загрузочный экран и чат — единый терминальный сеанс
// (design.md, решение 12): монитор с лицом сверху, лог загрузки —
// первое сообщение области чата. Задачи 4.1–4.2: анимированная
// загрузка и моргающие глаза монитора.
// Чат, команды и игры — группа задач 7.
// ============================================================
(function () {
  "use strict";

  // ---------- Пасхалка консоли ----------
  console.log("ИИГОР: система готова к работе");

  // ---------- Единый терминальный сеанс (задача 4.5, решение 12) ----------
  //
  // Как это работает:
  // 1. Финальное состояние сеанса лежит в index.html: монитор с лицом
  //    (pre#boot) и лог загрузки как первое сообщение области чата
  //    (pre#boot-message внутри #chat-log). Оно показывается без
  //    JavaScript и при prefers-reduced-motion.
  // 2. Если анимация не запрещена настройками системы, скрипт
  //    запоминает финальное состояние, очищает лог и проигрывает
  //    последовательность: строки POST с задержками, счётчик проверки
  //    памяти, смена статусов «В ПРОЦЕССЕ...» → «ЗАВЕРШЕНА». Общая
  //    длительность — около 4–5 секунд. Полоса «включения CRT» убрана
  //    (решение 12): загрузка начинается сразу с появления строк.
  // 3. Последовательность пропускается любым нажатием клавиши
  //    или кликом: сразу показывается полный текст.
  // 4. При правке строк загрузки синхронно правьте статичный
  //    pre#boot-message в index.html (там финальное состояние).

  var boot = document.getElementById("boot");          // монитор с лицом
  var chatLog = document.getElementById("chat-log");   // область чата (лог сеанса)
  var bootMessage = document.getElementById("boot-message"); // первое сообщение: лог загрузки

  if (!boot || !chatLog || !bootMessage) {
    return; // на странице «Создатель» терминального сеанса нет
  }

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    return; // статичный сеанс уже показан целиком — анимация не нужна
  }

  // Финальные строки лога загрузки (первое сообщение сеанса).
  // ВНИМАНИЕ: синхронно со статичным pre#boot-message в index.html.
  var BootLines = [
    "> САМОТЕСТИРОВАНИЕ (POST)... ЗАПУЩЕНО",
    "> ПРОВЕРКА ПАМЯТИ........... 065536 КБ  ЗАВЕРШЕНА",
    "> ЗАГРУЗКА ЯДРА............. ЗАВЕРШЕНА",
    "> ИНИЦИАЛИЗАЦИЯ ХАРАКТЕРА... ЗАВЕРШЕНА",
    "> ПОИСК СМЫСЛА ЖИЗНИ........ В ПРОЦЕССЕ...",
    "",
    "> СИСТЕМА ИИГОР ГОТОВА К РАБОТЕ. ДОБРО ПОЖАЛОВАТЬ, ТОВАРИЩ."
  ];

  var finalMessageHTML = bootMessage.innerHTML.trim(); // финал первого сообщения (эталон)
  var finalHeaderHTML = boot.innerHTML.trim();         // арта монитора (для моргания)

  // Запас высоты лога на время анимации: вёрстка не «прыгает», пока
  // строки появляются по очереди. Меряем по высоте финального сообщения.
  var reservedHeight = Math.ceil(bootMessage.getBoundingClientRect().height);

  var timers = [];
  var memTimer = null;
  var finished = false;

  function later(fn, ms) {
    timers.push(window.setTimeout(fn, ms));
  }

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) {
      window.clearTimeout(timers[i]);
    }
    timers = [];
    if (memTimer !== null) {
      window.clearInterval(memTimer);
      memTimer = null;
    }
  }

  // Экранирование для безопасной вставки строк через innerHTML.
  function esc(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // Отрисовка: строки лога без курсора — декоративные курсоры убраны
  // в задаче 4.5 (решение 12); курсор живёт только в поле ввода чата
  // (задача 7.1).
  function render(lines) {
    var html = "";
    for (var i = 0; i < lines.length; i++) {
      if (i > 0) {
        html += "\n";
      }
      html += esc(lines[i]);
    }
    bootMessage.innerHTML = html;
  }

  // ---------- Моргание глаз монитора (задача 4.2) ----------
  //
  // Глаза монитора — подстрока «O    O» (латинская O; она уникальна на
  // экране: текст логотипа — кириллица). Моргание — подмена кадров: на
  // короткий миг кадр с закрытыми глазами («-    -») заменяет кадр с
  // открытыми, затем возвращается обратно. Моргание запускается после
  // окончания последовательности загрузки; при prefers-reduced-motion
  // глаза не моргают (статичный сеанс уже показан целиком).
  var EYE_OPEN = "O    O";
  var EYE_CLOSED = "-    -";
  var blinkTimer = null;

  function startBlink() {
    if (reduceMotion) {
      return; // уменьшенная анимация — не моргаем
    }
    if (finalHeaderHTML.indexOf(EYE_OPEN) < 0) {
      return; // глаза не найдены на экране — не моргаем (защита от расхождения арта)
    }
    var closedHTML = finalHeaderHTML.replace(EYE_OPEN, EYE_CLOSED);
    function blinkOnce() {
      boot.innerHTML = closedHTML; // глаза закрыты
      blinkTimer = window.setTimeout(function () {
        boot.innerHTML = finalHeaderHTML; // глаза открыты
        scheduleBlink();
      }, 150);
    }
    function scheduleBlink() {
      var delay = 2000 + Math.random() * 3000; // моргание каждые 2–5 секунд
      blinkTimer = window.setTimeout(blinkOnce, delay);
    }
    scheduleBlink();
  }

  function finish() {
    if (finished) {
      return;
    }
    finished = true;
    clearTimers();
    document.removeEventListener("keydown", skip, true);
    document.removeEventListener("pointerdown", skip, true);
    chatLog.style.minHeight = "";
    bootMessage.innerHTML = finalMessageHTML; // финальное состояние — как в index.html
    startBlink(); // монитор «оживает»: глаза начинают моргать (задача 4.2)
  }

  function skip() {
    finish();
  }

  // ---------- Проигрыш последовательности ----------
  //
  // Загрузка начинается сразу с появления строк: полосы «включения
  // CRT» нет (решение 12). Монитор с лицом показан статично сверху.

  chatLog.style.minHeight = reservedHeight + "px";
  bootMessage.innerHTML = "";

  // 1. Служебная строка запуска самотестирования (POST).
  later(function () {
    render([BootLines[0]]);
  }, 250);

  // 2. Проверка памяти: счётчик от 0 до 65536 КБ, затем статус.
  var MEM_TOTAL = 65536;
  var MEM_STEP = 4096;
  var memLine = "> ПРОВЕРКА ПАМЯТИ...........";
  later(function () {
    var mem = 0;
    memTimer = window.setInterval(function () {
      mem += MEM_STEP;
      if (mem >= MEM_TOTAL) {
        window.clearInterval(memTimer);
        memTimer = null;
        render([BootLines[0], BootLines[1]]);
      } else {
        var kb = ("000000" + mem).slice(-6); // 004096, 008192, ...
        render([BootLines[0], memLine + " " + kb + " КБ"]);
      }
    }, 60);
  }, 750);

  // 3. Загрузка ядра: «В ПРОЦЕССЕ...» → «ЗАВЕРШЕНА».
  later(function () {
    render(BootLines.slice(0, 2)
      .concat(["> ЗАГРУЗКА ЯДРА............. В ПРОЦЕССЕ..."]));
  }, 2250);
  later(function () {
    render(BootLines.slice(0, 3));
  }, 2700);

  // 4. Инициализация характера: «В ПРОЦЕССЕ...» → «ЗАВЕРШЕНА».
  later(function () {
    render(BootLines.slice(0, 3)
      .concat(["> ИНИЦИАЛИЗАЦИЯ ХАРАКТЕРА... В ПРОЦЕССЕ..."]));
  }, 2900);
  later(function () {
    render(BootLines.slice(0, 4));
  }, 3300);

  // 5. Финал: поиск смысла жизни (вечен) и приветствие.
  later(function () {
    render(BootLines);
  }, 3650);

  later(finish, 4450); // последовательность завершена — лог как в index.html

  // 6. Пропуск любым нажатием клавиши или кликом.
  document.addEventListener("keydown", skip, true);
  document.addEventListener("pointerdown", skip, true);
})();