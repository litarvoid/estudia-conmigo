const STORAGE_KEY = "estudia-conmigo-v1";

const starterCards = [
  {
    question: "¿Cuál es la mejor forma de comprobar si has entendido un tema?",
    answer: "Explicarlo con tus palabras, sin mirar los apuntes, y responder preguntas sobre él."
  },
  {
    question: "¿Qué debes hacer después de corregir un ejercicio?",
    answer: "Anotar el error, entender por qué ocurrió y repetir un ejercicio parecido más tarde."
  },
  {
    question: "¿Cómo se reparte bien el repaso antes de un examen?",
    answer: "En varias sesiones cortas durante los días previos, dejando el último día para un repaso ligero."
  },
  {
    question: "¿Qué significa estudiar de forma activa?",
    answer: "Recordar, practicar y aplicar lo aprendido en lugar de limitarte a releer o subrayar."
  }
];

const defaultState = {
  tasks: [],
  cards: starterCards,
  exams: [],
  sessions: 0
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaultState, ...saved };
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();
let cardIndex = 0;
let showingAnswer = false;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  }[character]));
}

function formatDate(value) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short"
  }).format(new Date(`${value}T12:00:00`));
}

function daysUntil(value) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${value}T00:00:00`);
  return Math.round((date - today) / 86400000);
}

function renderStats() {
  const done = state.tasks.filter((task) => task.done).length;
  document.querySelector("#stat-tasks").textContent = `${done}/${state.tasks.length}`;
  document.querySelector("#stat-sessions").textContent = state.sessions;
  document.querySelector("#session-count").textContent = state.sessions;

  const upcoming = state.exams
    .map((exam) => daysUntil(exam.date))
    .filter((days) => days >= 0)
    .sort((a, b) => a - b)[0];
  document.querySelector("#stat-next-exam").textContent =
    upcoming === undefined ? "—" : upcoming === 0 ? "¡Hoy!" : `${upcoming} días`;
}

function renderTasks() {
  const list = document.querySelector("#task-list");
  const sorted = [...state.tasks].sort((a, b) =>
    Number(a.done) - Number(b.done) || (a.date || "9999").localeCompare(b.date || "9999")
  );

  list.innerHTML = sorted.map((task) => `
    <li class="task ${task.done ? "done" : ""}">
      <input type="checkbox" data-toggle-task="${task.id}" ${task.done ? "checked" : ""} aria-label="Marcar tarea como hecha">
      <div>
        <div class="task-title">${escapeHtml(task.title)}</div>
        <div class="task-meta">
          ${escapeHtml(task.subject)} · ${formatDate(task.date)}
          <span class="priority ${task.priority}">${escapeHtml(task.priority)}</span>
        </div>
      </div>
      <button class="icon-button" type="button" data-delete-task="${task.id}" aria-label="Borrar tarea">🗑️</button>
    </li>
  `).join("");

  document.querySelector("#task-empty").classList.toggle("hidden", state.tasks.length > 0);
  const percent = state.tasks.length
    ? Math.round((state.tasks.filter((task) => task.done).length / state.tasks.length) * 100)
    : 0;
  document.querySelector("#task-progress").style.width = `${percent}%`;
  document.querySelector("#task-progress-text").textContent = `${percent} % completado`;
  renderStats();
}

function renderCard() {
  if (!state.cards.length) state.cards = starterCards;
  cardIndex = (cardIndex + state.cards.length) % state.cards.length;
  const card = state.cards[cardIndex];
  document.querySelector("#flashcard-label").textContent = showingAnswer ? "Respuesta" : "Pregunta";
  document.querySelector("#flashcard-text").textContent = showingAnswer ? card.answer : card.question;
  document.querySelector("#card-counter").textContent = `${cardIndex + 1} de ${state.cards.length}`;
}

function renderExams() {
  const list = document.querySelector("#exam-list");
  const sorted = [...state.exams].sort((a, b) => a.date.localeCompare(b.date));
  list.innerHTML = sorted.map((exam) => {
    const days = daysUntil(exam.date);
    const label = days < 0 ? "Ya pasó" : days === 0 ? "¡Es hoy!" : days === 1 ? "Mañana" : `Quedan ${days} días`;
    return `
      <article class="exam">
        <div class="days">${days < 0 ? "✓" : days}</div>
        <h3>${escapeHtml(exam.subject)}</h3>
        <p><strong>${label}</strong> · ${formatDate(exam.date)}</p>
        ${exam.topics ? `<p>${escapeHtml(exam.topics)}</p>` : ""}
        <button class="icon-button" type="button" data-delete-exam="${exam.id}" aria-label="Borrar examen">🗑️</button>
      </article>
    `;
  }).join("");
  document.querySelector("#exam-empty").classList.toggle("hidden", state.exams.length > 0);
  renderStats();
}

document.querySelector("#task-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.tasks.push({
    id: crypto.randomUUID(),
    title: document.querySelector("#task-title").value.trim(),
    subject: document.querySelector("#task-subject").value.trim(),
    date: document.querySelector("#task-date").value,
    priority: document.querySelector("#task-priority").value,
    done: false
  });
  event.target.reset();
  saveState();
  renderTasks();
});

document.querySelector("#task-list").addEventListener("click", (event) => {
  const toggleId = event.target.dataset.toggleTask;
  const deleteId = event.target.dataset.deleteTask;
  if (toggleId) {
    const task = state.tasks.find((item) => item.id === toggleId);
    if (task) task.done = !task.done;
  }
  if (deleteId) state.tasks = state.tasks.filter((item) => item.id !== deleteId);
  if (toggleId || deleteId) {
    saveState();
    renderTasks();
  }
});

document.querySelector("#flashcard").addEventListener("click", () => {
  showingAnswer = !showingAnswer;
  renderCard();
});
document.querySelector("#card-next").addEventListener("click", () => {
  cardIndex += 1;
  showingAnswer = false;
  renderCard();
});
document.querySelector("#card-prev").addEventListener("click", () => {
  cardIndex -= 1;
  showingAnswer = false;
  renderCard();
});
document.querySelector("#card-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.cards.push({
    question: document.querySelector("#card-question").value.trim(),
    answer: document.querySelector("#card-answer").value.trim()
  });
  cardIndex = state.cards.length - 1;
  showingAnswer = false;
  event.target.reset();
  saveState();
  renderCard();
});

document.querySelector("#exam-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.exams.push({
    id: crypto.randomUUID(),
    subject: document.querySelector("#exam-subject").value.trim(),
    date: document.querySelector("#exam-date").value,
    topics: document.querySelector("#exam-topics").value.trim()
  });
  event.target.reset();
  saveState();
  renderExams();
});

document.querySelector("#exam-list").addEventListener("click", (event) => {
  const deleteId = event.target.dataset.deleteExam;
  if (!deleteId) return;
  state.exams = state.exams.filter((exam) => exam.id !== deleteId);
  saveState();
  renderExams();
});

// Pomodoro
const STUDY_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
let remaining = STUDY_SECONDS;
let timerId = null;
let onBreak = false;

function renderTimer() {
  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");
  document.querySelector("#timer").textContent = `${minutes}:${seconds}`;
  document.querySelector("#timer-mode").textContent = onBreak ? "Descanso" : "A estudiar";
  document.querySelector("#timer-start").textContent = timerId ? "Pausar" : remaining === (onBreak ? BREAK_SECONDS : STUDY_SECONDS) ? "Empezar" : "Seguir";
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  renderTimer();
}

document.querySelector("#timer-start").addEventListener("click", () => {
  if (timerId) {
    stopTimer();
    return;
  }
  timerId = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      if (!onBreak) {
        state.sessions += 1;
        saveState();
        renderStats();
      }
      onBreak = !onBreak;
      remaining = onBreak ? BREAK_SECONDS : STUDY_SECONDS;
      stopTimer();
      alert(onBreak ? "Sesión terminada. Tómate 5 minutos de descanso." : "Descanso terminado. ¿Otra sesión?");
      return;
    }
    renderTimer();
  }, 1000);
  renderTimer();
});

document.querySelector("#timer-reset").addEventListener("click", () => {
  stopTimer();
  onBreak = false;
  remaining = STUDY_SECONDS;
  renderTimer();
});

renderTasks();
renderCard();
renderExams();
renderTimer();

// Apuntes guardados localmente con IndexedDB
const FILES_DB = "estudia-conmigo-files";
const FILES_STORE = "files";
let previewUrl = null;

function openFilesDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(FILES_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILES_STORE)) {
        db.createObjectStore(FILES_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function filesTransaction(mode, action) {
  const db = await openFilesDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILES_STORE, mode);
    const store = transaction.objectStore(FILES_STORE);
    const request = action(store);
    transaction.oncomplete = () => {
      db.close();
      resolve(request?.result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("La operación se canceló"));
    };
  });
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unit = units[0];
  for (let index = 1; index < units.length && size >= 1024; index += 1) {
    size /= 1024;
    unit = units[index];
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${unit}`;
}

