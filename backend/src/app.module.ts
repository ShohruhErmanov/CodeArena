import { Global, Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { CsrfGuard } from "./common/auth/csrf.guard.js";
import { RolesGuard } from "./common/auth/roles.guard.js";
import { SessionGuard } from "./common/auth/session.guard.js";
import { SessionService } from "./common/auth/session.service.js";
import { ApiExceptionFilter } from "./common/http/api-exception.filter.js";
import { EnvelopeInterceptor } from "./common/http/envelope.interceptor.js";
import { APP_CONFIG, loadConfig, type AppConfig } from "./config/env.js";
import { AdminModule } from "./modules/admin/admin.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CareerModule } from "./modules/career/career.module.js";
import { CareerIdentityModule } from "./modules/career-identity/career-identity.module.js";
import { CompaniesModule } from "./modules/companies/companies.module.js";
import { SkillsModule } from "./modules/skills/skills.module.js";
import { DeveloperProfileModule } from "./modules/developer-profile/developer-profile.module.js";
import { EconomyModule } from "./modules/economy/economy.module.js";
import { HealthController } from "./modules/health/health.controller.js";
import { JobsModule } from "./modules/jobs/jobs.module.js";
import { NotificationsModule } from "./modules/notifications/notifications.module.js";
import { OnboardingModule } from "./modules/onboarding/onboarding.module.js";
import { PracticeModule } from "./modules/practice/practice.module.js";
import { ProjectsModule } from "./modules/projects/projects.module.js";
import { EmploymentModule } from "./modules/employment/employment.module.js";
import { HousingModule } from "./modules/housing/housing.module.js";
import { OwnershipModule } from "./modules/ownership/ownership.module.js";
import { PayrollModule } from "./modules/payroll/payroll.module.js";
import { WorkModule } from "./modules/work/work.module.js";
import { RecruitmentModule } from "./modules/recruitment/recruitment.module.js";
import { TutorialModule } from "./modules/tutorial/tutorial.module.js";
import { VehiclesModule } from "./modules/vehicles/vehicles.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";

const config = loadConfig();

@Global()
@Module({ providers: [{ provide: APP_CONFIG, useValue: config }, SessionService], exports: [APP_CONFIG, SessionService] })
class ConfigModule {}

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    JwtModule.register({
      global: true,
      secret: config.jwtSecret,
      signOptions: { algorithm: "HS256", expiresIn: config.sessionTtlSeconds, issuer: "codearena", audience: "codearena-web" },
      verifyOptions: { algorithms: ["HS256"], issuer: "codearena", audience: "codearena-web" },
    }),
    ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 300 }]),
    AuditModule,
    AuthModule,
    DeveloperProfileModule,
    CareerModule,
    SkillsModule,
    ProjectsModule,
    PracticeModule,
    VehiclesModule,
    EconomyModule,
    JobsModule,
    CareerIdentityModule,
    CompaniesModule,
    NotificationsModule,
    RecruitmentModule,
    EmploymentModule,
    WorkModule,
    HousingModule,
    OwnershipModule,
    PayrollModule,
    TutorialModule,
    OnboardingModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [
    // Order matters: rate limit → CSRF header → session → role.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule {}

export type { AppConfig };
