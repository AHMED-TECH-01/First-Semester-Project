const API = "http://localhost:3000";

let users = {};
let currentUser = null;

function showAuthTab(tab) {
  document.querySelectorAll("#auth .tab-row .tab-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelectorAll("#auth > div[id$='Tab']").forEach(el => el.style.display = "none");
  if (tab === "login") {
    document.querySelectorAll("#auth .tab-row .tab-btn")[0].classList.add("active");
    document.getElementById("loginTab").style.display = "block";
  } else {
    document.querySelectorAll("#auth .tab-row .tab-btn")[1].classList.add("active");
    document.getElementById("registerTab").style.display = "block";
  }
  hideAuthMsg();
}
function showAuthMsg(text, type = "error") {
  const el = document.getElementById("authMessage");
  el.textContent = text;
  el.className = `message ${type} active`;
}
function hideAuthMsg() { const el = document.getElementById("authMessage"); el.textContent = ""; el.className = "message"; }

function handleRegister() {
  const email = document.getElementById("registerEmail").value.trim();
  const pass = document.getElementById("registerPassword").value.trim();
  if (!email || !pass) return showAuthMsg("Fill all fields", "error");
  if (users[email]) return showAuthMsg("User exists", "error");
  users[email] = pass;
  showAuthMsg("Registered — please login", "success");
  setTimeout(() => { showAuthTab("login"); hideAuthMsg(); }, 900);
}

function handleLogin() {
  const email = document.getElementById("loginEmail").value.trim();
  const pass = document.getElementById("loginPassword").value.trim();
  if (!email || !pass) return showAuthMsg("Fill all fields", "error");
  if (users[email] !== pass) return showAuthMsg("Invalid credentials", "error");
  currentUser = email;
  document.getElementById("userEmail").textContent = currentUser;
  document.getElementById("auth").style.display = "none";
  document.getElementById("dashboard").style.display = "block";

  switchDashTab("search");
}
function handleLogout() {
  currentUser = null;
  document.getElementById("auth").style.display = "block";
  document.getElementById("dashboard").style.display = "none";
  showAuthTab("login");
  document.getElementById("loginEmail").value = "";
  document.getElementById("loginPassword").value = "";
}
function resetDashTabBtns() {
  document.querySelectorAll(".tab-row .tab-btn").forEach(btn => btn.classList.remove("active"));
}
function switchDashTab(tab) {
 
  document.querySelectorAll(".sections .section").forEach(s => s.classList.remove("active"));
  
  resetDashTabBtns();
  if (tab === "search") {
    document.getElementById("btn-search").classList.add("active");
    document.getElementById("section-search").classList.add("active");
  } else if (tab === "view") {
    document.getElementById("btn-view").classList.add("active");
    document.getElementById("section-view").classList.add("active");
    loadViewFlights();
  } else if (tab === "add") {
    document.getElementById("btn-add").classList.add("active");
    document.getElementById("section-add").classList.add("active");
  } else if (tab === "book") {
    document.getElementById("btn-book").classList.add("active");
    document.getElementById("section-book").classList.add("active");
  } else if (tab === "update") {
    document.getElementById("btn-update").classList.add("active");
    document.getElementById("section-update").classList.add("active");
  } else if (tab === "delete") {
    document.getElementById("btn-delete").classList.add("active");
    document.getElementById("section-delete").classList.add("active");
  }
  clearDashMessage();
}

function showDashMessage(text, type = "success") {
  const el = document.getElementById("dashMessage");
  el.textContent = text;
  el.className = `message ${type} active`;
}
function clearDashMessage() { const el = document.getElementById("dashMessage"); el.textContent = ""; el.className = "message"; }
async function apiGet(path) {
  const res = await fetch(API + path);
  if (!res.ok) throw new Error("Network error");
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || "API error");
  }
  return res.json();
}
async function loadViewFlights() {
  try {
    const flights = await apiGet("/view-flights");
    const container = document.getElementById("viewFlightsList");
    if (!flights.length) {
      container.innerHTML = `<div class="card">No flights available</div>`;
      return;
    }
    container.innerHTML = flights.map(f => `
      <div class="card">
        <div class="flight-number">Flight ${f.flightNo}</div>
        <div><b>${escapeHtml(f.source)}</b> ➜ <b>${escapeHtml(f.destination)}</b></div>
        <div>Date: ${escapeHtml(f.date)}</div>
        <div>Seats: ${f.seats} • Price: ${f.price}</div>
        <div style="margin-top:8px;display:flex;gap:6px">
          <button class="btn btn-primary" onclick="prefillBook(${f.flightNo})">Book</button>
          <button class="btn btn-secondary" onclick="prefillUpdate(${f.flightNo})">Edit</button>
          <button class="btn" style="background:#ffdddd;color:#900" onclick="prefillDelete(${f.flightNo})">Delete</button>
        </div>
      </div>
    `).join("");
  } catch (err) {
    showDashMessage("Failed to load flights", "error");
  }
}

