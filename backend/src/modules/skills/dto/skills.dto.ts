import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from "class-validator";
import { SkillLevel } from "../../../generated/prisma/enums.js";

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);
export const CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class CreateCategoryDto {
  @ApiProperty({ example: "mobile" }) @IsString() @Matches(CODE_PATTERN) @MaxLength(48) code: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(3) @MaxLength(80) name: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(10) @MaxLength(500) description: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000) sortOrder?: number;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @MinLength(3) @MaxLength(80) name?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @MinLength(10) @MaxLength(500) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000) sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

export class PrerequisiteDto {
  @ApiProperty() @IsString() @Matches(CODE_PATTERN) skillCode: string;
  @ApiProperty({ enum: SkillLevel }) @IsEnum(SkillLevel) level: SkillLevel;
}

export class CreateSkillDto {
  @ApiProperty({ example: "react" }) @IsString() @Matches(CODE_PATTERN) @MaxLength(64) code: string;
  @ApiProperty() @IsString() @Matches(CODE_PATTERN) categoryCode: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(2) @MaxLength(80) name: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(10) @MaxLength(1000) description: string;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(200, { each: true }) learningObjectives: string[];
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000) sortOrder?: number;
  @ApiPropertyOptional({ type: [PrerequisiteDto] }) @IsOptional() @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => PrerequisiteDto) prerequisites?: PrerequisiteDto[];
}

export class UpdateSkillDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(CODE_PATTERN) categoryCode?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @MinLength(10) @MaxLength(1000) description?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(200, { each: true }) learningObjectives?: string[];
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000) sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

export class UpdateLevelRequirementDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @MinLength(5) @MaxLength(500) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requiresEvidence?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requiresMentorReview?: boolean;
}

export class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 25;
}
