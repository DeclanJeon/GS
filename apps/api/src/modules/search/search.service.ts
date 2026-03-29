import { Injectable } from "@nestjs/common";
import { launcherSites } from "@gsp/shared/index";

@Injectable()
export class SearchService {
  createSearch(query: string, selectedSites: string[]) {
    return {
      searchId: "srch_demo_001",
      query,
      sourceLanguage: "ko",
      selectedSites,
      status: "partial",
      panelCount: selectedSites.length,
    };
  }

  getSearch(searchId: string) {
    return {
      searchId,
      query: "안녕하세요",
      sourceLanguage: "ko",
      selectedSites: launcherSites.slice(0, 4).map((site) => site.siteId),
      status: "partial",
      createdAt: "2026-03-28T07:00:00Z",
      completedAt: null,
    };
  }

  getSearchResults(searchId: string) {
    return {
      searchId,
      query: "안녕하세요",
      sourceLanguage: "ko",
      status: "partial",
      panels: [
        {
          siteId: "yahoo_jp",
          siteName: "Yahoo! JAPAN",
          targetLanguage: "ja",
          translatedQuery: "こんにちは",
          status: "success",
          responseTimeMs: 1240,
          items: [
            {
              title: "예시 결과 제목",
              snippet: "예시 스니펫",
              url: "https://example.com",
            },
          ],
          error: null,
        },
      ],
    };
  }
}