function escapeHtml(str) {
  if (str === undefined || str === null) return "";
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function searchFlights() {
  try {
    const src = document.getElementById("searchSource").value.trim().toLowerCase();
    const dst = document.getElementById("searchDestination").value.trim().toLowerCase();
    const date = document.getElementById("searchDate").value.trim();
    const flights = await apiGet("/flights");
    let list = flights.filter(f => f.seats > 0);
    if (src) list = list.filter(f => f.source.toLowerCase().includes(src));
    if (dst) list = list.filter(f => f.destination.toLowerCase().includes(dst));
    if (date) list = list.filter(f => f.date === date);
    const container = document.getElementById("searchResults");
    if (!list.length) {
      container.innerHTML = `<div class="card">No flights found</div>`;
      return;
    }
    container.innerHTML = list.map(f => `
      <div class="card">
        <div class="flight-number">Flight ${f.flightNo}</div>
        <div>${escapeHtml(f.source)} ➜ ${escapeHtml(f.destination)}</div>
        <div>Date: ${escapeHtml(f.date)}</div>
        <div>Seats: ${f.seats} • Price: ${f.price}</div>
        <div style="margin-top:8px;">
          <button class="btn btn-success" onclick="prefillBook(${f.flightNo})">Book</button>
        </div>
      </div>
    `).join("");
  } catch (err) {
    showDashMessage("Search failed", "error");
  }
}

async function addFlight() {
  const flightNo = Number(document.getElementById("addFlightNo").value);
  const source = document.getElementById("addSource").value.trim();
  const destination = document.getElementById("addDestination").value.trim();
  const date = document.getElementById("addDate").value.trim();
  const seats = Number(document.getElementById("addSeats").value);
  const price = Number(document.getElementById("addPrice").value);

  if (!flightNo || !source || !destination || !date || !seats) {
    showDashMessage("Fill all fields", "error");
    return;
  }

  try {
    await apiPost("/add-flight", { flightNo, source, destination, date, seats, price });
    showDashMessage("Flight added", "success");
    document.getElementById("addFlightNo").value = "";
    document.getElementById("addSource").value = "";
    document.getElementById("addDestination").value = "";
    document.getElementById("addDate").value = "";
    document.getElementById("addSeats").value = "";
    document.getElementById("addPrice").value = "0";
    loadViewFlights();
  } catch (err) {
    showDashMessage("Add failed", "error");
  }
}
function prefillBook(flightNo) {
  document.getElementById("bookFlightNo").value = flightNo;
  switchDashTab("book");
}
async function bookTicket() {
  const flightNo = Number(document.getElementById("bookFlightNo").value);
  const seats = Number(document.getElementById("bookSeats").value);
  const msgEl = document.getElementById("bookMessage");
  msgEl.className = "message";
  if (!flightNo || !seats) {
    msgEl.textContent = "Fill fields"; msgEl.className = "message error active"; return;
  }
  try {
    await apiPost("/book-flight", { flightNo, seats });
    msgEl.textContent = "Booking confirmed"; msgEl.className = "message success active";
    loadViewFlights();
    setTimeout(() => { msgEl.className = "message"; }, 2000);
  } catch (err) {
    msgEl.textContent = "Booking failed"; msgEl.className = "message error active";
  }
}
async function prefillUpdate(flightNo) {
  const flights = await apiGet("/flights");
  const f = flights.find(x => x.flightNo === flightNo);
  if (!f) { showDashMessage("Flight not found", "error"); return; }
  document.getElementById("uFlightNo").value = f.flightNo;
  document.getElementById("uSource").value = f.source;
  document.getElementById("uDestination").value = f.destination;
  document.getElementById("uDate").value = f.date;
  document.getElementById("uSeats").value = f.seats;
  document.getElementById("uPrice").value = f.price;
  switchDashTab("update");
}

async function updateFlight() {
  const flightNo = Number(document.getElementById("uFlightNo").value);
  const source = document.getElementById("uSource").value.trim();
  const destination = document.getElementById("uDestination").value.trim();
  const date = document.getElementById("uDate").value.trim();
  const seats = Number(document.getElementById("uSeats").value);
  const price = Number(document.getElementById("uPrice").value);
  const el = document.getElementById("updateMsg");
  el.className = "message";
  if (!flightNo) { el.textContent = "Enter Flight Number"; el.className = "message error active"; return; }

  try {
    const res = await apiPost("/update-flight", { flightNo, source, destination, date, seats, price });
    if (res.status === "updated") {
      el.textContent = "Updated successfully"; el.className = "message success active";
      loadViewFlights();
    } else {
      el.textContent = res.message || "Update failed"; el.className = "message error active";
    }
  } catch (err) {
    el.textContent = "Update error"; el.className = "message error active";
  }
}

function prefillDelete(flightNo) {
  document.getElementById("dFlightNo").value = flightNo;
  switchDashTab("delete");
}

async function deleteFlight() {
  const flightNo = Number(document.getElementById("dFlightNo").value);
  const el = document.getElementById("deleteMsg");
  el.className = "message";
  if (!flightNo) { el.textContent = "Enter Flight Number"; el.className = "message error active"; return; }
  if (!confirm("Delete flight " + flightNo + " ?")) return;
  try {
    const res = await apiPost("/delete-flight", { flightNo });
    if (res.status === "deleted") {
      el.textContent = "Deleted"; el.className = "message success active";
      loadViewFlights();
    } else {
      el.textContent = res.message || "Delete failed"; el.className = "message error active";
    }
  } catch (err) {
    el.textContent = "Delete error"; el.className = "message error active";
  }
}
(async function init() {
  showAuthTab("login");
  try {
    const flights = await apiGet("/flights");
    if (!flights.length) {
    }
  } catch (e) {
  }
})();