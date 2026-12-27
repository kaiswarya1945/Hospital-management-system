/**
 * 02-collections-and-validators.js
 * --------------------------------------------------------------------------
 * Creates all 15 Smart Hospital Management System MongoDB collections with
 * strict JSON Schema validation (`validationLevel: "strict"`,
 * `validationAction: "error"`), matching docs/spec.md section 7.
 *
 * Design rules enforced at database level:
 * - UTC `date` BSON types for all timestamps and appointment instants.
 * - Integer minor units (`int`/`long`) + explicit ISO-4217 currency for money.
 * - Role enums: PATIENT | DOCTOR | SUPER_ADMIN.
 * - Appointment state machine: CONFIRMED | COMPLETED | CANCELLED | NO_SHOW.
 * - Leave state machine: PENDING | APPROVED | REJECTED | CANCELLED.
 * - Append-only audit events with redacted clinical fields.
 */

(function setupCollectionsAndValidators() {
const DB_NAME = (typeof process !== "undefined" && process.env?.MONGO_DB_NAME) || "smart_hospital";
const targetDb = db.getSiblingDB(DB_NAME);

const collectionSchemas = {
  users: {
    bsonType: "object",
    required: ["_id", "email", "passwordHash", "role", "status", "profile", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      email: { bsonType: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", description: "Normalised lowercase email" },
      passwordHash: { bsonType: "string", minLength: 20, description: "Adaptive hash (BCrypt/Argon2); never plaintext" },
      role: { enum: ["PATIENT", "DOCTOR", "SUPER_ADMIN"] },
      status: { enum: ["ACTIVE", "DISABLED"] },
      profile: {
        bsonType: "object",
        required: ["fullName"],
        properties: {
          fullName: { bsonType: "string", minLength: 1 },
          phone: { bsonType: ["string", "null"] },
          dateOfBirth: { bsonType: ["string", "null"] },
          gender: { bsonType: ["string", "null"] },
          bloodGroup: { bsonType: ["string", "null"] },
          allergies: { bsonType: "array", items: { bsonType: "string" } },
          emergencyContact: { bsonType: ["string", "null"] },
          address: { bsonType: ["string", "null"] }
        }
      },
      mustChangePassword: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
      version: { bsonType: ["int", "long"] }
    }
  },

  departments: {
    bsonType: "object",
    required: ["_id", "name", "slug", "description", "active", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      name: { bsonType: "string", minLength: 2 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      description: { bsonType: "string" },
      headDoctorId: { bsonType: ["string", "null"] },
      active: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  },

  doctors: {
    bsonType: "object",
    required: ["_id", "userId", "departmentId", "speciality", "licenceRef", "active", "consultationFeeMinor", "currency", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      userId: { bsonType: "string", minLength: 1 },
      departmentId: { bsonType: "string", minLength: 1 },
      speciality: { bsonType: "string", minLength: 2 },
      qualifications: { bsonType: "string" },
      experienceYears: { bsonType: ["int", "long"], minimum: 0 },
      bio: { bsonType: "string" },
      licenceRef: { bsonType: "string", minLength: 3 },
      consultationFeeMinor: { bsonType: ["int", "long"], minimum: 0 },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      active: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
      version: { bsonType: ["int", "long"] }
    }
  },

  treatments: {
    bsonType: "object",
    required: ["_id", "name", "departmentId", "description", "durationMinutes", "priceMinor", "currency", "active"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      name: { bsonType: "string", minLength: 2 },
      departmentId: { bsonType: "string", minLength: 1 },
      description: { bsonType: "string" },
      durationMinutes: { bsonType: ["int", "long"], minimum: 15, maximum: 240 },
      priceMinor: { bsonType: ["int", "long"], minimum: 0 },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      active: { bsonType: "bool" }
    }
  },

  availability_rules: {
    bsonType: "object",
    required: ["_id", "doctorId", "weekday", "startLocal", "endLocal", "timezone", "slotDurationMinutes", "active"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      doctorId: { bsonType: "string", minLength: 1 },
      weekday: { bsonType: ["int", "long"], minimum: 0, maximum: 6, description: "0=Sunday .. 6=Saturday" },
      startLocal: { bsonType: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" },
      endLocal: { bsonType: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" },
      timezone: { bsonType: "string", minLength: 1 },
      slotDurationMinutes: { bsonType: ["int", "long"], minimum: 15, maximum: 120 },
      effectiveFrom: { bsonType: ["date", "null"] },
      effectiveTo: { bsonType: ["date", "null"] },
      active: { bsonType: "bool" }
    }
  },

  availability_exceptions: {
    bsonType: "object",
    required: ["_id", "doctorId", "startAt", "endAt", "reason", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      doctorId: { bsonType: "string", minLength: 1 },
      startAt: { bsonType: "date" },
      endAt: { bsonType: "date" },
      reason: { bsonType: "string", minLength: 2 },
      createdAt: { bsonType: "date" }
    }
  },

  appointment_slots: {
    bsonType: "object",
    required: ["_id", "doctorId", "startAt", "endAt", "state"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      doctorId: { bsonType: "string", minLength: 1 },
      startAt: { bsonType: "date", description: "UTC instant" },
      endAt: { bsonType: "date", description: "UTC instant" },
      state: { enum: ["AVAILABLE", "RESERVED", "BLOCKED"] },
      appointmentId: { bsonType: ["string", "null"] },
      version: { bsonType: ["int", "long"] }
    }
  },

  appointments: {
    bsonType: "object",
    required: ["_id", "patientId", "doctorId", "departmentId", "slotId", "startAt", "endAt", "status", "reason", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      patientId: { bsonType: "string", minLength: 1 },
      doctorId: { bsonType: "string", minLength: 1 },
      departmentId: { bsonType: "string", minLength: 1 },
      treatmentId: { bsonType: ["string", "null"] },
      slotId: { bsonType: "string", minLength: 1 },
      startAt: { bsonType: "date" },
      endAt: { bsonType: "date" },
      status: { enum: ["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"] },
      reason: { bsonType: "string", minLength: 2 },
      clinicalNotes: { bsonType: ["string", "null"] },
      rescheduleHistory: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["fromSlotId", "toSlotId", "fromStartAt", "toStartAt", "changedBy", "changedAt", "reason"],
          properties: {
            fromSlotId: { bsonType: "string" },
            toSlotId: { bsonType: "string" },
            fromStartAt: { bsonType: "date" },
            toStartAt: { bsonType: "date" },
            changedBy: { bsonType: "string" },
            changedAt: { bsonType: "date" },
            reason: { bsonType: "string" }
          }
        }
      },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
      version: { bsonType: ["int", "long"] }
    }
  },

  leave_requests: {
    bsonType: "object",
    required: ["_id", "doctorId", "startDate", "endDate", "daysRequested", "status", "reason", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      doctorId: { bsonType: "string", minLength: 1 },
      startDate: { bsonType: "date" },
      endDate: { bsonType: "date" },
      daysRequested: { bsonType: ["int", "long"], minimum: 1 },
      status: { enum: ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] },
      reason: { bsonType: "string", minLength: 3 },
      reviewedBy: { bsonType: ["string", "null"] },
      reviewedAt: { bsonType: ["date", "null"] },
      decisionReason: { bsonType: ["string", "null"] },
      policyVersion: { bsonType: ["int", "long", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  },

  leave_policies: {
    bsonType: "object",
    required: ["_id", "scope", "allowanceDays", "period", "requireConflictResolution", "version", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      scope: { enum: ["GLOBAL", "DOCTOR"] },
      doctorId: { bsonType: ["string", "null"] },
      allowanceDays: { bsonType: ["int", "long"], minimum: 0, maximum: 365 },
      period: { enum: ["ANNUAL", "QUARTERLY"] },
      requireConflictResolution: { bsonType: "bool" },
      maxConsecutiveDays: { bsonType: ["int", "long"], minimum: 1 },
      version: { bsonType: ["int", "long"], minimum: 1 },
      updatedBy: { bsonType: ["string", "null"] },
      updatedAt: { bsonType: "date" }
    }
  },

  prescriptions: {
    bsonType: "object",
    required: ["_id", "appointmentId", "patientId", "doctorId", "medications", "instructions", "issuedAt", "revision", "immutable"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      appointmentId: { bsonType: "string", minLength: 1 },
      patientId: { bsonType: "string", minLength: 1 },
      doctorId: { bsonType: "string", minLength: 1 },
      parentPrescriptionId: { bsonType: ["string", "null"] },
      amendmentReason: { bsonType: ["string", "null"] },
      medications: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: ["name", "dosage", "frequency", "durationDays"],
          properties: {
            name: { bsonType: "string", minLength: 1 },
            dosage: { bsonType: "string", minLength: 1 },
            route: { bsonType: ["string", "null"] },
            frequency: { bsonType: "string", minLength: 1 },
            durationDays: { bsonType: ["int", "long"], minimum: 1, maximum: 365 },
            notes: { bsonType: ["string", "null"] }
          }
        }
      },
      instructions: { bsonType: "string", minLength: 1 },
      issuedAt: { bsonType: "date" },
      revision: { bsonType: ["int", "long"], minimum: 1 },
      immutable: { bsonType: "bool" }
    }
  },

  invoices: {
    bsonType: "object",
    required: ["_id", "patientId", "appointmentId", "description", "amountMinor", "currency", "status", "issuedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      patientId: { bsonType: "string", minLength: 1 },
      appointmentId: { bsonType: "string", minLength: 1 },
      description: { bsonType: "string", minLength: 1 },
      amountMinor: { bsonType: ["int", "long"], minimum: 0 },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      status: { enum: ["DUE", "PAID", "VOID"] },
      issuedAt: { bsonType: "date" },
      paidAt: { bsonType: ["date", "null"] }
    }
  },

  payments: {
    bsonType: "object",
    required: ["_id", "invoiceId", "patientId", "providerRef", "method", "status", "amountMinor", "currency", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      invoiceId: { bsonType: "string", minLength: 1 },
      patientId: { bsonType: "string", minLength: 1 },
      providerRef: { bsonType: "string", minLength: 4, description: "Unique provider reference / idempotency key" },
      method: { enum: ["SANDBOX_CARD", "SANDBOX_BANK", "SIMULATED"] },
      status: { enum: ["SUCCEEDED", "FAILED", "PENDING"] },
      amountMinor: { bsonType: ["int", "long"], minimum: 0 },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      createdAt: { bsonType: "date" }
    }
  },

  audit_events: {
    bsonType: "object",
    required: ["_id", "actorId", "actorRole", "action", "entityType", "entityId", "at", "summary"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      actorId: { bsonType: "string", minLength: 1 },
      actorRole: { enum: ["PATIENT", "DOCTOR", "SUPER_ADMIN", "SYSTEM"] },
      action: { bsonType: "string", minLength: 2 },
      entityType: { bsonType: "string", minLength: 2 },
      entityId: { bsonType: "string", minLength: 1 },
      at: { bsonType: "date" },
      summary: { bsonType: "string", description: "Redacted non-sensitive change summary" }
    }
  },

  notifications: {
    bsonType: "object",
    required: ["_id", "recipientId", "type", "title", "message", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", minLength: 1 },
      recipientId: { bsonType: "string", minLength: 1 },
      type: { enum: ["BOOKING", "RESCHEDULE", "CANCELLATION", "LEAVE_DECISION", "PRESCRIPTION", "BILLING", "SYSTEM"] },
      title: { bsonType: "string", minLength: 1 },
      message: { bsonType: "string", minLength: 1 },
      relatedEntityId: { bsonType: ["string", "null"] },
      createdAt: { bsonType: "date" },
      readAt: { bsonType: ["date", "null"] }
    }
  }
};

const existingCollections = new Set(targetDb.getCollectionNames());

for (const [name, jsonSchema] of Object.entries(collectionSchemas)) {
  if (existingCollections.has(name)) {
    targetDb.runCommand({
      collMod: name,
      validator: { $jsonSchema: jsonSchema },
      validationLevel: "strict",
      validationAction: "error"
    });
    print(`[shms-db] Updated validator on collection: ${name}`);
  } else {
    targetDb.createCollection(name, {
      validator: { $jsonSchema: jsonSchema },
      validationLevel: "strict",
      validationAction: "error"
    });
    print(`[shms-db] Created collection with strict validator: ${name}`);
  }
}

print(`[shms-db] Schema setup complete (${Object.keys(collectionSchemas).length} collections).`);
})();
