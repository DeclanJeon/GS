import { Controller, Get, Param } from "@nestjs/common";
import { SitesService } from "./sites.service";

@Controller("sites")
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Get()
  getSites() {
    return {
      success: true,
      data: {
        sites: this.sitesService.getSites(),
      },
    };
  }

  @Get(":siteId")
  getSite(@Param("siteId") siteId: string) {
    return {
      success: true,
      data: this.sitesService.getSite(siteId),
    };
  }
}

