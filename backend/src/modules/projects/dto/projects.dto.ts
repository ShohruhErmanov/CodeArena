import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateBy,
  ValidateNested,
  type ValidationOptions,
} from "class-validator";
import { ProjectCategory, ProjectReviewDecision, ProjectStatus, ProjectSubmissionStatus, ProjectVisibility } from "../../../generated/prisma/enums.js";
import { CRITERION_CODES, CRITERION_NOTE_MAX, CRITERION_RATINGS, FEEDBACK_MAX, type CriterionCode, type CriterionRating } from "../domain/review.js";
import { checkExternalUrl, cleanText, hasControlCharacters, normalizeTechnologyCode, PROJECT_LIMITS, URL_PROBLEM_MESSAGES } from "../domain/validation.js";

const L = PROJECT_LIMITS;

/** Plain text without control characters (tab and newline allowed unless singleLine). */
export function IsCleanText(options: { singleLine?: boolean } = {}, validationOptions?: ValidationOptions) {
  return ValidateBy(
    {
      name: "isCleanText",
      validator: {
        validate: (value: unknown) => typeof value === "string" && !hasControlCharacters(value) && !(options.singleLine && /[\n\t]/.test(value)),
        defaultMessage: (args) => `${args?.property} must be plain text${options.singleLine ? " on one line" : ""}`,
      },
    },
    validationOptions,
  );
}

/** An https link to a public host. Stored as text; the server never fetches it. */
export function IsSafeExternalUrl(validationOptions?: ValidationOptions) {
  return ValidateBy(
    {
      name: "isSafeExternalUrl",
      validator: {
        validate: (value: unknown) => typeof value === "string" && checkExternalUrl(value) === null,
        defaultMessage: (args) => {
          const problem = typeof args?.value === "string" ? checkExternalUrl(args.value) : "format";
          return `${args?.property} ${URL_PROBLEM_MESSAGES[problem ?? "format"]}`;
        },
      },
    },
    validationOptions,
  );
}

/** Empty strings clear an optional link. */
export const optionalUrl = ({ value }: { value: unknown }) => {
  const cleaned = cleanText(value);
  return cleaned === "" ? null : cleaned;
};
const technologyCodes = ({ value }: { value: unknown }) =>
  Array.isArray(value) ? value.map((v) => (typeof v === "string" ? normalizeTechnologyCode(v) : v)) : value;
const skillCodes = ({ value }: { value: unknown }) => (Array.isArray(value) ? value.map((v) => (typeof v === "string" ? v.trim().toLowerCase() : v)) : value);

/**
 * Fields a developer may set on create. The owner comes from the session; status,
 * revision, verification and timestamps are server-controlled and rejected here
 * (the global ValidationPipe forbids unknown fields).
 */
export class CreateProjectDto {
  @ApiProperty({ minLength: L.titleMin, maxLength: L.titleMax })
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MinLength(L.titleMin)
  @MaxLength(L.titleMax)
  @IsCleanText({ singleLine: true })
  title: string;

  @ApiProperty({ minLength: L.shortDescriptionMin, maxLength: L.shortDescriptionMax })
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MinLength(L.shortDescriptionMin)
  @MaxLength(L.shortDescriptionMax)
  @IsCleanText({ singleLine: true })
  shortDescription: string;

  @ApiProperty({ minLength: L.descriptionMin, maxLength: L.descriptionMax, description: "Plain text; line breaks are kept, HTML and Markdown are shown as typed." })
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MinLength(L.descriptionMin)
  @MaxLength(L.descriptionMax)
  @IsCleanText()
  description: string;

  @ApiPropertyOptional({ enum: ProjectCategory, nullable: true })
  @IsOptional()
  @IsEnum(ProjectCategory)
  category?: ProjectCategory | null;

  @ApiProperty({ type: [String], minItems: L.technologiesMin, maxItems: L.technologiesMax, description: "Technology codes or names from GET /projects/technologies, e.g. typescript, Node.js" })
  @Transform(technologyCodes)
  @IsArray()
  @ArrayMinSize(L.technologiesMin, { message: "Choose at least one technology" })
  @ArrayMaxSize(L.technologiesMax)
  @ArrayUnique({ message: "Each technology can be chosen once" })
  @IsString({ each: true })
  @MaxLength(48, { each: true })
  technologies: string[];

  @ApiProperty({ type: [String], minItems: L.skillsMin, maxItems: L.skillsMax, description: "Codes of existing, active CodeArena skills. Linking a skill never verifies it." })
  @Transform(skillCodes)
  @IsArray()
  @ArrayMinSize(L.skillsMin, { message: "Link at least one skill" })
  @ArrayMaxSize(L.skillsMax)
  @ArrayUnique({ message: "Each skill can be linked once" })
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  skills: string[];

  @ApiPropertyOptional({ maxLength: L.urlMax, nullable: true, description: "https link to the source repository. Never fetched by the server." })
  @IsOptional()
  @Transform(optionalUrl)
  @IsSafeExternalUrl()
  repositoryUrl?: string | null;

