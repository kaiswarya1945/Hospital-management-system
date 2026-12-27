/**
 * 01-init-replica-set.js
 * --------------------------------------------------------------------------
 * Ensures single-node replica set `rs0` is configured for local MongoDB so
 * multi-document transactions (e.g., atomic slot reservation + appointment
 * creation + audit event) work identically to production clusters.
 *
 * NOTE: Docker Compose also runs an automated replica-set initializer health
 * step. This script is safe and idempotent when executed via mongosh.
 */

(function initReplicaSet() {
  const rsName = (typeof process !== "undefined" && process.env?.MONGO_REPLICA_SET) || "rs0";
  try {
    const status = rs.status();
    if (status && status.ok === 1) {
      print(`[shms-db] Replica set already initialized: ${status.set}`);
      return;
    }
  } catch (err) {
    print(`[shms-db] Replica set not yet active (${err.message}). Initializing ${rsName}...`);
  }

  try {
    const host = (typeof process !== "undefined" && process.env?.MONGO_RS_HOST) || "mongodb:27017";
    const result = rs.initiate({
      _id: rsName,
      members: [{ _id: 0, host }]
    });
    print(`[shms-db] rs.initiate result: ${JSON.stringify(result)}`);
  } catch (err) {
    print(`[shms-db] Skipping rs.initiate (may be standalone or externally managed): ${err.message}`);
  }
})();
