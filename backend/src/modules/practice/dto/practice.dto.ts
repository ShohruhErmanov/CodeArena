import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min } from "class-validator";
import { Type } from "class-transformer";

/** Maximum size of each editor's content, in characters (also a CHECK in the database). */
export const PRACTICE_SOURCE_MAX = 20_000;

/** PostgreSQL text cannot store U+0000; nothing else is restricted. */
// eslint-disable-next-line no-control-regex -- matching U+0000 is the point of this pattern.
export const NO_NUL = /^[^\u0000]*$/;

export class ChallengeCodeParam {
  @ApiProperty({ example: "html-first-document" })
  @Matches(/^[a-z0-9-]{3,80}$/, { message: "code must be a challenge code" })
  code: string;
}

/** A solution: only code. XP, results and completion are decided by the server. */
export class SubmitSolutionDto {
  @ApiProperty({ maxLength: PRACTICE_SOURCE_MAX })
  @IsString()
  @MaxLength(PRACTICE_SOURCE_MAX)
  @Matches(NO_NUL, { message: "html must not contain NUL characters" })
  html: string;

  @ApiProperty({ maxLength: PRACTICE_SOURCE_MAX })
  @IsString()
  @MaxLength(PRACTICE_SOURCE_MAX)
  @Matches(NO_NUL, { message: "css must not contain NUL characters" })
  css: string;

  /** JavaScript challenges only. For them html and css are ignored: the page is the challenge's own. */
  @ApiPropertyOptional({ maxLength: PRACTICE_SOURCE_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(PRACTICE_SOURCE_MAX)
  @Matches(NO_NUL, { message: "js must not contain NUL characters" })
  js?: string;

  /** Quiz challenges only: question id → answer (an option index for a choice, text otherwise). Checked by the service. */
  @ApiPropertyOptional({ type: "object", additionalProperties: { type: "string" }, example: { what: "1", "run-file": "node app.js" } })
  @IsOptional()
  @IsObject()
  answers?: Record<string, unknown>;
}

export class LessonNumberParam {
  @ApiProperty({ example: 62 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  number: number;
}

/** Tracks that have course-level study materials. */
export const MATERIAL_TRACKS = ["backend", "express"] as const;

export class MaterialTrackParam {
  @ApiProperty({ enum: MATERIAL_TRACKS })
  @IsIn(MATERIAL_TRACKS)
  track: (typeof MATERIAL_TRACKS)[number];
}

export class ChecklistItemParam {
  @ApiProperty({ example: "express-can-server" })
  @Matches(/^[a-z0-9-]{3,80}$/)
  item: string;
}

export class MarkChecklistItemDto {
  @ApiProperty({ description: "true ticks the item, false clears it" })
  @IsBoolean()
  done: boolean;
}
