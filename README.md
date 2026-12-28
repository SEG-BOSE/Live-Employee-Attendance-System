# Employee Attendance System

A college mini project: employees check in and out, and the check-in location is shown on an OpenStreetMap map.

## Features
- Check In / Check Out with input validation
- One check-in per Employee ID per day
- One-time location capture (no background tracking), marker, popup and coordinates
- Attendance history saved in LocalStorage, with a clear option
- Responsive layout

## Technology
HTML5, CSS3, vanilla JavaScript, Leaflet 1.9.4, OpenStreetMap, Geolocation API, LocalStorage

## Run in VS Code
1. Open the `Employee-Attendance-System` folder.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.
4. Allow location access when asked.

An internet connection is needed for Leaflet and the map tiles.

## Why localhost or HTTPS?
Location is private data, so browsers expose geolocation only in a secure context. HTTPS encrypts the connection; `localhost` is trusted because it stays on your computer. A plain `http://` address on another machine (such as `http://192.168.x.x`) is blocked.

## Testing location
- **Allow:** check in and confirm the marker and coordinates change.
- **Deny:** block location from the icon beside the address bar. No record should be saved.
- **Simulate:** in Chrome DevTools open More tools > Sensors and pick a location.

| Scenario | Steps | Expected |
|---|---|---|
| Check in | Valid name and ID, Check In | Status Present, row added |
| Check out | Check Out | Time recorded |
| Permission denied | Block location, check in with a new ID | Error, no row |
| Empty details | Leave fields blank | Validation message |
| Double check-in | Check In again | Rejected |
| Refresh | Press F5 | Details and status return |
| History | Close and reopen on the same address | Rows remain |
| Marker | Change the Sensors location, press Locate me | Marker moves |

## Demo script (about 3 minutes)
1. Show the dashboard and the Chennai default map.
2. Press Check In with empty fields to show validation.
3. Check in and point out the permission prompt, marker and coordinates.
4. Try a second check-in.
5. Check out, refresh, and show the history.

## Limitations
- Data stays in one browser and can be edited by the user.
- No login, so anyone can type any Employee ID.
- Location can be simulated, and there is no office geofence.
- Check Out works only on the same calendar day as Check In.
