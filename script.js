const api = "dca208b2daefa8382f35bbe6c9333af8";
let currentCity = "Rivne";

const cityInput = document.getElementById("city-input");
const todaySummary = document.getElementById("today-summary");
const todayHourly = document.getElementById("today-hourly");
const nearbyCities = document.getElementById("nearby-cities");
const forecastContent = document.getElementById("forecast-content");
const todayContent = document.getElementById("today-content");
const forecastHourly = document.getElementById("forecast-hourly");
const dailyForecast = document.getElementById("daily-forecast");

const todayTab = document.getElementById("tab-today");
const forecastTab = document.getElementById("tab-forecast");

todayTab.addEventListener("click", () => switchTab("today"));
forecastTab.addEventListener("click", () => switchTab("forecast"));

cityInput.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    currentCity = cityInput.value;
    loadWeather();
  }
});

function switchTab(tab) {
  if (tab === "today") {
    todayTab.classList.add("active");
    forecastTab.classList.remove("active");
    todayContent.classList.remove("hidden");
    forecastContent.classList.add("hidden");
  } else {
    todayTab.classList.remove("active");
    forecastTab.classList.add("active");
    todayContent.classList.add("hidden");
    forecastContent.classList.remove("hidden");
  }
}

async function loadWeather() {
  cityInput.value = currentCity;

  const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${currentCity}&appid=${api}&units=metric&lang=eg`);
  const data = await res.json();

  if (data.cod !== 200) {
    todaySummary.innerHTML = `<p>City "${currentCity}" not founded.</p>`;
    return;
  }

  const sunrise = new Date(data.sys.sunrise * 1000).toLocaleTimeString();
  const sunset = new Date(data.sys.sunset * 1000).toLocaleTimeString();
  const duration = ((data.sys.sunset - data.sys.sunrise) / 3600).toFixed(1);

  todaySummary.innerHTML = `
    <h2>CURRENT WEATHER</h2> <p style="margin-left: 760px; color: #11dada; font-weight: bold;">${new Date().toLocaleDateString()}</p>
    <div class="currweathdiv">
    <div style="margin-left: 65px;"><img src="https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png" /> <p>${data.weather[0].description}<p/></div>
    <div><p><br><span style="font-size: 36px; font-weight: bold;">${data.main.temp}°C</span><br>RealFeel: ${data.main.feels_like}°C</p></div>
    <div style="margin-right: 65px;"><p>Sunrise: ${sunrise}<br>Sunset: ${sunset}<br>Duration: ${duration}hr</p></div>
    </div>
  `;

  const resForecast = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${currentCity}&appid=${api}&units=metric&lang=eg`);
  const forecast = await resForecast.json();

  const now = new Date();
  const today = now.toISOString().split("T")[0];
  
  const todayHours = forecast.list.filter(
    i => i.dt_txt.startsWith(today)
  );

  todayHourly.innerHTML = "<div class='hourly-title'><h3>HOURLY</h3></div>" +
    todayHours.map(i => `
      <div class="hourly-block">
        <span>${i.dt_txt.split(" ")[1].slice(0,5)}</span>
        <img src="https://openweathermap.org/img/wn/${i.weather[0].icon}@2x.png"/>
        <span>${i.weather[0].description},  ${i.main.temp} °C</span>
        <span>Wind (km/h) ${i.wind.speed}</span>
      </div>
    `).join("");

  const lat = data.coord.lat;
  const lon = data.coord.lon;
  const resNear = await fetch(`https://api.openweathermap.org/data/2.5/find?lat=${lat}&lon=${lon}&cnt=5&appid=${api}&units=metric`);
  const near = await resNear.json();

  nearbyCities.innerHTML = "<div class='hourly-title'><h3>NEARBY PLACES</h3> </div>" +
    near.list.map(c => `
      <div class="city-block">
        <span>${c.name}</span>
        <img src="https://openweathermap.org/img/wn/${c.weather[0].icon}@2x.png" width="50" height="50"/>
        <span>${c.main.temp} °C</span>
      </div>
    `).join("");

  const grouped = {};
  forecast.list.forEach(i => {
    const date = i.dt_txt.split(" ")[0];
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(i);
  });

  const days = Object.entries(grouped).slice(0, 5);
  dailyForecast.innerHTML = "<h3>Forecast 5 days:</h3>" +
    days.map(([d, items], index) => {
      const icon = items[0].weather[0].icon;
      const desc = items[0].weather[0].description;
      const temp = items[0].main.temp;
      const weekday = new Date(d).toLocaleDateString("en-US", { month: "long", weekday: "long" });

      return `<div class="day-block${index === 0 ? ' active' : ''}" data-day="${d}">
        <strong>${weekday}, ${d}</strong>
        <img src="https://openweathermap.org/img/wn/${icon}@2x.png" />
        <span>${temp}°C <br> ${desc}</span>
      </div>`;
    }).join("");

  renderForecastHourly(days[0][1]);

  document.querySelectorAll(".day-block").forEach(el => {
    el.onclick = () => {
      document.querySelectorAll(".day-block").forEach(d => d.classList.remove("active"));
      el.classList.add("active");
      const date = el.dataset.day;
      renderForecastHourly(grouped[date]);
    };
  });
}

function renderForecastHourly(entries) {
  forecastHourly.innerHTML = "<h3>HOURLY</h3>" +
    entries.map(i => `
      <div class="hourly-block">
        <span>${i.dt_txt.split(" ")[1].slice(0,5)}</span>
        <img src="https://openweathermap.org/img/wn/${i.weather[0].icon}@2x.png"/>
        <span>${i.weather[0].description}, ${i.main.temp} °C</span>
        <span>Wind: ${i.wind.speed} km/h</span>
      </div>
    `).join("");
}

function init() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(async pos => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${api}`);
      const data = await res.json();
      currentCity = data.name;
      loadWeather();
    }, loadWeather);
  } else {
    loadWeather();
  }
}

init();