  @ApiPropertyOptional({ maxLength: L.urlMax, nullable: true, description: "https link to a live demo. Never fetched by the server." })
  @IsOptional()
  @Transform(optionalUrl)
  @IsSafeExternalUrl()
  demoUrl?: string | null;

  @ApiPropertyOptional({ enum: ProjectVisibility, default: "PRIVATE", description: "PUBLIC published projects appear on your portfolio." })
  @IsOptional()
  @IsEnum(ProjectVisibility)
  visibility?: ProjectVisibility;
}

/** Every create field is optional; send null to clear category or a link. */
export class UpdateProjectDto {
  @ApiPropertyOptional({ description: "The revision you edited. A mismatch answers 409 CONCURRENT_UPDATE instead of overwriting newer changes." })
  @IsOptional()
  @IsInt()
  @Min(1)
  revision?: number;

  @ApiPropertyOptional() @IsOptional() @Transform(({ value }) => cleanText(value)) @IsString() @MinLength(L.titleMin) @MaxLength(L.titleMax) @IsCleanText({ singleLine: true }) title?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(({ value }) => cleanText(value)) @IsString() @MinLength(L.shortDescriptionMin) @MaxLength(L.shortDescriptionMax) @IsCleanText({ singleLine: true }) shortDescription?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(({ value }) => cleanText(value)) @IsString() @MinLength(L.descriptionMin) @MaxLength(L.descriptionMax) @IsCleanText() description?: string;
  @ApiPropertyOptional({ enum: ProjectCategory, nullable: true }) @IsOptional() @IsEnum(ProjectCategory) category?: ProjectCategory | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(technologyCodes)
  @IsArray()
  @ArrayMinSize(L.technologiesMin, { message: "Choose at least one technology" })
  @ArrayMaxSize(L.technologiesMax)
  @ArrayUnique({ message: "Each technology can be chosen once" })
  @IsString({ each: true })
  @MaxLength(48, { each: true })
  technologies?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(skillCodes)
  @IsArray()
  @ArrayMinSize(L.skillsMin, { message: "Link at least one skill" })
  @ArrayMaxSize(L.skillsMax)
  @ArrayUnique({ message: "Each skill can be linked once" })
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  skills?: string[];

  @ApiPropertyOptional({ nullable: true }) @IsOptional() @Transform(optionalUrl) @IsSafeExternalUrl() repositoryUrl?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @Transform(optionalUrl) @IsSafeExternalUrl() demoUrl?: string | null;
  @ApiPropertyOptional({ enum: ProjectVisibility }) @IsOptional() @IsEnum(ProjectVisibility) visibility?: ProjectVisibility;
}

export class ProjectListQuery {
  @ApiPropertyOptional({ enum: ProjectStatus }) @IsOptional() @IsIn(Object.values(ProjectStatus)) status?: ProjectStatus;
  @ApiPropertyOptional({ maxLength: L.searchMax }) @IsOptional() @Transform(({ value }) => cleanText(value)) @IsString() @MaxLength(L.searchMax) search?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @ApiPropertyOptional({ default: 12, maximum: 50 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 12;
}

export class CriterionResultDto {
  @ApiProperty({ enum: CRITERION_CODES }) @IsIn(CRITERION_CODES) criterion: CriterionCode;
  @ApiProperty({ enum: CRITERION_RATINGS }) @IsIn(CRITERION_RATINGS) rating: CriterionRating;
  @ApiPropertyOptional({ maxLength: CRITERION_NOTE_MAX })
  @IsOptional()
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MaxLength(CRITERION_NOTE_MAX)
  @IsCleanText()
  note?: string;
}

export class ProjectReviewDto {
  @ApiProperty({ enum: ProjectReviewDecision }) @IsEnum(ProjectReviewDecision) decision: ProjectReviewDecision;

  @ApiProperty({ maxLength: FEEDBACK_MAX, description: "Shown to the developer. At least 10 characters unless approving." })
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MaxLength(FEEDBACK_MAX)
  @IsCleanText()
  feedback: string;

  @ApiProperty({ type: [CriterionResultDto], description: "Each of the six criteria exactly once: observations on the submitted evidence." })
  @IsArray()
  @ArrayMinSize(CRITERION_CODES.length)
  @ArrayMaxSize(CRITERION_CODES.length)
  @ValidateNested({ each: true })
  @Type(() => CriterionResultDto)
  criteria: CriterionResultDto[];
}

export class SubmissionQueueQuery {
  @ApiPropertyOptional({ enum: ProjectSubmissionStatus, default: "PENDING_REVIEW" }) @IsOptional() @IsIn(Object.values(ProjectSubmissionStatus)) status?: ProjectSubmissionStatus;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @ApiPropertyOptional({ default: 20, maximum: 50 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 20;
}

export class PortfolioQuery {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @ApiPropertyOptional({ default: 12, maximum: 24 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(24) pageSize = 12;
}


export class PageQuery {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @ApiPropertyOptional({ default: 20, maximum: 50 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 20;
}
