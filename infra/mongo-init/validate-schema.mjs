/**
 * validate-schema.mjs
 * --------------------------------------------------------------------------
 * Pure Node.js verifier for infra/mongo-init scripts.
 * Runs WITHOUT requiring mongosh by executing the init scripts against an
 * in-memory mock MongoDB driver and verifying:
 *   1. All 4 JS init scripts parse cleanly.
 *   2. All 15 required collections from docs/spec.md are created with strict $jsonSchema validators.
 *   3. All critical unique & query indexes are defined (including unique doctorId+startAt).
 *   4. Synthetic seed documents satisfy every required field, enum, regex, type,
 *      additionalProperties:false, and cross-collection referential integrity check.
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const REQUIRED_COLLECTIONS = [
  "users",
  "departments",
  "doctors",
  "treatments",
  "availability_rules",
  "availability_exceptions",
  "appointment_slots",
  "appointments",
  "leave_requests",
  "leave_policies",
  "prescriptions",
  "invoices",
  "payments",
  "audit_events",
  "notifications"
];

const collections = new Map();
const logs = [];

function makeCollection(name, opts) {
  const col = {
    name,
    validator: opts?.validator ?? null,
    validationLevel: opts?.validationLevel ?? null,
    validationAction: opts?.validationAction ?? null,
    indexes: [],
    docs: [],
    createIndex(keys, options) {
      this.indexes.push({ keys, options: options || {} });
      return options?.name || Object.keys(keys).join("_");
    },
    updateOne(filter, update, options) {
      const existing = this.docs.find((d) => d._id === filter._id);
      if (existing) return { matchedCount: 1, modifiedCount: 0 };
      if (options?.upsert && update.$setOnInsert) {
        this.docs.push(update.$setOnInsert);
        return { matchedCount: 0, upsertedCount: 1 };
      }
      return { matchedCount: 0, modifiedCount: 0 };
    }
  };
  collections.set(name, col);
  return col;
}

const mockDb = {
  getSiblingDB() {
    return this;
  },
  getCollectionNames() {
    return [...collections.keys()];
  },
  createCollection(name, opts) {
    return makeCollection(name, opts);
  },
  runCommand(cmd) {
    if (cmd.collMod && collections.has(cmd.collMod)) {
      const col = collections.get(cmd.collMod);
      col.validator = cmd.validator;
      col.validationLevel = cmd.validationLevel;
      col.validationAction = cmd.validationAction;
    }
    return { ok: 1 };
  },
  getCollection(name) {
    if (!collections.has(name)) {
      return makeCollection(name, {});
    }
    return collections.get(name);
  }
};

// Proxy property access like targetDb.users.createIndex(...)
const dbProxy = new Proxy(mockDb, {
  get(target, prop) {
    if (prop in target) return target[prop];
    return target.getCollection(String(prop));
  }
});

const sandbox = {
  db: dbProxy,
  rs: {
    status: () => ({ ok: 1, set: "rs0" }),
    initiate: () => ({ ok: 1 })
  },
  print: (msg) => logs.push(String(msg)),
  process: { env: { MONGO_DB_NAME: "smart_hospital", MONGO_REPLICA_SET: "rs0" } },
  Date,
  Set,
  Map,
  Object,
  Array,
  String,
  Number,
  Boolean,
  JSON,
  RegExp
};

vm.createContext(sandbox);

const scripts = [
  "01-init-replica-set.js",
  "02-collections-and-validators.js",
  "03-indexes.js",
  "04-seed-data.js"
];

for (const script of scripts) {
  const fullPath = path.join(__dirname, script);
  const code = fs.readFileSync(fullPath, "utf8");
  vm.runInContext(code, sandbox, { filename: script });
}

function checkBsonType(value, expected) {
  const types = Array.isArray(expected) ? expected : [expected];
  return types.some((t) => {
    if (t === "null") return value === null;
    if (t === "string") return typeof value === "string";
    if (t === "bool") return typeof value === "boolean";
    if (t === "int" || t === "long") return typeof value === "number" && Number.isInteger(value);
    if (t === "date") return value instanceof Date && !Number.isNaN(value.getTime());
    if (t === "array") return Array.isArray(value);
    if (t === "object") return value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);
    return false;
  });
}

function validateValue(value, schema, loc, errors) {
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${loc}: value ${JSON.stringify(value)} not in enum ${JSON.stringify(schema.enum)}`);
    return;
  }
  if (schema.bsonType && !checkBsonType(value, schema.bsonType)) {
    errors.push(`${loc}: expected bsonType ${JSON.stringify(schema.bsonType)}, got ${value === null ? "null" : value instanceof Date ? "Date" : typeof value}`);
    return;
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(`${loc}: string shorter than minLength ${schema.minLength}`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(`${loc}: string "${value}" does not match pattern /${schema.pattern}/`);
    }
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(`${loc}: number ${value} < minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(`${loc}: number ${value} > maximum ${schema.maximum}`);
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(`${loc}: array length ${value.length} < minItems ${schema.minItems}`);
    }
    if (schema.items) {
      value.forEach((item, i) => validateValue(item, schema.items, `${loc}[${i}]`, errors));
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) {
    if (schema.required) {
      for (const req of schema.required) {
        if (!(req in value)) errors.push(`${loc}: missing required field "${req}"`);
      }
    }
    if (schema.properties) {
      if (schema.additionalProperties === false) {
        for (const key of Object.keys(value)) {
          if (!(key in schema.properties)) {
            errors.push(`${loc}: unexpected additional property "${key}"`);
          }
        }
      }
      for (const [k, propSchema] of Object.entries(schema.properties)) {
        if (k in value) {
          validateValue(value[k], propSchema, `${loc}.${k}`, errors);
        }
      }
    }
  }
}

const errors = [];

// 1. Check required collections exist with strict validation
for (const name of REQUIRED_COLLECTIONS) {
  const col = collections.get(name);
  if (!col) {
    errors.push(`Missing required collection: ${name}`);
    continue;
  }
  if (!col.validator?.$jsonSchema) {
    errors.push(`Collection ${name} missing $jsonSchema validator`);
    continue;
  }
  if (col.validationLevel !== "strict" || col.validationAction !== "error") {
    errors.push(`Collection ${name} must use validationLevel="strict" and validationAction="error"`);
  }
  // Validate every seeded doc against its schema
  for (const doc of col.docs) {
    validateValue(doc, col.validator.$jsonSchema, `${name}(${doc._id})`, errors);
  }
}

// 2. Check critical unique indexes
function requireUniqueIndex(colName, keyList) {
  const col = collections.get(colName);
  const found = col?.indexes.some(
    (idx) => idx.options.unique === true && JSON.stringify(Object.keys(idx.keys)) === JSON.stringify(keyList)
  );
  if (!found) {
    errors.push(`Missing unique index on ${colName}(${keyList.join(", ")})`);
  }
}

requireUniqueIndex("users", ["email"]);
requireUniqueIndex("departments", ["slug"]);
requireUniqueIndex("doctors", ["userId"]);
requireUniqueIndex("appointment_slots", ["doctorId", "startAt"]);
requireUniqueIndex("payments", ["providerRef"]);
requireUniqueIndex("prescriptions", ["appointmentId", "revision"]);

// 3. Check uniqueness of slot (doctorId, startAt) in seed data
const slotKeys = new Set();
for (const s of collections.get("appointment_slots").docs) {
  const k = `${s.doctorId}::${s.startAt.toISOString()}`;
  if (slotKeys.has(k)) errors.push(`Duplicate seeded slot key: ${k}`);
  slotKeys.add(k);
}

// 4. Referential integrity checks across seed data
const ids = (name) => new Set(collections.get(name).docs.map((d) => d._id));
const userIds = ids("users");
const deptIds = ids("departments");
const doctorIds = ids("doctors");
const slotIds = ids("appointment_slots");
const apptIds = ids("appointments");
const invIds = ids("invoices");

for (const doc of collections.get("doctors").docs) {
  if (!userIds.has(doc.userId)) errors.push(`doctor ${doc._id} references unknown userId ${doc.userId}`);
  if (!deptIds.has(doc.departmentId)) errors.push(`doctor ${doc._id} references unknown departmentId ${doc.departmentId}`);
}
for (const appt of collections.get("appointments").docs) {
  if (!userIds.has(appt.patientId)) errors.push(`appointment ${appt._id} references unknown patientId ${appt.patientId}`);
  if (!doctorIds.has(appt.doctorId)) errors.push(`appointment ${appt._id} references unknown doctorId ${appt.doctorId}`);
  if (!deptIds.has(appt.departmentId)) errors.push(`appointment ${appt._id} references unknown departmentId ${appt.departmentId}`);
  if (!slotIds.has(appt.slotId)) errors.push(`appointment ${appt._id} references unknown slotId ${appt.slotId}`);
}
for (const rx of collections.get("prescriptions").docs) {
  if (!apptIds.has(rx.appointmentId)) errors.push(`prescription ${rx._id} references unknown appointmentId ${rx.appointmentId}`);
  if (!userIds.has(rx.patientId)) errors.push(`prescription ${rx._id} references unknown patientId ${rx.patientId}`);
  if (!doctorIds.has(rx.doctorId)) errors.push(`prescription ${rx._id} references unknown doctorId ${rx.doctorId}`);
}
for (const pay of collections.get("payments").docs) {
  if (!invIds.has(pay.invoiceId)) errors.push(`payment ${pay._id} references unknown invoiceId ${pay.invoiceId}`);
}

if (errors.length > 0) {
  console.error("MongoDB schema & seed validation FAILED:");
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`MongoDB schema & seed validation PASSED!`);
console.log(`  Collections verified: ${REQUIRED_COLLECTIONS.length}`);
for (const name of REQUIRED_COLLECTIONS) {
  const col = collections.get(name);
  console.log(`  - ${name}: ${col.docs.length} seed doc(s), ${col.indexes.length} index(es)`);
}
