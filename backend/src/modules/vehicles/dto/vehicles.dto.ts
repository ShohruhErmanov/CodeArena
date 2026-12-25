import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from "class-validator";

/** Nothing stands further out than this (the open world's edge), metres. */
const WORLD = 600;
const FINITE = { allowNaN: false, allowInfinity: false } as const;

export class PurchaseVehicleDto {
  /** Only which car: price and buyer are the server's business. */
  @ApiProperty({ example: "bmw-x5" })
  @IsString()
  @MaxLength(40)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  modelCode!: string;

  /** XP when absent: what the first clients of this endpoint meant. */
  @ApiPropertyOptional({ enum: ["COINS", "XP"], default: "XP" })
  @IsOptional()
  @IsIn(["COINS", "XP"])
  payWith?: "COINS" | "XP";
}

export class RepaintVehicleDto {
  @ApiProperty({ example: "red" })
  @IsString()
  @MaxLength(20)
  @Matches(/^[a-z]+$/)
  color!: string;
}

export class VehiclePlaceDto {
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

  /** Heading, radians. */
  @ApiProperty()
  @IsNumber(FINITE)
  @Min(-7)
  @Max(7)
  yaw!: number;
}
