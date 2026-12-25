import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsNumber, IsString, Matches, Max, MaxLength, Min } from "class-validator";

const WORLD = 600;
const FINITE = { allowNaN: false, allowInfinity: false } as const;

export class StartShiftDto {
  @ApiProperty({ example: "courier" })
  @IsString()
  @MaxLength(40)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  jobCode!: string;
}

class StepDto {
  /** Which step this is about: one that is already done changes nothing. */
  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(100)
  step!: number;
}

export class ReachStopDto extends StepDto {
  @ApiProperty()
  @IsNumber(FINITE)
  @Min(-WORLD)
  @Max(WORLD)
  x!: number;

  @ApiProperty()
  @IsNumber(FINITE)
  @Min(-WORLD)
  @Max(WORLD)
  z!: number;
}

export class AnswerTaskDto extends StepDto {
  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  answer!: number;
}
