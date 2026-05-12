document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Map with Fixes
    const map = L.map('map', { 
        zoomControl: false,
        worldCopyJump: true, // FIX: Keeps markers visible if you pan across the globe
        minZoom: 2,          // FIX: Prevents zooming out so far the map breaks
        maxBounds: [         // FIX: Stops user from scrolling completely off the map
            [-90, -180],
            [90, 180]
        ]
    }).setView([37.8, -96], 4);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CARTO'
    }).addTo(map);

    // FIX: Force Leaflet to resize correctly after CSS Grid loads
    setTimeout(() => {
        map.invalidateSize();
    }, 250);

    // 2. Initialize Chart.js
    const ctx = document.getElementById('statusChart').getContext('2d');
    let statusChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Confirmed', 'Suspected', 'Fatal'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: ['#38bdf8', '#f59e0b', '#ef4444'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            cutout: '75%',
            plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } }
        }
    });

    // 3. Application State & Elements
    let cases = JSON.parse(localStorage.getItem('hanta_pro_db')) || [];
    const caseForm = document.getElementById('case-form');
    const activityLog = document.getElementById('activity-log');
    const totalCountEl = document.getElementById('total-count');

    // 4. Core Render Function
    function updateDashboard() {
        // Clear Map Markers
        map.eachLayer((layer) => {
            if (layer instanceof L.Marker) map.removeLayer(layer);
        });

        activityLog.innerHTML = '';
        let counts = { 'Confirmed': 0, 'Suspected': 0, 'Fatal': 0 };
        
        // Array to hold marker coordinates for auto-zooming
        let markerBounds = []; 

        // Process Cases (Reverse to show newest first)
        [...cases].reverse().forEach(c => {
            if (counts[c.status] !== undefined) counts[c.status]++;

            const customIcon = L.divIcon({
                className: `radar-marker status-${c.status}`,
                html: '<div class="radar-ring"></div><div class="radar-core"></div>',
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });

            const newMarker = L.marker([c.lat, c.lng], { icon: customIcon })
                .addTo(map)
                .bindPopup(`<div style="color:#000; font-family:Inter;">
                    <b style="color:${c.status === 'Fatal' ? 'red' : 'black'}">[${c.status}]</b><br>
                    <b>Loc:</b> ${c.loc}<br>
                    <b>Date:</b> ${c.date}
                </div>`);

            markerBounds.push(newMarker.getLatLng());

            // Add to Activity Log
            const logEntry = document.createElement('div');
            logEntry.className = `log-entry ${c.status}`;
            logEntry.innerHTML = `
                <span class="log-time">${new Date(c.timestamp).toLocaleString()}</span>
                <strong>${c.loc}</strong><br>
                Status: ${c.status}
            `;
            activityLog.appendChild(logEntry);
        });

        // FIX: Auto-Zoom map to fit all cases perfectly
        if (markerBounds.length > 0) {
            const bounds = L.latLngBounds(markerBounds);
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });
        }

        // Update Text and Chart
        totalCountEl.innerText = cases.length;
        statusChart.data.datasets[0].data = [counts['Confirmed'], counts['Suspected'], counts['Fatal']];
        statusChart.update();

        // Save to Database
        localStorage.setItem('hanta_pro_db', JSON.stringify(cases));
    }

    // 5. Toast Notification System
    function showToast(message) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerText = message;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // 6. Event Listeners
    caseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newCase = {
            loc: document.getElementById('location').value,
            lat: parseFloat(document.getElementById('latitude').value),
            lng: parseFloat(document.getElementById('longitude').value),
            date: document.getElementById('report-date').value,
            status: document.getElementById('status').value,
            timestamp: new Date().toISOString()
        };

        cases.push(newCase);
        updateDashboard();
        showToast(`Marker deployed at ${newCase.loc}`);
        caseForm.reset();
    });

    document.getElementById('clear-data-btn').addEventListener('click', () => {
        if(confirm("WARNING: Purge all local case data? This cannot be undone.")) {
            cases = [];
            updateDashboard();
            // Reset to default USA view when empty
            map.setView([37.8, -96], 4); 
            showToast("Database purged successfully.");
        }
    });

    // Resize map when window changes size (Double failsafe)
    window.addEventListener('resize', () => {
        map.invalidateSize();
    });

    // Initial Boot
    updateDashboard();
});