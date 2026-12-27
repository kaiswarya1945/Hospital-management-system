import { describe, expect, it } from "vitest";
import { createDemoApiClient } from "../demo/demoAdapter";
import { createSeedStore } from "../seed/seedData";
import { ApiError } from "../types";

describe("SHMS domain rules & access boundaries (demo adapter)", () => {
  it("prevents cross-role portal login and invalid credentials", async () => {
    const client = createDemoApiClient(createSeedStore());
    await expect(client.login("maya.patel@example.com", "wrongpass", "PATIENT")).rejects.toMatchObject({ status: 401 });
    await expect(client.login("maya.patel@example.com", "demo1234", "SUPER_ADMIN")).rejects.toMatchObject({ status: 403 });
    const session = await client.login("maya.patel@example.com", "demo1234", "PATIENT");
    expect(session.user.role).toBe("PATIENT");
  });

  it("prevents double-booking the same doctor slot (concurrent reservation conflict)", async () => {
    const sharedStore = createSeedStore();
    const patientA = createDemoApiClient(sharedStore);
    const patientB = createDemoApiClient(sharedStore);

    await patientA.login("maya.patel@example.com", "demo1234", "PATIENT");
    await patientB.login("liam.gomez@example.com", "demo1234", "PATIENT");

    const openSlot = (await patientA.listDoctorSlots("doc_sophia")).find((s) => s.state === "AVAILABLE")!;
    expect(openSlot).toBeDefined();

    const results = await Promise.allSettled([
      patientA.bookAppointment({ doctorId: "doc_sophia", slotId: openSlot.id, reason: "Rash check" }),
      patientB.bookAppointment({ doctorId: "doc_sophia", slotId: openSlot.id, reason: "Skin exam" })
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0].reason as ApiError).status).toBe(409);
  });

  it("enforces patient ownership on appointments, prescriptions, and invoices", async () => {
    const sharedStore = createSeedStore();
    const liam = createDemoApiClient(sharedStore);
    await liam.login("liam.gomez@example.com", "demo1234", "PATIENT");

    await expect(liam.cancelMyAppointment("appt_103")).rejects.toMatchObject({ status: 403 });
    await expect(liam.payInvoiceSandbox({ invoiceId: "inv_402", method: "SIMULATED", idempotencyKey: "IDEM-1" })).rejects.toMatchObject({ status: 403 });

    const myRx = await liam.listMyPrescriptions();
    expect(myRx.every((rx) => rx.patientId === "usr_pat_liam")).toBe(true);
  });

  it("enforces doctor assignment check on patient history and prescription immutability", async () => {
    const sharedStore = createSeedStore();
    const drElena = createDemoApiClient(sharedStore);
    await drElena.login("elena.rossi@carepoint.example", "demo1234", "DOCTOR");

    // Liam is NOT assigned to Dr. Elena (only Maya and Ava are)
    await expect(drElena.getPatientHistory("usr_pat_liam")).rejects.toMatchObject({ status: 403 });

    // Issuing a second prescription for appt_101 requires an amendment reason
    await expect(
      drElena.issuePrescription({
        appointmentId: "appt_101",
        medications: [{ name: "Adjusted med", dosage: "As prescribed", route: "Oral", frequency: "Daily", durationDays: 7, notes: null }],
        instructions: "Updated instructions"
      })
    ).rejects.toMatchObject({ status: 422 });

    const amended = await drElena.issuePrescription({
      appointmentId: "appt_101",
      medications: [{ name: "Adjusted med", dosage: "As prescribed", route: "Oral", frequency: "Daily", durationDays: 7, notes: null }],
      instructions: "Updated instructions",
      amendmentReason: "Dose timing adjusted on follow-up"
    });
    expect(amended.revision).toBe(2);
    expect(amended.immutable).toBe(true);
  });

  it("blocks leave approval when confirmed appointments overlap until rescheduled, then allows approval", async () => {
    const sharedStore = createSeedStore();
    const admin = createDemoApiClient(sharedStore);
    await admin.login("admin@carepoint.example", "demo1234", "SUPER_ADMIN");

    // leave_201 (Dr. Elena) overlaps appt_104 (confirmed on day +2)
    await expect(
      admin.decideLeave({ leaveId: "leave_201", decision: "APPROVED", reason: "Trying before conflict resolution" })
    ).rejects.toMatchObject({ status: 409, code: "AFFECTED_APPOINTMENTS_EXIST" });

    // Reschedule appt_104 to an open slot on day +5
    const slots = await admin.listDoctorSlots("doc_elena");
    const farSlot = slots.filter((s) => s.state === "AVAILABLE").at(-1)!;
    const moved = await admin.rescheduleAppointment({
      appointmentId: "appt_104",
      newSlotId: farSlot.id,
      reason: "Clearing leave window"
    });
    expect(moved.rescheduleHistory).toHaveLength(1);

    // Now approval succeeds
    const approved = await admin.decideLeave({
      leaveId: "leave_201",
      decision: "APPROVED",
      reason: "All affected appointments rescheduled"
    });
    expect(approved.status).toBe("APPROVED");
  });

  it("blocks new bookings for deactivated doctors while keeping history", async () => {
    const sharedStore = createSeedStore();
    const admin = createDemoApiClient(sharedStore);
    const patient = createDemoApiClient(sharedStore);

    await admin.login("admin@carepoint.example", "demo1234", "SUPER_ADMIN");
    await admin.updateDoctor("doc_sophia", { active: false });

    await patient.login("maya.patel@example.com", "demo1234", "PATIENT");
    const slot = (await patient.listDoctorSlots("doc_sophia"))[0];
    await expect(
      patient.bookAppointment({ doctorId: "doc_sophia", slotId: slot.id, reason: "Follow-up" })
    ).rejects.toMatchObject({ status: 409, code: "DOCTOR_INACTIVE" });

    // Historical appointment with Dr. Sophia remains visible
    const myAppts = await patient.listMyAppointments();
    expect(myAppts.some((a) => a.doctorId === "doc_sophia")).toBe(true);
  });

  it("keeps sandbox payments idempotent by provider reference", async () => {
    const client = createDemoApiClient(createSeedStore());
    await client.login("maya.patel@example.com", "demo1234", "PATIENT");

    const first = await client.payInvoiceSandbox({
      invoiceId: "inv_402",
      method: "SIMULATED",
      idempotencyKey: "SANDBOX-IDEM-999"
    });
    const second = await client.payInvoiceSandbox({
      invoiceId: "inv_402",
      method: "SIMULATED",
      idempotencyKey: "SANDBOX-IDEM-999"
    });

    expect(first.invoice.status).toBe("PAID");
    expect(second.payment.id).toBe(first.payment.id);
    expect(await client.listMyPayments()).toHaveLength(2);
  });

  it("clears session on logout", async () => {
    const client = createDemoApiClient(createSeedStore());
    await client.login("maya.patel@example.com", "demo1234", "PATIENT");
    await client.logout();
    expect(client.getSession()).toBeNull();
    await expect(client.listMyAppointments()).rejects.toMatchObject({ status: 401 });
  });
});
