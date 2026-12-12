// javascript/script.js


const API_KEY = "f88beea841348a873a26ead97ce7b70f"; 
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// DOM elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const errorMessage = document.getElementById('errorMessage');
const currentWeatherCard = document.getElementById('currentWeather');
const forecastSection = document.getElementById('forecastSection');
const forecastContainer = document.getElementById('forecastContainer');

// Current weather display fields
const cityNameEl = document.getElementById('cityName');
const currentDateEl = document.getElementById('currentDate');
const currentTempEl = document.getElementById('currentTemp');
const weatherIconEl = document.getElementById('weatherIcon');
const weatherDescriptionEl = document.getElementById('weatherDescription');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const pressureEl = document.getElementById('pressure');
const minMaxEl = document.getElementById('minMax');

/* ---------- Helper: map weather condition to emoji ---------- */
function getWeatherEmoji(condition, iconCode = '') {
  const main = condition.toLowerCase();
  if (main.includes('clear')) return '☀️';
  if (main.includes('cloud')) return '☁️';
  if (main.includes('rain') || main.includes('drizzle')) return '🌧️';
  if (main.includes('thunder')) return '⛈️';
  if (main.includes('snow')) return '❄️';
  if (main.includes('mist') || main.includes('fog') || main.includes('haze')) return '🌫️';
  // fallback based on icon code
  if (iconCode.includes('01')) return '☀️';
  if (iconCode.includes('02') || iconCode.includes('03') || iconCode.includes('04')) return '☁️';
  if (iconCode.includes('09') || iconCode.includes('10')) return '🌧️';
  if (iconCode.includes('11')) return '⛈️';
  if (iconCode.includes('13')) return '❄️';
  if (iconCode.includes('50')) return '🌫️';
  return '🌤️';
}

/* ---------- Format current date ---------- */
function formatCurrentDate() {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  return now.toLocaleDateString(undefined, options);
}

/* ---------- Show/hide UI states ---------- */
function showLoading() {
  loadingIndicator.classList.remove('hidden');
  errorMessage.classList.add('hidden');
  currentWeatherCard.classList.add('hidden');
  forecastSection.classList.add('hidden');
}

function hideLoading() {
  loadingIndicator.classList.add('hidden');
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
  currentWeatherCard.classList.add('hidden');
  forecastSection.classList.add('hidden');
}

/* ---------- Fetch current weather ---------- */
async function fetchCurrentWeather(city) {
  const url = `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 404) throw new Error('City not found. Please check the name.');
    if (response.status === 401) throw new Error('Invalid API key. Please check your OpenWeather key.');
    throw new Error(`Weather service error (${response.status})`);
  }
  return await response.json();
}

/* ---------- Fetch 5‑day forecast (using the 5 day / 3 hour endpoint) ---------- */
async function fetchForecast(city) {
  const url = `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load forecast data.');
  }
  return await response.json();
}

/* ---------- Process forecast: pick one reading per day (around noon) ---------- */
function processForecastData(forecastList) {
  const dailyMap = new Map();

  // Group by date (YYYY-MM-DD)
  forecastList.forEach(item => {
    const date = item.dt_txt.split(' ')[0]; // "2025-04-13"
    if (!dailyMap.has(date)) {
      dailyMap.set(date, []);
    }
    dailyMap.get(date).push(item);
  });

  // For each day, pick the entry closest to 12:00 (noon)
  const dailyForecast = [];
  const sortedDates = Array.from(dailyMap.keys()).sort(); // chronological

  // Limit to next 5 days (skip today if it's already past? we'll just take first 5 entries)
  const daysToShow = sortedDates.slice(0, 5);

  daysToShow.forEach(date => {
    const entries = dailyMap.get(date);
    // find item with time closest to 12:00
    let bestEntry = entries[0];
    let minDiff = Infinity;
    entries.forEach(entry => {
      const time = entry.dt_txt.split(' ')[1]; // "12:00:00"
      const hour = parseInt(time.split(':')[0], 10);
      const diff = Math.abs(hour - 12);
      if (diff < minDiff) {
        minDiff = diff;
        bestEntry = entry;
      }
    });

    dailyForecast.push({
      date: date,
      temp: Math.round(bestEntry.main.temp),
      tempMin: Math.round(bestEntry.main.temp_min),
      tempMax: Math.round(bestEntry.main.temp_max),
      condition: bestEntry.weather[0].main,
      description: bestEntry.weather[0].description,
      icon: bestEntry.weather[0].icon,
    });
  });

  return dailyForecast;
}

