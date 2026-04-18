const API_KEY = "a142d46df0a559dba04d0094f151eb34";
let isCelsius = true;

// -------------------- CLICK EVENT --------------------
$("#compareBtn").click(function () {

    let city1 = $("#city1").val().trim();
    let city2 = $("#city2").val().trim();

    if (city1 === "" || city2 === "") {
        $("#alertBox").html(`
            <div class="alert alert-warning alert-dismissible fade show" role="alert">
                Please enter both cities
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `);
        return;
    }

    fetchCityData(city1, "#result1");
    fetchCityData(city2, "#result2");

    saveHistory(city1, city2);
});


// -------------------- FETCH DATA (CHAINED AJAX) --------------------
function fetchCityData(city, targetDiv) {

    $.ajax({
        url: `https://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${API_KEY}`,
        method: "GET",
        beforeSend: function () {
            $(targetDiv).html("<p>Loading...</p>");
        }
    })
        .done(function (geoData) {

            if (!geoData || geoData.length === 0) {
                $("#alertBox").html(`
                <div class="alert alert-danger alert-dismissible fade show" role="alert">
                    City not found: ${city}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            `);
                return;
            }

            let lat = geoData[0].lat;
            let lon = geoData[0].lon;

            // ---------------- WEATHER API ----------------
            $.ajax({
                url: `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}`,
                method: "GET"
            })
                .done(function (weatherData) {

                    $.ajax({
                        url: `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`,
                        method: "GET"
                    })
                        .done(function (airData) {

                            displayData(weatherData, airData, targetDiv);

                        })
                        .fail(function () {
                            $("#alertBox").html(`
                    <div class="alert alert-danger alert-dismissible fade show" role="alert">
                        Air Pollution API failed
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                    </div>
                `);
                        });

                })
                .fail(function () {
                    $("#alertBox").html(`
                <div class="alert alert-danger alert-dismissible fade show" role="alert">
                    Weather API failed
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            `);
                });

        })
        .fail(function () {
            $("#alertBox").html(`
            <div class="alert alert-danger alert-dismissible fade show" role="alert">
                Geocoding API failed
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `);
        });
}


// -------------------- DISPLAY DATA --------------------
function displayData(weather, air, targetDiv) {

    let temp = weather.main.temp;
    let humidity = weather.main.humidity;
    let pm25 = air.list[0].components.pm2_5;
    let aqi = air.list[0].main.aqi;

    if (isCelsius) {
        temp = temp - 273.15;
    } else {
        temp = (temp - 273.15) * 9 / 5 + 32;
    }

    let bgColor = getAQIColor(aqi);

    $(targetDiv).html(`
        <div style="background:${bgColor}; padding:15px; border-radius:10px; color:black;">
            <h4>${weather.name}</h4>
            <p><b>Temperature:</b> ${temp.toFixed(2)} ${isCelsius ? "°C" : "°F"}</p>
            <p><b>Humidity:</b> ${humidity}%</p>
            <p><b>PM2.5:</b> ${pm25}</p>
            <p><b>AQI:</b> ${aqi}</p>
        </div>
    `).hide().fadeIn();

    updateChart(temp);
}


// -------------------- AQI COLOR --------------------
function getAQIColor(aqi) {
    if (aqi == 1) return "lightgreen";
    if (aqi == 2) return "yellow";
    if (aqi == 3) return "orange";
    if (aqi == 4) return "red";
    return "purple";
}


// -------------------- TOGGLE TEMP --------------------
$("#toggleTemp").click(function () {
    isCelsius = !isCelsius;
    $("#compareBtn").click();
});


// -------------------- HISTORY (LOCAL STORAGE) --------------------
function saveHistory(c1, c2) {

    let history = JSON.parse(localStorage.getItem("cities")) || [];

    history.push({ c1, c2 });

    localStorage.setItem("cities", JSON.stringify(history));

    displayHistory();
}

function displayHistory() {

    let history = JSON.parse(localStorage.getItem("cities")) || [];

    $("#history").html("");

    history.forEach(item => {
        $("#history").append(`<li>${item.c1} vs ${item.c2}</li>`);
    });
}

displayHistory();


// -------------------- CHART --------------------
let tempHistory = [];

let myChart = new Chart(document.getElementById("chart"), {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: "Temperature",
            data: []
        }]
    }
});

function updateChart(temp) {

    tempHistory.push(temp);

    if (tempHistory.length > 5) {
        tempHistory.shift();
    }

    myChart.data.labels = tempHistory.map((_, i) => `Search ${i + 1}`);
    myChart.data.datasets[0].data = tempHistory;

    myChart.update();
}