/* AEROWAVE Vanilla JS Client for Spring Boot + Thymeleaf */
(function () {
    const STORAGE_PREFS = 'aerowave_java_prefs_v1';
    const STORAGE_SAVED = 'aerowave_java_saved_v1';

    let prefs = Object.assign({
        tempUnit: 'C',
        windUnit: 'km/h',
        autoTheme: true,
        manualTheme: 'rain',
        animations: true,
        reducedMotion: false
    }, JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}'));

    let savedCities = JSON.parse(localStorage.getItem(STORAGE_SAVED) || 'null') || [
        { id: 'bengaluru-in', name: 'Bengaluru', country: 'India', latitude: 12.9716, longitude: 77.5946 },
        { id: 'london-gb', name: 'London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 },
        { id: 'tokyo-jp', name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503 }
    ];

    let weather = window.__INITIAL_WEATHER__;
    let currentView = 'overview';
    let leafletMap = null;

    function fmtTemp(c, unit = prefs.tempUnit) {
        const val = unit === 'F' ? (c * 9 / 5) + 32 : c;
        return `${Math.round(val)}°${unit}`;
    }

    function fmtWind(kmh, unit = prefs.windUnit) {
        const val = unit === 'mph' ? kmh * 0.621371 : unit === 'm/s' ? kmh / 3.6 : kmh;
        return `${unit === 'm/s' ? val.toFixed(1) : Math.round(val)} ${unit}`;
    }

    function applyTheme() {
        const theme = prefs.autoTheme ? (weather?.current?.theme || 'rain') : prefs.manualTheme;
        document.body.setAttribute('data-weather-theme', theme);
        document.body.classList.toggle('reduced-motion', prefs.reducedMotion);
        startParticles(theme);
    }

    function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.hidden = false;
        setTimeout(() => { el.hidden = true; }, 4200);
    }

    function renderOverview() {
        if (!weather) return;
        const c = weather.current;
        const l = weather.location;
        document.getElementById('view-overview').innerHTML = `
            <div class="glass-panel" style="padding:2rem;">
                <p style="color:var(--text-muted);font-size:0.8rem;margin:0 0 0.4rem;">
                    ${weather.dataSourceLabel} · ${l.latitude.toFixed(2)}°, ${l.longitude.toFixed(2)}°
                </p>
                <h1 style="font-family:var(--font-display);font-size:2rem;margin:0;">
                    ${l.name}${l.country ? ', ' + l.country : ''}
                </h1>
                <div style="display:flex;align-items:flex-end;gap:1.25rem;flex-wrap:wrap;margin:1.25rem 0;">
                    <div class="aw-hero-temp">${fmtTemp(c.temperatureC)}</div>
                    <div style="padding-bottom:0.5rem;">
                        <div style="font-size:1.4rem;font-family:var(--font-display);">${c.condition}</div>
                        <div style="color:var(--text-secondary);font-size:0.9rem;">
                            Feels like ${fmtTemp(c.feelsLikeC)} · Rain probability ${Math.round(c.rainProbability)}%
                        </div>
                    </div>
                </div>
                <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
                    <button type="button" class="aw-ghost-btn" id="btn-save-city">Save city</button>
                    <button type="button" class="aw-ghost-btn" id="btn-share-summary">Share summary</button>
                </div>
            </div>

            <div class="aw-grid-metrics">
                <div class="glass-panel"><div style="font-size:0.75rem;color:var(--text-muted);">Humidity</div><div style="font-size:1.4rem;font-family:var(--font-mono);margin-top:0.35rem;">${Math.round(c.humidity)}%</div></div>
                <div class="glass-panel"><div style="font-size:0.75rem;color:var(--text-muted);">Wind</div><div style="font-size:1.4rem;font-family:var(--font-mono);margin-top:0.35rem;">${fmtWind(c.windSpeedKmh)}</div></div>
                <div class="glass-panel"><div style="font-size:0.75rem;color:var(--text-muted);">Pressure</div><div style="font-size:1.4rem;font-family:var(--font-mono);margin-top:0.35rem;">${Math.round(c.pressureHpa)} hPa</div></div>
                <div class="glass-panel"><div style="font-size:0.75rem;color:var(--text-muted);">Visibility</div><div style="font-size:1.4rem;font-family:var(--font-mono);margin-top:0.35rem;">${c.visibilityKm.toFixed(1)} km</div></div>
                <div class="glass-panel"><div style="font-size:0.75rem;color:var(--text-muted);">UV Index</div><div style="font-size:1.4rem;font-family:var(--font-mono);margin-top:0.35rem;">${c.uvIndex.toFixed(1)}</div></div>
            </div>

            <div class="glass-panel" style="margin-top:1.25rem;">
                <h2 style="font-family:var(--font-display);margin:0 0 1rem;font-size:1.1rem;">Next 24 Hours</h2>
                <div class="aw-hourly">
                    ${weather.hourly.map(h => `
                        <div class="aw-hour-card">
                            <div style="font-size:0.75rem;color:var(--text-secondary);">${h.label}</div>
                            <div style="font-size:1.05rem;font-weight:600;font-family:var(--font-mono);margin:0.4rem 0;">${fmtTemp(h.temperatureC)}</div>
                            <div style="font-size:0.7rem;color:#7dd3fc;">${Math.round(h.rainProbability)}% rain</div>
                            <div style="font-size:0.7rem;color:var(--text-muted);">${fmtWind(h.windSpeedKmh)}</div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="glass-panel" style="margin-top:1.25rem;">
                <h2 style="font-family:var(--font-display);margin:0 0 0.75rem;font-size:1.1rem;">Weather Insights &amp; Guidance</h2>
                ${weather.insights.map(i => `<p style="margin:0.4rem 0;font-size:0.9rem;"><strong>${i.title}:</strong> <span style="color:var(--text-secondary);">${i.detail}</span></p>`).join('')}
                <hr style="border-color:rgba(255,255,255,0.1);margin:0.9rem 0;"/>
                ${weather.recommendations.map(r => `<p style="margin:0.25rem 0;font-size:0.84rem;color:var(--text-secondary);">• ${r}</p>`).join('')}
            </div>
        `;

        document.getElementById('btn-save-city').onclick = () => {
            if (!savedCities.some(s => s.name === l.name)) {
                savedCities.unshift({ id: l.id, name: l.name, country: l.country, latitude: l.latitude, longitude: l.longitude });
                localStorage.setItem(STORAGE_SAVED, JSON.stringify(savedCities));
                showToast(`Saved ${l.name} to favorites.`);
            } else {
                showToast(`${l.name} is already saved.`);
            }
        };

        document.getElementById('btn-share-summary').onclick = () => {
            const text = `AEROWAVE (${weather.dataSourceLabel})\n${l.name}, ${l.country} — ${c.condition}\nTemp: ${fmtTemp(c.temperatureC)} (Feels like ${fmtTemp(c.feelsLikeC)})\nHumidity: ${Math.round(c.humidity)}% · Wind: ${fmtWind(c.windSpeedKmh)} · Pressure: ${Math.round(c.pressureHpa)} hPa`;
            document.getElementById('share-text').textContent = text;
            document.getElementById('share-modal').hidden = false;
        };
    }

    function renderForecast() {
        document.getElementById('view-forecast').innerHTML = `
            <div class="glass-panel">
                <h1 style="font-family:var(--font-display);margin:0 0 1rem;">7-Day Forecast</h1>
                <table class="aw-table">
                    <thead><tr><th>Day</th><th>Condition</th><th>Rain</th><th>Low</th><th>High</th><th>Wind</th></tr></thead>
                    <tbody>
                        ${weather.daily.map(d => `
                            <tr>
                                <td><strong>${d.dayName}</strong> <span style="color:var(--text-muted);font-size:0.78rem;">${d.shortDate}</span></td>
                                <td>${d.condition}</td>
                                <td style="color:#7dd3fc;">${Math.round(d.rainProbability)}%</td>
                                <td>${fmtTemp(d.tempMinC)}</td>
                                <td><strong>${fmtTemp(d.tempMaxC)}</strong></td>
                                <td>${fmtWind(d.windSpeedMaxKmh)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div class="glass-panel" style="margin-top:1.25rem;">
                <h2 style="font-family:var(--font-display);margin:0 0 0.75rem;">Past 7-Day History</h2>
                <table class="aw-table">
                    <thead><tr><th>Date</th><th>Condition</th><th>High</th><th>Low</th><th>Rain</th></tr></thead>
                    <tbody>
                        ${weather.history.map(h => `
                            <tr>
                                <td>${h.dayLabel}</td>
                                <td>${h.condition}</td>
                                <td>${fmtTemp(h.tempMaxC)}</td>
                                <td>${fmtTemp(h.tempMinC)}</td>
                                <td>${h.precipitationMm.toFixed(1)} mm</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderMap() {
        const el = document.getElementById('view-map');
        el.innerHTML = `
            <div class="glass-panel">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:0.75rem;margin-bottom:0.85rem;">
                    <div>
                        <h1 style="font-family:var(--font-display);margin:0 0 0.25rem;">Interactive Weather Map</h1>
                        <p style="font-size:0.84rem;color:var(--text-secondary);margin:0;">
                            Powered by OpenStreetMap · Click any marker or tap the map to inspect coordinates.
                        </p>
                    </div>
                    <div style="display:flex;gap:0.4rem;">
                        <button type="button" class="aw-accent-btn" id="btn-map-street">Standard map</button>
                        <button type="button" class="aw-ghost-btn" id="btn-map-dark">Dark terrain</button>
                    </div>
                </div>
                <div id="aw-tile-error" class="aw-banner" hidden>
                    Some OpenStreetMap tiles could not load. Please check your internet connection — markers and coordinate selection remain interactive.
                </div>
                <div id="aw-leaflet-map" class="aw-map-box"></div>
                <div id="aw-map-coords" style="margin-top:0.85rem;font-size:0.85rem;color:var(--text-secondary);" hidden></div>
            </div>
        `;
        setTimeout(() => {
            if (leafletMap) { leafletMap.remove(); leafletMap = null; }
            const mapEl = document.getElementById('aw-leaflet-map');
            const errEl = document.getElementById('aw-tile-error');
            const coordsEl = document.getElementById('aw-map-coords');
            let pinMarker = null;

            leafletMap = L.map('aw-leaflet-map', { zoomControl: true }).setView(
                [weather.location.latitude, weather.location.longitude],
                5
            );
            const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors',
                maxZoom: 19,
                crossOrigin: true
            });
            tiles.on('tileerror', () => { errEl.hidden = false; });
            tiles.on('tileload', () => { errEl.hidden = true; });
            tiles.addTo(leafletMap);

            L.marker([weather.location.latitude, weather.location.longitude])
                .addTo(leafletMap)
                .bindPopup(`<strong>${weather.location.name}</strong><br/>${fmtTemp(weather.current.temperatureC)} · ${weather.current.condition}`)
                .openPopup();

            savedCities.forEach(city => {
                if (city.name === weather.location.name) return;
                L.marker([city.latitude, city.longitude])
                    .addTo(leafletMap)
                    .bindTooltip(city.name)
                    .on('click', () => loadWeatherByCoords(city));
            });

            leafletMap.on('click', (e) => {
                const { lat, lng } = e.latlng;
                if (pinMarker) pinMarker.remove();
                pinMarker = L.circleMarker([lat, lng], {
                    radius: 8, color: '#ffffff', weight: 2, fillColor: '#38bdf8', fillOpacity: 0.9
                }).addTo(leafletMap)
                  .bindPopup(`Lat: ${lat.toFixed(4)}°<br/>Lng: ${lng.toFixed(4)}°`)
                  .openPopup();
                coordsEl.hidden = false;
                coordsEl.innerHTML = `Selected coordinates: <strong>${lat.toFixed(4)}°, ${lng.toFixed(4)}°</strong> <button type="button" class="aw-accent-btn" style="margin-left:0.75rem;" id="btn-load-pin">Load weather here</button>`;
                document.getElementById('btn-load-pin').onclick = () => {
                    loadWeatherByCoords({
                        name: `Pinned ${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
                        country: 'Map Selection',
                        latitude: lat,
                        longitude: lng
                    });
                };
            });

            document.getElementById('btn-map-street').onclick = () => {
                mapEl.classList.remove('aw-map-dark');
                document.getElementById('btn-map-street').className = 'aw-accent-btn';
                document.getElementById('btn-map-dark').className = 'aw-ghost-btn';
            };
            document.getElementById('btn-map-dark').onclick = () => {
                mapEl.classList.add('aw-map-dark');
                document.getElementById('btn-map-dark').className = 'aw-accent-btn';
                document.getElementById('btn-map-street').className = 'aw-ghost-btn';
            };

            setTimeout(() => leafletMap && leafletMap.invalidateSize(), 150);
        }, 60);
    }

    function renderAirQuality() {
        const aq = weather.airQuality;
        document.getElementById('view-air-quality').innerHTML = `
            <div class="glass-panel">
                <h1 style="font-family:var(--font-display);margin:0 0 0.5rem;">Air Quality Monitor</h1>
                ${!aq.available ? `<p>Air quality data is currently unavailable for this location.</p>` : `
                    <div style="font-family:var(--font-display);font-size:3.5rem;font-weight:600;color:${aq.levelColor};">
                        ${aq.aqi} <span style="font-size:1.5rem;color:var(--text-primary);">${aq.level}</span>
                    </div>
                    <p style="color:var(--text-secondary);">${aq.explanation}</p>
                    <div class="aw-grid-metrics">
                        <div class="glass-panel"><div>PM2.5</div><strong>${aq.pm25.toFixed(1)} µg/m³</strong></div>
                        <div class="glass-panel"><div>PM10</div><strong>${aq.pm10.toFixed(1)} µg/m³</strong></div>
                        <div class="glass-panel"><div>CO</div><strong>${Math.round(aq.co)} µg/m³</strong></div>
                        <div class="glass-panel"><div>NO₂</div><strong>${aq.no2.toFixed(1)} µg/m³</strong></div>
                        <div class="glass-panel"><div>O₃</div><strong>${aq.o3.toFixed(1)} µg/m³</strong></div>
                    </div>
                `}
            </div>
        `;
    }

    function renderAlerts() {
        document.getElementById('view-alerts').innerHTML = `
            <div class="glass-panel">
                <h1 style="font-family:var(--font-display);margin:0 0 0.5rem;">Weather Alerts</h1>
                <p style="font-size:0.85rem;color:var(--text-secondary);">
                    Official government alert feeds are unavailable via the free Open-Meteo endpoint. Advisories below are derived from active forecast thresholds.
                </p>
                ${weather.alerts.length === 0
                    ? `<p style="margin-top:1rem;">No active threshold advisories for ${weather.location.name}.</p>`
                    : weather.alerts.map(a => `
                        <div class="glass-panel" style="margin-top:0.85rem;border-color:rgba(251,191,36,0.38);">
                            <strong>${a.title}</strong> (${a.category})<br/>
                            <span style="font-size:0.85rem;color:var(--text-secondary);">${a.description}</span><br/>
                            <small>${a.recommendation}</small>
                        </div>
                    `).join('')}
            </div>
        `;
    }

    function renderSaved() {
        document.getElementById('view-saved').innerHTML = `
            <div class="glass-panel">
                <h1 style="font-family:var(--font-display);margin:0 0 1rem;">Saved Cities</h1>
                <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
                    ${savedCities.map((c, idx) => `
                        <div class="glass-panel" style="padding:1rem;min-width:200px;">
                            <strong>${c.name}</strong>
                            <div style="font-size:0.8rem;color:var(--text-muted);">${c.country}</div>
                            <div style="margin-top:0.75rem;display:flex;gap:0.5rem;">
                                <button type="button" class="aw-accent-btn" data-load-idx="${idx}">Load</button>
                                <button type="button" class="aw-ghost-btn" data-del-idx="${idx}">Remove</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        document.querySelectorAll('[data-load-idx]').forEach(btn => {
            btn.onclick = () => loadWeatherByCoords(savedCities[Number(btn.dataset.loadIdx)]);
        });
        document.querySelectorAll('[data-del-idx]').forEach(btn => {
            btn.onclick = () => {
                savedCities.splice(Number(btn.dataset.delIdx), 1);
                localStorage.setItem(STORAGE_SAVED, JSON.stringify(savedCities));
                renderSaved();
            };
        });
    }

    function renderSettings() {
        document.getElementById('view-settings').innerHTML = `
            <div class="glass-panel">
                <h1 style="font-family:var(--font-display);margin:0 0 1rem;">Settings</h1>
                <div style="display:grid;gap:1rem;max-width:460px;">
                    <label>Temperature unit:
                        <select id="pref-temp">
                            <option value="C" ${prefs.tempUnit === 'C' ? 'selected' : ''}>Celsius (°C)</option>
                            <option value="F" ${prefs.tempUnit === 'F' ? 'selected' : ''}>Fahrenheit (°F)</option>
                        </select>
                    </label>
                    <label>Wind unit:
                        <select id="pref-wind">
                            <option value="km/h" ${prefs.windUnit === 'km/h' ? 'selected' : ''}>km/h</option>
                            <option value="mph" ${prefs.windUnit === 'mph' ? 'selected' : ''}>mph</option>
                            <option value="m/s" ${prefs.windUnit === 'm/s' ? 'selected' : ''}>m/s</option>
                        </select>
                    </label>
                    <label><input type="checkbox" id="pref-auto" ${prefs.autoTheme ? 'checked' : ''}/> Automatic weather theme</label>
                    <label>Manual theme:
                        <select id="pref-theme">
                            ${['rain', 'sunny', 'cloudy', 'thunderstorm', 'snow', 'night'].map(t => `<option value="${t}" ${prefs.manualTheme === t ? 'selected' : ''}>${t}</option>`).join('')}
                        </select>
                    </label>
                    <label><input type="checkbox" id="pref-anim" ${prefs.animations ? 'checked' : ''}/> Enable atmospheric animations</label>
                    <label><input type="checkbox" id="pref-rm" ${prefs.reducedMotion ? 'checked' : ''}/> Reduced motion</label>
                </div>
            </div>
        `;
        const save = () => {
            prefs.tempUnit = document.getElementById('pref-temp').value;
            prefs.windUnit = document.getElementById('pref-wind').value;
            prefs.autoTheme = document.getElementById('pref-auto').checked;
            prefs.manualTheme = document.getElementById('pref-theme').value;
            prefs.animations = document.getElementById('pref-anim').checked;
            prefs.reducedMotion = document.getElementById('pref-rm').checked;
            localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
            applyTheme();
            renderAll();
        };
        ['pref-temp', 'pref-wind', 'pref-auto', 'pref-theme', 'pref-anim', 'pref-rm'].forEach(id => {
            document.getElementById(id).onchange = save;
        });
    }

    function renderAll() {
        applyTheme();
        renderOverview();
        renderForecast();
        renderAirQuality();
        renderAlerts();
        renderSaved();
        renderSettings();
        if (currentView === 'map') renderMap();
    }

    function switchView(name) {
        currentView = name;
        document.querySelectorAll('.aw-view').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + name).classList.add('active');
        document.querySelectorAll('.aw-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.viewTarget === name));
        if (name === 'map') renderMap();
    }

    async function loadWeatherByCoords(loc) {
        try {
            const url = `/api/weather?lat=${encodeURIComponent(loc.latitude)}&lon=${encodeURIComponent(loc.longitude)}&name=${encodeURIComponent(loc.name)}&country=${encodeURIComponent(loc.country || '')}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('Failed');
            weather = await res.json();
            renderAll();
            switchView('overview');
            showToast(`Loaded weather for ${loc.name}`);
        } catch (err) {
            showToast('Unable to fetch weather right now.');
        }
    }

    let rafId = null;
    function startParticles(theme) {
        if (rafId) cancelAnimationFrame(rafId);
        const canvas = document.getElementById('weather-canvas');
        const ctx = canvas.getContext('2d');
        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.onresize = resize;

        const osReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!prefs.animations || prefs.reducedMotion || osReduced) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }
        const isRain = theme === 'rain' || theme === 'thunderstorm';
        const isSnow = theme === 'snow';
        const isNight = theme === 'night';
        const isSunny = theme === 'sunny';
        const count = theme === 'thunderstorm' ? 135 : isRain ? 115 : isSnow ? 85 : isNight ? 110 : isSunny ? 44 : 28;
        const pts = Array.from({ length: count }, (_, i) => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: isSnow ? 1.4 + Math.random() * 3.2 : isSunny ? 2 + Math.random() * 4.5 : 0.8 + Math.random() * 1.9,
            len: 14 + Math.random() * 18,
            vx: isRain ? -1.8 - Math.random() * 1.2 : isSnow ? -0.3 + Math.random() * 0.6 : 0.2,
            vy: isRain ? 10 + Math.random() * 7 : isSnow ? 0.8 + Math.random() * 1.4 : isSunny ? -0.25 - Math.random() * 0.3 : 0.08,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.3 + Math.random() * 0.6,
            fg: i % 3 === 0
        }));
        const ripples = [];
        let tick = 0;

        const loop = () => {
            tick += 0.016;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (isRain) {
                ctx.lineCap = 'round';
                ctx.lineWidth = 1.4;
                ctx.strokeStyle = theme === 'thunderstorm' ? 'rgba(206,212,255,0.48)' : 'rgba(147,220,255,0.5)';
                ctx.beginPath();
                for (const p of pts) {
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x + p.vx * 1.6, p.y + p.len);
                    p.y += p.vy;
                    p.x += p.vx;
                    if (p.y > canvas.height) {
                        if (Math.random() < 0.2 && ripples.length < 20) {
                            ripples.push({ x: p.x, y: canvas.height - 16 - Math.random() * 90, r: 2, maxR: 28, a: 0.44 });
                        }
                        p.y = -20; p.x = Math.random() * (canvas.width + 120);
                    }
                    if (p.x < -20) p.x = canvas.width + 15;
                }
                ctx.stroke();
                for (let i = ripples.length - 1; i >= 0; i--) {
                    const rp = ripples[i];
                    rp.r += 0.68; rp.a *= 0.955;
                    ctx.strokeStyle = `rgba(56,189,248,${rp.a.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.ellipse(rp.x, rp.y, rp.r * 2, rp.r * 0.45, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    if (rp.r >= rp.maxR || rp.a < 0.02) ripples.splice(i, 1);
                }
            } else {
                for (const p of pts) {
                    if (isSnow) {
                        p.x += p.vx + Math.sin(tick * 1.1 + p.phase) * 0.5;
                        p.y += p.vy;
                        ctx.fillStyle = `rgba(240,249,255,${p.alpha.toFixed(3)})`;
                    } else if (isNight) {
                        const tw = 0.25 + 0.75 * Math.abs(Math.sin(tick * 1.3 + p.phase));
                        ctx.fillStyle = `rgba(235,241,255,${(p.alpha * tw).toFixed(3)})`;
                    } else if (isSunny) {
                        p.x += Math.sin(tick * 0.8 + p.phase) * 0.25;
                        p.y += p.vy;
                        ctx.fillStyle = `rgba(254,240,138,${(p.alpha * 0.55).toFixed(3)})`;
                    } else {
                        p.x += p.vx;
                        ctx.fillStyle = `rgba(226,232,240,${(p.alpha * 0.28).toFixed(3)})`;
                    }
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                    if (p.y > canvas.height + 12) { p.y = -12; p.x = Math.random() * canvas.width; }
                    if (p.y < -15) { p.y = canvas.height + 15; p.x = Math.random() * canvas.width; }
                    if (p.x > canvas.width + 20) p.x = -20;
                    if (p.x < -20) p.x = canvas.width + 20;
                }
            }
            rafId = requestAnimationFrame(loop);
        };
        loop();
    }

    // Bind navigation & modals
    document.querySelectorAll('[data-view-target]').forEach(el => {
        el.onclick = () => switchView(el.dataset.viewTarget);
    });
    document.getElementById('open-search-btn').onclick = () => {
        document.getElementById('search-modal').hidden = false;
        document.getElementById('search-input').focus();
    };
    document.getElementById('close-search-btn').onclick = () => { document.getElementById('search-modal').hidden = true; };
    document.getElementById('close-share-btn').onclick = () => { document.getElementById('share-modal').hidden = true; };
    document.getElementById('copy-share-btn').onclick = async () => {
        await navigator.clipboard.writeText(document.getElementById('share-text').textContent);
        showToast('Summary copied to clipboard.');
    };

    let searchTimer = null;
    document.getElementById('search-input').addEventListener('input', (e) => {
        clearTimeout(searchTimer);
        const q = e.target.value.trim();
        searchTimer = setTimeout(async () => {
            const res = await fetch('/api/search?q=' + encodeURIComponent(q));
            const items = await res.json();
            const box = document.getElementById('search-results');
            if (!items.length) {
                box.innerHTML = '<p style="padding:1rem;color:var(--text-muted);">No matching cities found.</p>';
                return;
            }
            box.innerHTML = items.map((item, i) => `
                <button type="button" class="aw-search-item" data-hit="${i}">
                    <span><strong>${item.name}</strong> · ${item.country}</span>
                    <small style="color:var(--text-muted);">${item.latitude.toFixed(2)}°, ${item.longitude.toFixed(2)}°</small>
                </button>
            `).join('');
            box.querySelectorAll('[data-hit]').forEach(btn => {
                btn.onclick = () => {
                    document.getElementById('search-modal').hidden = true;
                    loadWeatherByCoords(items[Number(btn.dataset.hit)]);
                };
            });
        }, 280);
    });

    renderAll();
})();
