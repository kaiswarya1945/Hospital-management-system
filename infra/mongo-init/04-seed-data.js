/**
 * 04-seed-data.js
 * --------------------------------------------------------------------------
 * Idempotent synthetic development seed data matching docs/spec.md & docs/PRD.md.
 *
 * SECURITY NOTICE:
 * - Synthetic data ONLY — zero real patient information.
 * - Placeholder BCrypt-format hashes only (no plaintext passwords committed).
 *   When a real backend is added, bootstrap real dev credentials via environment
 *   variables and enforce password change on first login.
 */

(function seedSyntheticData() {
const DB_NAME = (typeof process !== "undefined" && process.env?.MONGO_DB_NAME) || "smart_hospital";
const targetDb = db.getSiblingDB(DB_NAME);

function iso(dateStr) {
  return new Date(dateStr);
}

// Placeholder non-functional BCrypt hashes for synthetic seed users
const PLACEHOLDER_HASH = "$2b$12$SYNTHETICDEVONLYPLACEHOLDERHASH0000000000000000000000";

function upsertMany(collectionName, docs) {
  const col = targetDb.getCollection(collectionName);
  let count = 0;
  for (const doc of docs) {
    col.updateOne({ _id: doc._id }, { $setOnInsert: doc }, { upsert: true });
    count += 1;
  }
  print(`[shms-db] Seeded ${collectionName}: ${count} synthetic record(s) (idempotent)`);
}

// Anchor seed dates relative to UTC today so slots & appointments feel current
const now = new Date();
function dayOffset(days, hh, mm) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, hh, mm, 0, 0));
  return d;
}

const departments = [
  { _id: "dept_cardio", name: "Cardiology", slug: "cardiology", description: "Heart, vascular diagnostics, arrhythmias, and preventive cardiovascular care.", headDoctorId: "doc_elena", active: true, createdAt: iso("2026-01-10T08:00:00Z"), updatedAt: iso("2026-01-10T08:00:00Z") },
  { _id: "dept_neuro", name: "Neurology", slug: "neurology", description: "Brain, spine, headache disorders, and peripheral nervous system care.", headDoctorId: "doc_marcus", active: true, createdAt: iso("2026-01-10T08:00:00Z"), updatedAt: iso("2026-01-10T08:00:00Z") },
  { _id: "dept_ortho", name: "Orthopaedics", slug: "orthopaedics", description: "Musculoskeletal injuries, joint rehabilitation, and sports medicine.", headDoctorId: "doc_priya", active: true, createdAt: iso("2026-01-10T08:00:00Z"), updatedAt: iso("2026-01-10T08:00:00Z") },
  { _id: "dept_pedia", name: "Paediatrics", slug: "paediatrics", description: "Comprehensive preventive and acute healthcare for infants, children, and teens.", headDoctorId: "doc_david", active: true, createdAt: iso("2026-01-10T08:00:00Z"), updatedAt: iso("2026-01-10T08:00:00Z") },
  { _id: "dept_derm", name: "Dermatology", slug: "dermatology", description: "Clinical skin evaluations, eczema, allergy testing, and dermatologic care.", headDoctorId: "doc_sophia", active: true, createdAt: iso("2026-01-10T08:00:00Z"), updatedAt: iso("2026-01-10T08:00:00Z") },
  { _id: "dept_genmed", name: "General Medicine", slug: "general-medicine", description: "Primary care consultations, chronic condition management, and annual wellness.", headDoctorId: null, active: true, createdAt: iso("2026-01-10T08:00:00Z"), updatedAt: iso("2026-01-10T08:00:00Z") }
];

