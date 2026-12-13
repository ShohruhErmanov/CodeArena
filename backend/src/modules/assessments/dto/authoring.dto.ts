import { Type } from "class-transformer";
import {
  Allow, ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsInt, IsObject, IsString,
  Matches, Max, MaxLength, Min, ValidateIf, ValidateNested,
} from "class-validator";
import { AssessmentKind, AssessmentStatus, RankCode, SkillLevel } from "../../../generated/prisma/client.js";
import { PageQuery } from "../../skills/dto/skills.dto.js";

const Optional = () => ValidateIf((_object, value) => value !== undefined);

export class AuthoringQuery extends PageQuery {
  @Optional() @IsString() @MaxLength(120) search?: string;
  @Optional() @IsEnum(AssessmentStatus) status?: AssessmentStatus;
  @Optional() @IsEnum(AssessmentKind) kind?: AssessmentKind;
  @Optional() @IsEnum(SkillLevel) level?: SkillLevel;
  @Optional() @IsString() @MaxLength(80) skillCode?: string;
}

class OptionDto {
  @Matches(/^[a-z]$/) id: string;
  @IsString() @MaxLength(1000) text: string;
}

class QuestionDto {
  @IsString() @MaxLength(1000) prompt: string;
  @IsBoolean() multiple: boolean;
  @IsInt() @Min(1) @Max(1000) points: number;
  @Optional() @IsString() @MaxLength(2000) explanation?: string;
  @Optional() @IsEnum(SkillLevel) difficulty?: SkillLevel;
  @IsArray() @ArrayMaxSize(6) @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => OptionDto)
  options: OptionDto[];
  @IsArray() @ArrayMaxSize(6) @Matches(/^[a-z]$/, { each: true }) correctOptionIds: string[];
}

class TestCaseDto {
  @IsArray() @ArrayMaxSize(32) input: unknown[];
  @Allow() expected: unknown;
  @IsBoolean() hidden: boolean;
  @IsInt() @Min(1) @Max(1000) points: number;
}

class PracticalDto {
  @Matches(/^javascript$/) language: "javascript";
  @IsString() @MaxLength(2000) description: string;
  @IsString() @MaxLength(80) functionName: string;
  @IsString() @MaxLength(250) signature: string;
  @IsString() @MaxLength(20000) starterCode: string;
  @IsInt() @Min(1) @Max(20000) maxSourceLength: number;
  @IsArray() @ArrayMaxSize(30) @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => TestCaseDto)
  tests: TestCaseDto[];
}

// The complete ordered document is replaced atomically on each draft save.
export class DraftDto {
  @IsString() @MaxLength(120) title: string;
  @IsString() @MaxLength(4000) instructions: string;
  @Optional() @IsString() @MaxLength(80) skillCode?: string;
  @Optional() @IsEnum(SkillLevel) level?: SkillLevel;
  @Optional() @IsEnum(RankCode) rankCode?: RankCode;
  @IsEnum(AssessmentKind) kind: AssessmentKind;
  @ValidateIf((_o, value) => value !== null) @IsInt() @Min(1) @Max(86400) timeLimitSeconds: number | null;
  @IsInt() @Min(1) @Max(100) passingScore: number;
  @IsInt() @Min(1) @Max(100) maxAttemptsPerDay: number;
  @IsArray() @ArrayMaxSize(50) @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => QuestionDto)
  questions: QuestionDto[];
  @Optional() @IsObject() @ValidateNested() @Type(() => PracticalDto) practical?: PracticalDto;
}

export class RevisionDto {
  @IsInt() @Min(1) revision: number;
}

export class SaveDraftDto extends DraftDto {
  @IsInt() @Min(1) revision: number;
}
