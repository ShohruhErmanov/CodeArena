import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, Matches, MaxLength, Min, ValidateNested } from "class-validator";

export class AnswerDto {
  @ApiProperty() @IsInt() @Min(1) questionId: number;
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @Matches(/^[a-z]$/, { each: true })
  optionIds: string[];
}

/**
 * What a candidate may send: selected options (multiple choice) or source code
 * (practical). Scores, correctness and status are never accepted from clients;
 * the global ValidationPipe rejects any other field.
 */
export class SubmitAttemptDto {
  @ApiPropertyOptional({ type: [AnswerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers?: AnswerDto[];

  @ApiPropertyOptional({ maxLength: 20000 })
  @IsOptional()
  @IsString()
  @MaxLength(20000)
  code?: string;
}
