/**
 * 03-indexes.js
 * --------------------------------------------------------------------------
 * Creates all unique constraints, compound query indexes, and operational
 * indexes defined in docs/spec.md section 7.
 * Safe to run repeatedly (MongoDB createIndex is idempotent).
 */

(function setupIndexes() {
const DB_NAME = (typeof process !== "undefined" && process.env?.MONGO_DB_NAME) || "smart_hospital";
const targetDb = db.getSiblingDB(DB_NAME);

// users: unique normalised email + role lookup
targetDb.users.createIndex(
  { email: 1 },
  { name: "ux_users_email", unique: true, collation: { locale: "en", strength: 2 } }
);
targetDb.users.createIndex({ role: 1, status: 1 }, { name: "ix_users_role_status" });

// departments: unique slug
targetDb.departments.createIndex({ slug: 1 }, { name: "ux_departments_slug", unique: true });
targetDb.departments.createIndex({ active: 1, name: 1 }, { name: "ix_departments_active_name" });

// doctors: unique userId + indexed department/speciality
targetDb.doctors.createIndex({ userId: 1 }, { name: "ux_doctors_userId", unique: true });
targetDb.doctors.createIndex({ licenceRef: 1 }, { name: "ux_doctors_licenceRef", unique: true });
targetDb.doctors.createIndex({ departmentId: 1, active: 1 }, { name: "ix_doctors_department_active" });
targetDb.doctors.createIndex({ speciality: 1, active: 1 }, { name: "ix_doctors_speciality_active" });

// treatments: indexed department
targetDb.treatments.createIndex({ departmentId: 1, active: 1 }, { name: "ix_treatments_department_active" });

// availability_rules
targetDb.availability_rules.createIndex(
  { doctorId: 1, weekday: 1, active: 1 },
  { name: "ix_availability_rules_doctor_weekday" }
);

// availability_exceptions: indexed doctor/date
targetDb.availability_exceptions.createIndex(
  { doctorId: 1, startAt: 1, endAt: 1 },
  { name: "ix_availability_exceptions_doctor_window" }
);

// appointment_slots: CRITICAL uniqueness guarantee preventing double booking
targetDb.appointment_slots.createIndex(
  { doctorId: 1, startAt: 1 },
  { name: "ux_appointment_slots_doctor_startAt", unique: true }
);
targetDb.appointment_slots.createIndex(
  { doctorId: 1, state: 1, startAt: 1 },
  { name: "ix_appointment_slots_doctor_state_startAt" }
);

// appointments: indexed patient/doctor/department/date
targetDb.appointments.createIndex({ patientId: 1, startAt: -1 }, { name: "ix_appointments_patient_date" });
targetDb.appointments.createIndex({ doctorId: 1, startAt: 1 }, { name: "ix_appointments_doctor_date" });
targetDb.appointments.createIndex({ departmentId: 1, startAt: -1 }, { name: "ix_appointments_department_date" });
targetDb.appointments.createIndex({ status: 1, startAt: 1 }, { name: "ix_appointments_status_date" });
targetDb.appointments.createIndex({ slotId: 1 }, { name: "ix_appointments_slotId" });

// leave_requests: indexed doctor/status/dates
targetDb.leave_requests.createIndex(
  { doctorId: 1, status: 1, startDate: 1 },
  { name: "ix_leave_requests_doctor_status_start" }
);
targetDb.leave_requests.createIndex(
  { status: 1, createdAt: -1 },
  { name: "ix_leave_requests_status_created" }
);

// leave_policies
targetDb.leave_policies.createIndex({ scope: 1, doctorId: 1 }, { name: "ix_leave_policies_scope_doctor" });

// prescriptions: immutable revisions linked to appointment/patient/doctor
targetDb.prescriptions.createIndex(
  { appointmentId: 1, revision: -1 },
  { name: "ux_prescriptions_appointment_revision", unique: true }
);
targetDb.prescriptions.createIndex({ patientId: 1, issuedAt: -1 }, { name: "ix_prescriptions_patient_issued" });
targetDb.prescriptions.createIndex({ doctorId: 1, issuedAt: -1 }, { name: "ix_prescriptions_doctor_issued" });

// invoices: indexed patient/date
targetDb.invoices.createIndex({ patientId: 1, issuedAt: -1 }, { name: "ix_invoices_patient_issued" });
targetDb.invoices.createIndex({ appointmentId: 1 }, { name: "ix_invoices_appointmentId" });
targetDb.invoices.createIndex({ status: 1, issuedAt: -1 }, { name: "ix_invoices_status_issued" });

// payments: unique provider reference / idempotency key
targetDb.payments.createIndex({ providerRef: 1 }, { name: "ux_payments_providerRef", unique: true });
targetDb.payments.createIndex({ invoiceId: 1, createdAt: -1 }, { name: "ix_payments_invoice_created" });

// audit_events: append-only chronological queries
targetDb.audit_events.createIndex({ at: -1 }, { name: "ix_audit_events_at_desc" });
targetDb.audit_events.createIndex({ entityType: 1, entityId: 1, at: -1 }, { name: "ix_audit_events_entity" });
targetDb.audit_events.createIndex({ actorId: 1, at: -1 }, { name: "ix_audit_events_actor" });

// notifications: indexed recipient/date + unread filter
targetDb.notifications.createIndex({ recipientId: 1, createdAt: -1 }, { name: "ix_notifications_recipient_date" });
targetDb.notifications.createIndex({ recipientId: 1, readAt: 1 }, { name: "ix_notifications_recipient_unread" });

print("[shms-db] All MongoDB indexes ensured successfully.");
})();
