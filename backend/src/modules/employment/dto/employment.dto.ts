import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, Max, Min, ValidateNested } from "class-validator";
import { ONBOARDING_STEPS, type OnboardingStepCode } from "../../../config/employment.js";
import { AnswerDto } from "../../recruitment/dto/recruitment.dto.js";

export class AskDto {
  @ApiProperty({ description: "CA Coins for a sprint" }) @IsInt() @Min(1) @Max(1_000_000) pay: number;
}

export class OnboardingStepDto {
  @ApiProperty({ enum: ONBOARDING_STEPS }) @IsIn(ONBOARDING_STEPS) step: OnboardingStepCode;
  @ApiPropertyOptional({ type: [AnswerDto], description: "For the steps that ask something" })
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => AnswerDto)
  answers?: AnswerDto[];
}