function fileIcon(name, type = "") {
  const extension = name.split(".").pop().toLowerCase();
  if (extension === "pdf" || type === "application/pdf") return "📕";
  if (["doc", "docx", "odt", "rtf"].includes(extension)) return "📘";
  if (["ppt", "pptx"].includes(extension)) return "📙";
  if (["xls", "xlsx", "csv"].includes(extension)) return "📗";
  if (type.startsWith("image/")) return "🖼️";
  return "📄";
}

async function getStoredFiles() {
  const files = await filesTransaction("readonly", (store) => store.getAll());
  return (files || []).sort((a, b) => b.createdAt - a.createdAt);
}

async function renderFiles() {
  const list = document.querySelector("#file-list");
  const search = document.querySelector("#file-search").value.trim().toLowerCase();
  try {
    const files = await getStoredFiles();
    const visible = files.filter((file) =>
      `${file.name} ${file.subject}`.toLowerCase().includes(search)
    );
    document.querySelector("#file-count").textContent =
      `${files.length} ${files.length === 1 ? "archivo" : "archivos"}`;
    document.querySelector("#file-empty").classList.toggle("hidden", visible.length > 0);
    document.querySelector("#file-empty").textContent = files.length
      ? "No hay apuntes que coincidan con esa búsqueda."
      : "Todavía no has subido apuntes. Empieza por el tema que tengas que estudiar hoy.";

    list.innerHTML = visible.map((file) => `
      <article class="file-card">
        <div class="file-icon" aria-hidden="true">${fileIcon(file.name, file.type)}</div>
        <div class="file-name">${escapeHtml(file.name)}</div>
        <div class="file-meta">
          ${escapeHtml(file.subject || "Sin asignatura")} · ${formatFileSize(file.size)}<br>
          Subido el ${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(file.createdAt)}
        </div>
        <div class="file-actions">
          <button class="button primary" type="button" data-open-file="${file.id}">Abrir</button>
          <button class="button ghost dark" type="button" data-download-file="${file.id}">Descargar</button>
          <button class="icon-button" type="button" data-delete-file="${file.id}" aria-label="Borrar ${escapeHtml(file.name)}">🗑️</button>
        </div>
      </article>
    `).join("");
  } catch (error) {
    document.querySelector("#upload-status").textContent =
      "Este navegador no ha permitido guardar archivos. Prueba con Chrome, Edge, Firefox o Safari actualizado.";
    console.error(error);
  }
}

