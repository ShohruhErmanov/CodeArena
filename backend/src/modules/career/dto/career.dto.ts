import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsObject, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UpsertRequirementDto {
  @ApiProperty({ description: "Parameters for the requirement kind, e.g. { value: 1000 } for MIN_XP", type: Object })
  @IsObject()
  params: Record<string, unknown>;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  description?: string;
}
