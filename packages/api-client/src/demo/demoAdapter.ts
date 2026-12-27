import { createSeedStore, type DemoStore } from "../seed/seedData";
import {
  ApiError,
  type Appointment,
  type AppointmentSlot,
  type AppointmentStatus,
  type AuditEvent,
  type AuthSession,
  type AvailabilityException,
  type Department,
  type Doctor,
  type LeavePolicy,
  type LeaveRequest,
  type MedicationItem,
  type NotificationItem,
  type NotificationType,
  type PageResult,
  type PatientHistoryView,
  type Payment,
  type PaymentMethod,
  type Prescription,
  type Role,
  type ShmsApiClient,
  type UserAccount,
  type UserProfile,
  type VisitAnalytics
} from "../types";

const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  CONFIRMED: ["COMPLETED", "CANCELLED", "NO_SHOW"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: []
};

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function daysInclusive(startIso: string, endIso: string): number {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const startDay = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate());
  const endDay = Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate());
  return Math.floor((endDay - startDay) / (24 * 60 * 60 * 1000)) + 1;
}

function overlapsRange(pointIso: string, startIso: string, endIso: string): boolean {
  const p = new Date(pointIso).getTime();
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  return p >= s && p <= e;
}

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return new Date(aStart).getTime() <= new Date(bEnd).getTime() && new Date(bStart).getTime() <= new Date(aEnd).getTime();
}

/**
 * Pure client-side demo adapter implementing the exact SHMS domain rules
 * and RBAC/ownership checks in browser memory (NO backend server and NO
 * medical records persisted in localStorage).
 */
