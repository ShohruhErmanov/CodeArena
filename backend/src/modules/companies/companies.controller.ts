import { Controller, Get, Param } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/auth/decorators.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { CompaniesService } from "./companies.service.js";

/** Public like the city itself: visitors may look around before they sign in. Nothing here can be changed. */
@ApiTags("companies")
@Public()
@Controller()
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get("companies")
  @ApiOperation({ summary: "The fictional companies of the city (public)" })
  list(@RequestLocale() locale: Locale) {
    return this.companies.list(locale);
  }

  @Get("companies/:code")
  @ApiOperation({ summary: "One company: departments, people, selection steps and vacancies (public)" })
  one(@Param("code") code: string, @RequestLocale() locale: Locale) {
    return this.companies.one(code, locale);
  }

  @Get("vacancies")
  @ApiOperation({ summary: "All vacancies, open ones first (public)" })
  vacancies(@RequestLocale() locale: Locale) {
    return this.companies.vacancies(locale);
  }

  @Get("vacancies/:code")
  @ApiOperation({ summary: "One vacancy with duties, expected skills and pay (public)" })
  vacancy(@Param("code") code: string, @RequestLocale() locale: Locale) {
    return this.companies.vacancy(code, locale);
  }
}
