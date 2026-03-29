import launcherSitesData from "./launcher-sites.json";

export type SearchPanelStatus =
  | "pending"
  | "translating"
  | "searching"
  | "success"
  | "failed"
  | "skipped";

export interface SearchPanelItem {
  title: string;
  snippet: string;
  url: string;
}

export interface SearchPanel {
  siteId: string;
  siteName: string;
  targetLanguage: string;
  translatedQuery: string;
  status: SearchPanelStatus;
  responseTimeMs: number;
  items: SearchPanelItem[];
  error: {
    code: string;
    message: string;
  } | null;
}

export interface LauncherSite {
  siteId: string;
  siteName: string;
  region: string;
  countryName: string;
  language: string;
  engine: string;
  translationGroupKey: string;
  searchUrlTemplate: string;
}

export const launcherSites: LauncherSite[] = launcherSitesData as LauncherSite[];