const users = [
  {
    _id: "usr_admin_1",
    email: "admin@carepoint.example",
    passwordHash: PLACEHOLDER_HASH,
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    profile: { fullName: "Hannah Mercer", phone: "+1-555-0100", dateOfBirth: null, gender: null, bloodGroup: null, allergies: [], emergencyContact: null, address: "CarePoint Hospital HQ" },
    mustChangePassword: true,
    createdAt: iso("2026-01-05T08:00:00Z"),
    updatedAt: iso("2026-01-05T08:00:00Z"),
    version: 1
  },
  {
    _id: "usr_doc_elena",
    email: "elena.rossi@carepoint.example",
    passwordHash: PLACEHOLDER_HASH,
    role: "DOCTOR",
    status: "ACTIVE",
    profile: { fullName: "Dr. Elena Rossi", phone: "+1-555-0111", dateOfBirth: "1982-04-12", gender: "Female", bloodGroup: "A+", allergies: [], emergencyContact: null, address: "Wing A, Floor 3" },
    mustChangePassword: false,
    createdAt: iso("2026-01-10T09:00:00Z"),
    updatedAt: iso("2026-01-10T09:00:00Z"),
    version: 1
  },
  {
    _id: "usr_doc_marcus",
    email: "marcus.chen@carepoint.example",
    passwordHash: PLACEHOLDER_HASH,
    role: "DOCTOR",
    status: "ACTIVE",
    profile: { fullName: "Dr. Marcus Chen", phone: "+1-555-0112", dateOfBirth: "1979-09-23", gender: "Male", bloodGroup: "O+", allergies: [], emergencyContact: null, address: "Wing B, Floor 2" },
    mustChangePassword: false,
    createdAt: iso("2026-01-10T09:10:00Z"),
    updatedAt: iso("2026-01-10T09:10:00Z"),
    version: 1
  },
  {
    _id: "usr_doc_priya",
    email: "priya.nair@carepoint.example",
    passwordHash: PLACEHOLDER_HASH,
    role: "DOCTOR",
    status: "ACTIVE",
    profile: { fullName: "Dr. Priya Nair", phone: "+1-555-0113", dateOfBirth: "1985-06-30", gender: "Female", bloodGroup: "B+", allergies: [], emergencyContact: null, address: "Wing C, Floor 1" },
    mustChangePassword: false,
    createdAt: iso("2026-01-10T09:20:00Z"),
    updatedAt: iso("2026-01-10T09:20:00Z"),
    version: 1
  },
  {
    _id: "usr_doc_david",
    email: "david.okafor@carepoint.example",
    passwordHash: PLACEHOLDER_HASH,
    role: "DOCTOR",
    status: "ACTIVE",
    profile: { fullName: "Dr. David Okafor", phone: "+1-555-0114", dateOfBirth: "1980-11-08", gender: "Male", bloodGroup: "O-", allergies: [], emergencyContact: null, address: "Wing D, Floor 2" },
    mustChangePassword: false,
    createdAt: iso("2026-01-10T09:30:00Z"),
    updatedAt: iso("2026-01-10T09:30:00Z"),
    version: 1
  },
  {
    _id: "usr_doc_sophia",
    email: "sophia.lind@carepoint.example",
    passwordHash: PLACEHOLDER_HASH,
    role: "DOCTOR",
    status: "ACTIVE",
    profile: { fullName: "Dr. Sophia Lind", phone: "+1-555-0115", dateOfBirth: "1987-02-17", gender: "Female", bloodGroup: "AB+", allergies: [], emergencyContact: null, address: "Wing A, Floor 1" },
    mustChangePassword: false,
    createdAt: iso("2026-01-10T09:40:00Z"),
    updatedAt: iso("2026-01-10T09:40:00Z"),
    version: 1
  },
  {
    _id: "usr_pat_maya",
    email: "maya.patel@example.com",
    passwordHash: PLACEHOLDER_HASH,
    role: "PATIENT",
    status: "ACTIVE",
    profile: { fullName: "Maya Patel", phone: "+1-555-0201", dateOfBirth: "1994-07-14", gender: "Female", bloodGroup: "O+", allergies: ["Penicillin"], emergencyContact: "Rohan Patel (+1-555-0299)", address: "42 Harbor View Rd" },
    mustChangePassword: false,
    createdAt: iso("2026-02-01T10:00:00Z"),
    updatedAt: iso("2026-02-01T10:00:00Z"),
    version: 1
  },
  {
    _id: "usr_pat_liam",
    email: "liam.gomez@example.com",
    passwordHash: PLACEHOLDER_HASH,
    role: "PATIENT",
    status: "ACTIVE",
    profile: { fullName: "Liam Gomez", phone: "+1-555-0202", dateOfBirth: "1989-03-21", gender: "Male", bloodGroup: "A-", allergies: [], emergencyContact: "Clara Gomez (+1-555-0288)", address: "118 Maple Street" },
    mustChangePassword: false,
    createdAt: iso("2026-02-02T11:30:00Z"),
    updatedAt: iso("2026-02-02T11:30:00Z"),
    version: 1
  },
  {
    _id: "usr_pat_ava",
    email: "ava.brooks@example.com",
    passwordHash: PLACEHOLDER_HASH,
    role: "PATIENT",
    status: "ACTIVE",
    profile: { fullName: "Ava Brooks", phone: "+1-555-0203", dateOfBirth: "1998-12-03", gender: "Female", bloodGroup: "B+", allergies: ["Latex"], emergencyContact: "Noah Brooks (+1-555-0277)", address: "79 Cedar Lane" },
    mustChangePassword: false,
    createdAt: iso("2026-02-05T14:15:00Z"),
    updatedAt: iso("2026-02-05T14:15:00Z"),
    version: 1
  }
];

