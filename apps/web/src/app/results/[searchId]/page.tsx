type ResultPageProps = {
  params: Promise<{
    searchId: string;
  }>;
};

const samplePanels = [
  {
    site: "Yahoo! JAPAN",
    language: "ja",
    region: "JP",
    query: "wireless earbuds · 現地の検索表現",
    status: "success",
    items: [
      "Japan ranking pages and retail roundups",
      "Localized shopping intent keywords",
      "Launch timing and review summaries",
      "Price-sensitive buyer language patterns",
    ],
  },
  {
    site: "Baidu",
    language: "zh",
    region: "CN",
    query: "wireless earbuds · 本地化搜索表达",
    status: "empty",
    items: [],
  },
  {
    site: "Google US",
    language: "en",
    region: "US",
    query: "wireless earbuds · localized search phrase",
    status: "success",
    items: [
      "Editorial comparison articles",
      "Retail landing pages and pricing snapshots",
      "Accessory bundle positioning",
      "Review and creator SEO coverage",
    ],
  },
  {
    site: "Google Spain",
    language: "es",
    region: "ES",
    query: "wireless earbuds · busqueda localizada",
    status: "failed",
    items: [],
  },
];

export default async function ResultPage({ params }: ResultPageProps) {
  const { searchId } = await params;

  return (
    <main className="page-shell">
      <section className="section-block">
        <div className="results-header">
          <div>
            <p className="eyebrow">Search result session</p>
            <h1 className="section-title">Session {searchId}</h1>
          </div>
          <div className="summary-chip">
            <span className="summary-label">Preview mode</span>
            <strong>Signal Blue comparison</strong>
          </div>
        </div>

        <p className="section-copy">
          This route demonstrates the approved comparison layout: balanced result cards, independent state handling,
          and a side-by-side market scan optimized for quick decisions.
        </p>

        <div className="results-grid">
          {samplePanels.map((panel) => (
            <article className="result-card" key={panel.site}>
              <div className="result-card-header">
                <div>
                  <div className="result-card-title-row">
                    <h3>{panel.site}</h3>
                    <span className={`status-pill status-${panel.status}`}>{panel.status}</span>
                  </div>
                  <p className="panel-meta">
                    {panel.region} · {panel.language}
                  </p>
                </div>
              </div>

              <div className="query-ribbon">
                <span className="summary-label">Translated query</span>
                <strong>{panel.query}</strong>
              </div>

              {panel.status === "success" ? (
                <ol className="result-list">
                  {panel.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              ) : null}

              {panel.status === "empty" ? (
                <div className="state-box">
                  <strong>No clear results</strong>
                  <p>This market completed the request but returned no confident matches for the sample query.</p>
                </div>
              ) : null}

              {panel.status === "failed" ? (
                <div className="state-box state-box-error">
                  <strong>Source unavailable</strong>
                  <p>This card failed independently and does not block the rest of the comparison grid.</p>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