export function createDemoApiClient(initialStore?: DemoStore): ShmsApiClient {
  const store: DemoStore = initialStore ?? createSeedStore();
  let session: AuthSession | null = null;
  // Synthetic demo credential map stored ONLY in memory for the demo adapter
  const demoPasswords = new Map<string, string>();
  for (const user of store.users) {
    demoPasswords.set(user.email.toLowerCase(), "demo1234");
  }

  function requireSession(allowedRoles?: Role[]): AuthSession {
    if (!session) throw new ApiError(401, "Authentication required. Please sign in.", "UNAUTHORIZED");
    const currentUser = store.users.find((u) => u.id === session!.user.id);
    if (!currentUser || currentUser.status !== "ACTIVE") {
      session = null;
      throw new ApiError(403, "Account is disabled or unavailable.", "ACCOUNT_DISABLED");
    }
    if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
      throw new ApiError(403, "You do not have permission to access this resource.", "FORBIDDEN");
    }
    session = { ...session, user: currentUser };
    return session;
  }

  function audit(actorId: string, actorRole: Role | "SYSTEM", action: string, entityType: string, entityId: string, summary: string) {
    store.auditEvents.unshift({
      id: newId("aud"),
      actorId,
      actorRole,
      action,
      entityType,
      entityId,
      at: new Date().toISOString(),
      summary
    });
  }

  function notify(recipientId: string, type: NotificationType, title: string, message: string, relatedEntityId: string | null) {
    store.notifications.unshift({
      id: newId("not"),
      recipientId,
      type,
      title,
      message,
      relatedEntityId,
      createdAt: new Date().toISOString(),
      readAt: null
    });
  }

  function enrichDoctor(doc: Doctor): Doctor {
    const user = store.users.find((u) => u.id === doc.userId);
    const dept = store.departments.find((d) => d.id === doc.departmentId);
    return {
      ...doc,
      fullName: user?.profile.fullName ?? "Doctor",
      email: user?.email ?? "",
      departmentName: dept?.name ?? "Department"
    };
  }

  function enrichAppointment(appt: Appointment): Appointment {
    const patient = store.users.find((u) => u.id === appt.patientId);
    const doc = store.doctors.find((d) => d.id === appt.doctorId);
    const docUser = doc ? store.users.find((u) => u.id === doc.userId) : undefined;
    const dept = store.departments.find((d) => d.id === appt.departmentId);
    const treatment = appt.treatmentId ? store.treatments.find((t) => t.id === appt.treatmentId) : undefined;
    return {
      ...appt,
      patientName: patient?.profile.fullName ?? "Patient",
      doctorName: docUser?.profile.fullName ?? "Doctor",
      departmentName: dept?.name ?? "Department",
      treatmentName: treatment?.name
    };
  }

  function enrichPrescription(rx: Prescription): Prescription {
    const patient = store.users.find((u) => u.id === rx.patientId);
    const doc = store.doctors.find((d) => d.id === rx.doctorId);
    const docUser = doc ? store.users.find((u) => u.id === doc.userId) : undefined;
    return {
      ...rx,
      patientName: patient?.profile.fullName ?? "Patient",
      doctorName: docUser?.profile.fullName ?? "Doctor"
    };
  }

  function getAffectedAppointments(doctorId: string, startDate: string, endDate: string): Appointment[] {
    return store.appointments.filter(
      (a) => a.doctorId === doctorId && a.status === "CONFIRMED" && overlapsRange(a.startAt, startDate, endDate)
    );
  }

  function getUsedLeaveDays(doctorId: string): number {
    return store.leaveRequests
      .filter((lr) => lr.doctorId === doctorId && lr.status === "APPROVED")
      .reduce((sum, lr) => sum + lr.daysRequested, 0);
  }

  function getGlobalPolicy(): LeavePolicy {
    return store.leavePolicies[0];
  }

  function isBlockedByLeaveOrException(doctorId: string, startAt: string, endAt: string): boolean {
    const onApprovedLeave = store.leaveRequests.some(
      (lr) => lr.doctorId === doctorId && lr.status === "APPROVED" && rangesOverlap(startAt, endAt, lr.startDate, lr.endDate)
    );
    if (onApprovedLeave) return true;
    return store.availabilityExceptions.some(
      (exc) => exc.doctorId === doctorId && rangesOverlap(startAt, endAt, exc.startAt, exc.endAt)
    );
  }

  function enrichLeave(lr: LeaveRequest): LeaveRequest {
    const doc = store.doctors.find((d) => d.id === lr.doctorId);
    const docUser = doc ? store.users.find((u) => u.id === doc.userId) : undefined;
    const dept = doc ? store.departments.find((d) => d.id === doc.departmentId) : undefined;
    const policy = getGlobalPolicy();
    return {
      ...lr,
      doctorName: docUser?.profile.fullName ?? "Doctor",
      departmentName: dept?.name ?? "Department",
      affectedAppointmentCount: getAffectedAppointments(lr.doctorId, lr.startDate, lr.endDate).length,
      remainingAllowanceDays: Math.max(0, policy.allowanceDays - getUsedLeaveDays(lr.doctorId))
    };
  }

  function makeSession(user: UserAccount): AuthSession {
    const doc = user.role === "DOCTOR" ? store.doctors.find((d) => d.userId === user.id) : undefined;
    return {
      accessToken: `demo-tok-${newId("s")}`,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user: { ...user, profile: { ...user.profile } },
      doctorId: doc?.id
    };
  }

  return {
    mode: "demo",

    async login(email, password, expectedRole) {
      const normalized = email.trim().toLowerCase();
      const user = store.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user || demoPasswords.get(normalized) !== password) {
        throw new ApiError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
      }
      if (user.status !== "ACTIVE") {
        throw new ApiError(403, "This account has been deactivated. Contact administration.", "ACCOUNT_DISABLED");
      }
      if (user.role !== expectedRole) {
        throw new ApiError(403, `Please sign in using the ${user.role.toLowerCase().replace("_", " ")} portal.`, "WRONG_PORTAL");
      }
      session = makeSession(user);
      audit(user.id, user.role, "USER_LOGIN", "USER", user.id, `${user.role} signed in via portal.`);
      return session;
    },

    async registerPatient(input) {
      const normalized = input.email.trim().toLowerCase();
      if (store.users.some((u) => u.email.toLowerCase() === normalized)) {
        throw new ApiError(409, "An account with this email already exists.", "EMAIL_EXISTS");
      }
      const now = new Date().toISOString();
      const user: UserAccount = {
        id: newId("usr_pat"),
        email: normalized,
        role: "PATIENT",
        status: "ACTIVE",
        profile: {
          fullName: input.fullName.trim(),
          phone: input.phone?.trim() || null,
          dateOfBirth: null,
          gender: null,
          bloodGroup: null,
          allergies: [],
          emergencyContact: null,
          address: null
        },
        createdAt: now,
        updatedAt: now
      };
      store.users.push(user);
      demoPasswords.set(normalized, input.password);
      session = makeSession(user);
      audit(user.id, "PATIENT", "PATIENT_REGISTERED", "USER", user.id, "New patient account registered.");
      notify(user.id, "SYSTEM", "Welcome to CarePoint", "Your patient account is ready. Browse doctors to book your first visit.", null);
      return session;
    },

    async logout() {
      if (session) {
        audit(session.user.id, session.user.role, "USER_LOGOUT", "USER", session.user.id, "User signed out.");
      }
      session = null;
    },

    getSession() {
      return session;
    },

    clearSession() {
      session = null;
    },

    async getMyProfile() {
      return requireSession().user;
    },

    async updateMyProfile(patch: Partial<UserProfile>) {
      const current = requireSession();
      const user = store.users.find((u) => u.id === current.user.id)!;
      user.profile = { ...user.profile, ...patch };
      user.updatedAt = new Date().toISOString();
      audit(user.id, user.role, "PROFILE_UPDATED", "USER", user.id, "Updated own contact/profile details.");
      session = { ...current, user: { ...user, profile: { ...user.profile } } };
      return session.user;
    },

    async listDepartments(includeInactive = false) {
      requireSession();
      return store.departments.filter((d) => includeInactive || d.active).map((d) => ({ ...d }));
    },

    async listTreatments(departmentId?: string) {
      requireSession(["PATIENT", "DOCTOR", "SUPER_ADMIN"]);
      return store.treatments
        .filter((t) => t.active && (!departmentId || t.departmentId === departmentId))
        .map((t) => ({
          ...t,
          departmentName: store.departments.find((d) => d.id === t.departmentId)?.name ?? "Department"
        }));
    },

    async listDoctors(filters) {
      requireSession();
      const q = filters?.search?.trim().toLowerCase() ?? "";
      return store.doctors
        .filter((d) => (filters?.includeInactive ? true : d.active))
        .filter((d) => (!filters?.departmentId || d.departmentId === filters.departmentId))
        .map(enrichDoctor)
        .filter((d) =>
          !q
            ? true
            : (d.fullName ?? "").toLowerCase().includes(q) ||
              d.speciality.toLowerCase().includes(q) ||
              (d.departmentName ?? "").toLowerCase().includes(q)
        );
    },

    async getDoctor(doctorId: string) {
      requireSession();
      const doc = store.doctors.find((d) => d.id === doctorId);
      if (!doc) throw new ApiError(404, "Doctor not found.", "NOT_FOUND");
      return enrichDoctor(doc);
    },

    async listDoctorSlots(doctorId: string, dateIso?: string): Promise<AppointmentSlot[]> {
      requireSession(["PATIENT", "DOCTOR", "SUPER_ADMIN"]);
      const doc = store.doctors.find((d) => d.id === doctorId);
      if (!doc) throw new ApiError(404, "Doctor not found.", "NOT_FOUND");
      return store.appointmentSlots
        .filter((s) => s.doctorId === doctorId && (!dateIso || s.startAt.startsWith(dateIso)))
        .sort((a, b) => a.startAt.localeCompare(b.startAt))
        .map((s) => ({
          ...s,
          state:
            s.state === "AVAILABLE" && (!doc.active || isBlockedByLeaveOrException(doctorId, s.startAt, s.endAt))
              ? "BLOCKED"
              : s.state
        }));
    },

    async bookAppointment(input) {
      const current = requireSession(["PATIENT"]);
      const doc = store.doctors.find((d) => d.id === input.doctorId);
      if (!doc || !doc.active) {
        throw new ApiError(409, "Selected doctor is currently inactive and cannot accept new bookings.", "DOCTOR_INACTIVE");
      }
      const slot = store.appointmentSlots.find((s) => s.id === input.slotId && s.doctorId === input.doctorId);
      if (!slot) throw new ApiError(404, "Requested slot not found.", "NOT_FOUND");
      if (slot.state !== "AVAILABLE") {
        throw new ApiError(409, "This slot was just booked or is unavailable. Please choose another slot.", "SLOT_CONFLICT");
      }
      if (isBlockedByLeaveOrException(doc.id, slot.startAt, slot.endAt)) {
        throw new ApiError(409, "Doctor is unavailable during this time due to approved leave or schedule block.", "SLOT_BLOCKED");
      }

      const now = new Date().toISOString();
      const appt: Appointment = {
        id: newId("appt"),
        patientId: current.user.id,
        doctorId: doc.id,
        departmentId: doc.departmentId,
        treatmentId: input.treatmentId || null,
        slotId: slot.id,
        startAt: slot.startAt,
        endAt: slot.endAt,
        status: "CONFIRMED",
        reason: input.reason.trim(),
        clinicalNotes: null,
        rescheduleHistory: [],
        createdAt: now,
        updatedAt: now
      };

      // Atomic slot claim (mirrors conditional MongoDB update AVAILABLE -> RESERVED)
      slot.state = "RESERVED";
      slot.appointmentId = appt.id;
      store.appointments.unshift(appt);

      const docUser = store.users.find((u) => u.id === doc.userId);
      const trt = input.treatmentId ? store.treatments.find((t) => t.id === input.treatmentId) : undefined;
      store.invoices.unshift({
        id: newId("inv"),
        patientId: current.user.id,
        appointmentId: appt.id,
        description: `${trt?.name ?? "Consultation"} — ${docUser?.profile.fullName ?? "Doctor"}`,
        amountMinor: trt?.priceMinor ?? doc.consultationFeeMinor,
        currency: trt?.currency ?? doc.currency,
        status: "DUE",
        issuedAt: now,
        paidAt: null
      });

      audit(current.user.id, "PATIENT", "APPOINTMENT_BOOKED", "APPOINTMENT", appt.id, `Booked slot ${slot.startAt} with ${docUser?.profile.fullName ?? doc.id}.`);
      notify(current.user.id, "BOOKING", "Appointment confirmed", `Your visit with ${docUser?.profile.fullName ?? "your doctor"} is confirmed.`, appt.id);
      if (docUser) {
        notify(docUser.id, "BOOKING", "New appointment booked", `${current.user.profile.fullName} booked an appointment.`, appt.id);
      }
      return enrichAppointment(appt);
    },

    async listMyAppointments() {
      const current = requireSession(["PATIENT"]);
      return store.appointments
        .filter((a) => a.patientId === current.user.id)
        .sort((a, b) => b.startAt.localeCompare(a.startAt))
        .map(enrichAppointment);
    },

    async cancelMyAppointment(appointmentId) {
      const current = requireSession(["PATIENT"]);
      const appt = store.appointments.find((a) => a.id === appointmentId);
      if (!appt) throw new ApiError(404, "Appointment not found.", "NOT_FOUND");
      if (appt.patientId !== current.user.id) {
        throw new ApiError(403, "You can only cancel your own appointments.", "FORBIDDEN");
      }
      if (!ALLOWED_TRANSITIONS[appt.status].includes("CANCELLED")) {
        throw new ApiError(409, `Cannot cancel an appointment with status ${appt.status}.`, "INVALID_TRANSITION");
      }
      appt.status = "CANCELLED";
      appt.updatedAt = new Date().toISOString();
      const slot = store.appointmentSlots.find((s) => s.id === appt.slotId);
      if (slot && slot.appointmentId === appt.id) {
        slot.state = "AVAILABLE";
        slot.appointmentId = null;
      }
      audit(current.user.id, "PATIENT", "APPOINTMENT_CANCELLED", "APPOINTMENT", appt.id, "Patient cancelled confirmed appointment and released slot.");
      notify(current.user.id, "CANCELLATION", "Appointment cancelled", "Your appointment has been cancelled and the slot released.", appt.id);
      return enrichAppointment(appt);
    },

    async listMyPrescriptions() {
      const current = requireSession(["PATIENT"]);
      return store.prescriptions
        .filter((rx) => rx.patientId === current.user.id)
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
        .map(enrichPrescription);
    },

    async listMyInvoices() {
      const current = requireSession(["PATIENT"]);
      return store.invoices
        .filter((inv) => inv.patientId === current.user.id)
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
    },

    async listMyPayments() {
      const current = requireSession(["PATIENT"]);
      return store.payments
        .filter((p) => p.patientId === current.user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async payInvoiceSandbox(input: { invoiceId: string; method: PaymentMethod; idempotencyKey: string }) {
      const current = requireSession(["PATIENT"]);
      const invoice = store.invoices.find((inv) => inv.id === input.invoiceId);
      if (!invoice) throw new ApiError(404, "Invoice not found.", "NOT_FOUND");
      if (invoice.patientId !== current.user.id) {
        throw new ApiError(403, "You cannot pay another patient's invoice.", "FORBIDDEN");
      }
      const existingPay = store.payments.find((p) => p.providerRef === input.idempotencyKey);
      if (existingPay) {
        return { invoice: { ...invoice }, payment: { ...existingPay } };
      }
      if (invoice.status !== "DUE") {
        throw new ApiError(409, `Invoice is already ${invoice.status}.`, "INVOICE_NOT_DUE");
      }
      const now = new Date().toISOString();
      invoice.status = "PAID";
      invoice.paidAt = now;
      const payment: Payment = {
        id: newId("pay"),
        invoiceId: invoice.id,
        patientId: current.user.id,
        providerRef: input.idempotencyKey,
        method: input.method,
        status: "SUCCEEDED",
        amountMinor: invoice.amountMinor,
        currency: invoice.currency,
        createdAt: now
      };
      store.payments.unshift(payment);
      audit(current.user.id, "PATIENT", "SANDBOX_PAYMENT_SUCCEEDED", "INVOICE", invoice.id, "Simulated sandbox payment recorded.");
      notify(current.user.id, "BILLING", "Sandbox payment recorded", `Simulated payment for ${invoice.description} succeeded.`, invoice.id);
      return { invoice: { ...invoice }, payment: { ...payment } };
    },

    async listDoctorAppointments() {
      const current = requireSession(["DOCTOR"]);
      if (!current.doctorId) throw new ApiError(403, "Doctor profile not found.", "FORBIDDEN");
      return store.appointments
        .filter((a) => a.doctorId === current.doctorId)
        .sort((a, b) => a.startAt.localeCompare(b.startAt))
        .map(enrichAppointment);
    },

    async getDoctorAppointment(appointmentId) {
      const current = requireSession(["DOCTOR"]);
      const appt = store.appointments.find((a) => a.id === appointmentId);
      if (!appt) throw new ApiError(404, "Appointment not found.", "NOT_FOUND");
      if (appt.doctorId !== current.doctorId) {
        throw new ApiError(403, "You can only access appointments assigned to you.", "FORBIDDEN");
      }
      return enrichAppointment(appt);
    },

    async updateAppointmentStatus(appointmentId, status, clinicalNotes) {
      const current = requireSession(["DOCTOR"]);
      const appt = store.appointments.find((a) => a.id === appointmentId);
      if (!appt) throw new ApiError(404, "Appointment not found.", "NOT_FOUND");
      if (appt.doctorId !== current.doctorId) {
        throw new ApiError(403, "You can only update appointments assigned to you.", "FORBIDDEN");
      }
      if (status !== appt.status && !ALLOWED_TRANSITIONS[appt.status].includes(status)) {
        throw new ApiError(409, `Invalid transition from ${appt.status} to ${status}.`, "INVALID_TRANSITION");
      }
      appt.status = status;
      if (clinicalNotes !== undefined) appt.clinicalNotes = clinicalNotes;
      appt.updatedAt = new Date().toISOString();
      if (status === "CANCELLED") {
        const slot = store.appointmentSlots.find((s) => s.id === appt.slotId);
        if (slot && slot.appointmentId === appt.id) {
          slot.state = "AVAILABLE";
          slot.appointmentId = null;
        }
      }
      audit(current.user.id, "DOCTOR", "APPOINTMENT_STATUS_UPDATED", "APPOINTMENT", appt.id, `Appointment status changed to ${status}.`);
      return enrichAppointment(appt);
    },

    async getPatientHistory(patientId): Promise<PatientHistoryView> {
      const current = requireSession(["DOCTOR"]);
      if (!current.doctorId) throw new ApiError(403, "Doctor profile not found.", "FORBIDDEN");
      const assigned = store.appointments.some((a) => a.patientId === patientId && a.doctorId === current.doctorId);
      if (!assigned) {
        throw new ApiError(403, "Access denied: patient is not assigned to your care.", "FORBIDDEN");
      }
      const patient = store.users.find((u) => u.id === patientId);
      if (!patient) throw new ApiError(404, "Patient not found.", "NOT_FOUND");
      return {
        patient: { ...patient, profile: { ...patient.profile } },
        appointments: store.appointments
          .filter((a) => a.patientId === patientId && a.doctorId === current.doctorId)
          .sort((a, b) => b.startAt.localeCompare(a.startAt))
          .map(enrichAppointment),
        prescriptions: store.prescriptions
          .filter((rx) => rx.patientId === patientId)
          .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
          .map(enrichPrescription)
      };
    },

    async listDoctorPrescriptions() {
      const current = requireSession(["DOCTOR"]);
      return store.prescriptions
        .filter((rx) => rx.doctorId === current.doctorId)
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
        .map(enrichPrescription);
    },

    async issuePrescription(input: {
      appointmentId: string;
      medications: MedicationItem[];
      instructions: string;
      parentPrescriptionId?: string | null;
      amendmentReason?: string | null;
    }) {
      const current = requireSession(["DOCTOR"]);
      const appt = store.appointments.find((a) => a.id === input.appointmentId);
      if (!appt) throw new ApiError(404, "Appointment not found.", "NOT_FOUND");
      if (appt.doctorId !== current.doctorId) {
        throw new ApiError(403, "Only the assigned doctor can issue a prescription.", "FORBIDDEN");
      }
      if (!input.medications.length) {
        throw new ApiError(422, "At least one medication entry is required.", "VALIDATION_ERROR");
      }
      const existingRevisions = store.prescriptions.filter((rx) => rx.appointmentId === appt.id);
      const nextRevision = existingRevisions.reduce((m, rx) => Math.max(m, rx.revision), 0) + 1;
      if (nextRevision > 1 && !input.amendmentReason?.trim()) {
        throw new ApiError(422, "Issued prescriptions are immutable. Provide an amendment reason to create a new revision.", "AMENDMENT_REASON_REQUIRED");
      }
      const rx: Prescription = {
        id: newId("rx"),
        appointmentId: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        parentPrescriptionId: input.parentPrescriptionId ?? (existingRevisions[existingRevisions.length - 1]?.id ?? null),
        amendmentReason: input.amendmentReason?.trim() || null,
        medications: input.medications.map((m) => ({ ...m })),
        instructions: input.instructions.trim(),
        issuedAt: new Date().toISOString(),
        revision: nextRevision,
        immutable: true
      };
      store.prescriptions.unshift(rx);
      audit(
        current.user.id,
        "DOCTOR",
        nextRevision > 1 ? "PRESCRIPTION_AMENDED" : "PRESCRIPTION_ISSUED",
        "PRESCRIPTION",
        rx.id,
        `Issued prescription revision ${nextRevision} for appointment ${appt.id} (clinical details redacted).`
      );
      notify(appt.patientId, "PRESCRIPTION", nextRevision > 1 ? "Prescription amended" : "New prescription issued", `A prescription (revision ${nextRevision}) is now available in your portal.`, rx.id);
      return enrichPrescription(rx);
    },

    async getDoctorAvailability() {
      const current = requireSession(["DOCTOR"]);
      return {
        rules: store.availabilityRules.filter((r) => r.doctorId === current.doctorId).sort((a, b) => a.weekday - b.weekday),
        exceptions: store.availabilityExceptions.filter((e) => e.doctorId === current.doctorId).sort((a, b) => a.startAt.localeCompare(b.startAt))
      };
    },

    async saveDoctorAvailability(rules) {
      const current = requireSession(["DOCTOR"]);
      if (!current.doctorId) throw new ApiError(403, "Doctor profile missing.", "FORBIDDEN");
      for (const r of rules) {
        if (r.active && r.endLocal <= r.startLocal) {
          throw new ApiError(422, "End time must be after start time for each active weekday.", "INVALID_INTERVAL");
        }
      }
      store.availabilityRules = store.availabilityRules.filter((r) => r.doctorId !== current.doctorId);
      const saved = rules.map((r) => ({ ...r, id: newId("rule"), doctorId: current.doctorId! }));
      store.availabilityRules.push(...saved);
      audit(current.user.id, "DOCTOR", "AVAILABILITY_UPDATED", "DOCTOR", current.doctorId, "Updated weekly working hours.");
      return saved;
    },

    async addAvailabilityException(input) {
      const current = requireSession(["DOCTOR"]);
      if (!current.doctorId) throw new ApiError(403, "Doctor profile missing.", "FORBIDDEN");
      if (new Date(input.endAt).getTime() <= new Date(input.startAt).getTime()) {
        throw new ApiError(422, "Block end time must be after start time.", "INVALID_INTERVAL");
      }
      const exc: AvailabilityException = {
        id: newId("exc"),
        doctorId: current.doctorId,
        startAt: new Date(input.startAt).toISOString(),
        endAt: new Date(input.endAt).toISOString(),
        reason: input.reason.trim(),
        createdAt: new Date().toISOString()
      };
      store.availabilityExceptions.push(exc);
      audit(current.user.id, "DOCTOR", "AVAILABILITY_EXCEPTION_ADDED", "DOCTOR", current.doctorId, "Added schedule exception block.");
      return exc;
    },

    async removeAvailabilityException(exceptionId) {
      const current = requireSession(["DOCTOR"]);
      store.availabilityExceptions = store.availabilityExceptions.filter(
        (e) => !(e.id === exceptionId && e.doctorId === current.doctorId)
      );
    },

    async listDoctorLeave() {
      const current = requireSession(["DOCTOR"]);
      if (!current.doctorId) throw new ApiError(403, "Doctor profile missing.", "FORBIDDEN");
      const policy = getGlobalPolicy();
      const usedDays = getUsedLeaveDays(current.doctorId);
      return {
        requests: store.leaveRequests
          .filter((lr) => lr.doctorId === current.doctorId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(enrichLeave),
        allowanceDays: policy.allowanceDays,
        usedDays,
        remainingDays: Math.max(0, policy.allowanceDays - usedDays)
      };
    },

    async submitLeaveRequest(input) {
      const current = requireSession(["DOCTOR"]);
      if (!current.doctorId) throw new ApiError(403, "Doctor profile missing.", "FORBIDDEN");
      const startIso = `${input.startDate}T00:00:00.000Z`;
      const endIso = `${input.endDate}T23:59:59.000Z`;
      if (input.endDate < input.startDate) {
        throw new ApiError(422, "End date cannot precede start date.", "INVALID_DATES");
      }
      const overlaps = store.leaveRequests.some(
        (lr) =>
          lr.doctorId === current.doctorId &&
          (lr.status === "PENDING" || lr.status === "APPROVED") &&
          rangesOverlap(startIso, endIso, lr.startDate, lr.endDate)
      );
      if (overlaps) {
        throw new ApiError(409, "Leave request overlaps an existing pending or approved leave period.", "LEAVE_OVERLAP");
      }
      const now = new Date().toISOString();
      const lr: LeaveRequest = {
        id: newId("leave"),
        doctorId: current.doctorId,
        startDate: startIso,
        endDate: endIso,
        daysRequested: daysInclusive(startIso, endIso),
        status: "PENDING",
        reason: input.reason.trim(),
        reviewedBy: null,
        reviewedAt: null,
        decisionReason: null,
        policyVersion: getGlobalPolicy().version,
        createdAt: now,
        updatedAt: now
      };
      store.leaveRequests.unshift(lr);
      audit(current.user.id, "DOCTOR", "LEAVE_SUBMITTED", "LEAVE_REQUEST", lr.id, `Submitted ${lr.daysRequested}-day leave request.`);
      const admin = store.users.find((u) => u.role === "SUPER_ADMIN");
      if (admin) {
        notify(admin.id, "LEAVE_DECISION", "New leave request", `${current.user.profile.fullName} requested ${lr.daysRequested} day(s) of leave.`, lr.id);
      }
      return enrichLeave(lr);
    },

    async cancelLeaveRequest(leaveId) {
      const current = requireSession(["DOCTOR"]);
      const lr = store.leaveRequests.find((x) => x.id === leaveId && x.doctorId === current.doctorId);
      if (!lr) throw new ApiError(404, "Leave request not found.", "NOT_FOUND");
      if (lr.status !== "PENDING") {
        throw new ApiError(409, "Only pending leave requests can be cancelled by the doctor.", "INVALID_TRANSITION");
      }
      lr.status = "CANCELLED";
      lr.updatedAt = new Date().toISOString();
      audit(current.user.id, "DOCTOR", "LEAVE_CANCELLED", "LEAVE_REQUEST", lr.id, "Doctor cancelled pending leave request.");
      return enrichLeave(lr);
    },

    async createDoctor(input) {
      const current = requireSession(["SUPER_ADMIN"]);
      const email = input.email.trim().toLowerCase();
      if (store.users.some((u) => u.email.toLowerCase() === email)) {
        throw new ApiError(409, "A user account with this email already exists.", "EMAIL_EXISTS");
      }
      if (store.doctors.some((d) => d.licenceRef.toLowerCase() === input.licenceRef.trim().toLowerCase())) {
        throw new ApiError(409, "A doctor with this licence reference already exists.", "LICENCE_EXISTS");
      }
      const now = new Date().toISOString();
      const user: UserAccount = {
        id: newId("usr_doc"),
        email,
        role: "DOCTOR",
        status: "ACTIVE",
        profile: { fullName: input.fullName.trim(), phone: null, dateOfBirth: null, gender: null, bloodGroup: null, allergies: [], emergencyContact: null, address: null },
        mustChangePassword: true,
        createdAt: now,
        updatedAt: now
      };
      store.users.push(user);
      demoPasswords.set(email, "demo1234");
      const doc: Doctor = {
        id: newId("doc"),
        userId: user.id,
        departmentId: input.departmentId,
        speciality: input.speciality.trim(),
        qualifications: input.qualifications.trim(),
        experienceYears: input.experienceYears,
        bio: input.bio.trim(),
        licenceRef: input.licenceRef.trim(),
        consultationFeeMinor: input.consultationFeeMinor,
        currency: input.currency,
        active: true,
        createdAt: now,
        updatedAt: now
      };
      store.doctors.push(doc);
      // Generate sample slots for next 5 days so newly added doctors are immediately bookable
      for (let d = 0; d <= 5; d += 1) {
        for (const [hh, mm] of [[9, 0], [10, 0], [11, 0], [14, 0], [15, 0]] as [number, number][]) {
          const base = new Date();
          const startAt = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + d, hh, mm, 0, 0));
          const endAt = new Date(startAt.getTime() + 30 * 60 * 1000);
          store.appointmentSlots.push({
            id: newId("slot"),
            doctorId: doc.id,
            startAt: startAt.toISOString(),
            endAt: endAt.toISOString(),
            state: "AVAILABLE",
            appointmentId: null
          });
        }
      }
      audit(current.user.id, "SUPER_ADMIN", "DOCTOR_CREATED", "DOCTOR", doc.id, `Provisioned doctor account ${user.profile.fullName}.`);
      return enrichDoctor(doc);
    },

    async updateDoctor(doctorId, patch) {
      const current = requireSession(["SUPER_ADMIN"]);
      const doc = store.doctors.find((d) => d.id === doctorId);
      if (!doc) throw new ApiError(404, "Doctor not found.", "NOT_FOUND");
      Object.assign(doc, patch, { updatedAt: new Date().toISOString() });
      const user = store.users.find((u) => u.id === doc.userId);
      if (user && patch.active !== undefined) {
        user.status = patch.active ? "ACTIVE" : "DISABLED";
        user.updatedAt = new Date().toISOString();
      }
      audit(current.user.id, "SUPER_ADMIN", patch.active === false ? "DOCTOR_DEACTIVATED" : "DOCTOR_UPDATED", "DOCTOR", doc.id, `Updated doctor record (active=${doc.active}).`);
      return enrichDoctor(doc);
    },

    async createDepartment(input) {
      const current = requireSession(["SUPER_ADMIN"]);
      const slug = slugify(input.name);
      if (store.departments.some((d) => d.slug === slug)) {
        throw new ApiError(409, "A department with this name already exists.", "DEPARTMENT_EXISTS");
      }
      const now = new Date().toISOString();
      const dept: Department = {
        id: newId("dept"),
        name: input.name.trim(),
        slug,
        description: input.description.trim(),
        headDoctorId: null,
        active: true,
        createdAt: now,
        updatedAt: now
      };
      store.departments.push(dept);
      audit(current.user.id, "SUPER_ADMIN", "DEPARTMENT_CREATED", "DEPARTMENT", dept.id, `Created department ${dept.name}.`);
      return dept;
    },

    async updateDepartment(departmentId, patch) {
      const current = requireSession(["SUPER_ADMIN"]);
      const dept = store.departments.find((d) => d.id === departmentId);
      if (!dept) throw new ApiError(404, "Department not found.", "NOT_FOUND");
      if (patch.name) {
        const slug = slugify(patch.name);
        if (store.departments.some((d) => d.id !== departmentId && d.slug === slug)) {
          throw new ApiError(409, "Another department already uses this name.", "DEPARTMENT_EXISTS");
        }
        dept.slug = slug;
      }
      Object.assign(dept, patch, { updatedAt: new Date().toISOString() });
      audit(current.user.id, "SUPER_ADMIN", "DEPARTMENT_UPDATED", "DEPARTMENT", dept.id, `Updated department ${dept.name}.`);
      return { ...dept };
    },

    async listAllAppointments(filters) {
      requireSession(["SUPER_ADMIN"]);
      return store.appointments
        .filter((a) => (!filters?.status || a.status === filters.status))
        .filter((a) => (!filters?.departmentId || a.departmentId === filters.departmentId))
        .filter((a) => (!filters?.doctorId || a.doctorId === filters.doctorId))
        .sort((a, b) => a.startAt.localeCompare(b.startAt))
        .map(enrichAppointment);
    },

    async rescheduleAppointment(input) {
      const current = requireSession(["SUPER_ADMIN"]);
      const appt = store.appointments.find((a) => a.id === input.appointmentId);
      if (!appt) throw new ApiError(404, "Appointment not found.", "NOT_FOUND");
      if (appt.status !== "CONFIRMED") {
        throw new ApiError(409, "Only confirmed appointments can be rescheduled.", "INVALID_TRANSITION");
      }
      const newSlot = store.appointmentSlots.find((s) => s.id === input.newSlotId && s.doctorId === appt.doctorId);
      if (!newSlot) throw new ApiError(404, "Target slot not found for this doctor.", "NOT_FOUND");
      if (newSlot.state !== "AVAILABLE") {
        throw new ApiError(409, "Target slot is already reserved or blocked.", "SLOT_CONFLICT");
      }
      const oldSlot = store.appointmentSlots.find((s) => s.id === appt.slotId);
      const now = new Date().toISOString();

      // Atomic swap: claim new slot, update appointment, release old slot
      newSlot.state = "RESERVED";
      newSlot.appointmentId = appt.id;
      if (oldSlot && oldSlot.appointmentId === appt.id) {
        oldSlot.state = "AVAILABLE";
        oldSlot.appointmentId = null;
      }
      appt.rescheduleHistory.push({
        fromSlotId: appt.slotId,
        toSlotId: newSlot.id,
        fromStartAt: appt.startAt,
        toStartAt: newSlot.startAt,
        changedBy: current.user.id,
        changedAt: now,
        reason: input.reason.trim()
      });
      appt.slotId = newSlot.id;
      appt.startAt = newSlot.startAt;
      appt.endAt = newSlot.endAt;
      appt.updatedAt = now;

      audit(current.user.id, "SUPER_ADMIN", "APPOINTMENT_RESCHEDULED", "APPOINTMENT", appt.id, `Rescheduled appointment to ${newSlot.startAt}.`);
      notify(appt.patientId, "RESCHEDULE", "Appointment rescheduled", `Your appointment was moved to a new time slot. Reason: ${input.reason.trim()}`, appt.id);
      const doc = store.doctors.find((d) => d.id === appt.doctorId);
      if (doc) {
        notify(doc.userId, "RESCHEDULE", "Appointment rescheduled", `An assigned appointment was rescheduled by admin.`, appt.id);
      }
      return enrichAppointment(appt);
    },

    async listAllLeave(status) {
      requireSession(["SUPER_ADMIN"]);
      return store.leaveRequests
        .filter((lr) => (!status || lr.status === status))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(enrichLeave);
    },

    async decideLeave(input) {
      const current = requireSession(["SUPER_ADMIN"]);
      const lr = store.leaveRequests.find((x) => x.id === input.leaveId);
      if (!lr) throw new ApiError(404, "Leave request not found.", "NOT_FOUND");
      if (lr.status !== "PENDING") {
        throw new ApiError(409, `Leave request has already been decided (${lr.status}).`, "ALREADY_DECIDED");
      }
      if (!input.reason.trim()) {
        throw new ApiError(422, "A decision reason is required.", "REASON_REQUIRED");
      }

      const policy = getGlobalPolicy();
      if (input.decision === "APPROVED") {
        const used = getUsedLeaveDays(lr.doctorId);
        if (used + lr.daysRequested > policy.allowanceDays) {
          throw new ApiError(
            409,
            `Leave allowance exceeded: ${used} used + ${lr.daysRequested} requested exceeds ${policy.allowanceDays}-day allowance.`,
            "LEAVE_ALLOWANCE_EXCEEDED"
          );
        }
        if (lr.daysRequested > policy.maxConsecutiveDays) {
          throw new ApiError(
            409,
            `Request exceeds maximum consecutive leave limit (${policy.maxConsecutiveDays} days).`,
            "MAX_CONSECUTIVE_EXCEEDED"
          );
        }
        const overlapsApproved = store.leaveRequests.some(
          (other) =>
            other.id !== lr.id &&
            other.doctorId === lr.doctorId &&
            other.status === "APPROVED" &&
            rangesOverlap(lr.startDate, lr.endDate, other.startDate, other.endDate)
        );
        if (overlapsApproved) {
          throw new ApiError(409, "Request overlaps an already approved leave period.", "LEAVE_OVERLAP");
        }
        if (policy.requireConflictResolution) {
          const affected = getAffectedAppointments(lr.doctorId, lr.startDate, lr.endDate);
          if (affected.length > 0) {
            throw new ApiError(
              409,
              `Approval blocked: ${affected.length} confirmed appointment(s) fall within this leave window. Reschedule or cancel them first.`,
              "AFFECTED_APPOINTMENTS_EXIST"
            );
          }
        }
      }

      const now = new Date().toISOString();
      lr.status = input.decision;
      lr.reviewedBy = current.user.id;
      lr.reviewedAt = now;
      lr.decisionReason = input.reason.trim();
      lr.policyVersion = policy.version;
      lr.updatedAt = now;

      audit(
        current.user.id,
        "SUPER_ADMIN",
        input.decision === "APPROVED" ? "LEAVE_APPROVED" : "LEAVE_REJECTED",
        "LEAVE_REQUEST",
        lr.id,
        `${input.decision} ${lr.daysRequested}-day leave request under policy v${policy.version}.`
      );
      const doc = store.doctors.find((d) => d.id === lr.doctorId);
      if (doc) {
        notify(
          doc.userId,
          "LEAVE_DECISION",
          `Leave request ${input.decision.toLowerCase()}`,
          `Admin ${input.decision.toLowerCase()} your leave request. Reason: ${input.reason.trim()}`,
          lr.id
        );
      }
      return enrichLeave(lr);
    },

    async getVisitAnalytics(filters): Promise<VisitAnalytics> {
      requireSession(["SUPER_ADMIN"]);
      const filtered = store.appointments.filter((a) => {
        if (filters?.departmentId && a.departmentId !== filters.departmentId) return false;
        if (filters?.doctorId && a.doctorId !== filters.doctorId) return false;
        if (filters?.fromDate && a.startAt.slice(0, 10) < filters.fromDate) return false;
        if (filters?.toDate && a.startAt.slice(0, 10) > filters.toDate) return false;
        return true;
      });

      const deptMap = new Map<string, number>();
      const docMap = new Map<string, number>();
      const dayMap = new Map<string, number>();

      for (const a of filtered) {
        deptMap.set(a.departmentId, (deptMap.get(a.departmentId) ?? 0) + 1);
        docMap.set(a.doctorId, (docMap.get(a.doctorId) ?? 0) + 1);
        const day = a.startAt.slice(0, 10);
        dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
      }

      return {
        totalVisits: filtered.length,
        confirmedCount: filtered.filter((a) => a.status === "CONFIRMED").length,
        completedCount: filtered.filter((a) => a.status === "COMPLETED").length,
        cancelledCount: filtered.filter((a) => a.status === "CANCELLED").length,
        noShowCount: filtered.filter((a) => a.status === "NO_SHOW").length,
        byDepartment: [...deptMap.entries()]
          .map(([departmentId, count]) => ({
            departmentId,
            departmentName: store.departments.find((d) => d.id === departmentId)?.name ?? departmentId,
            count
          }))
          .sort((a, b) => b.count - a.count),
        byDoctor: [...docMap.entries()]
          .map(([doctorId, count]) => {
            const doc = store.doctors.find((d) => d.id === doctorId);
            const user = doc ? store.users.find((u) => u.id === doc.userId) : undefined;
            const dept = doc ? store.departments.find((d) => d.id === doc.departmentId) : undefined;
            return {
              doctorId,
              doctorName: user?.profile.fullName ?? doctorId,
              departmentName: dept?.name ?? "",
              count
            };
          })
          .sort((a, b) => b.count - a.count),
        byDay: [...dayMap.entries()]
          .map(([date, count]) => ({ date, count }))
          .sort((a, b) => a.date.localeCompare(b.date))
      };
    },

    async listAuditEvents(page = 0, size = 20): Promise<PageResult<AuditEvent>> {
      requireSession(["SUPER_ADMIN"]);
      const start = page * size;
      return {
        items: store.auditEvents.slice(start, start + size),
        total: store.auditEvents.length,
        page,
        size
      };
    },

    async getLeavePolicy() {
      requireSession(["SUPER_ADMIN", "DOCTOR"]);
      return { ...getGlobalPolicy() };
    },

    async updateLeavePolicy(patch) {
      const current = requireSession(["SUPER_ADMIN"]);
      const policy = getGlobalPolicy();
      Object.assign(policy, patch, {
        version: policy.version + 1,
        updatedBy: current.user.id,
        updatedAt: new Date().toISOString()
      });
      audit(current.user.id, "SUPER_ADMIN", "LEAVE_POLICY_UPDATED", "LEAVE_POLICY", policy.id, `Updated leave policy to v${policy.version} (${policy.allowanceDays} days/${policy.period}).`);
      return { ...policy };
    },

    async listNotifications(): Promise<NotificationItem[]> {
      const current = requireSession();
      return store.notifications
        .filter((n) => n.recipientId === current.user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async markNotificationRead(notificationId) {
      const current = requireSession();
      const item = store.notifications.find((n) => n.id === notificationId && n.recipientId === current.user.id);
      if (item && !item.readAt) item.readAt = new Date().toISOString();
    },

    async markAllNotificationsRead() {
      const current = requireSession();
      const now = new Date().toISOString();
      for (const n of store.notifications) {
        if (n.recipientId === current.user.id && !n.readAt) n.readAt = now;
      }
    }
  };
}