const doctors = [
  { _id: "doc_elena", userId: "usr_doc_elena", departmentId: "dept_cardio", speciality: "Interventional Cardiology", qualifications: "MD, FACC", experienceYears: 14, bio: "Specialises in non-invasive cardiac imaging, hypertension management, and preventive heart health.", licenceRef: "MED-CARD-2041", consultationFeeMinor: 16000, currency: "USD", active: true, createdAt: iso("2026-01-10T09:00:00Z"), updatedAt: iso("2026-01-10T09:00:00Z"), version: 1 },
  { _id: "doc_marcus", userId: "usr_doc_marcus", departmentId: "dept_neuro", speciality: "Clinical Neurology", qualifications: "MD, PhD", experienceYears: 16, bio: "Focuses on migraine therapy, sleep neurology, and evidence-based peripheral nerve diagnostics.", licenceRef: "MED-NEUR-1884", consultationFeeMinor: 17500, currency: "USD", active: true, createdAt: iso("2026-01-10T09:10:00Z"), updatedAt: iso("2026-01-10T09:10:00Z"), version: 1 },
  { _id: "doc_priya", userId: "usr_doc_priya", departmentId: "dept_ortho", speciality: "Sports Orthopaedics", qualifications: "MS Ortho, FRCS", experienceYears: 11, bio: "Treats ligament injuries, joint pain, and post-operative rehabilitation plans.", licenceRef: "MED-ORTH-3109", consultationFeeMinor: 14500, currency: "USD", active: true, createdAt: iso("2026-01-10T09:20:00Z"), updatedAt: iso("2026-01-10T09:20:00Z"), version: 1 },
  { _id: "doc_david", userId: "usr_doc_david", departmentId: "dept_pedia", speciality: "General Paediatrics", qualifications: "MD, FAAP", experienceYears: 13, bio: "Dedicated to childhood immunisation, developmental screenings, and family-centred care.", licenceRef: "MED-PED-2275", consultationFeeMinor: 12000, currency: "USD", active: true, createdAt: iso("2026-01-10T09:30:00Z"), updatedAt: iso("2026-01-10T09:30:00Z"), version: 1 },
  { _id: "doc_sophia", userId: "usr_doc_sophia", departmentId: "dept_derm", speciality: "Medical Dermatology", qualifications: "MD, FAAD", experienceYears: 9, bio: "Provides clinical skin exams, chronic dermatitis management, and allergy care.", licenceRef: "MED-DERM-4022", consultationFeeMinor: 13500, currency: "USD", active: true, createdAt: iso("2026-01-10T09:40:00Z"), updatedAt: iso("2026-01-10T09:40:00Z"), version: 1 }
];

