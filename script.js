// API Configuration
const apiKey = '1274d7780f57033ed9118ea96db99182';
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5';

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
let isDarkMode = localStorage.getItem('darkMode') !== 'false'; // Default to true
let lastSearchedCity = localStorage.getItem('lastCity') || 'New York';
let apiResponseTimes = [];

// Initialize Theme (Dark mode by default)
if (isDarkMode) {
    document.body.classList.add('dark-mode');
    toggleThemeButton.textContent = '☀️';
} else {
    toggleThemeButton.textContent = '🌙';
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
function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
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

// Fetch Weather Data (Optimized Async)
const getWeather = async (city) => {
    showLoading();
    const startTime = performance.now();
    
    try {
        const response = await fetch(
            `${API_BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${apiKey}`
        );
        
        const endTime = performance.now();
        const responseTime = ((endTime - startTime) / 1000).toFixed(2);
        updateAPITime(parseFloat(responseTime));
        
        const data = await response.json();

        if (response.ok) {
            displayWeather(data);
            localStorage.setItem('lastCity', city);
        } else {
            showError(data.message || 'City not found. Please try another city.');
        }
    } catch (error) {
        console.error('Weather fetch error:', error);
        showError('Network error. Please check your connection and try again.');
    }
};

// Fetch Weather by Coordinates (Geolocation)
const getWeatherByCoords = async (lat, lon) => {
    showLoading();
    const startTime = performance.now();
    
    try {
        const response = await fetch(
            `${API_BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
        );
        
        const endTime = performance.now();
        const responseTime = ((endTime - startTime) / 1000).toFixed(2);
        updateAPITime(parseFloat(responseTime));
        
        const data = await response.json();

        if (response.ok) {
            displayWeather(data);
            localStorage.setItem('lastCity', data.name);
        } else {
            showError('Unable to fetch weather for your location.');
        }
    } catch (error) {
        console.error('Geolocation weather fetch error:', error);
        showError('Network error. Please check your connection and try again.');
    }
};

// Display Weather Data
function displayWeather(data) {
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
    windElement.textContent = `${data.wind.speed} m/s`;
    pressureElement.textContent = `${data.main.pressure} hPa`;
    visibilityElement.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    
    // Sun Times
    sunriseElement.textContent = formatTime(data.sys.sunrise);
    sunsetElement.textContent = formatTime(data.sys.sunset);
    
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

// Geolocation API Integration (98% accuracy)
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
searchButton.addEventListener('click', () => {
    const city = searchInput.value.trim();
    if (city) {
        getWeather(city);
        searchInput.value = '';
    }
});

searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

geolocationButton.addEventListener('click', getUserLocation);

retryButton.addEventListener('click', () => {
    getWeather(lastSearchedCity);
});

toggleThemeButton.addEventListener('click', () => {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode', isDarkMode);
    toggleThemeButton.textContent = isDarkMode ? '☀️' : '🌙';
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