/* ---------- Render current weather ---------- */
function renderCurrentWeather(data) {
  const { name, sys, main, weather, wind, dt } = data;
  const country = sys.country ? `, ${sys.country}` : '';
  cityNameEl.textContent = `${name}${country}`;
  currentDateEl.textContent = formatCurrentDate();

  const temp = Math.round(main.temp);
  currentTempEl.textContent = temp;

  const condition = weather[0].main;
  const description = weather[0].description;
  const iconCode = weather[0].icon;

  weatherIconEl.textContent = getWeatherEmoji(condition, iconCode);
  weatherDescriptionEl.textContent = description;

  humidityEl.textContent = `${main.humidity}%`;
  windSpeedEl.textContent = `${wind.speed.toFixed(1)} m/s`;
  pressureEl.textContent = `${main.pressure} hPa`;
  minMaxEl.textContent = `${Math.round(main.temp_min)}° / ${Math.round(main.temp_max)}°`;

  currentWeatherCard.classList.remove('hidden');
}

/* ---------- Render 5‑day forecast ---------- */
function renderForecast(dailyData) {
  forecastContainer.innerHTML = '';

  dailyData.forEach(day => {
    const dateObj = new Date(day.date + 'T12:00:00');
    const dayName = dateObj.toLocaleDateString(undefined, { weekday: 'short' });
    const emoji = getWeatherEmoji(day.condition, day.icon);

    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-icon">${emoji}</div>
      <div class="forecast-temp">${day.temp}°<small> / ${day.tempMin}°</small></div>
      <div class="forecast-desc">${day.description}</div>
    `;
    forecastContainer.appendChild(card);
  });

  forecastSection.classList.remove('hidden');
}

/* ---------- Main function: fetch and display everything ---------- */
async function loadWeather(city) {
  if (!city.trim()) {
    showError('Please enter a city name.');
    return;
  }

  // Check for missing API key placeholder
  if (API_KEY === 'YOUR_API_KEY_HERE') {
    showError('⚠️ Please set your OpenWeather API key in javascript/script.js (line 16).');
    return;
  }

  showLoading();

  try {
    // Fetch both current weather and forecast in parallel
    const [currentData, forecastData] = await Promise.all([
      fetchCurrentWeather(city),
      fetchForecast(city)
    ]);

    // Render current
    renderCurrentWeather(currentData);

    // Process & render forecast
    const dailyForecast = processForecastData(forecastData.list);
    if (dailyForecast.length === 0) {
      throw new Error('No forecast data available.');
    }
    renderForecast(dailyForecast);

    hideLoading();
  } catch (error) {
    hideLoading();
    showError(error.message || 'Something went wrong. Please try again.');
    console.error('Weather fetch error:', error);
  }
}

/* ---------- Event listeners ---------- */
searchBtn.addEventListener('click', () => {
  const city = cityInput.value.trim();
  loadWeather(city);
});

cityInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const city = cityInput.value.trim();
    loadWeather(city);
  }
});

/* ---------- Initial load: default to a major city or prompt ---------- */
window.addEventListener('load', () => {
  // Start with London as default (or any city you prefer)
  // but only if API key is set. Otherwise show hint.
  if (API_KEY !== 'YOUR_API_KEY_HERE') {
    loadWeather('London');
  } else {
    // Show gentle hint but keep UI ready
    currentWeatherCard.classList.add('hidden');
    forecastSection.classList.add('hidden');
    errorMessage.classList.add('hidden');
    // Do nothing, wait for user to set key and search.
  }
});
