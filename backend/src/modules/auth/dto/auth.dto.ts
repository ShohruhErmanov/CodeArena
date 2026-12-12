import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail, IsString, Matches, MaxLength, MinLength } from "class-validator";

const trimLower = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toLowerCase() : value);
const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

export const DISPLAY_NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,30}[\p{L}\p{N}]$/u;

export class RegisterDto {
  @ApiProperty({ example: "ada@example.com" })
  @Transform(trimLower)
  @IsEmail({}, { message: "Enter a valid email address" })
  @MaxLength(254)
  email: string;

  @ApiProperty({ minLength: 10, maxLength: 128 })
  @IsString()
  @MinLength(10, { message: "Use at least 10 characters for the password" })
  @MaxLength(128)
  password: string;

  @ApiProperty({ example: "Ada Lovelace", minLength: 3, maxLength: 32 })
  @Transform(trim)
  @IsString()
  @Matches(DISPLAY_NAME_PATTERN, { message: "Display name: 3–32 letters, digits, spaces, dots, dashes or underscores" })
  displayName: string;
}

export class LoginDto {
  @ApiProperty()
  @Transform(trimLower)
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password: string;
}
