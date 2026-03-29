import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { SearchService } from "./search.service";

@Controller("searches")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post()
  createSearch(
    @Body()
    body: {
      query: string;
      selectedSites: string[];
    },
  ) {
    return {
      success: true,
      data: this.searchService.createSearch(body.query, body.selectedSites),
    };
  }

  @Get(":searchId")
  getSearch(@Param("searchId") searchId: string) {
    return {
      success: true,
      data: this.searchService.getSearch(searchId),
    };
  }

  @Get(":searchId/results")
  getSearchResults(@Param("searchId") searchId: string) {
    return {
      success: true,
      data: this.searchService.getSearchResults(searchId),
    };
  }
}

