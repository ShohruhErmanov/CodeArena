import { Type } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";

export class NotificationQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 20;
}
