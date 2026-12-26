import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface PlatformOperatorDto {
  id: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
  isAlpha: boolean;
  mfaRequired: boolean;
  mfaEnrolled: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
  activatedAtUtc: string | null;
  lastLoginAtUtc: string | null;
}

export interface ControlPlaneAuditDto {
  id: string;
  eventType: string;
  actorId: string;
  targetEntityId: string;
  reasonForChange: string;
  details: string;
  entryHash: string;
  timestampUtc: string;
}

export interface ControlPlaneDashboardSummaryDto {
  databaseName: string;
  operatorCount: number;
  activeOperatorCount: number;
  pendingOperatorCount: number;
  auditEventCount: number;
  alphaStatus: string;
}

@Injectable({ providedIn: 'root' })
export class ControlPlaneApiService {
  private readonly http = inject(HttpClient);

  getOperators(): Observable<PlatformOperatorDto[]> {
    return this.http.get<PlatformOperatorDto[]>('/api/v1/operators');
  }

  getAuditLogs(limit = 50): Observable<ControlPlaneAuditDto[]> {
    return this.http.get<ControlPlaneAuditDto[]>('/api/v1/audit', {
      params: { limit },
    });
  }

  getDashboardSummary(): Observable<ControlPlaneDashboardSummaryDto> {
    return this.http.get<ControlPlaneDashboardSummaryDto>(
      '/api/v1/dashboard/summary',
    );
  }
}
