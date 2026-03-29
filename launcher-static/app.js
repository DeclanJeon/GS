let launcherSites = [];
let selectedSiteIds = new Set();
let isSitePickerOpen = false;

const DEFAULT_SITE_IDS = ["naver_kr", "yahoo_jp", "baidu_cn", "yandex_ru", "google_us"];

const queryInput = document.getElementById("queryInput");
const launchButton = document.getElementById("launchButton");
const statusText = document.getElementById("statusText");
const targetSiteLabel = document.getElementById("targetSiteLabel");
const targetSiteList = document.getElementById("targetSiteList");
const selectedSiteLabel = document.getElementById("selectedSiteLabel");
const selectedSiteList = document.getElementById("selectedSiteList");
const sitePickerToggle = document.getElementById("sitePickerToggle");
const sitePickerToggleText = document.getElementById("sitePickerToggleText");
const sitePickerPanel = document.getElementById("sitePickerPanel");
const searchForm = document.getElementById("searchForm");

function getSelectedSites() {
  return launcherSites.filter((site) => selectedSiteIds.has(site.siteId));
}

function updateLaunchButtonState() {
  launchButton.disabled = !queryInput.value.trim() || selectedSiteIds.size === 0;
}

function getSiteDisplayName(site) {
  return `${site.siteName} - ${site.countryName} (${site.region})`;
}

function toggleSiteSelection(siteId) {
  if (selectedSiteIds.has(siteId)) {
    selectedSiteIds.delete(siteId);
  } else {
    selectedSiteIds.add(siteId);
  }
  renderSelectedSites();
  renderSitePicker();
  updateLaunchButtonState();
}

function renderSelectedSites() {
  const selectedCount = selectedSiteIds.size;
  selectedSiteLabel.textContent = `Selected sites (${selectedCount})`;
  selectedSiteList.innerHTML = "";

  if (selectedCount === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "simple-selected-empty";
    emptyState.textContent = "No sites selected. Open the picker below and add at least one site.";
    selectedSiteList.appendChild(emptyState);
    return;
  }

  getSelectedSites().forEach((site) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "simple-target-chip is-selected";
    chip.textContent = getSiteDisplayName(site);
    chip.setAttribute("aria-pressed", "true");
    chip.addEventListener("click", () => toggleSiteSelection(site.siteId));
    selectedSiteList.appendChild(chip);
  });
}

function renderSitePicker() {
  targetSiteList.innerHTML = "";

  const selectedCount = selectedSiteIds.size;
  targetSiteLabel.textContent = `More sites (${selectedCount}/${launcherSites.length} selected)`;
  sitePickerToggle.setAttribute("aria-expanded", isSitePickerOpen ? "true" : "false");
  sitePickerToggleText.textContent = isSitePickerOpen ? "Hide" : "Show";
  sitePickerPanel.hidden = !isSitePickerOpen;

  launcherSites.forEach((site) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `simple-target-chip${selectedSiteIds.has(site.siteId) ? " is-selected" : ""}`;
    chip.textContent = getSiteDisplayName(site);
    chip.setAttribute("aria-pressed", selectedSiteIds.has(site.siteId) ? "true" : "false");
    chip.addEventListener("click", () => toggleSiteSelection(site.siteId));
    targetSiteList.appendChild(chip);
  });
}

async function fetchSites() {
  const response = await fetch("/api/v1/sites");
  const payload = await response.json();
  if (!payload.success) {
    throw new Error(payload.error?.message || "Failed to load sites.");
  }
  launcherSites = payload.data.sites;
  selectedSiteIds = new Set(
    launcherSites
      .filter((site) => DEFAULT_SITE_IDS.includes(site.siteId))
      .map((site) => site.siteId),
  );
  renderSelectedSites();
  renderSitePicker();
  updateLaunchButtonState();
}

async function translateQuery(query) {
  const response = await fetch("/api/v1/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      selectedSites: getSelectedSites().map((site) => site.siteId),
    }),
  });

  return response.json();
}

async function launchSearch() {
  const query = queryInput.value.trim();
  const selectedSites = getSelectedSites();
  if (!query || selectedSites.length === 0) {
    return;
  }

  launchButton.disabled = true;
  statusText.textContent = `Translating and opening ${selectedSites.length} selected local sites...`;

  try {
    const payload = await translateQuery(query);
    if (!payload.success) {
      statusText.textContent = payload.error?.message || "Translation failed.";
      updateLaunchButtonState();
      return;
    }

    const translationsBySite = Object.fromEntries(
      payload.data.translations.map((item) => [item.siteId, item.translatedQuery]),
    );

    selectedSites.forEach((site) => {
      const translatedQuery = translationsBySite[site.siteId] || query;
      const url = site.searchUrlTemplate.replace("{query}", encodeURIComponent(translatedQuery));
      window.open(url, "_blank", "noopener,noreferrer");
    });

    const cacheText = payload.data.translationCacheHit ? " (cache hit)" : "";
    statusText.textContent = `Opened ${selectedSites.length} selected local search sites${cacheText}.`;
  } catch (error) {
    statusText.textContent = String(error);
  } finally {
    updateLaunchButtonState();
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  launchSearch();
});

queryInput.addEventListener("input", () => {
  const selectedCount = selectedSiteIds.size;
  statusText.textContent = selectedCount > 0
    ? `Search will translate only for the ${selectedCount} selected target sites.`
    : "Select at least one target site.";
  updateLaunchButtonState();
});

sitePickerToggle.addEventListener("click", () => {
  isSitePickerOpen = !isSitePickerOpen;
  renderSitePicker();
});

fetchSites().catch((error) => {
  statusText.textContent = String(error);
});
