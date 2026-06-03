let agendaData = [];
let currentTab = "today";

const todayEl = document.getElementById("countToday");
const weekEl = document.getElementById("countWeek");
const monthEl = document.getElementById("countMonth");
const lastUpdateEl = document.getElementById("lastUpdate");
const nextEl = document.getElementById("nextAppointment");
const listTitleEl = document.getElementById("listTitle");
const agendaListEl = document.getElementById("agendaList");

function pad(n) {
  return String(n).padStart(2, "0");
}

function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function parseAppointmentDate(item) {
  return new Date(`${item.fecha}T${item.hora || "00:00"}:00`);
}

function isToday(item) {
  return item.fecha === toISODate(new Date());
}

function isThisWeek(item) {
  const now = new Date();
  const monday = getMonday(now);
  const sunday = addDays(monday, 6);
  const d = new Date(`${item.fecha}T00:00:00`);
  return d >= monday && d <= sunday;
}

function isThisMonth(item) {
  const now = new Date();
  const d = new Date(`${item.fecha}T00:00:00`);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

function sortAgenda(items) {
  return [...items].sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
}

function safe(text) {
  return String(text || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

async function loadAgenda() {
  try {
    const response = await fetch("agenda_web.json?ts=" + Date.now());
    const data = await response.json();

    agendaData = Array.isArray(data.citas) ? data.citas : data;
    const updated = data.ultimaActualizacion || new Date().toLocaleString("es-EC");

    lastUpdateEl.textContent = "Última actualización: " + updated;
    render();
  } catch (error) {
    agendaListEl.innerHTML = `<div class="empty">No se pudo cargar agenda_web.json</div>`;
    lastUpdateEl.textContent = "No se pudo cargar la agenda.";
    console.error(error);
  }
}

function render() {
  const today = agendaData.filter(isToday);
  const week = agendaData.filter(isThisWeek);
  const month = agendaData.filter(isThisMonth);

  todayEl.textContent = today.length;
  weekEl.textContent = week.length;
  monthEl.textContent = month.length;

  const now = new Date();
  const upcoming = sortAgenda(agendaData)
    .filter(item => parseAppointmentDate(item) >= now);

  if (upcoming.length > 0) {
    const next = upcoming[0];
    nextEl.innerHTML = `
      <strong>${safe(next.hora)} - ${safe(next.paciente)}</strong>
      <div class="detail">${safe(next.fecha)} · ${safe(next.estado || "Agendada")}</div>
    `;
  } else {
    nextEl.textContent = "Sin próximas citas.";
  }

  renderList();
}

function renderList() {
  let items = [];
  let title = "";

  if (currentTab === "today") {
    items = agendaData.filter(isToday);
    title = "Agenda de hoy";
  }

  if (currentTab === "week") {
    items = agendaData.filter(isThisWeek);
    title = "Agenda de la semana";
  }

  if (currentTab === "month") {
    items = agendaData.filter(isThisMonth);
    title = "Agenda del mes";
  }

  listTitleEl.textContent = title;
  items = sortAgenda(items);

  if (items.length === 0) {
    agendaListEl.innerHTML = `<div class="empty">No hay citas para mostrar.</div>`;
    return;
  }

  agendaListEl.innerHTML = items.map(item => `
    <div class="appointment">
      <div class="time">${safe(item.hora)}</div>
      <div>
        <div class="patient">${safe(item.paciente)}</div>
        <div class="detail">${safe(item.fecha)} ${item.area ? "· " + safe(item.area) : ""}</div>
      </div>
      <div class="status">${safe(item.estado || "Agendada")}</div>
    </div>
  `).join("");
}

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    currentTab = button.dataset.tab;
    renderList();
  });
});

loadAgenda();
