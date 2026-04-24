let forecastPoints = 8;

async function loadLocations() {
  try {
    const response = await fetch('/static/locations.json'); 
    const data = await response.json();

    const locationSelects = [
      document.getElementById('location'),
      document.getElementById('forecastLocation'),
      document.getElementById('classifyLocation')
    ];

    const states = data.states || [];
    const uts = data.unionTerritories || [];

    allLocations = [
      ...states.flatMap(state =>
        state.cities.map(city => ({
          ...city,
          state: state.state
        }))
      ),
      ...uts.flatMap(ut =>
        ut.cities.map(city => ({
          ...city,
          state: ut.ut
        }))
      )
    ];

    locationSelects.forEach(select => {
      if (!select) return;

      select.innerHTML = '<option value="">Select Location</option>';

      states.forEach(stateObj => {
        const group = document.createElement('optgroup');
        group.label = stateObj.state;

        stateObj.cities.forEach(cityObj => {
          const option = document.createElement('option');
          option.value = cityObj.city;
          option.textContent = `${cityObj.city} (${cityObj.type})`;
          option.dataset.lat = cityObj.lat;
          option.dataset.lon = cityObj.lon;
          group.appendChild(option);
        });

        select.appendChild(group);
      });

      uts.forEach(utObj => {
        const group = document.createElement('optgroup');
        group.label = utObj.ut;

        utObj.cities.forEach(cityObj => {
          const option = document.createElement('option');
          option.value = cityObj.city;
          option.textContent = `${cityObj.city} (${cityObj.type})`;
          option.dataset.lat = cityObj.lat;
          option.dataset.lon = cityObj.lon;
          group.appendChild(option);
        });

        select.appendChild(group);
      });
    });

  } catch (error) {
    console.error("Error loading locations:", error);
  }
}

let allLocations = [];

