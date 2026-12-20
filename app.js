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
          <button class="button primary" type="button" data-study-file="${file.id}">✨ Crear estudio</button>
          <button class="button ghost dark" type="button" data-open-file="${file.id}">Abrir</button>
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
    const uploaded = [];
    for (const file of files) {
      const record = {
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type,
        size: file.size,
        subject,
        createdAt: Date.now(),
        blob: file
      };
      await filesTransaction("readwrite", (store) => store.put(record));
      uploaded.push(record);
    }
    status.textContent = `✅ ${files.length} ${files.length === 1 ? "archivo guardado" : "archivos guardados"} en ${subject}.`;
    await renderFiles();
    if (uploaded.length) await openStudyStudio(uploaded[uploaded.length - 1].id);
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
  const studyId = event.target.dataset.studyFile;
  const downloadId = event.target.dataset.downloadFile;
  const deleteId = event.target.dataset.deleteFile;
  if (studyId) await openStudyStudio(studyId);
  if (openId) await openStoredFile(openId);
  if (downloadId) await downloadStoredFile(downloadId);
  if (deleteId && confirm("¿Borrar este archivo de este dispositivo?")) {
    await filesTransaction("readwrite", (store) => store.delete(deleteId));
    closeFilePreview();
    await renderFiles();
  }
});

renderFiles();

// Generador local de material de estudio desde los apuntes
let currentStudyFileId = null;
let currentStudyText = "";
let currentGeneratedCards = [];
let currentGeneratedText = "";
let currentQuiz = [];

async function openStudyStudio(id) {
  const file = await findStoredFile(id);
  if (!file) return;
  currentStudyFileId = id;
  currentStudyText = file.extractedText || "";
  currentGeneratedCards = [];
  currentGeneratedText = "";
  currentQuiz = [];
  document.querySelector("#study-file-name").textContent =
    `${file.name} · ${file.subject || "Sin asignatura"}`;
  document.querySelector("#study-status").textContent =
    "Elige qué quieres crear. El análisis se hace en este navegador y el archivo no sale de tu dispositivo.";
  document.querySelector("#study-output").innerHTML = "";
  document.querySelectorAll("[data-study-action]").forEach((button) => button.classList.remove("active"));
  const studio = document.querySelector("#study-studio");
  studio.classList.remove("hidden");
  studio.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cleanExtractedText(text) {
  return String(text || "")
    .replace(/\u0000/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractOfficeText(blob, extension) {
  if (!window.JSZip) throw new Error("No se ha podido cargar el lector de documentos.");
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const paths = Object.keys(zip.files).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const wanted = paths.filter((path) => {
    if (extension === "pptx") return /^ppt\/slides\/slide\d+\.xml$/.test(path);
    if (extension === "xlsx") return path === "xl/sharedStrings.xml" || /^xl\/worksheets\/sheet\d+\.xml$/.test(path);
    if (extension === "odt") return path === "content.xml";
    return false;
  });

  const chunks = [];
  for (const path of wanted) {
    const xml = await zip.files[path].async("text");
    const documentXml = new DOMParser().parseFromString(xml, "application/xml");
    const nodes = [...documentXml.getElementsByTagNameNS("*", "t")];
    const paragraphs = [...documentXml.getElementsByTagNameNS("*", "p")];
    if (extension === "odt" && paragraphs.length) {
      chunks.push(paragraphs.map((node) => node.textContent.trim()).filter(Boolean).join("\n"));
    } else {
      chunks.push(nodes.map((node) => node.textContent.trim()).filter(Boolean).join(" "));
    }
  }
  return chunks.join("\n\n");
}

async function extractFileText(file) {
  if (file.extractedText) return file.extractedText;
  const extension = file.name.split(".").pop().toLowerCase();
  let text = "";

  if (["txt", "md", "csv"].includes(extension) || file.type.startsWith("text/")) {
    text = await file.blob.text();
  } else if (extension === "rtf") {
    text = (await file.blob.text())
      .replace(/\\par[d]?/g, "\n")
      .replace(/\\'[0-9a-f]{2}/gi, " ")
      .replace(/\\[a-z]+-?\d* ?/gi, " ")
      .replace(/[{}]/g, " ");
  } else if (extension === "pdf" || file.type === "application/pdf") {
    if (!window.pdfjsLib) throw new Error("No se ha podido cargar el lector de PDF. Comprueba tu conexión y vuelve a intentarlo.");
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({ data: await file.blob.arrayBuffer() }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => item.str).join(" "));
    }
    text = pages.join("\n\n");
  } else if (extension === "docx") {
    if (!window.mammoth) throw new Error("No se ha podido cargar el lector de Word. Comprueba tu conexión y vuelve a intentarlo.");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.blob.arrayBuffer() });
    text = result.value;
  } else if (["pptx", "xlsx", "odt"].includes(extension)) {
    text = await extractOfficeText(file.blob, extension);
  } else if (["doc", "ppt", "xls"].includes(extension)) {
    const bytes = new Uint8Array(await file.blob.arrayBuffer());
    const decoded = new TextDecoder("windows-1252").decode(bytes);
    text = (decoded.match(/[\p{L}\p{N}][\p{L}\p{N}\s,.;:()áéíóúüñÁÉÍÓÚÜÑ-]{25,}/gu) || []).join("\n");
  } else if (file.type.startsWith("image/")) {
    throw new Error("De momento no puedo leer el texto de una imagen. Sube el apunte en PDF, DOCX o TXT, o una foto convertida a PDF con texto.");
  } else {
    throw new Error("Este formato todavía no se puede analizar. Prueba con PDF, DOCX, PPTX, ODT o TXT.");
  }

  text = cleanExtractedText(text);
  if (text.length < 300) {
    throw new Error("No he encontrado suficiente texto legible. Si es un PDF escaneado o una foto de apuntes, necesitará OCR; prueba con un PDF que tenga texto seleccionable o con un DOCX.");
  }

  const cachedText = text.slice(0, 750000);
  await filesTransaction("readwrite", (store) => store.put({
    ...file,
    extractedText: cachedText,
    extractedAt: Date.now()
  }));
  return cachedText;
}

