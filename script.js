/* ===== MAP (from step1.html) ===== */

// Default location: Chennai
var latitude = 13.0827;
var longitude = 80.2707;

var map = L.map('map').setView([latitude, longitude], 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

var defaultMarker = L.marker([latitude, longitude]).addTo(map);
defaultMarker.bindPopup('<b>Employee Attendance Map</b><br>Default Location: Chennai');

document.getElementById('mapStatus').innerHTML = 'Map Loaded Successfully!';

map.on('click', function (event) {
    console.log('Latitude:', event.latlng.lat);
    console.log('Longitude:', event.latlng.lng);
});

/* ===== ATTENDANCE ===== */

const STORAGE_KEY = 'attendanceRecords';
const EMPLOYEE_KEY = 'attendanceEmployee';
const $ = (id) => document.getElementById(id);

// Show feedback under the buttons
function showMessage(text, isError = false) {
    $('message').textContent = text;
    $('message').className = isError ? 'message error' : 'message';
}

// Read saved records. Damaged data is backed up instead of crashing the page.
function loadRecords() {
    let raw = null;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
        const data = JSON.parse(raw || '[]');
        if (!Array.isArray(data)) throw new Error('Not a list');
        return data.filter((r) => r && typeof r.id === 'string' && r.checkIn);
    } catch (error) {
        try { if (raw) localStorage.setItem(STORAGE_KEY + '_backup', raw); } catch (e) { /* storage blocked */ }
        return [];
    }
}

// Returns false if the browser refuses to save
function saveRecords(records) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
        return true;
    } catch (error) {
        showMessage('Could not save. Browser storage is blocked or full.', true);
        return false;
    }
}

// Local date as YYYY-MM-DD
function dateKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatTime(iso) {
    return iso ? new Date(iso).toLocaleTimeString('en-IN') : '--';
}

// Today's record for one employee ID (ignores upper/lower case)
function findToday(records, id) {
    return records.find((r) => r.date === dateKey() && r.id.toUpperCase() === id.toUpperCase());
}

