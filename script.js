// API Configuration
const apiKey = '1274d7780f57033ed9118ea96db99182';
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5';
const DEFAULT_CITY = 'New York';
const REQUEST_TIMEOUT_MS = 10000;

// DOM Elements
const searchButton = document.getElementById('search-button');
const searchInput = document.querySelector('.searchbar');
const weatherElement = document.getElementById('weather');
const loadingElement = document.getElementById('loading');
const errorElement = document.getElementById('error');
const errorText = document.getElementById('error-text');
const retryButton = document.getElementById('retry-button');
const geolocationButton = document.getElementById('geolocation-button');
const toggleThemeButton = document.getElementById('toggle-theme');
const cityChips = document.querySelectorAll('.city-chip');
const apiTimeElement = document.getElementById('api-time');
const searchForm = document.getElementById('search-form');

// Weather Data Elements
const cityNameElement = document.getElementById('city-name');
const countryElement = document.getElementById('country');
const tempElement = document.getElementById('temp');
const descriptionElement = document.getElementById('description');
const humidityElement = document.getElementById('humidity');
const windElement = document.getElementById('wind');
const pressureElement = document.getElementById('pressure');
const visibilityElement = document.getElementById('visibility');
const iconElement = document.getElementById('weather-icon');
const feelsLikeElement = document.getElementById('feels-like');
const timestampElement = document.getElementById('timestamp');
const sunriseElement = document.getElementById('sunrise');
const sunsetElement = document.getElementById('sunset');

// State Management
let isDarkMode = localStorage.getItem('darkMode') !== 'false';
let lastSearchedCity = localStorage.getItem('lastCity') || DEFAULT_CITY;
let retryRequest = null;
let activeController = null;
const apiResponseTimes = [];

// Initialize Theme (Dark mode by default)
if (isDarkMode) {
    document.body.classList.add('dark-mode');
    toggleThemeButton.textContent = '☀️';
    toggleThemeButton.setAttribute('aria-label', 'Switch to light theme');
} else {
    toggleThemeButton.textContent = '🌙';
    toggleThemeButton.setAttribute('aria-label', 'Switch to dark theme');
}

// Set default dark mode in localStorage if not set
if (localStorage.getItem('darkMode') === null) {
    localStorage.setItem('darkMode', 'true');
}

// Show/Hide States
function showLoading() {
    loadingElement.style.display = 'flex';
    weatherElement.style.display = 'none';
    errorElement.style.display = 'none';
}

function showWeather() {
    loadingElement.style.display = 'none';
    weatherElement.style.display = 'block';
    errorElement.style.display = 'none';
}

function showError(message) {
    loadingElement.style.display = 'none';
    weatherElement.style.display = 'none';
    errorElement.style.display = 'flex';
    errorText.textContent = message;
}

// Format Time
function formatTime(timestamp, timezoneOffset = 0) {
    return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC'
    }).format(new Date((timestamp + timezoneOffset) * 1000));
}

function getLastUpdatedTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// Calculate Average API Response Time
function updateAPITime(responseTime) {
    apiResponseTimes.push(responseTime);
    if (apiResponseTimes.length > 10) apiResponseTimes.shift(); // Keep last 10
    
    const avgTime = (apiResponseTimes.reduce((a, b) => a + b, 0) / apiResponseTimes.length).toFixed(2);
    apiTimeElement.textContent = `${avgTime}s`;
}

function setSearchBusy(isBusy) {
    searchButton.disabled = isBusy;
}

async function fetchWeather(params, request) {
    if (activeController) activeController.abort();

    activeController = new AbortController();
    const controller = activeController;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, REQUEST_TIMEOUT_MS);
    const startTime = performance.now();

    showLoading();
    setSearchBusy(true);
    retryRequest = request;

    try {
        const query = new URLSearchParams({
            ...params,
            units: 'metric',
            appid: apiKey
        });
        const response = await fetch(`${API_BASE_URL}/weather?${query}`, {
            signal: controller.signal
        });
        const data = await response.json();

        updateAPITime((performance.now() - startTime) / 1000);

        if (!response.ok) {
            const message = response.status === 404
                ? 'City not found. Check the spelling and try again.'
                : (data.message || 'Unable to fetch weather right now.');
            showError(message);
            return;
        }

        displayWeather(data);
        lastSearchedCity = data.name;
        localStorage.setItem('lastCity', data.name);
    } catch (error) {
        if (timedOut) {
            showError('The request took too long. Please try again.');
        } else {
            console.error('Weather fetch error:', error);
            showError('Network error. Please check your connection and try again.');
        }
    } finally {
        window.clearTimeout(timeoutId);
        setSearchBusy(false);
        if (activeController === controller) activeController = null;
    }
}

function getWeather(city) {
    const trimmedCity = city.trim();
    if (!trimmedCity) return;
    return fetchWeather({ q: trimmedCity }, { type: 'city', city: trimmedCity });
}