function showPage(pageId, btn) {
  document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(button => button.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function goTo(pageId) {
  document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(button => {
    button.classList.remove('active');

    const text = button.textContent.toLowerCase();
    if (
      (pageId === 'dashboard' && text.includes('dashboard')) ||
      (pageId === 'prediction' && text.includes('prediction')) ||
      (pageId === 'classification' && text.includes('classification')) ||
      (pageId === 'forecasting' && text.includes('forecasting'))
    ) {
      button.classList.add('active');
    }
  });
}

function getAQICategory(aqi) {
  if (aqi <= 50) return ['Good', 'var(--good)', 'Air quality is healthy. Great for outdoor activities.'];
  if (aqi <= 100) return ['Satisfactory', 'var(--satisfactory)', 'Air quality is acceptable for most people.'];
  if (aqi <= 200) return ['Moderate', 'var(--moderate)', 'Sensitive groups should reduce prolonged outdoor exposure.'];
  if (aqi <= 300) return ['Poor', 'var(--poor)', 'People with respiratory issues should limit outdoor activity.'];
  if (aqi <= 400) return ['Very Poor', 'var(--verypoor)', 'Avoid heavy outdoor exertion and consider masks.'];
  return ['Severe', 'var(--severe)', 'Health alert: stay indoors if possible and avoid outdoor exposure.'];
}
function getAQICategoryFromLabel(category) {
  switch(category) {
    case "Good": return ["Good", "var(--good)", "Air quality is healthy"];
    case "Satisfactory": return ["Satisfactory", "var(--satisfactory)", "Acceptable air quality"];
    case "Moderate": return ["Moderate", "var(--moderate)", "Sensitive groups be careful"];
    case "Poor": return ["Poor", "var(--poor)", "Limit outdoor activity"];
    case "Very Poor": return ["Very Poor", "var(--verypoor)", "Avoid outdoor exposure"];
    case "Severe": return ["Severe", "var(--severe)", "Stay indoors"];
    default: return ["Unknown", "gray", "No data"];
  }
}

async function predictAQI() {
  try {
    const data = {
    pm25: parseFloat(document.getElementById('pm25').value) || 0,
    pm10: parseFloat(document.getElementById('pm10').value) || 0,
    temperature: parseFloat(document.getElementById('temperature').value) || 0,
    humidity: parseFloat(document.getElementById('humidity').value) || 0,
    wind_speed: parseFloat(document.getElementById('wind_speed').value) || 0,
    visibility: parseFloat(document.getElementById('visibility').value) || 0,
    hour: parseFloat(document.getElementById('hour').value) || 0,
    month: parseFloat(document.getElementById('month').value) || 0,
    is_weekend: parseFloat(document.getElementById('is_weekend').value) || 0,
    model: document.getElementById('predModel').value
};
    const response = await fetch('/predict', {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    console.log("API RESPONSE:", result);

    if (result.error) {
      document.getElementById('predictionResult').innerHTML = `
        <p style="color:red;">${result.error}</p>
      `;
      return;
}

const aqi = result.aqi;

    const [category, color, advice] = getAQICategory(aqi);

    document.getElementById('predictionResult').innerHTML = `
      <h3>Predicted AQI: ${aqi}</h3>
      <span class="aqi-pill" style="background:${color}">${category}</span>
      <p style="margin-top:12px;"><strong>Health Recommendation:</strong> ${advice}</p>
      <p style="margin-top:10px;color:var(--muted);"><strong>Model Used:</strong> ${data.model}</p>
    `;
  } catch (error) {
    console.error("Error:", error);
    document.getElementById('predictionResult').innerHTML = `
      <p style="color:red;">⚠️ Failed to connect to backend. Make sure Flask server is running.</p>
    `;
  }
}

function autoFillLatLon(selectId, latId, lonId) {
  const select = document.getElementById(selectId);
  const latInput = document.getElementById(latId);
  const lonInput = document.getElementById(lonId);

  if (!select || !latInput || !lonInput) return;

  select.addEventListener('change', function () {
    const selectedOption = this.options[this.selectedIndex];
    latInput.value = selectedOption.dataset.lat || '';
    lonInput.value = selectedOption.dataset.lon || '';
  });
}

async function classifyAQI() {
  try {
    const data = {
      pm25: parseFloat(document.getElementById('c_pm25').value) || 0,
      pm10: parseFloat(document.getElementById('c_pm10').value) || 0,
      co: parseFloat(document.getElementById('c_co').value) || 0,
      no2: parseFloat(document.getElementById('c_no2').value) || 0,
      temperature: parseFloat(document.getElementById('c_temp').value) || 0,
      humidity: parseFloat(document.getElementById('c_humidity').value) || 0
    };

    const response = await fetch("/classify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (result.error) {
      document.getElementById('classificationResult').innerHTML =
        `<p style="color:red;">${result.error}</p>`;
      return;
    }

    const [category, color, advice] = getAQICategoryFromLabel(result.category);

    document.getElementById('classificationResult').innerHTML = `
      <h3>Predicted Category</h3>
      <span class="aqi-pill" style="background:${color}">${result.category}</span>
      <p><strong>Confidence:</strong> ${result.confidence}%</p>
      <p><strong>Health Advisory:</strong> ${advice}</p>
    `;

  } catch (error) {
    document.getElementById('classificationResult').innerHTML =
      `<p style="color:red;">Backend connection failed</p>`;
  }
}

function setForecast(btn, points) {
  forecastPoints = points;
  document.querySelectorAll('.tab-btn').forEach(button => button.classList.remove('active'));
  btn.classList.add('active');
}

function updateForecast() {
  forecastChart.data.labels = Array.from({ length: forecastPoints }, (_, i) => `T+${i + 1}`);
  forecastChart.data.datasets[0].data = Array.from({ length: forecastPoints }, (_, i) => 180 + i * 8 + Math.round(Math.random() * 10));
  forecastChart.update();

  document.getElementById('forecastResult').innerHTML = `<h3>Forecast Output</h3><p><strong>Forecast Generated:</strong> ${forecastPoints} future points preview created. This chart is random forest-ready and can later display real model outputs, forecast intervals, and anomaly warnings.</p>`;
}

window.addEventListener('DOMContentLoaded', async () => {
  await loadLocations();

  autoFillLatLon('location', 'latitude', 'longitude');
  autoFillLatLon('forecastLocation', 'forecastLatitude', 'forecastLongitude');
  autoFillLatLon('classifyLocation', 'c_latitude', 'c_longitude');

  initializeCharts();
});

function initializeCharts() {
  const trendCanvas = document.getElementById('trendChart');
  const pollutantCanvas = document.getElementById('pollutantChart');
  const categoryCanvas = document.getElementById('categoryChart');
  const forecastCanvas = document.getElementById('forecastChart');

  if (trendCanvas) {
    new Chart(trendCanvas, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'AQI Trend',
          data: [180, 210, 195, 240, 220, 205],
          borderColor: '#0f766e',
          backgroundColor: 'rgba(15,118,110,0.15)',
          fill: true,
          tension: 0.35
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } }
      }
    });
  }

  if (pollutantCanvas) {
    new Chart(pollutantCanvas, {
      type: 'bar',
      data: {
        labels: ['PM2.5', 'PM10', 'CO', 'NO2'],
        datasets: [{
          data: [70, 95, 35, 45],
          backgroundColor: ['#14b8a6', '#2563eb', '#f97316', '#7c3aed']
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } }
      }
    });
  }

  if (categoryCanvas) {
    new Chart(categoryCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'],
        datasets: [{
          data: [8, 16, 28, 22, 16, 10],
          backgroundColor: ['#16a34a', '#14b8a6', '#eab308', '#f97316', '#ef4444', '#7e22ce']
        }]
      },
      options: {
        responsive: true
      }
    });
  }

  if (forecastCanvas) {
    window.forecastChart = new Chart(forecastCanvas, {
      type: 'line',
      data: {
        labels: ['T+1', 'T+2', 'T+3', 'T+4', 'T+5', 'T+6', 'T+7', 'T+8'],
        datasets: [{
          label: 'Forecast AQI',
          data: [185, 192, 200, 208, 214, 220, 228, 235],
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.12)',
          fill: true,
          tension: 0.15
        }]
      },
      options: {
        responsive: true
      }
    });
  }
}
