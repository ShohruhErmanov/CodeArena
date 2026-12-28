import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsDefined, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateBy, ValidateNested } from "class-validator";
import { NO_NUL, PRACTICE_SOURCE_MAX } from "../../practice/dto/practice.dto.js";
import { cleanText } from "../../projects/domain/validation.js";
import { IsCleanText, IsSafeExternalUrl, optionalUrl } from "../../projects/dto/projects.dto.js";
import { LANGUAGE_LEVELS } from "../domain/evidence.js";
import type { Answer } from "../domain/scoring.js";

const Clean = () => Transform(({ value }) => cleanText(value));
const thisYear = new Date().getFullYear();

class PeriodDto {
  @ApiProperty() @IsInt() @Min(1950) @Max(thisYear + 1) from: number;
  @ApiPropertyOptional({ nullable: true, type: Number, description: "Null: still there" }) @IsOptional() @IsInt() @Min(1950) @Max(thisYear + 10) to: number | null = null;
}

export class EducationDto extends PeriodDto {
  @ApiProperty() @Clean() @IsString() @MinLength(2) @MaxLength(100) @IsCleanText({ singleLine: true }) place: string;
  @ApiProperty() @Clean() @IsString() @MaxLength(100) @IsCleanText({ singleLine: true }) subject: string;
}

export class ExperienceDto extends PeriodDto {
  @ApiProperty() @Clean() @IsString() @MinLength(2) @MaxLength(100) @IsCleanText({ singleLine: true }) place: string;
  @ApiProperty() @Clean() @IsString() @MinLength(2) @MaxLength(100) @IsCleanText({ singleLine: true }) role: string;
  @ApiProperty() @Clean() @IsString() @MaxLength(400) @IsCleanText() about: string;
}

export class LanguageDto {
  @ApiProperty() @Clean() @IsString() @MinLength(2) @MaxLength(40) @IsCleanText({ singleLine: true }) name: string;
  @ApiProperty({ enum: LANGUAGE_LEVELS }) @IsIn(LANGUAGE_LEVELS) level: (typeof LANGUAGE_LEVELS)[number];
}

/** What the player writes. Verified skills, certificates and projects are read from the records and refused here. */
export class ResumeDto {
  @ApiProperty() @Clean() @IsString() @MaxLength(600) @IsCleanText() objective: string;
  @ApiProperty({ type: [String], description: "Codes of the skill catalogue" }) @IsArray() @ArrayMaxSize(12) @ArrayUnique() @IsString({ each: true }) @MaxLength(64, { each: true }) skills: string[];
  @ApiProperty({ type: [EducationDto] }) @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => EducationDto) education: EducationDto[];
  @ApiProperty({ type: [ExperienceDto] }) @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => ExperienceDto) experience: ExperienceDto[];
  @ApiProperty({ type: [LanguageDto] }) @IsArray() @ArrayMaxSize(6) @ValidateNested({ each: true }) @Type(() => LanguageDto) languages: LanguageDto[];
  @ApiPropertyOptional({ nullable: true, type: String })
  @Transform(optionalUrl) @IsOptional() @IsSafeExternalUrl() @Matches(/^https:\/\/(www\.)?github\.com\//i, { message: "githubUrl must be a link to github.com" })
  githubUrl: string | null = null;
  @ApiPropertyOptional({ nullable: true, type: String }) @Transform(optionalUrl) @IsOptional() @IsSafeExternalUrl() portfolioUrl: string | null = null;
}

export class NewApplicationDto {
  @ApiProperty() @IsString() @MaxLength(60) vacancyCode: string;
}

export class LetterDto {
  @ApiProperty({ maxLength: 1500 }) @Clean() @IsString() @MaxLength(1500) @IsCleanText() letter: string;
}

const isAnswer = (v: unknown) => Number.isInteger(v) || (Array.isArray(v) && v.length <= 10 && v.every((i) => Number.isInteger(i)));

export class AnswerDto {
  @ApiProperty() @IsString() @MaxLength(60) code: string;
  @ApiProperty({ description: "Index of the option or line, or the order of the items", oneOf: [{ type: "integer" }, { type: "array", items: { type: "integer" } }] })
  @IsDefined()
  @ValidateBy({ name: "isAnswer", validator: { validate: isAnswer, defaultMessage: () => "value must be an index or a list of indexes" } })
  value: Answer;
}

export class AnswersDto {
  @ApiProperty({ type: [AnswerDto] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => AnswerDto) answers: AnswerDto[];
}

/** Part of the task the client is looking at, so that a second tab cannot act on the wrong one. */
export class TaskPartDto {
  @ApiProperty() @IsInt() @Min(0) @Max(9) part: number;
}

export class SubmissionDto extends TaskPartDto {
  @ApiProperty({ maxLength: PRACTICE_SOURCE_MAX }) @IsString() @MinLength(1) @MaxLength(PRACTICE_SOURCE_MAX) @Matches(NO_NUL, { message: "code must not contain NUL characters" }) code: string;
}
