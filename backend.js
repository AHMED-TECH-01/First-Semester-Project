// backend.js
// Node.js backend that talks to your C program (flight.exe) via stdin
// Exposes APIs: /flights, /view-flights, /add-flight, /book-flight, /update-flight, /delete-flight

const express = require("express");
const fs = require("fs");
const cors = require("cors");
const bodyParser = require("body-parser");
const { spawnSync } = require("child_process");
const path = require("path");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// Path to compiled C executable (ensure flight.exe is in same folder as backend.js)
const FLIGHT_EXE = path.join(__dirname, process.platform === "win32" ? "flight.exe" : "./flight.exe");
const FLIGHTS_FILE = path.join(__dirname, "flights.txt");

// Load flights from flights.txt (format produced by your C code):
// flightNo source destination date seats price
function loadFlights() {
  if (!fs.existsSync(FLIGHTS_FILE)) return [];
  const raw = fs.readFileSync(FLIGHTS_FILE, "utf8").trim();
  if (!raw) return [];
  const lines = raw.split("\n");
  const arr = lines.map(line => {
    const parts = line.trim().split(/\s+/);
    return {
      flightNo: parseInt(parts[0]),
      source: parts[1] || "",
      destination: parts[2] || "",
      date: parts[3] || "",
      seats: parseInt(parts[4] || "0"),
      price: parseFloat(parts[5] || "0")
    };
  });
  return arr;
}

// Run the C program by sending input via stdin. Returns { ok: boolean, stdout, stderr }
function runCProgram(stdinInput) {
  try {
    // Windows: supply 'flight.exe' command; Unix: './flight.exe'
    const cmd = process.platform === "win32" ? FLIGHT_EXE : FLIGHT_EXE;

    // spawnSync returns buffer; provide input as string
    const result = spawnSync(cmd, { input: stdinInput, encoding: "utf8", shell: false, windowsHide: true });

    return { ok: result.status === 0, stdout: result.stdout || "", stderr: result.stderr || "" };
  } catch (err) {
    return { ok: false, stdout: "", stderr: String(err) };
  }
}

/* ------------------ API ROUTES ------------------ */

// Get current flights (simple)
app.get("/flights", (req, res) => {
  const flights = loadFlights();
  res.json(flights);
});

// View flights alias (same)
app.get("/view-flights", (req, res) => {
  const flights = loadFlights();
  res.json(flights);
});

// ADD FLIGHT -> Calls C menu option 1 then exit (5)
app.post("/add-flight", (req, res) => {
  const { flightNo, source, destination, date, seats, price } = req.body;

  // Build input sequence expected by the C console program:
  // menu choice 1, then inputs in order, then menu choice 5 to exit
  // Each value on its own line
  const inputLines = [
    "1",
    `${flightNo}`,
    `${source}`,
    `${destination}`,
    `${date}`,
    `${seats}`,
    `${price}`,
    "5"
  ].join("\n");

  const result = runCProgram(inputLines);

  if (!result.ok) {
    return res.status(500).json({ status: "error", message: "C program failed", stderr: result.stderr, stdout: result.stdout });
  }

  // Return updated flights
  const flights = loadFlights();
  res.json({ status: "added", flights });
});

// BOOK TICKET -> Calls C menu option 4 then exit (5)
// C expects:
// 4
// <flightNo>
// <bookSeats>
// 5
app.post("/book-flight", (req, res) => {
  const { flightNo, seats } = req.body;

  const inputLines = [
    "4",
    `${flightNo}`,
    `${seats}`,
    "5"
  ].join("\n");

  const result = runCProgram(inputLines);

  if (!result.ok) {
    return res.status(500).json({ status: "error", message: "C program failed", stderr: result.stderr, stdout: result.stdout });
  }

  const flights = loadFlights();
  res.json({ status: "booked", flights });
});

// UPDATE FLIGHT -> We'll rewrite flights.txt on server-side after modifying the entry
app.post("/update-flight", (req, res) => {
  const { flightNo, source, destination, date, seats, price } = req.body;
  const flights = loadFlights();
  const idx = flights.findIndex(f => f.flightNo === parseInt(flightNo));
  if (idx === -1) {
    return res.json({ status: "error", message: "Flight not found" });
  }

  flights[idx] = {
    flightNo: parseInt(flightNo),
    source: String(source || flights[idx].source),
    destination: String(destination || flights[idx].destination),
    date: String(date || flights[idx].date),
    seats: parseInt(seats),
    price: parseFloat(price)
  };

  // Rewrite flights.txt using same format
  const content = flights.map(f => `${f.flightNo} ${f.source} ${f.destination} ${f.date} ${f.seats} ${f.price}`).join("\n");
  fs.writeFileSync(FLIGHTS_FILE, content, "utf8");

  res.json({ status: "updated", flights });
});

// DELETE FLIGHT -> rewrite flights.txt without that flight
app.post("/delete-flight", (req, res) => {
  const { flightNo } = req.body;
  let flights = loadFlights();
  const before = flights.length;
  flights = flights.filter(f => f.flightNo !== parseInt(flightNo));
  if (flights.length === before) {
    return res.json({ status: "error", message: "Flight not found" });
  }
  const content = flights.map(f => `${f.flightNo} ${f.source} ${f.destination} ${f.date} ${f.seats} ${f.price}`).join("\n");
  fs.writeFileSync(FLIGHTS_FILE, content, "utf8");
  res.json({ status: "deleted", flights });
});

/* ------------------ Start server ------------------ */

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
  console.log(`Using executable: ${FLIGHT_EXE}`);
});