const STUDY_STOPWORDS = new Set(`
a al algo algunas algunos ante antes aquel aquella aquellas aquello aquellos aqui así aun aunque bajo bien cada como con contra cual cuales cuando cuanto de del desde donde dos e el ella ellas ellos en entre era eran es esa esas ese eso esos esta estas este esto estos estar fue fueron ha han hasta hay la las le les lo los más me mi mis mucho muy nada ni no nos nosotros o otra otras otro otros para pero poco por porque que qué quien quienes se ser si sin sobre su sus también tan tanto te tiene tienen todo todos tu tus un una unas unos y ya
the and for with that this from are was were has have had not but you your can will would there their then than into about which when what where who how all any each other some such only over also after before between through during
`.trim().split(/\s+/));

function normalizeWord(word) {
  return word.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function studyWords(text) {
  return text.match(/[\p{L}][\p{L}\p{M}'-]*/gu) || [];
}

function keywordStats(text) {
  const stats = new Map();
  for (const word of studyWords(text)) {
    const normalized = normalizeWord(word);
    if (normalized.length < 4 || STUDY_STOPWORDS.has(normalized) || /^\d+$/.test(normalized)) continue;
    const current = stats.get(normalized) || { word, normalized, count: 0 };
    current.count += 1;
    if (word.length > current.word.length) current.word = word;
    stats.set(normalized, current);
  }
  return [...stats.values()].sort((a, b) => b.count - a.count || b.word.length - a.word.length);
}

function studySentences(text) {
  const candidates = [];
  for (const paragraph of text.split(/\n+/)) {
    const cleaned = paragraph.replace(/\s+/g, " ").trim();
    if (!cleaned) continue;
    const parts = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
    for (const part of parts) candidates.push(part.trim());
  }

  const seen = new Set();
  return candidates.filter((sentence) => {
    const words = studyWords(sentence);
    const normalized = normalizeWord(sentence).replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
    if (sentence.length < 45 || sentence.length > 340 || words.length < 7 || seen.has(normalized)) return false;
    if ((sentence.match(/\p{L}/gu) || []).length / sentence.length < 0.62) return false;
    seen.add(normalized);
    return true;
  }).map((sentence, index) => ({ sentence, index }));
}

function rankedSentences(text) {
  const keywords = new Map(keywordStats(text).slice(0, 80).map((item) => [item.normalized, item.count]));
  const markers = [" es ", " son ", " consiste ", " significa ", " se define ", " porque ", " por tanto ", " ejemplo ", " importante ", " principal "];
  return studySentences(text).map((item) => {
    const words = studyWords(item.sentence);
    const keywordScore = words.reduce((total, word) => {
      const count = keywords.get(normalizeWord(word)) || 0;
      return total + (count ? Math.log2(count + 1) : 0);
    }, 0) / Math.sqrt(words.length);
    const markerScore = markers.reduce((total, marker) =>
      total + (` ${normalizeWord(item.sentence)} `.includes(marker) ? 1.4 : 0), 0);
    const positionScore = Math.max(0, 1.2 - item.index * 0.015);
    return { ...item, score: keywordScore + markerScore + positionScore };
  }).sort((a, b) => b.score - a.score);
}

function extractConcepts(text) {
  const concepts = [];
  const seen = new Set();
  const definitionPattern = /^(.{3,75}?)\s+(es|son|se define como|consiste en|significa|se denomina|se llama)\s+(.{12,})$/i;

  for (const { sentence } of studySentences(text)) {
    const match = sentence.replace(/[.!?]+$/, "").match(definitionPattern);
    if (!match) continue;
    const name = match[1]
      .replace(/^(el|la|los|las|un|una|unos|unas|en cambio|además|por ejemplo|es decir)[,\s]+/i, "")
      .trim();
    const normalized = normalizeWord(name);
    if (studyWords(name).length > 7 || seen.has(normalized)) continue;
    if (/^(esto|eso|ello|él|ella|ellos|ellas|se|que|cuando|donde)$/i.test(name)) continue;
    seen.add(normalized);
    concepts.push({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      explanation: sentence
    });
    if (concepts.length >= 10) break;
  }

  if (concepts.length < 6) {
    const sentences = rankedSentences(text);
    for (const keyword of keywordStats(text).slice(0, 30)) {
      if (seen.has(keyword.normalized)) continue;
      const found = sentences.find(({ sentence }) =>
        studyWords(sentence).some((word) => normalizeWord(word) === keyword.normalized)
      );
      if (!found) continue;
      seen.add(keyword.normalized);
      concepts.push({ name: keyword.word, explanation: found.sentence });
      if (concepts.length >= 10) break;
    }
  }
  return concepts;
}

function clozeFromSentence(sentence, keywords) {
  const tokens = [...sentence.matchAll(/[\p{L}][\p{L}\p{M}'-]*/gu)];
  const candidates = tokens
    .map((match) => ({
      word: match[0],
      index: match.index,
      stats: keywords.find((keyword) => keyword.normalized === normalizeWord(match[0]))
    }))
    .filter((candidate) => candidate.stats && candidate.word.length >= 5)
    .sort((a, b) => b.stats.count - a.stats.count);
  if (!candidates.length) return null;
  const chosen = candidates[0];
  return {
    answer: chosen.word,
    blankSentence: `${sentence.slice(0, chosen.index)}_____${sentence.slice(chosen.index + chosen.word.length)}`,
    sentence
  };
}

function generateStudyCards(text) {
  const cards = [];
  const seen = new Set();
  const addCard = (question, answer) => {
    const key = normalizeWord(question);
    if (!question || !answer || seen.has(key)) return;
    seen.add(key);
    cards.push({ question, answer });
  };

  for (const concept of extractConcepts(text).slice(0, 7)) {
    addCard(`Explica el concepto: ${concept.name}`, concept.explanation);
  }

  const keywords = keywordStats(text).slice(0, 80);
  for (const { sentence } of rankedSentences(text)) {
    const cloze = clozeFromSentence(sentence, keywords);
    if (!cloze) continue;
    addCard(`Completa la frase: ${cloze.blankSentence}`, `${cloze.answer}. ${cloze.sentence}`);
    if (cards.length >= 14) break;
  }
  return cards;
}

function shuffled(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function generateQuiz(text) {
  const keywords = keywordStats(text).slice(0, 90);
  const questions = [];
  const usedAnswers = new Set();

  for (const { sentence } of rankedSentences(text)) {
    const cloze = clozeFromSentence(sentence, keywords);
    if (!cloze || usedAnswers.has(normalizeWord(cloze.answer))) continue;
    const distractors = shuffled(keywords.filter((keyword) =>
      keyword.normalized !== normalizeWord(cloze.answer) &&
      !normalizeWord(sentence).includes(keyword.normalized)
    )).slice(0, 3).map((keyword) => keyword.word);
    if (distractors.length < 3) continue;
    usedAnswers.add(normalizeWord(cloze.answer));
    questions.push({
      question: `Completa la frase: ${cloze.blankSentence}`,
      options: shuffled([cloze.answer, ...distractors]),
      answer: cloze.answer,
      explanation: cloze.sentence
    });
    if (questions.length >= 10) break;
  }
  return questions;
}

function generatedActionsHtml() {
  return `
    <div class="generated-actions">
      <button class="button ghost dark" type="button" data-copy-generated>Copiar</button>
      <button class="button ghost dark" type="button" data-download-generated>Descargar como texto</button>
    </div>
  `;
}

function renderSummary(text) {
  const selected = rankedSentences(text)
    .slice(0, 9)
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence);
  currentGeneratedText = `RESUMEN\n\n${selected.map((sentence) => `- ${sentence}`).join("\n")}`;
  return `
    <h4>Resumen</h4>
    <ul class="generated-list">${selected.map((sentence) => `<li>${escapeHtml(sentence)}</li>`).join("")}</ul>
    ${generatedActionsHtml()}
  `;
}

function renderConcepts(text) {
  const concepts = extractConcepts(text);
  currentGeneratedText = `CONCEPTOS CLAVE\n\n${concepts.map((concept) => `${concept.name}: ${concept.explanation}`).join("\n\n")}`;
  return `
    <h4>Conceptos clave</h4>
    <div class="concept-grid">
      ${concepts.map((concept) => `
        <article class="concept">
          <h4>${escapeHtml(concept.name)}</h4>
          <p>${escapeHtml(concept.explanation)}</p>
        </article>
      `).join("")}
    </div>
    ${generatedActionsHtml()}
  `;
}

function renderGeneratedCards(text) {
  currentGeneratedCards = generateStudyCards(text);
  currentGeneratedText = `TARJETAS\n\n${currentGeneratedCards.map((card, index) =>
    `${index + 1}. ${card.question}\nRespuesta: ${card.answer}`
  ).join("\n\n")}`;
  return `
    <h4>Tarjetas generadas (${currentGeneratedCards.length})</h4>
    <div class="generated-cards">
      ${currentGeneratedCards.map((card) => `
        <article class="generated-card">
          <h4>${escapeHtml(card.question)}</h4>
          <p>${escapeHtml(card.answer)}</p>
        </article>
      `).join("")}
    </div>
    <div class="generated-actions">
      <button class="button primary" type="button" data-add-generated-cards>Añadir a mi mazo de tarjetas</button>
      <button class="button ghost dark" type="button" data-copy-generated>Copiar</button>
    </div>
  `;
}

function renderOpenQuestions(text) {
  const concepts = extractConcepts(text).slice(0, 8);
  const ideas = rankedSentences(text).slice(0, 4);
  const questions = [
    ...concepts.map((concept) => ({
      question: `Define y explica: ${concept.name}.`,
      answer: concept.explanation
    })),
    ...ideas.map(({ sentence }) => ({
      question: "Explica esta idea con tus palabras y pon un ejemplo.",
      answer: sentence
    }))
  ];
  currentGeneratedText = `PREGUNTAS DE REPASO\n\n${questions.map((item, index) =>
    `${index + 1}. ${item.question}\nRespuesta orientativa: ${item.answer}`
  ).join("\n\n")}`;
  return `
    <h4>Preguntas de repaso</h4>
    <div class="quiz">
      ${questions.map((item, index) => `
        <details class="generated-question">
          <summary>${index + 1}. ${escapeHtml(item.question)}</summary>
          <p>${escapeHtml(item.answer)}</p>
        </details>
      `).join("")}
    </div>
    ${generatedActionsHtml()}
  `;
}

function renderQuiz(text) {
  currentQuiz = generateQuiz(text);
  if (currentQuiz.length < 3) {
    throw new Error("No he podido crear suficientes preguntas con este archivo. Prueba con un documento más largo o con más texto.");
  }
  currentGeneratedText = `TEST\n\n${currentQuiz.map((item, index) =>
    `${index + 1}. ${item.question}\n${item.options.map((option) => `- ${option}`).join("\n")}\nRespuesta: ${item.answer}`
  ).join("\n\n")}`;
  return `
    <h4>Test (${currentQuiz.length} preguntas)</h4>
    <form id="generated-quiz" class="quiz">
      ${currentQuiz.map((item, questionIndex) => `
        <fieldset class="quiz-question">
          <legend>${questionIndex + 1}. ${escapeHtml(item.question)}</legend>
          <div class="quiz-options">
            ${item.options.map((option) => `
              <label>
                <input type="radio" name="quiz-${questionIndex}" value="${escapeHtml(option)}">
                <span>${escapeHtml(option)}</span>
              </label>
            `).join("")}
          </div>
          <p class="quiz-explanation hidden">${escapeHtml(item.explanation)}</p>
        </fieldset>
      `).join("")}
      <div class="generated-actions">
        <button class="button primary" type="submit">Corregir test</button>
        <strong id="quiz-score" aria-live="polite"></strong>
      </div>
    </form>
  `;
}

async function runStudyAction(action) {
  const status = document.querySelector("#study-status");
  const output = document.querySelector("#study-output");
  const file = await findStoredFile(currentStudyFileId);
  if (!file) return;

  document.querySelectorAll("[data-study-action]").forEach((button) =>
    button.classList.toggle("active", button.dataset.studyAction === action)
  );
  status.textContent = "Leyendo el archivo y creando el material…";
  output.innerHTML = "";

  try {
    currentStudyText = await extractFileText(file);
    const renderers = {
      summary: renderSummary,
      test: renderQuiz,
      cards: renderGeneratedCards,
      concepts: renderConcepts,
      questions: renderOpenQuestions
    };
    output.innerHTML = renderers[action](currentStudyText);
    status.textContent = "✅ Material creado desde tus apuntes. Revísalo antes de estudiarlo: la generación automática puede simplificar alguna idea.";
  } catch (error) {
    status.textContent = "";
    output.innerHTML = `<div class="study-error"><strong>No se ha podido crear el material.</strong><br>${escapeHtml(error.message)}</div>`;
    console.error(error);
  }
}

document.querySelectorAll("[data-study-action]").forEach((button) => {
  button.addEventListener("click", () => runStudyAction(button.dataset.studyAction));
});

document.querySelector("#study-close").addEventListener("click", () => {
  document.querySelector("#study-studio").classList.add("hidden");
});

document.querySelector("#study-output").addEventListener("click", async (event) => {
  if (event.target.dataset.addGeneratedCards !== undefined && event.target.hasAttribute("data-add-generated-cards")) {
    const existing = new Set(state.cards.map((card) => normalizeWord(card.question)));
    const additions = currentGeneratedCards.filter((card) => !existing.has(normalizeWord(card.question)));
    state.cards.push(...additions);
    saveState();
    cardIndex = Math.max(0, state.cards.length - additions.length);
    showingAnswer = false;
    renderCard();
    event.target.textContent = additions.length
      ? `✅ ${additions.length} tarjetas añadidas`
      : "Ya estaban en tu mazo";
    event.target.disabled = true;
  }

  if (event.target.hasAttribute("data-copy-generated")) {
    try {
      await navigator.clipboard.writeText(currentGeneratedText);
      event.target.textContent = "✅ Copiado";
    } catch {
      event.target.textContent = "No se ha podido copiar";
    }
  }

  if (event.target.hasAttribute("data-download-generated")) {
    const blob = new Blob([currentGeneratedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "material-de-estudio.txt";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});

document.querySelector("#study-output").addEventListener("submit", (event) => {
  if (event.target.id !== "generated-quiz") return;
  event.preventDefault();
  let score = 0;

  currentQuiz.forEach((item, questionIndex) => {
    const selected = event.target.querySelector(`input[name="quiz-${questionIndex}"]:checked`);
    const fieldset = event.target.querySelectorAll(".quiz-question")[questionIndex];
    fieldset.querySelectorAll(".quiz-options label").forEach((label) => {
      const input = label.querySelector("input");
      label.classList.toggle("correct", input.value === item.answer);
      label.classList.toggle("incorrect", Boolean(selected) && input === selected && input.value !== item.answer);
    });
    fieldset.querySelector(".quiz-explanation").classList.remove("hidden");
    if (selected?.value === item.answer) score += 1;
  });

  document.querySelector("#quiz-score").textContent =
    `Resultado: ${score} de ${currentQuiz.length}`;
});
