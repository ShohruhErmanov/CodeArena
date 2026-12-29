import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { SPRINT_TICKETS } from "../../../config/employment.js";
import { WORK_LIMITS } from "../../../config/work.js";
import { NO_NUL } from "../../practice/dto/practice.dto.js";
import { cleanText } from "../../projects/domain/validation.js";
import { IsCleanText } from "../../projects/dto/projects.dto.js";

const Clean = () => Transform(({ value }) => cleanText(value));

export class PlanDto {
  @ApiProperty({ type: [String], description: "Codes of the tickets for this sprint" }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(SPRINT_TICKETS) @ArrayUnique() @IsString({ each: true }) @MaxLength(60, { each: true }) tickets: string[];
}

/** A simulated pull request. Nothing of it leaves CodeArena. */
export class PullRequestDto {
  @ApiProperty({ maxLength: WORK_LIMITS.title }) @Clean() @IsString() @MinLength(1) @MaxLength(WORK_LIMITS.title) @IsCleanText({ singleLine: true }) title: string;
  @ApiProperty({ maxLength: WORK_LIMITS.description }) @Clean() @IsString() @MaxLength(WORK_LIMITS.description) @IsCleanText() description: string;
  @ApiProperty({ type: [String], description: "The code of each file, in the order of the ticket" })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(4) @IsString({ each: true }) @MinLength(1, { each: true }) @MaxLength(WORK_LIMITS.code, { each: true }) @Matches(NO_NUL, { each: true, message: "files must not contain NUL characters" })
  files: string[];
}