// Validate the two inputs; returns null if invalid
function getEmployee() {
    const name = $('employeeName').value.trim();
    const id = $('employeeId').value.trim().toUpperCase();
    if (!/^\p{L}[\p{L}\p{M} .'-]{1,49}$/u.test(name)) {
        showMessage('Enter a valid name (letters only, at least 2 characters).', true);
        return null;
    }
    if (!/^[A-Z0-9-]{2,20}$/.test(id)) {
        showMessage('Enter a valid Employee ID (2-20 letters, numbers or hyphens).', true);
        return null;
    }
    return { name, id };
}

// Move the marker, open the popup and centre the map
function showOnMap(name, id, lat, lng) {
    const popup = document.createElement('div');
    popup.textContent = `${name} (${id})`; // textContent blocks injected HTML
    defaultMarker.setLatLng([lat, lng]).bindPopup(popup);
    map.setView([lat, lng], 16);
    defaultMarker.openPopup();
    $('latValue').textContent = lat.toFixed(6);
    $('lngValue').textContent = lng.toFixed(6);
}

// Ask the browser for the location ONCE (no background tracking)
function getLocation() {
    return new Promise((resolve, reject) => {
        if (!window.isSecureContext || !navigator.geolocation) {
            reject(new Error('Location needs a supported browser on localhost or HTTPS.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => resolve(position.coords),
            (error) => {
                const reasons = {
                    1: 'Location permission denied. Allow it in your browser settings and try again.',
                    2: 'Location unavailable. Turn on device location and check your connection.',
                    3: 'Location request timed out. Please try again.'
                };
                reject(new Error(reasons[error.code] || 'Could not get your location.'));
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    });
}

// Stop double clicks while waiting for the location
function setBusy(busy) {
    ['checkInBtn', 'checkOutBtn', 'locateBtn', 'clearBtn', 'employeeName', 'employeeId']
        .forEach((id) => { $(id).disabled = busy; });
}

async function checkIn() {
    const employee = getEmployee();
    if (!employee) return;
    if (findToday(loadRecords(), employee.id)) {
        showMessage('This Employee ID has already checked in today.', true);
        return;
    }
    setBusy(true);
    showMessage('Getting your location...');
    try {
        const coords = await getLocation();
        const records = loadRecords();
        // Check again in case another tab saved meanwhile
        if (findToday(records, employee.id)) throw new Error('This Employee ID has already checked in today.');
        records.push({
            id: employee.id,
            name: employee.name,
            date: dateKey(),
            checkIn: new Date().toISOString(),
            checkOut: null,
            lat: coords.latitude,
            lng: coords.longitude
        });
        if (saveRecords(records)) {
            try { localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(employee)); } catch (e) { /* optional */ }
            showOnMap(employee.name, employee.id, coords.latitude, coords.longitude);
            showMessage(`Checked in. Accuracy about ${Math.round(coords.accuracy)} m.`);
            render();
        }
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
}

function checkOut() {
    const employee = getEmployee();
    if (!employee) return;
    const records = loadRecords();
    const record = findToday(records, employee.id);
    if (!record) return showMessage('Check in first. No check-in found for today.', true);
    if (record.checkOut) return showMessage('You have already checked out today.', true);
    record.checkOut = new Date().toISOString();
    if (saveRecords(records)) {
        showMessage('Checked out successfully.');
        render();
    }
}

async function locateMe() {
    const employee = getEmployee();
    if (!employee) return;
    setBusy(true);
    showMessage('Getting your location...');
    try {
        const coords = await getLocation();
        showOnMap(employee.name, employee.id, coords.latitude, coords.longitude);
        showMessage('Location shown on the map. Attendance was not changed.');
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
}

// Refresh the status panel and the history table
function render() {
    const records = loadRecords();
    const current = findToday(records, $('employeeId').value.trim());

    $('attendanceStatus').textContent = !current ? 'Not checked in' : current.checkOut ? 'Checked out' : 'Present';
    $('attendanceStatus').className = current && !current.checkOut ? 'badge present' : 'badge';
    $('checkInTime').textContent = formatTime(current && current.checkIn);
    $('checkOutTime').textContent = formatTime(current && current.checkOut);

    const body = $('historyBody');
    body.textContent = '';
    if (!records.length) {
        const cell = body.insertRow().insertCell();
        cell.colSpan = 6;
        cell.textContent = 'No records yet. Check in to add one.';
        return;
    }
    records.slice().reverse().forEach((r) => {
        const row = body.insertRow();
        [r.id, r.name, r.date, formatTime(r.checkIn), formatTime(r.checkOut),
         r.checkOut ? 'Present (checked out)' : 'Present']
            .forEach((value) => { row.insertCell().textContent = value; });
    });
}

function clearRecords() {
    if (!confirm('Delete all demo attendance records? This cannot be undone.')) return;
    try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY + '_backup');
        showMessage('All records cleared.');
    } catch (error) {
        showMessage('Could not clear browser storage.', true);
    }
    render();
}

function updateClock() {
    const now = new Date();
    $('clock').textContent = now.toLocaleTimeString('en-IN');
    $('today').textContent = now.toLocaleDateString('en-IN', { dateStyle: 'full' });
}

// Bring back the last employee and their location after a page refresh
function restore() {
    try {
        const saved = JSON.parse(localStorage.getItem(EMPLOYEE_KEY));
        if (!saved) return;
        $('employeeName').value = saved.name || '';
        $('employeeId').value = saved.id || '';
        const record = findToday(loadRecords(), saved.id);
        if (record) showOnMap(record.name, record.id, record.lat, record.lng);
    } catch (error) { /* ignore damaged data */ }
}

$('checkInBtn').addEventListener('click', checkIn);
$('checkOutBtn').addEventListener('click', checkOut);
$('locateBtn').addEventListener('click', locateMe);
$('clearBtn').addEventListener('click', clearRecords);
$('employeeId').addEventListener('input', render);
window.addEventListener('storage', render); // another tab changed the data

restore();
render();
updateClock();
setInterval(updateClock, 1000);