const treatments = [
  { _id: "trt_ecg", name: "12-Lead ECG & Cardiac Review", departmentId: "dept_cardio", description: "Resting electrocardiogram with cardiologist interpretation and follow-up plan.", durationMinutes: 30, priceMinor: 11000, currency: "USD", active: true },
  { _id: "trt_echo", name: "Echocardiogram Screening", departmentId: "dept_cardio", description: "Non-invasive ultrasound evaluation of heart valves and chamber function.", durationMinutes: 60, priceMinor: 28000, currency: "USD", active: true },
  { _id: "trt_migraine", name: "Migraine & Headache Assessment", departmentId: "dept_neuro", description: "Structured neurological consultation and preventive management protocol.", durationMinutes: 30, priceMinor: 15000, currency: "USD", active: true },
  { _id: "trt_joint", name: "Joint Mobility Evaluation", departmentId: "dept_ortho", description: "Targeted orthopaedic assessment for knee, shoulder, or ankle discomfort.", durationMinutes: 30, priceMinor: 14000, currency: "USD", active: true },
  { _id: "trt_wellchild", name: "Well-Child Developmental Check", departmentId: "dept_pedia", description: "Routine growth tracking, vision/hearing screen, and guidance for parents.", durationMinutes: 30, priceMinor: 9500, currency: "USD", active: true },
  { _id: "trt_skinmap", name: "Full-Body Skin Examination", departmentId: "dept_derm", description: "Preventive dermatology screening for lesions, moles, and chronic skin conditions.", durationMinutes: 30, priceMinor: 12500, currency: "USD", active: true }
];

const availabilityRules = [];
for (const doc of doctors) {
  for (const weekday of [1, 2, 3, 4, 5]) {
    availabilityRules.push({
      _id: `rule_${doc._id}_d${weekday}`,
      doctorId: doc._id,
      weekday,
      startLocal: "09:00",
      endLocal: "16:30",
      timezone: "UTC",
      slotDurationMinutes: 30,
      effectiveFrom: iso("2026-01-01T00:00:00Z"),
      effectiveTo: null,
      active: true
    });
  }
}

const availabilityExceptions = [
  {
    _id: "exc_elena_1",
    doctorId: "doc_elena",
    startAt: dayOffset(4, 13, 0),
    endAt: dayOffset(4, 15, 0),
    reason: "Hospital cardiology grand rounds",
    createdAt: dayOffset(-2, 10, 0)
  }
];

const appointmentSlots = [];
const slotHours = [
  [9, 0], [9, 30], [10, 0], [10, 30], [11, 0], [11, 30],
  [14, 0], [14, 30], [15, 0], [15, 30]
];

for (const doc of doctors) {
  for (let d = -2; d <= 5; d += 1) {
    for (const [hh, mm] of slotHours) {
      const startAt = dayOffset(d, hh, mm);
      const endAt = new Date(startAt.getTime() + 30 * 60 * 1000);
      const hhStr = String(hh).padStart(2, "0");
      const mmStr = String(mm).padStart(2, "0");
      appointmentSlots.push({
        _id: `slot_${doc._id}_d${d}_${hhStr}${mmStr}`,
        doctorId: doc._id,
        startAt,
        endAt,
        state: "AVAILABLE",
        appointmentId: null,
        version: 1
      });
    }
  }
}

function reserveSlot(slotId, apptId) {
  const s = appointmentSlots.find((x) => x._id === slotId);
  if (s) {
    s.state = "RESERVED";
    s.appointmentId = apptId;
  }
  return s;
}

