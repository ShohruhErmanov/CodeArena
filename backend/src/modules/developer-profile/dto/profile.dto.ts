import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsIn, IsOptional, IsString, Matches, MaxLength, ValidateNested } from "class-validator";
import { DISPLAY_NAME_PATTERN } from "../../auth/dto/auth.dto.js";
import { OUTFIT_IDS, SKIN_TONE_IDS, type OutfitId, type SkinToneId } from "../domain/avatar.js";

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

export class AvatarDto {
  @ApiPropertyOptional({ enum: OUTFIT_IDS })
  @IsIn(OUTFIT_IDS)
  outfit: OutfitId;

  @ApiPropertyOptional({ enum: SKIN_TONE_IDS })
  @IsIn(SKIN_TONE_IDS)
  skinTone: SkinToneId;
}

/**
 * The only profile fields a user may change. Rank, XP, REP and every other field
 * are rejected by the global ValidationPipe (forbidNonWhitelisted), never ignored.
 */
export class UpdateProfileDto {
  @ApiPropertyOptional({ minLength: 3, maxLength: 32 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Matches(DISPLAY_NAME_PATTERN, { message: "Display name: 3–32 letters, digits, spaces, dots, dashes or underscores" })
  displayName?: string;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  headline?: string;

  @ApiPropertyOptional({ type: AvatarDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AvatarDto)
  avatar?: AvatarDto;
}
