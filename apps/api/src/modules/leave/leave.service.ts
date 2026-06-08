import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { ApplyLeaveDto, CreateLeaveTypeDto } from "@airaos/types";
import { DB, type Db } from "../../infra/database/database.module";
import { DomainEventBus } from "../../events/domain-event-bus";
import { LeaveBalanceRepository, LeaveRepository, LeaveTypesRepository } from "./leave.repository";

/**
 * Reference vertical slice — every module copies this shape:
 * controller (thin) → service (use-case orchestration) → repository (data access).
 */
@Injectable()
export class LeaveService {
  constructor(
    private readonly repo: LeaveRepository,
    private readonly balances: LeaveBalanceRepository,
    private readonly types: LeaveTypesRepository,
    private readonly events: DomainEventBus,
    @Inject(DB) private readonly db: Db,
  ) {}

  listTypes(tenantId: string) {
    return this.types.list(tenantId);
  }

  createType(tenantId: string, dto: CreateLeaveTypeDto) {
    return this.types.create(tenantId, {
      name: dto.name,
      code: dto.code,
      annualQuota: String(dto.annualQuota),
      isPaid: String(dto.isPaid),
      carryForward: dto.carryForward,
    });
  }

  myBalances(tenantId: string, employeeId: string) {
    return this.balances.listForEmployee(tenantId, employeeId);
  }

  async apply(tenantId: string, employeeId: string, dto: ApplyLeaveDto) {
    return this.db.transaction(async (tx) => {
      const balance = await this.balances.getCurrent(tenantId, employeeId, dto.leaveTypeId, tx as Db);
      const available = Number(balance.allocated) - Number(balance.used);
      if (dto.days > available) throw new BadRequestException("Insufficient leave balance");

      const request = await this.repo.insertRequest(tenantId, {
        tenantId,
        employeeId,
        leaveTypeId: dto.leaveTypeId,
        fromDate: dto.fromDate,
        toDate: dto.toDate,
        days: String(dto.days),
        reason: dto.reason ?? null,
        status: "pending",
      }, tx as Db);

      // Fire-and-forget side effects via the event bus (workflow + notify).
      this.events.emit("leave_applied", { tenantId, requestId: request.id, employeeId });
      return request;
    });
  }

  listMine(tenantId: string, employeeId: string) {
    return this.repo.listForEmployee(tenantId, employeeId);
  }

  listPending(tenantId: string) {
    return this.repo.listPending(tenantId);
  }

  async approve(tenantId: string, id: string) {
    return this.decide(tenantId, id, "approved");
  }

  async reject(tenantId: string, id: string) {
    return this.decide(tenantId, id, "rejected");
  }

  private async decide(tenantId: string, id: string, status: "approved" | "rejected") {
    return this.db.transaction(async (tx) => {
      const req = await this.repo.findById(tenantId, id);
      if (!req) throw new NotFoundException("Leave request not found");
      if (req.status !== "pending") throw new BadRequestException(`Request already ${req.status}`);

      const updated = await this.repo.update(tenantId, id, { status });

      if (status === "approved") {
        const balance = await this.balances.getCurrent(tenantId, req.employeeId, req.leaveTypeId, tx as Db);
        await this.balances.addUsed(tenantId, balance.id, Number(req.days), tx as Db);
      }

      this.events.emit(status === "approved" ? "leave_approved" : "leave_rejected", {
        tenantId, requestId: id, employeeId: req.employeeId,
      });
      return updated;
    });
  }
}
