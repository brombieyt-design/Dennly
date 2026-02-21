// Preferences Management
const DEFAULTS = {
    calcMethod: 'MuslimWorldLeague',
    tune: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    location: { lat: 51.5074, lng: -0.1278, city: 'London' }
};

let prefs = JSON.parse(localStorage.getItem('deenly_prefs')) || DEFAULTS;

function savePrefs() {
    localStorage.setItem('deenly_prefs', JSON.stringify(prefs));
    updatePrayerTimes();
}

// UI Elements
const bg = document.getElementById('app-bg');
const modal = document.getElementById('settings-modal');

// Navigation
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        const viewId = item.getAttribute('data-view');
        if (!viewId) return;
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(viewId).classList.add('active');
    });
});

// Settings Modal
document.getElementById('open-settings').addEventListener('click', () => {
    document.getElementById('calc-method').value = prefs.calcMethod;
    document.getElementById('tune-fajr').value = prefs.tune.fajr;
    document.getElementById('tune-maghrib').value = prefs.tune.maghrib;
    modal.classList.add('active');
});

document.getElementById('close-settings').addEventListener('click', () => modal.classList.remove('active'));

document.getElementById('save-settings').addEventListener('click', () => {
    prefs.calcMethod = document.getElementById('calc-method').value;
    prefs.tune.fajr = parseInt(document.getElementById('tune-fajr').value) || 0;
    prefs.tune.maghrib = parseInt(document.getElementById('tune-maghrib').value) || 0;
    savePrefs();
    modal.classList.remove('active');
});

// Prayer Logic
function updatePrayerTimes() {
    if (typeof adhan === 'undefined') return;

    const date = new Date();
    const coordinates = new adhan.Coordinates(prefs.location.lat, prefs.location.lng);
    const params = adhan.CalculationMethod[prefs.calcMethod]();

    // Apply manual tuning
    params.fajrAngle = params.fajrAngle; // Custom angles logic can be added here

    const prayerTimes = new adhan.PrayerTimes(coordinates, date, params);

    // Apply offsets
    const adjustedTimes = {
        fajr: addMinutes(prayerTimes.fajr, prefs.tune.fajr),
        sunrise: prayerTimes.sunrise,
        dhuhr: addMinutes(prayerTimes.dhuhr, prefs.tune.dhuhr),
        asr: addMinutes(prayerTimes.asr, prefs.tune.asr),
        maghrib: addMinutes(prayerTimes.maghrib, prefs.tune.maghrib),
        isha: addMinutes(prayerTimes.isha, prefs.tune.isha)
    };

    renderPrayerList(adjustedTimes);
    updateHeroView(adjustedTimes);
    updateBackground(prayerTimes.currentPrayer());
}

function addMinutes(date, minutes) {
    return new Date(date.getTime() + minutes * 60000);
}

function renderPrayerList(times) {
    const list = document.getElementById('prayer-list');
    if (!list) return;
    list.innerHTML = '';

    const names = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    names.forEach(name => {
        const time = times[name.toLowerCase()];
        const formatted = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const item = document.createElement('div');
        item.className = 'prayer-item';
        item.innerHTML = `<span class="prayer-name">${name}</span><span class="prayer-time">${formatted}</span>`;
        list.appendChild(item);
    });
}

function updateHeroView(times) {
    // Basic logic for next prayer
    const now = new Date();
    let nextName = 'Fajr';
    let nextTime = times.fajr;

    const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (let name of names) {
        if (times[name] > now) {
            nextName = name.charAt(0).toUpperCase() + name.slice(1);
            nextTime = times[name];
            break;
        }
    }

    document.getElementById('next-prayer-name').innerText = nextName;
    document.getElementById('next-prayer-time-display').innerText = nextTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const diff = Math.floor((nextTime - now) / 60000);
    document.getElementById('time-to-next').innerText = `in ${diff} minutes`;
}

function updateBackground(currentPrayer) {
    bg.className = '';
    if (currentPrayer === 'none') bg.classList.add('bg-isha');
    else bg.classList.add(`bg-${currentPrayer.toLowerCase()}`);
}

// Timer Logic
let isTimerRunning = false;
let timerSeconds = 25 * 60;
let timerId;

document.getElementById('start-focus').addEventListener('click', (e) => {
    isTimerRunning = !isTimerRunning;
    const btn = e.target;
    if (isTimerRunning) {
        btn.innerText = 'STOP SESSION';
        btn.style.background = 'transparent';
        btn.style.border = '1px solid var(--accent-gold)';
        btn.style.color = 'var(--accent-gold)';
        timerId = setInterval(() => {
            if (timerSeconds > 0) {
                timerSeconds--;
                updateTimerDisplay();
            } else {
                clearInterval(timerId);
                alert('Session complete.');
            }
        }, 1000);
    } else {
        clearInterval(timerId);
        btn.innerText = 'START SESSION';
        btn.style.background = 'var(--accent-gold)';
        btn.style.color = 'black';
    }
});

function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    document.getElementById('timer-display').innerText = `${m}:${s.toString().padStart(2, '0')}`;
}

// Location
if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
        prefs.location.lat = pos.coords.latitude;
        prefs.location.lng = pos.coords.longitude;
        updatePrayerTimes();
    });
}

// Init
setInterval(updatePrayerTimes, 60000);
updatePrayerTimes();
document.getElementById('islamic-date').innerText = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
