// Domain types aligned 1:1 with MongoDB collections in infra/mongo-init/02-collections-and-validators.js

export type Role = "PATIENT" | "DOCTOR" | "SUPER_ADMIN";
export type UserStatus = "ACTIVE" | "DISABLED";
export type SlotState = "AVAILABLE" | "RESERVED" | "BLOCKED";
export type AppointmentStatus = "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export type InvoiceStatus = "DUE" | "PAID" | "VOID";
export type PaymentMethod = "SANDBOX_CARD" | "SANDBOX_BANK" | "SIMULATED";
export type PaymentStatus = "SUCCEEDED" | "FAILED" | "PENDING";
export type NotificationType =
  | "BOOKING"
  | "RESCHEDULE"
  | "CANCELLATION"
  | "LEAVE_DECISION"
  | "PRESCRIPTION"
  | "BILLING"
  | "SYSTEM";

export interface UserProfile {
  fullName: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
  allergies: string[];
  emergencyContact: string | null;
  address: string | null;
}

export interface UserAccount {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  profile: UserProfile;
  mustChangePassword?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  user: UserAccount;
  doctorId?: string;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string;
  headDoctorId: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Doctor {
  id: string;
  userId: string;
  departmentId: string;
  departmentName?: string;
  fullName?: string;
  email?: string;
  speciality: string;
  qualifications: string;
  experienceYears: number;
  bio: string;
  licenceRef: string;
  consultationFeeMinor: number;
  currency: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Treatment {
  id: string;
  name: string;
  departmentId: string;
  departmentName?: string;
  description: string;
  durationMinutes: number;
  priceMinor: number;
  currency: string;
  active: boolean;
}

export interface AvailabilityRule {
  id: string;
  doctorId: string;
  weekday: number; // 0 = Sun .. 6 = Sat
  startLocal: string; // HH:mm
  endLocal: string; // HH:mm
  timezone: string;
  slotDurationMinutes: number;
  active: boolean;
}

export interface AvailabilityException {
  id: string;
  doctorId: string;
  startAt: string;
  endAt: string;
  reason: string;
  createdAt: string;
}

export interface AppointmentSlot {
  id: string;
  doctorId: string;
  startAt: string;
  endAt: string;
  state: SlotState;
  appointmentId: string | null;
}

export interface RescheduleHistoryItem {
  fromSlotId: string;
  toSlotId: string;
  fromStartAt: string;
  toStartAt: string;
  changedBy: string;
  changedAt: string;
  reason: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  departmentId: string;
  departmentName?: string;
  treatmentId: string | null;
  treatmentName?: string;
  slotId: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  reason: string;
  clinicalNotes: string | null;
  rescheduleHistory: RescheduleHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface LeaveRequest {
  id: string;
  doctorId: string;
  doctorName?: string;
  departmentName?: string;
  startDate: string;
  endDate: string;
  daysRequested: number;
  status: LeaveStatus;
  reason: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  decisionReason: string | null;
  policyVersion: number | null;
  createdAt: string;
  updatedAt: string;
  affectedAppointmentCount?: number;
  remainingAllowanceDays?: number;
}

export interface LeavePolicy {
  id: string;
  scope: "GLOBAL" | "DOCTOR";
  doctorId: string | null;
  allowanceDays: number;
  period: "ANNUAL" | "QUARTERLY";
  requireConflictResolution: boolean;
  maxConsecutiveDays: number;
  version: number;
  updatedBy: string | null;
  updatedAt: string;
}

export interface MedicationItem {
  name: string;
  dosage: string;
  route: string | null;
  frequency: string;
  durationDays: number;
  notes: string | null;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  parentPrescriptionId: string | null;
  amendmentReason: string | null;
  medications: MedicationItem[];
  instructions: string;
  issuedAt: string;
  revision: number;
  immutable: boolean;
}

export interface Invoice {
  id: string;
  patientId: string;
  appointmentId: string;
  description: string;
  amountMinor: number;
  currency: string;
  status: InvoiceStatus;
  issuedAt: string;
  paidAt: string | null;
}

export interface Payment {
  id: string;
  invoiceId: string;
  patientId: string;
  providerRef: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorId: string;
  actorRole: Role | "SYSTEM";
  action: string;
  entityType: string;
  entityId: string;
  at: string;
  summary: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityId: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface PatientHistoryView {
  patient: UserAccount;
  appointments: Appointment[];
  prescriptions: Prescription[];
}

export interface VisitAnalytics {
  totalVisits: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount: number;
  byDepartment: { departmentId: string; departmentName: string; count: number }[];
  byDoctor: { doctorId: string; doctorName: string; departmentName: string; count: number }[];
  byDay: { date: string; count: number }[];
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface ShmsApiClient {
  mode: "demo" | "rest";
  // Auth
  login(email: string, password: string, expectedRole: Role): Promise<AuthSession>;
  registerPatient(input: { fullName: string; email: string; password: string; phone?: string }): Promise<AuthSession>;
  logout(): Promise<void>;
  getSession(): AuthSession | null;
  clearSession(): void;

  // Profile
  getMyProfile(): Promise<UserAccount>;
  updateMyProfile(patch: Partial<UserProfile>): Promise<UserAccount>;

  // Directory
  listDepartments(includeInactive?: boolean): Promise<Department[]>;
  listTreatments(departmentId?: string): Promise<Treatment[]>;
  listDoctors(filters?: { search?: string; departmentId?: string; includeInactive?: boolean }): Promise<Doctor[]>;
  getDoctor(doctorId: string): Promise<Doctor>;
  listDoctorSlots(doctorId: string, dateIso?: string): Promise<AppointmentSlot[]>;

  // Patient appointments, prescriptions, billing
  bookAppointment(input: { doctorId: string; slotId: string; treatmentId?: string | null; reason: string }): Promise<Appointment>;
  listMyAppointments(): Promise<Appointment[]>;
  cancelMyAppointment(appointmentId: string): Promise<Appointment>;
  listMyPrescriptions(): Promise<Prescription[]>;
  listMyInvoices(): Promise<Invoice[]>;
  listMyPayments(): Promise<Payment[]>;
  payInvoiceSandbox(input: { invoiceId: string; method: PaymentMethod; idempotencyKey: string }): Promise<{ invoice: Invoice; payment: Payment }>;

  // Doctor workflows
  listDoctorAppointments(): Promise<Appointment[]>;
  getDoctorAppointment(appointmentId: string): Promise<Appointment>;
  updateAppointmentStatus(appointmentId: string, status: AppointmentStatus, clinicalNotes?: string): Promise<Appointment>;
  getPatientHistory(patientId: string): Promise<PatientHistoryView>;
  listDoctorPrescriptions(): Promise<Prescription[]>;
  issuePrescription(input: {
    appointmentId: string;
    medications: MedicationItem[];
    instructions: string;
    parentPrescriptionId?: string | null;
    amendmentReason?: string | null;
  }): Promise<Prescription>;
  getDoctorAvailability(): Promise<{ rules: AvailabilityRule[]; exceptions: AvailabilityException[] }>;
  saveDoctorAvailability(rules: Array<Omit<AvailabilityRule, "id" | "doctorId">>): Promise<AvailabilityRule[]>;
  addAvailabilityException(input: { startAt: string; endAt: string; reason: string }): Promise<AvailabilityException>;
  removeAvailabilityException(exceptionId: string): Promise<void>;
  listDoctorLeave(): Promise<{ requests: LeaveRequest[]; allowanceDays: number; usedDays: number; remainingDays: number }>;
  submitLeaveRequest(input: { startDate: string; endDate: string; reason: string }): Promise<LeaveRequest>;
  cancelLeaveRequest(leaveId: string): Promise<LeaveRequest>;

  // Admin workflows
  createDoctor(input: {
    fullName: string;
    email: string;
    departmentId: string;
    speciality: string;
    qualifications: string;
    experienceYears: number;
    bio: string;
    licenceRef: string;
    consultationFeeMinor: number;
    currency: string;
  }): Promise<Doctor>;
  updateDoctor(doctorId: string, patch: Partial<Pick<Doctor, "departmentId" | "speciality" | "qualifications" | "experienceYears" | "bio" | "consultationFeeMinor" | "active">>): Promise<Doctor>;
  createDepartment(input: { name: string; description: string }): Promise<Department>;
  updateDepartment(departmentId: string, patch: Partial<Pick<Department, "name" | "description" | "active" | "headDoctorId">>): Promise<Department>;
  listAllAppointments(filters?: { status?: string; departmentId?: string; doctorId?: string }): Promise<Appointment[]>;
  rescheduleAppointment(input: { appointmentId: string; newSlotId: string; reason: string }): Promise<Appointment>;
  listAllLeave(status?: string): Promise<LeaveRequest[]>;
  decideLeave(input: { leaveId: string; decision: "APPROVED" | "REJECTED"; reason: string }): Promise<LeaveRequest>;
  getVisitAnalytics(filters?: { fromDate?: string; toDate?: string; departmentId?: string; doctorId?: string }): Promise<VisitAnalytics>;
  listAuditEvents(page?: number, size?: number): Promise<PageResult<AuditEvent>>;
  getLeavePolicy(): Promise<LeavePolicy>;
  updateLeavePolicy(patch: Pick<LeavePolicy, "allowanceDays" | "period" | "requireConflictResolution" | "maxConsecutiveDays">): Promise<LeavePolicy>;

  // Notifications
  listNotifications(): Promise<NotificationItem[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
}
