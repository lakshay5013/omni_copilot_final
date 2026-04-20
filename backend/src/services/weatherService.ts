import axios from "axios";

export async function fetchWeather(city: string): Promise<unknown> {
  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) {
    return {
      city,
      note: "Set WEATHER_API_KEY in backend/.env to enable live weather data."
    };
  }

  try {
    const response = await axios.get("https://api.openweathermap.org/data/2.5/weather", {
      params: {
        q: city,
        appid: apiKey,
        units: "metric"
      }
    });

    const data = response.data;

    return {
      city: data.name,
      temperature: data.main.temp,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      condition: data.weather[0]?.main,
      description: data.weather[0]?.description,
      lastUpdated: new Date(data.dt * 1000).toISOString()
    };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return {
        city,
        note: "OpenWeather API key is invalid or expired. Update WEATHER_API_KEY in backend/.env."
      };
    }

    throw error;
  }
}
