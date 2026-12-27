package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.util.DocumentMapper;
import jakarta.validation.constraints.NotBlank;
import org.bson.Document;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class PatientController {
    private final MongoTemplate mongo;

    public PatientController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @GetMapping("/patients/me")
    public Map<String, Object> myProfile(Authentication authentication) {
        return DocumentMapper.publicUser(requireUser(authentication));
    }

    public record ProfilePatch(String fullName, String phone, String dateOfBirth, String gender,
                               String bloodGroup, List<String> allergies, String emergencyContact, String address) {}

    @PatchMapping("/patients/me")
    public Map<String, Object> updateProfile(Authentication authentication, @RequestBody ProfilePatch patch) {
        Update update = new Update();
        if (patch.fullName() != null) update.set("profile.fullName", patch.fullName());
        if (patch.phone() != null) update.set("profile.phone", patch.phone());
        if (patch.dateOfBirth() != null) update.set("profile.dateOfBirth", patch.dateOfBirth());
        if (patch.gender() != null) update.set("profile.gender", patch.gender());
        if (patch.bloodGroup() != null) update.set("profile.bloodGroup", patch.bloodGroup());
        if (patch.allergies() != null) update.set("profile.allergies", patch.allergies());
        if (patch.emergencyContact() != null) update.set("profile.emergencyContact", patch.emergencyContact());
        if (patch.address() != null) update.set("profile.address", patch.address());
        update.set("updatedAt", new Date());
        Document user = mongo.findAndModify(Query.query(Criteria.where("_id").is(authentication.getName())),
            update, FindAndModifyOptions.options().returnNew(true), Document.class, "users");
        return DocumentMapper.publicUser(user);
    }

    public record BookRequest(@NotBlank String doctorId, @NotBlank String slotId, String treatmentId, @NotBlank String reason) {}

    @PostMapping("/appointments")
    @Transactional
    public Map<String, Object> book(Authentication authentication, @RequestBody BookRequest input) {
        Document slot = mongo.findAndModify(
            Query.query(Criteria.where("_id").is(input.slotId()).and("doctorId").is(input.doctorId()).and("state").is("AVAILABLE")),
            new Update().set("state", "RESERVED"),
            FindAndModifyOptions.options().returnNew(true), Document.class, "appointment_slots");
        if (slot == null) throw new ApiException(HttpStatus.CONFLICT, "SLOT_UNAVAILABLE", "This appointment slot is no longer available");
        Document doctor = mongo.findById(input.doctorId(), Document.class, "doctors");
        if (doctor == null) throw new ApiException(HttpStatus.NOT_FOUND, "DOCTOR_NOT_FOUND", "Doctor not found");
        Date now = new Date();
        String appointmentId = "appt_" + UUID.randomUUID();
        Document appointment = new Document("_id", appointmentId)
            .append("patientId", authentication.getName()).append("doctorId", input.doctorId())
            .append("departmentId", doctor.getString("departmentId")).append("treatmentId", input.treatmentId())
            .append("slotId", input.slotId()).append("startAt", slot.get("startAt")).append("endAt", slot.get("endAt"))
            .append("status", "CONFIRMED").append("reason", input.reason()).append("clinicalNotes", null)
            .append("rescheduleHistory", List.of()).append("createdAt", now).append("updatedAt", now).append("version", 1);
        mongo.insert(appointment, "appointments");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(input.slotId())),
            new Update().set("appointmentId", appointmentId), "appointment_slots");
        int amount = doctor.getInteger("consultationFeeMinor", 0);
        Document invoice = new Document("_id", "inv_" + UUID.randomUUID())
            .append("patientId", authentication.getName()).append("appointmentId", appointmentId)
            .append("description", "Consultation — " + doctorName(doctor)).append("amountMinor", amount)
            .append("currency", doctor.getString("currency")).append("status", "DUE")
            .append("issuedAt", now).append("paidAt", null);
        mongo.insert(invoice, "invoices");
        audit(authentication, "APPOINTMENT_BOOKED", "APPOINTMENT", appointmentId, "Booked an appointment.");
        notify(authentication.getName(), "BOOKING", "Appointment confirmed", "Your appointment has been confirmed.", appointmentId);
        return withAppointmentNames(appointment);
    }

    @GetMapping("/appointments/me")
    public List<Map<String, Object>> myAppointments(Authentication authentication) {
        List<Document> appointments = mongo.find(Query.query(Criteria.where("patientId").is(authentication.getName())).with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("startAt"))), Document.class, "appointments");
        return appointments.stream().map(this::withAppointmentNames).toList();
    }

    @PostMapping("/appointments/{id}/cancel")
    public Map<String, Object> cancel(Authentication authentication, @PathVariable String id) {
        Document appointment = mongo.findById(id, Document.class, "appointments");
        if (appointment == null) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Appointment not found");
        if (!authentication.getName().equals(appointment.getString("patientId"))) throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You cannot cancel another patient's appointment");
        if (!"CONFIRMED".equals(appointment.getString("status"))) throw new ApiException(HttpStatus.CONFLICT, "INVALID_STATE", "Appointment cannot be cancelled");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(id)),
            new Update().set("status", "CANCELLED").set("updatedAt", new Date()).inc("version", 1), "appointments");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(appointment.getString("slotId"))),
            new Update().set("state", "AVAILABLE").set("appointmentId", null), "appointment_slots");
        appointment.put("status", "CANCELLED");
        audit(authentication, "APPOINTMENT_CANCELLED", "APPOINTMENT", id, "Cancelled an appointment.");
        notify(authentication.getName(), "CANCELLATION", "Appointment cancelled", "Your appointment was cancelled.", id);
        return withAppointmentNames(appointment);
    }

    @GetMapping("/prescriptions/me")
    public List<Map<String, Object>> prescriptions(Authentication authentication) {
        return DocumentMapper.publicDocuments(mongo.find(Query.query(Criteria.where("patientId").is(authentication.getName())).with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("issuedAt"))), Document.class, "prescriptions"));
    }

    @GetMapping("/billing/me")
    public List<Map<String, Object>> invoices(Authentication authentication) {
        return DocumentMapper.publicDocuments(mongo.find(Query.query(Criteria.where("patientId").is(authentication.getName())).with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("issuedAt"))), Document.class, "invoices"));
    }

    @GetMapping("/billing/me/payments")
    public List<Map<String, Object>> payments(Authentication authentication) {
        return DocumentMapper.publicDocuments(mongo.find(Query.query(Criteria.where("patientId").is(authentication.getName())).with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("createdAt"))), Document.class, "payments"));
    }

    public record CheckoutRequest(@NotBlank String method, @NotBlank String idempotencyKey) {}
    @PostMapping("/billing/{invoiceId}/checkout")
    @Transactional
    public Map<String, Object> checkout(Authentication authentication, @PathVariable String invoiceId, @RequestBody CheckoutRequest input) {
        if (!Set.of("SANDBOX_CARD", "SANDBOX_BANK", "SIMULATED").contains(input.method())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAYMENT_METHOD", "Invalid sandbox payment method");
        }
        Document invoice = mongo.findById(invoiceId, Document.class, "invoices");
        if (invoice == null) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Invoice not found");
        if (!authentication.getName().equals(invoice.getString("patientId"))) throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You cannot pay another patient's invoice");
        Document existing = mongo.findOne(Query.query(Criteria.where("providerRef").is(input.idempotencyKey())), Document.class, "payments");
        if (existing != null) {
            return Map.of("invoice", DocumentMapper.publicDocument(invoice),
                "payment", DocumentMapper.publicDocument(existing));
        }
        if ("PAID".equals(invoice.getString("status"))) throw new ApiException(HttpStatus.CONFLICT, "INVOICE_PAID", "Invoice is already paid");
        Date now = new Date();
        Document payment = new Document("_id", "pay_" + UUID.randomUUID())
            .append("invoiceId", invoiceId).append("patientId", authentication.getName())
            .append("providerRef", input.idempotencyKey()).append("method", input.method())
            .append("status", "SUCCEEDED").append("amountMinor", invoice.get("amountMinor"))
            .append("currency", invoice.getString("currency")).append("createdAt", now);
        try {
            mongo.insert(payment, "payments");
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_IN_PROGRESS", "Payment idempotency key was already used");
        }
        mongo.updateFirst(Query.query(Criteria.where("_id").is(invoiceId)),
            new Update().set("status", "PAID").set("paidAt", now), "invoices");
        invoice.put("status", "PAID");
        invoice.put("paidAt", now);
        notify(authentication.getName(), "BILLING", "Payment received", "Payment for your invoice was successful.", invoiceId);
        audit(authentication, "INVOICE_PAID", "INVOICE", invoiceId, "Processed a sandbox payment.");
        return Map.of("invoice", DocumentMapper.publicDocument(invoice), "payment", DocumentMapper.publicDocument(payment));
    }

    private Document requireUser(Authentication authentication) {
        Document user = mongo.findById(authentication.getName(), Document.class, "users");
        if (user == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Account not found");
        return user;
    }

    private Map<String, Object> withAppointmentNames(Document appointment) {
        Document patient = mongo.findById(appointment.getString("patientId"), Document.class, "users");
        Document doctor = mongo.findById(appointment.getString("doctorId"), Document.class, "doctors");
        Document department = mongo.findById(appointment.getString("departmentId"), Document.class, "departments");
        appointment.put("patientName", patient == null ? null : ((Document) patient.get("profile")).getString("fullName"));
        appointment.put("doctorName", doctorName(doctor));
        appointment.put("departmentName", department == null ? null : department.getString("name"));
        return DocumentMapper.publicDocument(appointment);
    }

    private String doctorName(Document doctor) {
        if (doctor == null) return null;
        Document user = mongo.findById(doctor.getString("userId"), Document.class, "users");
        return user == null ? null : ((Document) user.get("profile")).getString("fullName");
    }

    private void audit(Authentication authentication, String action, String type, String id, String summary) {
        Date now = new Date();
        Document event = new Document("_id", "aud_" + UUID.randomUUID()).append("actorId", authentication.getName())
            .append("actorRole", actorRole(authentication)).append("action", action).append("entityType", type)
            .append("entityId", id).append("at", now).append("summary", summary);
        mongo.insert(event, "audit_events");
    }

    private String actorRole(Authentication authentication) {
        return authentication.getAuthorities().stream().findFirst()
            .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("SYSTEM");
    }

    private void notify(String recipientId, String type, String title, String message, String entityId) {
        mongo.insert(new Document("_id", "not_" + UUID.randomUUID()).append("recipientId", recipientId)
            .append("type", type).append("title", title).append("message", message)
            .append("relatedEntityId", entityId).append("createdAt", new Date()).append("readAt", null), "notifications");
    }
}