const slotPast1 = reserveSlot("slot_doc_elena_d-2_0930", "appt_101");
const slotPast2 = reserveSlot("slot_doc_marcus_d-1_1030", "appt_102");
const slotToday1 = reserveSlot("slot_doc_elena_d0_1000", "appt_103");
const slotUpcoming1 = reserveSlot("slot_doc_elena_d2_1030", "appt_104");
const slotUpcoming2 = reserveSlot("slot_doc_priya_d3_1400", "appt_105");
const slotUpcoming3 = reserveSlot("slot_doc_sophia_d1_1100", "appt_106");

const appointments = [
  {
    _id: "appt_101",
    patientId: "usr_pat_maya",
    doctorId: "doc_elena",
    departmentId: "dept_cardio",
    treatmentId: "trt_ecg",
    slotId: slotPast1._id,
    startAt: slotPast1.startAt,
    endAt: slotPast1.endAt,
    status: "COMPLETED",
    reason: "Routine blood pressure & ECG follow-up",
    clinicalNotes: "Resting ECG within normal limits. Encouraged home BP log for 4 weeks.",
    rescheduleHistory: [],
    createdAt: dayOffset(-7, 9, 0),
    updatedAt: dayOffset(-2, 10, 5),
    version: 2
  },
  {
    _id: "appt_102",
    patientId: "usr_pat_liam",
    doctorId: "doc_marcus",
    departmentId: "dept_neuro",
    treatmentId: "trt_migraine",
    slotId: slotPast2._id,
    startAt: slotPast2.startAt,
    endAt: slotPast2.endAt,
    status: "COMPLETED",
    reason: "Recurring afternoon migraines",
    clinicalNotes: "Discussed trigger diary and preventive options.",
    rescheduleHistory: [],
    createdAt: dayOffset(-6, 12, 0),
    updatedAt: dayOffset(-1, 11, 10),
    version: 2
  },
  {
    _id: "appt_103",
    patientId: "usr_pat_maya",
    doctorId: "doc_elena",
    departmentId: "dept_cardio",
    treatmentId: "trt_ecg",
    slotId: slotToday1._id,
    startAt: slotToday1.startAt,
    endAt: slotToday1.endAt,
    status: "CONFIRMED",
    reason: "Review 4-week blood pressure log",
    clinicalNotes: null,
    rescheduleHistory: [],
    createdAt: dayOffset(-3, 8, 30),
    updatedAt: dayOffset(-3, 8, 30),
    version: 1
  },
  {
    _id: "appt_104",
    patientId: "usr_pat_ava",
    doctorId: "doc_elena",
    departmentId: "dept_cardio",
    treatmentId: "trt_echo",
    slotId: slotUpcoming1._id,
    startAt: slotUpcoming1.startAt,
    endAt: slotUpcoming1.endAt,
    status: "CONFIRMED",
    reason: "Annual cardiac wellness consultation",
    clinicalNotes: null,
    rescheduleHistory: [],
    createdAt: dayOffset(-2, 15, 0),
    updatedAt: dayOffset(-2, 15, 0),
    version: 1
  },
  {
    _id: "appt_105",
    patientId: "usr_pat_liam",
    doctorId: "doc_priya",
    departmentId: "dept_ortho",
    treatmentId: "trt_joint",
    slotId: slotUpcoming2._id,
    startAt: slotUpcoming2.startAt,
    endAt: slotUpcoming2.endAt,
    status: "CONFIRMED",
    reason: "Right knee stiffness after running",
    clinicalNotes: null,
    rescheduleHistory: [],
    createdAt: dayOffset(-1, 16, 0),
    updatedAt: dayOffset(-1, 16, 0),
    version: 1
  },
  {
    _id: "appt_106",
    patientId: "usr_pat_maya",
    doctorId: "doc_sophia",
    departmentId: "dept_derm",
    treatmentId: "trt_skinmap",
    slotId: slotUpcoming3._id,
    startAt: slotUpcoming3.startAt,
    endAt: slotUpcoming3.endAt,
    status: "CONFIRMED",
    reason: "Seasonal dermatitis check",
    clinicalNotes: null,
    rescheduleHistory: [],
    createdAt: dayOffset(-1, 9, 45),
    updatedAt: dayOffset(-1, 9, 45),
    version: 1
  }
];

