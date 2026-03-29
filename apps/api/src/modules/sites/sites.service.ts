import { Injectable } from "@nestjs/common";
import { launcherSites } from "@gsp/shared/index";

const sites = launcherSites.map((site) => ({
  siteId: site.siteId,
  siteName: site.siteName,
  region: site.region,
  countryName: site.countryName,
  defaultLanguage: site.language,
  translationGroupKey: site.translationGroupKey,
  engine: site.engine,
  isActive: true,
  connectorType: "search_provider",
  timeoutMs: 3000,
}));

@Injectable()
export class SitesService {
  getSites() {
    return sites;
  }

  getSite(siteId: string) {
    return sites.find((site) => site.siteId === siteId) ?? null;
  }
}
