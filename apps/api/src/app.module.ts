import { Module } from "@nestjs/common";
import { SearchModule } from "./modules/search/search.module";
import { SitesModule } from "./modules/sites/sites.module";

@Module({
  imports: [SearchModule, SitesModule],
})
export class AppModule {}

