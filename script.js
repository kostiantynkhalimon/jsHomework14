const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const resultsGrid = document.getElementById("resultsGrid");
const statusMessage = document.getElementById("statusMessage");
const loader = document.getElementById("loader");

const API_URL = "https://api.tvmaze.com/search/shows?q=";
const FALLBACK_POSTER =
  "https://via.placeholder.com/300x450/0f172a/94a3b8?text=No+Poster";

let debounceTimer = null;
let abortController = null;

function setStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle("error", isError);
}

function toggleLoader(show) {
  loader.classList.toggle("hidden", !show);
}

function renderResults(items) {
  resultsGrid.innerHTML = "";

  if (items.length === 0) {
    setStatus("No results found for your query.");
    return;
  }

  setStatus(`Found results: ${items.length}`);

  const fragment = document.createDocumentFragment();

  items.forEach(({ show }) => {
    const title = show.name || "No Title";
    const year = show.premiered ? show.premiered.slice(0, 4) : "Year unknown";
    const type = show.type || "Show";
    const rating = show.rating?.average
      ? `★ ${show.rating.average}`
      : "No rating";
    const poster = show.image?.medium || FALLBACK_POSTER;

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <img src="${poster}" alt="${title}" class="card-poster" loading="lazy" />
      <div class="card-body">
        <h2 class="card-title">${title}</h2>
        <div class="card-meta">
          <span>${year}</span>
          <span>${rating}</span>
        </div>
        <span class="card-badge">${type}</span>
      </div>
    `;

    fragment.appendChild(card);
  });

  resultsGrid.appendChild(fragment);
}

async function fetchShows(query) {
  if (abortController) {
    abortController.abort();
  }
  abortController = new AbortController();

  toggleLoader(true);
  setStatus("Ищем...");

  try {
    const response = await fetch(`${API_URL}${encodeURIComponent(query)}`, {
      signal: abortController.signal,
    });

    if (!response.ok) {
      throw new Error(`Ошибка сервера: ${response.status}`);
    }

    const data = await response.json();
    renderResults(data);
  } catch (error) {
    if (error.name === "AbortError") return;

    resultsGrid.innerHTML = "";
    setStatus(`Failed to load data: ${error.message}`, true);
    console.error("API Error:", error);
  } finally {
    toggleLoader(false);
  }
}

searchInput.addEventListener("input", (event) => {
  const query = event.target.value.trim();
  clearBtn.classList.toggle("hidden", query.length === 0);

  clearTimeout(debounceTimer);

  if (query.length === 0) {
    if (abortController) abortController.abort();
    resultsGrid.innerHTML = "";
    toggleLoader(false);
    setStatus("");
    return;
  }

  debounceTimer = setTimeout(() => {
    fetchShows(query);
  }, 400);
});

clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  clearBtn.classList.add("hidden");
  resultsGrid.innerHTML = "";
  setStatus("");
  searchInput.focus();
});
