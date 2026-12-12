import { Module } from "@nestjs/common";
import { DeveloperProfileController } from "./developer-profile.controller.js";
import { DeveloperProfileService } from "./developer-profile.service.js";

@Module({ controllers: [DeveloperProfileController], providers: [DeveloperProfileService], exports: [DeveloperProfileService] })
export class DeveloperProfileModule {}
