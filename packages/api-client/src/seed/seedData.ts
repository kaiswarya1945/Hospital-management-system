import type {
  Appointment,
  AppointmentSlot,
  AuditEvent,
  AvailabilityException,
  AvailabilityRule,
  Department,
  Doctor,
  Invoice,
  LeavePolicy,
  LeaveRequest,
  NotificationItem,
  Payment,
  Prescription,
  Treatment,
  UserAccount
} from "../types";

export interface DemoStore {
  users: UserAccount[];
  departments: Department[];
  doctors: Doctor[];
  treatments: Treatment[];
  availabilityRules: AvailabilityRule[];
  availabilityExceptions: AvailabilityException[];
  appointmentSlots: AppointmentSlot[];
  appointments: Appointment[];
  leavePolicies: LeavePolicy[];
  leaveRequests: LeaveRequest[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  payments: Payment[];
  auditEvents: AuditEvent[];
  notifications: NotificationItem[];
}

function dayOffsetIso(days: number, hh: number, mm: number): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, hh, mm, 0, 0)).toISOString();
}

export function createSeedStore(): DemoStore {
  const departments: Department[] = [
    { id: "dept_cardio", name: "Cardiology", slug: "cardiology", description: "Heart, vascular diagnostics, arrhythmias, and preventive cardiovascular care.", headDoctorId: "doc_elena", active: true, createdAt: "2026-01-10T08:00:00.000Z", updatedAt: "2026-01-10T08:00:00.000Z" },
    { id: "dept_neuro", name: "Neurology", slug: "neurology", description: "Brain, spine, headache disorders, and peripheral nervous system care.", headDoctorId: "doc_marcus", active: true, createdAt: "2026-01-10T08:00:00.000Z", updatedAt: "2026-01-10T08:00:00.000Z" },
    { id: "dept_ortho", name: "Orthopaedics", slug: "orthopaedics", description: "Musculoskeletal injuries, joint rehabilitation, and sports medicine.", headDoctorId: "doc_priya", active: true, createdAt: "2026-01-10T08:00:00.000Z", updatedAt: "2026-01-10T08:00:00.000Z" },
    { id: "dept_pedia", name: "Paediatrics", slug: "paediatrics", description: "Comprehensive preventive and acute healthcare for infants, children, and teens.", headDoctorId: "doc_david", active: true, createdAt: "2026-01-10T08:00:00.000Z", updatedAt: "2026-01-10T08:00:00.000Z" },
    { id: "dept_derm", name: "Dermatology", slug: "dermatology", description: "Clinical skin evaluations, eczema, allergy testing, and dermatologic care.", headDoctorId: "doc_sophia", active: true, createdAt: "2026-01-10T08:00:00.000Z", updatedAt: "2026-01-10T08:00:00.000Z" },
    { id: "dept_genmed", name: "General Medicine", slug: "general-medicine", description: "Primary care consultations, chronic condition management, and annual wellness.", headDoctorId: null, active: true, createdAt: "2026-01-10T08:00:00.000Z", updatedAt: "2026-01-10T08:00:00.000Z" }
  ];

  const users: UserAccount[] = [
    {
      id: "usr_admin_1",
      email: "admin@carepoint.example",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      profile: { fullName: "Hannah Mercer", phone: "+1-555-0100", dateOfBirth: null, gender: null, bloodGroup: null, allergies: [], emergencyContact: null, address: "CarePoint Hospital HQ" },
      mustChangePassword: false,
      createdAt: "2026-01-05T08:00:00.000Z",
      updatedAt: "2026-01-05T08:00:00.000Z"
    },
    {
      id: "usr_doc_elena",
      email: "elena.rossi@carepoint.example",
      role: "DOCTOR",
      status: "ACTIVE",
      profile: { fullName: "Dr. Elena Rossi", phone: "+1-555-0111", dateOfBirth: "1982-04-12", gender: "Female", bloodGroup: "A+", allergies: [], emergencyContact: null, address: "Wing A, Floor 3" },
      createdAt: "2026-01-10T09:00:00.000Z",
      updatedAt: "2026-01-10T09:00:00.000Z"
    },
    {
      id: "usr_doc_marcus",
      email: "marcus.chen@carepoint.example",
      role: "DOCTOR",
      status: "ACTIVE",
      profile: { fullName: "Dr. Marcus Chen", phone: "+1-555-0112", dateOfBirth: "1979-09-23", gender: "Male", bloodGroup: "O+", allergies: [], emergencyContact: null, address: "Wing B, Floor 2" },
      createdAt: "2026-01-10T09:10:00.000Z",
      updatedAt: "2026-01-10T09:10:00.000Z"
    },
    {
      id: "usr_doc_priya",
      email: "priya.nair@carepoint.example",
      role: "DOCTOR",
      status: "ACTIVE",
      profile: { fullName: "Dr. Priya Nair", phone: "+1-555-0113", dateOfBirth: "1985-06-30", gender: "Female", bloodGroup: "B+", allergies: [], emergencyContact: null, address: "Wing C, Floor 1" },
      createdAt: "2026-01-10T09:20:00.000Z",
      updatedAt: "2026-01-10T09:20:00.000Z"
    },
    {
      id: "usr_doc_david",
      email: "david.okafor@carepoint.example",
      role: "DOCTOR",
      status: "ACTIVE",
      profile: { fullName: "Dr. David Okafor", phone: "+1-555-0114", dateOfBirth: "1980-11-08", gender: "Male", bloodGroup: "O-", allergies: [], emergencyContact: null, address: "Wing D, Floor 2" },
      createdAt: "2026-01-10T09:30:00.000Z",
      updatedAt: "2026-01-10T09:30:00.000Z"
    },
    {
      id: "usr_doc_sophia",
      email: "sophia.lind@carepoint.example",
      role: "DOCTOR",
      status: "ACTIVE",
      profile: { fullName: "Dr. Sophia Lind", phone: "+1-555-0115", dateOfBirth: "1987-02-17", gender: "Female", bloodGroup: "AB+", allergies: [], emergencyContact: null, address: "Wing A, Floor 1" },
      createdAt: "2026-01-10T09:40:00.000Z",
      updatedAt: "2026-01-10T09:40:00.000Z"
    },
    {
      id: "usr_pat_maya",
      email: "maya.patel@example.com",
      role: "PATIENT",
      status: "ACTIVE",
      profile: { fullName: "Maya Patel", phone: "+1-555-0201", dateOfBirth: "1994-07-14", gender: "Female", bloodGroup: "O+", allergies: ["Penicillin"], emergencyContact: "Rohan Patel (+1-555-0299)", address: "42 Harbor View Rd" },
      createdAt: "2026-02-01T10:00:00.000Z",
      updatedAt: "2026-02-01T10:00:00.000Z"
    },
    {
      id: "usr_pat_liam",
      email: "liam.gomez@example.com",
      role: "PATIENT",
      status: "ACTIVE",
      profile: { fullName: "Liam Gomez", phone: "+1-555-0202", dateOfBirth: "1989-03-21", gender: "Male", bloodGroup: "A-", allergies: [], emergencyContact: "Clara Gomez (+1-555-0288)", address: "118 Maple Street" },
      createdAt: "2026-02-02T11:30:00.000Z",
      updatedAt: "2026-02-02T11:30:00.000Z"
    },
    {
      id: "usr_pat_ava",
      email: "ava.brooks@example.com",
      role: "PATIENT",
      status: "ACTIVE",
      profile: { fullName: "Ava Brooks", phone: "+1-555-0203", dateOfBirth: "1998-12-03", gender: "Female", bloodGroup: "B+", allergies: ["Latex"], emergencyContact: "Noah Brooks (+1-555-0277)", address: "79 Cedar Lane" },
      createdAt: "2026-02-05T14:15:00.000Z",
      updatedAt: "2026-02-05T14:15:00.000Z"
    }
  ];

  const doctors: Doctor[] = [
    { id: "doc_elena", userId: "usr_doc_elena", departmentId: "dept_cardio", speciality: "Interventional Cardiology", qualifications: "MD, FACC", experienceYears: 14, bio: "Specialises in non-invasive cardiac imaging, hypertension management, and preventive heart health.", licenceRef: "MED-CARD-2041", consultationFeeMinor: 16000, currency: "USD", active: true, createdAt: "2026-01-10T09:00:00.000Z", updatedAt: "2026-01-10T09:00:00.000Z" },
    { id: "doc_marcus", userId: "usr_doc_marcus", departmentId: "dept_neuro", speciality: "Clinical Neurology", qualifications: "MD, PhD", experienceYears: 16, bio: "Focuses on migraine therapy, sleep neurology, and evidence-based peripheral nerve diagnostics.", licenceRef: "MED-NEUR-1884", consultationFeeMinor: 17500, currency: "USD", active: true, createdAt: "2026-01-10T09:10:00.000Z", updatedAt: "2026-01-10T09:10:00.000Z" },
    { id: "doc_priya", userId: "usr_doc_priya", departmentId: "dept_ortho", speciality: "Sports Orthopaedics", qualifications: "MS Ortho, FRCS", experienceYears: 11, bio: "Treats ligament injuries, joint pain, and post-operative rehabilitation plans.", licenceRef: "MED-ORTH-3109", consultationFeeMinor: 14500, currency: "USD", active: true, createdAt: "2026-01-10T09:20:00.000Z", updatedAt: "2026-01-10T09:20:00.000Z" },
    { id: "doc_david", userId: "usr_doc_david", departmentId: "dept_pedia", speciality: "General Paediatrics", qualifications: "MD, FAAP", experienceYears: 13, bio: "Dedicated to childhood immunisation, developmental screenings, and family-centred care.", licenceRef: "MED-PED-2275", consultationFeeMinor: 12000, currency: "USD", active: true, createdAt: "2026-01-10T09:30:00.000Z", updatedAt: "2026-01-10T09:30:00.000Z" },
    { id: "doc_sophia", userId: "usr_doc_sophia", departmentId: "dept_derm", speciality: "Medical Dermatology", qualifications: "MD, FAAD", experienceYears: 9, bio: "Provides clinical skin exams, chronic dermatitis management, and allergy care.", licenceRef: "MED-DERM-4022", consultationFeeMinor: 13500, currency: "USD", active: true, createdAt: "2026-01-10T09:40:00.000Z", updatedAt: "2026-01-10T09:40:00.000Z" }
  ];

  const treatments: Treatment[] = [
    { id: "trt_ecg", name: "12-Lead ECG & Cardiac Review", departmentId: "dept_cardio", description: "Resting electrocardiogram with cardiologist interpretation and follow-up plan.", durationMinutes: 30, priceMinor: 11000, currency: "USD", active: true },
    { id: "trt_echo", name: "Echocardiogram Screening", departmentId: "dept_cardio", description: "Non-invasive ultrasound evaluation of heart valves and chamber function.", durationMinutes: 60, priceMinor: 28000, currency: "USD", active: true },
    { id: "trt_migraine", name: "Migraine & Headache Assessment", departmentId: "dept_neuro", description: "Structured neurological consultation and preventive management protocol.", durationMinutes: 30, priceMinor: 15000, currency: "USD", active: true },
    { id: "trt_joint", name: "Joint Mobility Evaluation", departmentId: "dept_ortho", description: "Targeted orthopaedic assessment for knee, shoulder, or ankle discomfort.", durationMinutes: 30, priceMinor: 14000, currency: "USD", active: true },
    { id: "trt_wellchild", name: "Well-Child Developmental Check", departmentId: "dept_pedia", description: "Routine growth tracking, vision/hearing screen, and guidance for parents.", durationMinutes: 30, priceMinor: 9500, currency: "USD", active: true },
    { id: "trt_skinmap", name: "Full-Body Skin Examination", departmentId: "dept_derm", description: "Preventive dermatology screening for lesions, moles, and chronic skin conditions.", durationMinutes: 30, priceMinor: 12500, currency: "USD", active: true }
  ];

  const availabilityRules: AvailabilityRule[] = [];
  for (const doc of doctors) {
    for (const weekday of [1, 2, 3, 4, 5]) {
      availabilityRules.push({
        id: `rule_${doc.id}_d${weekday}`,
        doctorId: doc.id,
        weekday,
        startLocal: "09:00",
        endLocal: "16:30",
        timezone: "UTC",
        slotDurationMinutes: 30,
        active: true
      });
    }
  }

  const availabilityExceptions: AvailabilityException[] = [
    {
      id: "exc_elena_1",
      doctorId: "doc_elena",
      startAt: dayOffsetIso(4, 13, 0),
      endAt: dayOffsetIso(4, 15, 0),
      reason: "Hospital cardiology grand rounds",
      createdAt: dayOffsetIso(-2, 10, 0)
    }
  ];

  const appointmentSlots: AppointmentSlot[] = [];
  const slotTimes: [number, number][] = [
    [9, 0], [9, 30], [10, 0], [10, 30], [11, 0], [11, 30],
    [14, 0], [14, 30], [15, 0], [15, 30]
  ];

  for (const doc of doctors) {
    for (let d = -2; d <= 5; d += 1) {
      for (const [hh, mm] of slotTimes) {
        const startAt = dayOffsetIso(d, hh, mm);
        const endAt = new Date(new Date(startAt).getTime() + 30 * 60 * 1000).toISOString();
        appointmentSlots.push({
          id: `slot_${doc.id}_d${d}_${String(hh).padStart(2, "0")}${String(mm).padStart(2, "0")}`,
          doctorId: doc.id,
          startAt,
          endAt,
          state: "AVAILABLE",
          appointmentId: null
        });
      }
    }
  }

  const reserve = (slotId: string, appointmentId: string) => {
    const slot = appointmentSlots.find((s) => s.id === slotId)!;
    slot.state = "RESERVED";
    slot.appointmentId = appointmentId;
    return slot;
  };

  const s1 = reserve("slot_doc_elena_d-2_0930", "appt_101");
  const s2 = reserve("slot_doc_marcus_d-1_1030", "appt_102");
  const s3 = reserve("slot_doc_elena_d0_1000", "appt_103");
  const s4 = reserve("slot_doc_elena_d2_1030", "appt_104");
  const s5 = reserve("slot_doc_priya_d3_1400", "appt_105");
  const s6 = reserve("slot_doc_sophia_d1_1100", "appt_106");

  const appointments: Appointment[] = [
    { id: "appt_101", patientId: "usr_pat_maya", doctorId: "doc_elena", departmentId: "dept_cardio", treatmentId: "trt_ecg", slotId: s1.id, startAt: s1.startAt, endAt: s1.endAt, status: "COMPLETED", reason: "Routine blood pressure & ECG follow-up", clinicalNotes: "Resting ECG within normal limits. Encouraged home BP log for 4 weeks.", rescheduleHistory: [], createdAt: dayOffsetIso(-7, 9, 0), updatedAt: dayOffsetIso(-2, 10, 5) },
    { id: "appt_102", patientId: "usr_pat_liam", doctorId: "doc_marcus", departmentId: "dept_neuro", treatmentId: "trt_migraine", slotId: s2.id, startAt: s2.startAt, endAt: s2.endAt, status: "COMPLETED", reason: "Recurring afternoon migraines", clinicalNotes: "Discussed trigger diary and preventive options.", rescheduleHistory: [], createdAt: dayOffsetIso(-6, 12, 0), updatedAt: dayOffsetIso(-1, 11, 10) },
    { id: "appt_103", patientId: "usr_pat_maya", doctorId: "doc_elena", departmentId: "dept_cardio", treatmentId: "trt_ecg", slotId: s3.id, startAt: s3.startAt, endAt: s3.endAt, status: "CONFIRMED", reason: "Review 4-week blood pressure log", clinicalNotes: null, rescheduleHistory: [], createdAt: dayOffsetIso(-3, 8, 30), updatedAt: dayOffsetIso(-3, 8, 30) },
    { id: "appt_104", patientId: "usr_pat_ava", doctorId: "doc_elena", departmentId: "dept_cardio", treatmentId: "trt_echo", slotId: s4.id, startAt: s4.startAt, endAt: s4.endAt, status: "CONFIRMED", reason: "Annual cardiac wellness consultation", clinicalNotes: null, rescheduleHistory: [], createdAt: dayOffsetIso(-2, 15, 0), updatedAt: dayOffsetIso(-2, 15, 0) },
    { id: "appt_105", patientId: "usr_pat_liam", doctorId: "doc_priya", departmentId: "dept_ortho", treatmentId: "trt_joint", slotId: s5.id, startAt: s5.startAt, endAt: s5.endAt, status: "CONFIRMED", reason: "Right knee stiffness after running", clinicalNotes: null, rescheduleHistory: [], createdAt: dayOffsetIso(-1, 16, 0), updatedAt: dayOffsetIso(-1, 16, 0) },
    { id: "appt_106", patientId: "usr_pat_maya", doctorId: "doc_sophia", departmentId: "dept_derm", treatmentId: "trt_skinmap", slotId: s6.id, startAt: s6.startAt, endAt: s6.endAt, status: "CONFIRMED", reason: "Seasonal dermatitis check", clinicalNotes: null, rescheduleHistory: [], createdAt: dayOffsetIso(-1, 9, 45), updatedAt: dayOffsetIso(-1, 9, 45) }
  ];

  const leavePolicies: LeavePolicy[] = [
    {
      id: "policy_global_default",
      scope: "GLOBAL",
      doctorId: null,
      allowanceDays: 18,
      period: "ANNUAL",
      requireConflictResolution: true,
      maxConsecutiveDays: 10,
      version: 1,
      updatedBy: "usr_admin_1",
      updatedAt: "2026-01-05T08:00:00.000Z"
    }
  ];

  const leaveRequests: LeaveRequest[] = [
    { id: "leave_201", doctorId: "doc_elena", startDate: dayOffsetIso(2, 0, 0), endDate: dayOffsetIso(3, 23, 59), daysRequested: 2, status: "PENDING", reason: "Attending regional cardiology symposium", reviewedBy: null, reviewedAt: null, decisionReason: null, policyVersion: 1, createdAt: dayOffsetIso(-1, 10, 0), updatedAt: dayOffsetIso(-1, 10, 0) },
    { id: "leave_202", doctorId: "doc_david", startDate: dayOffsetIso(10, 0, 0), endDate: dayOffsetIso(12, 23, 59), daysRequested: 3, status: "APPROVED", reason: "Scheduled family travel", reviewedBy: "usr_admin_1", reviewedAt: dayOffsetIso(-2, 14, 0), decisionReason: "Within annual allowance; no conflicting appointments.", policyVersion: 1, createdAt: dayOffsetIso(-5, 9, 0), updatedAt: dayOffsetIso(-2, 14, 0) },
    { id: "leave_203", doctorId: "doc_marcus", startDate: dayOffsetIso(14, 0, 0), endDate: dayOffsetIso(15, 23, 59), daysRequested: 2, status: "PENDING", reason: "Academic neurology workshop", reviewedBy: null, reviewedAt: null, decisionReason: null, policyVersion: 1, createdAt: dayOffsetIso(-1, 13, 15), updatedAt: dayOffsetIso(-1, 13, 15) }
  ];

  const prescriptions: Prescription[] = [
    {
      id: "rx_301",
      appointmentId: "appt_101",
      patientId: "usr_pat_maya",
      doctorId: "doc_elena",
      parentPrescriptionId: null,
      amendmentReason: null,
      medications: [{ name: "Example medication (synthetic)", dosage: "As prescribed", route: "Oral", frequency: "Once daily", durationDays: 30, notes: "Synthetic seed record — not medical advice" }],
      instructions: "Continue daily home blood pressure log and return for scheduled follow-up.",
      issuedAt: dayOffsetIso(-2, 10, 15),
      revision: 1,
      immutable: true
    },
    {
      id: "rx_302",
      appointmentId: "appt_102",
      patientId: "usr_pat_liam",
      doctorId: "doc_marcus",
      parentPrescriptionId: null,
      amendmentReason: null,
      medications: [{ name: "Example preventive agent (synthetic)", dosage: "As prescribed", route: "Oral", frequency: "At bedtime", durationDays: 14, notes: "Synthetic seed record — not medical advice" }],
      instructions: "Maintain hydration, track headache frequency, and report side effects.",
      issuedAt: dayOffsetIso(-1, 11, 20),
      revision: 1,
      immutable: true
    }
  ];

  const invoices: Invoice[] = [
    { id: "inv_401", patientId: "usr_pat_maya", appointmentId: "appt_101", description: "12-Lead ECG & Cardiac Review — Dr. Elena Rossi", amountMinor: 16000, currency: "USD", status: "PAID", issuedAt: dayOffsetIso(-2, 10, 30), paidAt: dayOffsetIso(-2, 12, 15) },
    { id: "inv_402", patientId: "usr_pat_maya", appointmentId: "appt_103", description: "Follow-up Consultation — Dr. Elena Rossi", amountMinor: 16000, currency: "USD", status: "DUE", issuedAt: dayOffsetIso(-3, 8, 30), paidAt: null },
    { id: "inv_403", patientId: "usr_pat_liam", appointmentId: "appt_102", description: "Migraine & Headache Assessment — Dr. Marcus Chen", amountMinor: 17500, currency: "USD", status: "DUE", issuedAt: dayOffsetIso(-1, 11, 30), paidAt: null }
  ];

  const payments: Payment[] = [
    { id: "pay_501", invoiceId: "inv_401", patientId: "usr_pat_maya", providerRef: "SANDBOX-PAY-2026-0001", method: "SIMULATED", status: "SUCCEEDED", amountMinor: 16000, currency: "USD", createdAt: dayOffsetIso(-2, 12, 15) }
  ];

  const auditEvents: AuditEvent[] = [
    { id: "aud_601", actorId: "usr_pat_maya", actorRole: "PATIENT", action: "APPOINTMENT_BOOKED", entityType: "APPOINTMENT", entityId: "appt_103", at: dayOffsetIso(-3, 8, 30), summary: "Booked cardiology follow-up slot with Dr. Elena Rossi." },
    { id: "aud_602", actorId: "usr_doc_elena", actorRole: "DOCTOR", action: "PRESCRIPTION_ISSUED", entityType: "PRESCRIPTION", entityId: "rx_301", at: dayOffsetIso(-2, 10, 15), summary: "Issued prescription revision 1 for appointment appt_101 (clinical details redacted)." },
    { id: "aud_603", actorId: "usr_admin_1", actorRole: "SUPER_ADMIN", action: "LEAVE_APPROVED", entityType: "LEAVE_REQUEST", entityId: "leave_202", at: dayOffsetIso(-2, 14, 0), summary: "Approved 3-day leave request for Dr. David Okafor under policy v1." },
    { id: "aud_604", actorId: "usr_doc_elena", actorRole: "DOCTOR", action: "LEAVE_SUBMITTED", entityType: "LEAVE_REQUEST", entityId: "leave_201", at: dayOffsetIso(-1, 10, 0), summary: "Submitted 2-day leave request pending admin review." }
  ];

  const notifications: NotificationItem[] = [
    { id: "not_701", recipientId: "usr_pat_maya", type: "BOOKING", title: "Appointment confirmed", message: "Your cardiology follow-up with Dr. Elena Rossi is confirmed for today.", relatedEntityId: "appt_103", createdAt: dayOffsetIso(-3, 8, 30), readAt: null },
    { id: "not_702", recipientId: "usr_pat_maya", type: "PRESCRIPTION", title: "New prescription available", message: "Dr. Elena Rossi issued a prescription for your completed visit.", relatedEntityId: "rx_301", createdAt: dayOffsetIso(-2, 10, 15), readAt: null },
    { id: "not_703", recipientId: "usr_doc_david", type: "LEAVE_DECISION", title: "Leave request approved", message: "Your 3-day leave request was approved by administration.", relatedEntityId: "leave_202", createdAt: dayOffsetIso(-2, 14, 0), readAt: null },
    { id: "not_704", recipientId: "usr_admin_1", type: "LEAVE_DECISION", title: "Pending leave request", message: "Dr. Elena Rossi submitted a 2-day leave request affecting upcoming appointment(s).", relatedEntityId: "leave_201", createdAt: dayOffsetIso(-1, 10, 0), readAt: null }
  ];

  return {
    users,
    departments,
    doctors,
    treatments,
    availabilityRules,
    availabilityExceptions,
    appointmentSlots,
    appointments,
    leavePolicies,
    leaveRequests,
    prescriptions,
    invoices,
    payments,
    auditEvents,
    notifications
  };
}
