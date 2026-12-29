import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsString, Matches, MaxLength } from "class-validator";

export class HousingCodeDto {
  /** Only what: price, place and buyer are the server's business. */
  @ApiProperty({ example: "improved-apartment" })
  @IsString()
  @MaxLength(40)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  code!: string;
}

export class PlaceFurnitureDto {
  /** True: put it in its place, where it takes turns with what stood there. False: put it away. */
  @ApiProperty()
  @IsBoolean()
  inUse!: boolean;
}
