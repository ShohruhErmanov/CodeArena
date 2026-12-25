import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from "class-validator";

export class TransactionQuery {
  /** Income or payments only; both when absent. */
  @ApiPropertyOptional({ enum: ["IN", "OUT"] })
  @IsOptional()
  @IsIn(["IN", "OUT"])
  direction?: "IN" | "OUT";

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100_000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 20;
}

export class PurchaseProductDto {
  /** Only what: price and buyer are the server's business. */
  @ApiProperty({ example: "coffee" })
  @IsString()
  @MaxLength(40)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  productCode!: string;

  /** Made by the client for each wish to buy, and sent again when it repeats the request. */
  @ApiProperty()
  @IsUUID()
  requestId!: string;
}
