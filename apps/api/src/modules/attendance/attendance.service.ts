import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { branches, shifts } from "@airaos/db";
import type { CheckInDto, CheckOutDto, Geo } from "@airaos/types";
import { DB, type Db } from "../../infra/database/database.module";
import { RealtimeService } from "../../infra/realtime/realtime.service";
import { EmployeesRepository } from "../employees/employees.repository";
import { AttendanceRepository } from "./attendance.repository";
import { haversineMeters } from "./geo.util";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

@Injectable()
export class AttendanceService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly repo: AttendanceRepository,
    private readonly employees: EmployeesRepository,
    private readonly realtime: RealtimeService,
  ) {}

  private async resolveEmployee(tenantId: string, userId: string) {
    const emp = await this.employees.findByUserId(tenantId, userId);
    if (!emp) throw new NotFoundException("No employee profile linked to this user");
    return emp;
  }

  /** GPS validated against the branch geofence at write time. */
  private async assertWithinGeofence(tenantId: string, branchId: string | null, geo?: Geo) {
    if (!branchId || !geo) return;
    const [branch] = await this.db.select().from(branches)
      .where(and(eq(branches.tenantId, tenantId), eq(branches.id, branchId))).limit(1);
    const fence = branch?.geofence;
    if (!fence) return; // no geofence configured → skip
    const dist = haversineMeters(geo, { lat: fence.lat, lng: fence.lng });
    if (dist > fence.radiusMeters) {
      throw new BadRequestException(`Outside branch geofence (${Math.round(dist)}m > ${fence.radiusMeters}m)`);
    }
  }

  async checkIn(tenantId: string, userId: string, dto: CheckInDto) {
    const emp = await this.resolveEmployee(tenantId, userId);
    const workDate = today();
    const existing = await this.repo.todayForEmployee(tenantId, emp.id, workDate);
    if (existing?.checkIn) throw new BadRequestException("Already checked in today");

    await this.assertWithinGeofence(tenantId, emp.branchId, dto.geo);

    let lateMinutes = 0;
    let status: "present" | "late" = "present";

    if (dto.shiftId) {
      const [shift] = await this.db.select().from(shifts).where(eq(shifts.id, dto.shiftId)).limit(1);
      if (shift) {
        const now = new Date();
        const [sh, sm] = shift.startTime.split(":").map(Number);
        const shiftStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), sh, sm, 0, 0);
        const diffMins = Math.floor((now.getTime() - shiftStart.getTime()) / 60000);
        if (diffMins > shift.graceMinutes) {
          lateMinutes = diffMins;
          status = "late";
        }
      }
    }

    const row = await this.repo.upsertCheckIn({
      tenantId,
      branchId: emp.branchId,
      employeeId: emp.id,
      shiftId: dto.shiftId ?? null,
      workDate,
      checkIn: new Date(),
      checkInGeo: dto.geo ?? null,
      status,
      lateMinutes,
    });
    await this.realtime.broadcast(tenantId, "attendance", { employeeId: emp.id, type: "check_in" });
    return row;
  }

  async checkOut(tenantId: string, userId: string, dto: CheckOutDto) {
    const emp = await this.resolveEmployee(tenantId, userId);
    const workDate = today();
    const log = await this.repo.todayForEmployee(tenantId, emp.id, workDate);
    if (!log?.checkIn) throw new BadRequestException("No check-in found for today");
    if (log.checkOut) throw new BadRequestException("Already checked out today");

    await this.assertWithinGeofence(tenantId, emp.branchId, dto.geo);

    const now = new Date();
    const workedMinutes = Math.max(0, Math.round((now.getTime() - new Date(log.checkIn).getTime()) / 60000));
    
    let overtimeMinutes = 0;
    if (log.shiftId) {
      const [shift] = await this.db.select().from(shifts).where(eq(shifts.id, log.shiftId)).limit(1);
      if (shift) {
        const [eh, em] = shift.endTime.split(":").map(Number);
        const shiftEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), eh, em, 0, 0);
        const diffMins = Math.floor((now.getTime() - shiftEnd.getTime()) / 60000);
        if (diffMins > 0) {
          overtimeMinutes = diffMins;
        }
      }
    }

    const row = await this.repo.patch(tenantId, log.id, {
      checkOut: now,
      checkOutGeo: dto.geo ?? null,
      workedMinutes,
      overtimeMinutes,
    });
    await this.realtime.broadcast(tenantId, "attendance", { employeeId: emp.id, type: "check_out" });
    return row;
  }

  today(tenantId: string) {
    return this.repo.todayForTenant(tenantId, today());
  }
}
