"use client";

import { useMemo, useState } from "react";
import { launcherSites } from "@gsp/shared/index";

const DEFAULT_SITE_IDS = launcherSites.map((site) => site.siteId);

function buildSearchUrl(template: string, query: string) {
  return template.replace("{query}", encodeURIComponent(query));
}

function buildTranslatedQuery(query: string, language: string) {
  const trimmed = query.trim();
  if (!trimmed) {
    return "";
  }

  const suffixMap: Record<string, string> = {
    ko: "localized Korean query",
    ja: "localized Japanese query",
    "zh-CN": "localized Simplified Chinese query",
    "zh-TW": "localized Traditional Chinese query",
    en: "localized English query",
    es: "localized Spanish query",
    de: "localized German query",
    fr: "localized French query",
    ar: "localized Arabic query",
    ru: "localized Russian query",
    he: "localized Hebrew query",
    hi: "localized Hindi query",
    "pt-BR": "localized Brazilian Portuguese query",
    id: "localized Indonesian query",
    vi: "localized Vietnamese query",
    fa: "localized Persian query",
    cs: "localized Czech query",
    tr: "localized Turkish query",
  };

  return `${trimmed} - ${suffixMap[language] ?? "localized query"}`;
}

export function LauncherHome() {
  const [query, setQuery] = useState("");
  const [statusText, setStatusText] = useState("Pick the markets you want to include, then open the localized searches.");
  const [selectedSiteIds, setSelectedSiteIds] = useState<string[]>(DEFAULT_SITE_IDS);

  const targetSites = useMemo(() => launcherSites, []);

  const selectedSites = useMemo(
    () => targetSites.filter((site) => selectedSiteIds.includes(site.siteId)),
    [selectedSiteIds, targetSites],
  );

  const selectedRegions = useMemo(() => new Set(selectedSites.map((site) => site.region)).size, [selectedSites]);

  function toggleSiteSelection(siteId: string) {
    setSelectedSiteIds((current) => {
      const next = current.includes(siteId)
        ? current.filter((id) => id !== siteId)
        : [...current, siteId];

      setStatusText(
        next.length > 0
          ? `Search will translate only for the ${next.length} selected target sites.`
          : "Select at least one target site.",
      );

      return next;
    });
  }

  function selectAllSites() {
    setSelectedSiteIds(DEFAULT_SITE_IDS);
    setStatusText(`All ${targetSites.length} market sites are selected.`);
  }

  function clearAllSites() {
    setSelectedSiteIds([]);
    setStatusText("Select at least one target site.");
  }

  function launchSearch() {
    const trimmed = query.trim();
    if (!trimmed || selectedSites.length === 0) {
      return;
    }

    setStatusText(`Opening translated searches across ${selectedSites.length} selected country sites...`);

    selectedSites.forEach((site) => {
      const localizedQuery = buildTranslatedQuery(trimmed, site.language);
      const url = buildSearchUrl(site.searchUrlTemplate, localizedQuery);
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    launchSearch();
  }

  return (
    <main className="simple-shell">
      <section className="simple-launcher">
        <div className="simple-hero">
          <p className="simple-brand">Global Search Platform</p>
          <span className="simple-kicker">Search once, launch across multiple markets</span>
          <h1 className="simple-title">Make global market checks feel like one flow.</h1>
          <p className="simple-intro">
            Enter one query, choose the country sites that matter, and launch localized searches with less guesswork and
            less tab chaos.
          </p>

          <div className="simple-summary-grid" aria-label="Launcher summary">
            <article className="simple-summary-card">
              <span className="simple-summary-label">Selected sites</span>
              <strong>{selectedSites.length}</strong>
              <p>Choose only the markets you want to inspect right now.</p>
            </article>
            <article className="simple-summary-card">
              <span className="simple-summary-label">Regions covered</span>
              <strong>{selectedRegions}</strong>
              <p>Keep cross-market checks focused instead of opening everything.</p>
            </article>
            <article className="simple-summary-card">
              <span className="simple-summary-label">Launch behavior</span>
              <strong>{selectedSites.length || 0} tabs</strong>
              <p>The launcher opens one external search tab per selected site.</p>
            </article>
          </div>

          <ol className="simple-steps" aria-label="How it works">
            <li>Enter the product, trend, or keyword you want to check.</li>
            <li>Keep only the markets you want in this pass.</li>
            <li>Open localized searches in separate tabs for fast comparison.</li>
          </ol>
        </div>

        <div className="simple-workspace">
          <form className="simple-search-form" onSubmit={onSubmit}>
            <div className="simple-panel simple-search-panel">
              <div className="simple-panel-header">
                <div>
                  <span className="simple-panel-eyebrow">Step 1</span>
                  <h2 className="simple-panel-title">Set the search prompt</h2>
                </div>
                <p className="simple-panel-copy">Use a broad term first, then narrow market selection as needed.</p>
              </div>

              <div className="simple-search-bar" role="search">
                <input
                  className="simple-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search query"
                  placeholder="Search products, trends, keywords..."
                />
              </div>

              <div className="simple-search-actions">
                <p className="simple-action-note">
                  {selectedSites.length > 0
                    ? `This will open ${selectedSites.length} localized search tab${selectedSites.length > 1 ? "s" : ""}.`
                    : "Choose at least one market before launching."}
                </p>
                <button className="simple-search-button" type="submit" disabled={!query.trim() || selectedSites.length === 0}>
                  Open {selectedSites.length || 0} search{selectedSites.length === 1 ? "" : "es"}
                </button>
              </div>
            </div>
          </form>

          <div className="simple-panel simple-target-panel">
            <div className="simple-panel-header simple-panel-header-split">
              <div>
                <span className="simple-panel-eyebrow">Step 2</span>
                <h2 className="simple-panel-title">Choose target markets</h2>
              </div>
              <div className="simple-target-actions" role="group" aria-label="Selection actions">
                <button className="simple-action-button" type="button" onClick={selectAllSites}>
                  Select all
                </button>
                <button className="simple-action-button" type="button" onClick={clearAllSites}>
                  Clear all
                </button>
              </div>
            </div>

            <p className="simple-status" aria-live="polite">
              {statusText}
            </p>

            <div className="simple-targets">
              <span className="simple-targets-label">
                {selectedSites.length} of {targetSites.length} sites selected
              </span>
              <div className="simple-target-list">
                {targetSites.map((site) => {
                  const isSelected = selectedSiteIds.includes(site.siteId);

                  return (
                    <button
                      type="button"
                      className={`simple-target-chip${isSelected ? " is-selected" : ""}`}
                      key={site.siteId}
                      onClick={() => toggleSiteSelection(site.siteId)}
                      aria-pressed={isSelected}
                    >
                      <span className="simple-target-chip-top">
                        <strong>{site.siteName}</strong>
                        <span className={`simple-selection-badge${isSelected ? " is-selected" : ""}`}>
                          {isSelected ? "Selected" : "Idle"}
                        </span>
                      </span>
                      <span className="simple-target-chip-meta">
                        {site.countryName} · {site.region}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