async function addFiles(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  const subject = document.querySelector("#file-subject").value.trim() || "Sin asignatura";
  const status = document.querySelector("#upload-status");
  status.textContent = `Guardando ${files.length} ${files.length === 1 ? "archivo" : "archivos"}…`;

  try {
    for (const file of files) {
      await filesTransaction("readwrite", (store) => store.put({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type,
        size: file.size,
        subject,
        createdAt: Date.now(),
        blob: file
      }));
    }
    status.textContent = `✅ ${files.length} ${files.length === 1 ? "archivo guardado" : "archivos guardados"} en ${subject}.`;
    await renderFiles();
  } catch (error) {
    status.textContent = "No se han podido guardar. Puede que el archivo sea demasiado grande para el espacio disponible en este navegador.";
    console.error(error);
  }
}

function closeFilePreview() {
  document.querySelector("#file-preview").classList.add("hidden");
  document.querySelector("#file-preview-body").innerHTML = "";
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
}

async function findStoredFile(id) {
  const files = await getStoredFiles();
  return files.find((file) => file.id === id);
}

async function openStoredFile(id) {
  const file = await findStoredFile(id);
  if (!file) return;
  closeFilePreview();
  previewUrl = URL.createObjectURL(file.blob);
  const extension = file.name.split(".").pop().toLowerCase();
  const preview = document.querySelector("#file-preview");
  const body = document.querySelector("#file-preview-body");
  document.querySelector("#file-preview-title").textContent = file.name;

  if (extension === "pdf" || file.type === "application/pdf") {
    body.innerHTML = `<iframe title="Vista previa de ${escapeHtml(file.name)}" src="${previewUrl}"></iframe>`;
  } else if (file.type.startsWith("image/")) {
    body.innerHTML = `<img src="${previewUrl}" alt="${escapeHtml(file.name)}">`;
  } else if (file.type.startsWith("text/") || ["txt", "md", "csv"].includes(extension)) {
    body.innerHTML = `<pre>${escapeHtml(await file.blob.text())}</pre>`;
  } else {
    body.innerHTML = `
      <p>Este formato, como Word o PowerPoint, no siempre se puede previsualizar en el navegador.</p>
      <p><a class="button primary" href="${previewUrl}" download="${escapeHtml(file.name)}">Descargar para abrirlo</a></p>
    `;
  }
  preview.classList.remove("hidden");
  preview.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function downloadStoredFile(id) {
  const file = await findStoredFile(id);
  if (!file) return;
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fileInput = document.querySelector("#file-input");
const dropzone = document.querySelector("#dropzone");

fileInput.addEventListener("change", async () => {
  await addFiles(fileInput.files);
  fileInput.value = "";
});

["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("dragging");
  });
});
["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragging");
  });
});
dropzone.addEventListener("drop", (event) => addFiles(event.dataTransfer.files));

document.querySelector("#file-form").addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#file-search").addEventListener("input", renderFiles);
document.querySelector("#file-preview-close").addEventListener("click", closeFilePreview);
document.querySelector("#file-list").addEventListener("click", async (event) => {
  const openId = event.target.dataset.openFile;
  const downloadId = event.target.dataset.downloadFile;
  const deleteId = event.target.dataset.deleteFile;
  if (openId) await openStoredFile(openId);
  if (downloadId) await downloadStoredFile(downloadId);
  if (deleteId && confirm("¿Borrar este archivo de este dispositivo?")) {
    await filesTransaction("readwrite", (store) => store.delete(deleteId));
    closeFilePreview();
    await renderFiles();
  }
});

renderFiles();