function getWeatherByCoords(lat, lon) {
    return fetchWeather(
        { lat: String(lat), lon: String(lon) },
        { type: 'coords', lat, lon }
    );
}

// Display Weather Data
function displayWeather(data) {
    if (!data?.main || !data?.sys || !data?.weather?.[0]) {
        showError('Weather data was incomplete. Please try again.');
        return;
    }

    // Basic Info
    cityNameElement.textContent = data.name;
    countryElement.textContent = data.sys.country;
    tempElement.textContent = `${Math.round(data.main.temp)}°C`;
    descriptionElement.textContent = data.weather[0].description.charAt(0).toUpperCase() + 
                                      data.weather[0].description.slice(1);
    
    // Weather Icon (larger version)
    iconElement.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
    iconElement.alt = data.weather[0].description;
    
    // Detailed Info
    feelsLikeElement.innerHTML = `Feels like: <strong>${Math.round(data.main.feels_like)}°C</strong>`;
    humidityElement.textContent = `${data.main.humidity}%`;
    windElement.textContent = `${Number(data.wind?.speed ?? 0).toFixed(1)} m/s`;
    pressureElement.textContent = `${data.main.pressure} hPa`;
    visibilityElement.textContent = `${((data.visibility ?? 0) / 1000).toFixed(1)} km`;
    
    // Sun Times
    const timezoneOffset = data.timezone ?? 0;
    sunriseElement.textContent = formatTime(data.sys.sunrise, timezoneOffset);
    sunsetElement.textContent = formatTime(data.sys.sunset, timezoneOffset);
    
    // Timestamp
    timestampElement.textContent = `Last updated: ${getLastUpdatedTime()}`;
    
    // Update background based on weather
    updateBackground(data.weather[0].main);
    
    showWeather();
}

// Update Background Based on Weather
function updateBackground(weatherCondition) {
    const body = document.body;
    body.classList.remove('weather-clear', 'weather-clouds', 'weather-rain', 'weather-snow', 'weather-thunderstorm');
    
    switch(weatherCondition.toLowerCase()) {
        case 'clear':
            body.classList.add('weather-clear');
            break;
        case 'clouds':
            body.classList.add('weather-clouds');
            break;
        case 'rain':
        case 'drizzle':
            body.classList.add('weather-rain');
            break;
        case 'snow':
            body.classList.add('weather-snow');
            break;
        case 'thunderstorm':
            body.classList.add('weather-thunderstorm');
            break;
    }
}

// Geolocation API Integration
function getUserLocation() {
    if ('geolocation' in navigator) {
        geolocationButton.disabled = true;
        geolocationButton.textContent = '📍 Getting location...';
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                getWeatherByCoords(latitude, longitude);
                geolocationButton.disabled = false;
                geolocationButton.textContent = '📍 My Location';
            },
            (error) => {
                console.error('Geolocation error:', error);
                let errorMessage = 'Unable to access your location. ';
                
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage += 'Please allow location access in your browser settings.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage += 'Location information is unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage += 'Location request timed out. Please try again.';
                        break;
                    default:
                        errorMessage += 'An unknown error occurred.';
                }
                
                showError(errorMessage);
                geolocationButton.disabled = false;
                geolocationButton.textContent = '📍 My Location';
            },
            {
                enableHighAccuracy: false, // Use false for faster response
                timeout: 10000, // Increased to 10 seconds
                maximumAge: 300000 // Cache position for 5 minutes
            }
        );
    } else {
        showError('Geolocation is not supported by your browser.');
    }
}

// Event Listeners
searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const city = searchInput.value.trim();
    if (city) {
        getWeather(city);
        searchInput.value = '';
    }
});

geolocationButton.addEventListener('click', getUserLocation);

retryButton.addEventListener('click', () => {
    if (!retryRequest) {
        getWeather(lastSearchedCity);
    } else if (retryRequest.type === 'coords') {
        getWeatherByCoords(retryRequest.lat, retryRequest.lon);
    } else {
        getWeather(retryRequest.city);
    }
});

toggleThemeButton.addEventListener('click', () => {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode', isDarkMode);
    toggleThemeButton.textContent = isDarkMode ? '☀️' : '🌙';
    toggleThemeButton.setAttribute(
        'aria-label',
        isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'
    );
    localStorage.setItem('darkMode', isDarkMode);
});

// Popular Cities Click Handler
cityChips.forEach(chip => {
    chip.addEventListener('click', () => {
        const city = chip.getAttribute('data-city');
        getWeather(city);
    });
});

// Initialize with last searched city or default
getWeather(lastSearchedCity);

// Auto-refresh weather every 10 minutes
setInterval(() => {
    if (lastSearchedCity) {
        getWeather(lastSearchedCity);
    }
}, 600000);