const leavePolicies = [
  {
    _id: "policy_global_default",
    scope: "GLOBAL",
    doctorId: null,
    allowanceDays: 18,
    period: "ANNUAL",
    requireConflictResolution: true,
    maxConsecutiveDays: 10,
    version: 1,
    updatedBy: "usr_admin_1",
    updatedAt: iso("2026-01-05T08:00:00Z")
  }
];

const leaveRequests = [
  {
    _id: "leave_201",
    doctorId: "doc_elena",
    startDate: dayOffset(2, 0, 0),
    endDate: dayOffset(3, 23, 59),
    daysRequested: 2,
    status: "PENDING",
    reason: "Attending regional cardiology symposium",
    reviewedBy: null,
    reviewedAt: null,
    decisionReason: null,
    policyVersion: 1,
    createdAt: dayOffset(-1, 10, 0),
    updatedAt: dayOffset(-1, 10, 0)
  },
  {
    _id: "leave_202",
    doctorId: "doc_david",
    startDate: dayOffset(10, 0, 0),
    endDate: dayOffset(12, 23, 59),
    daysRequested: 3,
    status: "APPROVED",
    reason: "Scheduled family travel",
    reviewedBy: "usr_admin_1",
    reviewedAt: dayOffset(-2, 14, 0),
    decisionReason: "Within annual allowance; no conflicting appointments.",
    policyVersion: 1,
    createdAt: dayOffset(-5, 9, 0),
    updatedAt: dayOffset(-2, 14, 0)
  },
  {
    _id: "leave_203",
    doctorId: "doc_marcus",
    startDate: dayOffset(14, 0, 0),
    endDate: dayOffset(15, 23, 59),
    daysRequested: 2,
    status: "PENDING",
    reason: "Academic neurology workshop",
    reviewedBy: null,
    reviewedAt: null,
    decisionReason: null,
    policyVersion: 1,
    createdAt: dayOffset(-1, 13, 15),
    updatedAt: dayOffset(-1, 13, 15)
  }
];

const prescriptions = [
  {
    _id: "rx_301",
    appointmentId: "appt_101",
    patientId: "usr_pat_maya",
    doctorId: "doc_elena",
    parentPrescriptionId: null,
    amendmentReason: null,
    medications: [
      { name: "Example medication (synthetic)", dosage: "As prescribed", route: "Oral", frequency: "Once daily", durationDays: 30, notes: "Synthetic seed record — not medical advice" }
    ],
    instructions: "Continue daily home blood pressure log and return for scheduled follow-up.",
    issuedAt: dayOffset(-2, 10, 15),
    revision: 1,
    immutable: true
  },
  {
    _id: "rx_302",
    appointmentId: "appt_102",
    patientId: "usr_pat_liam",
    doctorId: "doc_marcus",
    parentPrescriptionId: null,
    amendmentReason: null,
    medications: [
      { name: "Example preventive agent (synthetic)", dosage: "As prescribed", route: "Oral", frequency: "At bedtime", durationDays: 14, notes: "Synthetic seed record — not medical advice" }
    ],
    instructions: "Maintain hydration, track headache frequency, and report side effects.",
    issuedAt: dayOffset(-1, 11, 20),
    revision: 1,
    immutable: true
  }
];

const invoices = [
  { _id: "inv_401", patientId: "usr_pat_maya", appointmentId: "appt_101", description: "12-Lead ECG & Cardiac Review — Dr. Elena Rossi", amountMinor: 16000, currency: "USD", status: "PAID", issuedAt: dayOffset(-2, 10, 30), paidAt: dayOffset(-2, 12, 15) },
  { _id: "inv_402", patientId: "usr_pat_maya", appointmentId: "appt_103", description: "Follow-up Consultation — Dr. Elena Rossi", amountMinor: 16000, currency: "USD", status: "DUE", issuedAt: dayOffset(-3, 8, 30), paidAt: null },
  { _id: "inv_403", patientId: "usr_pat_liam", appointmentId: "appt_102", description: "Migraine & Headache Assessment — Dr. Marcus Chen", amountMinor: 17500, currency: "USD", status: "DUE", issuedAt: dayOffset(-1, 11, 30), paidAt: null }
];

