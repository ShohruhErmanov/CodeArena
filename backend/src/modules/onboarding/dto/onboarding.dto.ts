import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, ValidateIf } from "class-validator";
import { DIRECTED_EVENTS, DIRECTIONS, ONBOARDING_EVENTS, type OnboardingEvent } from "../domain/progress.js";

export class OnboardingEventDto {
  @ApiProperty({ enum: ONBOARDING_EVENTS })
  @IsIn(ONBOARDING_EVENTS)
  event!: OnboardingEvent;

  /** Required with DESTINATION_ACCEPTED and ARRIVED. */
  @ApiPropertyOptional({ enum: DIRECTIONS })
  @ValidateIf((dto: OnboardingEventDto) => DIRECTED_EVENTS.has(dto.event) || dto.direction !== undefined)
  @IsIn(DIRECTIONS)
  direction?: (typeof DIRECTIONS)[number];
}
