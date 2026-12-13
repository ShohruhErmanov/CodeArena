import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUrl, IsUUID, Max, MaxLength, Min, MinLength } from "class-validator";
import { ReviewDecision, VerificationStatus } from "../../../generated/prisma/enums.js";

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

/**
 * A request is based on one of your passed attempts; the skill and level come
 * from that attempt on the server, never from this body.
 */
export class CreateVerificationDto {
  @ApiProperty() @IsUUID() attemptId: string;

  @ApiPropertyOptional({ description: "https link to project evidence (repository, live demo). Stored, never fetched by the server." })
  @IsOptional()
  @Transform(trim)
  @IsUrl({ protocols: ["https"], require_protocol: true, require_tld: true }, { message: "Evidence must be an https:// link" })
  @MaxLength(500)
  evidenceUrl?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  evidenceNotes?: string;
}

export class ReviewDecisionDto {
  @ApiProperty({ enum: ReviewDecision }) @IsEnum(ReviewDecision) decision: ReviewDecision;
  @ApiProperty({ minLength: 10, maxLength: 2000 }) @Transform(trim) @IsString() @MinLength(10, { message: "Give the developer at least a sentence of feedback" }) @MaxLength(2000) feedback: string;
}

export class ReviewQueueQuery {
  @IsOptional() @IsIn(Object.values(VerificationStatus)) status?: VerificationStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 25;
}