const payments = [
  { _id: "pay_501", invoiceId: "inv_401", patientId: "usr_pat_maya", providerRef: "SANDBOX-PAY-2026-0001", method: "SIMULATED", status: "SUCCEEDED", amountMinor: 16000, currency: "USD", createdAt: dayOffset(-2, 12, 15) }
];

const auditEvents = [
  { _id: "aud_601", actorId: "usr_pat_maya", actorRole: "PATIENT", action: "APPOINTMENT_BOOKED", entityType: "APPOINTMENT", entityId: "appt_103", at: dayOffset(-3, 8, 30), summary: "Booked cardiology follow-up slot with Dr. Elena Rossi." },
  { _id: "aud_602", actorId: "usr_doc_elena", actorRole: "DOCTOR", action: "PRESCRIPTION_ISSUED", entityType: "PRESCRIPTION", entityId: "rx_301", at: dayOffset(-2, 10, 15), summary: "Issued prescription revision 1 for appointment appt_101 (clinical details redacted)." },
  { _id: "aud_603", actorId: "usr_admin_1", actorRole: "SUPER_ADMIN", action: "LEAVE_APPROVED", entityType: "LEAVE_REQUEST", entityId: "leave_202", at: dayOffset(-2, 14, 0), summary: "Approved 3-day leave request for Dr. David Okafor under policy v1." },
  { _id: "aud_604", actorId: "usr_doc_elena", actorRole: "DOCTOR", action: "LEAVE_SUBMITTED", entityType: "LEAVE_REQUEST", entityId: "leave_201", at: dayOffset(-1, 10, 0), summary: "Submitted 2-day leave request pending admin review." }
];

const notifications = [
  { _id: "not_701", recipientId: "usr_pat_maya", type: "BOOKING", title: "Appointment confirmed", message: "Your cardiology follow-up with Dr. Elena Rossi is confirmed for today.", relatedEntityId: "appt_103", createdAt: dayOffset(-3, 8, 30), readAt: null },
  { _id: "not_702", recipientId: "usr_pat_maya", type: "PRESCRIPTION", title: "New prescription available", message: "Dr. Elena Rossi issued a prescription for your completed visit.", relatedEntityId: "rx_301", createdAt: dayOffset(-2, 10, 15), readAt: null },
  { _id: "not_703", recipientId: "usr_doc_david", type: "LEAVE_DECISION", title: "Leave request approved", message: "Your 3-day leave request was approved by administration.", relatedEntityId: "leave_202", createdAt: dayOffset(-2, 14, 0), readAt: null },
  { _id: "not_704", recipientId: "usr_admin_1", type: "LEAVE_DECISION", title: "Pending leave request", message: "Dr. Elena Rossi submitted a 2-day leave request that may affect upcoming appointments.", relatedEntityId: "leave_201", createdAt: dayOffset(-1, 10, 0), readAt: null }
];

upsertMany("departments", departments);
upsertMany("users", users);
upsertMany("doctors", doctors);
upsertMany("treatments", treatments);
upsertMany("availability_rules", availabilityRules);
upsertMany("availability_exceptions", availabilityExceptions);
upsertMany("appointment_slots", appointmentSlots);
upsertMany("appointments", appointments);
upsertMany("leave_policies", leavePolicies);
upsertMany("leave_requests", leaveRequests);
upsertMany("prescriptions", prescriptions);
upsertMany("invoices", invoices);
upsertMany("payments", payments);
upsertMany("audit_events", auditEvents);
upsertMany("notifications", notifications);

print("[shms-db] Synthetic seed complete.");
})();
