import { Controller, Get, Query } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, Max, Min } from "class-validator";
import { AuditAction } from "../../generated/prisma/enums.js";
import { Roles } from "../../common/auth/decorators.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";

class AuditQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 25;
  @IsOptional() @IsEnum(AuditAction) action?: AuditAction;
}

@ApiTags("admin")
@ApiCookieAuth("ca_session")
@Controller("admin/audit-logs")
@Roles("ADMIN")
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "List audit log entries (ADMIN, SUPER_ADMIN)" })
  async list(@Query() query: AuditQuery) {
    const where = query.action ? { action: query.action } : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return new Paginated(
      rows.map((r) => ({ ...r, id: r.id.toString() })),
      { page: query.page, pageSize: query.pageSize, total },
    );
  }
}
