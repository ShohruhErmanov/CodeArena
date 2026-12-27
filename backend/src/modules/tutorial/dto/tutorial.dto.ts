import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ArrayMaxSize, IsArray, IsOptional, IsString, Matches, MaxLength } from "class-validator";

const CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class CompleteStepDto {
  /** The step that was done. One that was already counted changes nothing. */
  @ApiProperty({ example: "open-map" })
  @IsString()
  @MaxLength(40)
  @Matches(CODE)
  step!: string;

  /** For the step "quiz": the chosen option of every question, in their order. */
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  answers?: string[];
}
