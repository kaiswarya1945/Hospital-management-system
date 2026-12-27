package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.util.DocumentMapper;
import jakarta.validation.constraints.NotBlank;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class DoctorController {
    private final MongoTemplate mongo;

    public DoctorController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    private Document doctor(Authentication auth) {
        Document doctor = mongo.findOne(Query.query(Criteria.where("userId").is(auth.getName())), Document.class, "doctors");
        if (doctor == null) throw new ApiException(HttpStatus.FORBIDDEN, "DOCTOR_PROFILE_NOT_FOUND", "Doctor profile not found");
        return doctor;
    }

    @GetMapping("/doctor/appointments")
    public List<Map<String, Object>> appointments(Authentication auth) {
        Document doctor = doctor(auth);
        List<Document> list = mongo.find(Query.query(Criteria.where("doctorId").is(doctor.getString("_id"))).with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("startAt"))), Document.class, "appointments");
        return list.stream().map(this::enrichAppointment).toList();
    }

    @GetMapping("/doctor/appointments/{id}")
    public Map<String, Object> appointment(Authentication auth, @PathVariable String id) {
        Document doctor = doctor(auth);
        Document appointment = mongo.findById(id, Document.class, "appointments");
        if (appointment == null || !doctor.getString("_id").equals(appointment.getString("doctorId")))
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Appointment not found");
        return enrichAppointment(appointment);
    }

    public record StatusRequest(@NotBlank String status, String clinicalNotes) {}
    @PatchMapping("/doctor/appointments/{id}/status")
    public Map<String, Object> status(Authentication auth, @PathVariable String id, @RequestBody StatusRequest input) {
        Document doctor = doctor(auth);
        Document appointment = mongo.findById(id, Document.class, "appointments");
        if (appointment == null || !doctor.getString("_id").equals(appointment.getString("doctorId")))
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Appointment not found");
        if (!Set.of("CONFIRMED","COMPLETED","CANCELLED","NO_SHOW").contains(input.status()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STATUS", "Invalid appointment status");
        Update update = new Update().set("status", input.status()).set("updatedAt", new Date()).inc("version", 1);
        if (input.clinicalNotes() != null) update.set("clinicalNotes", input.clinicalNotes());
        mongo.updateFirst(Query.query(Criteria.where("_id").is(id)), update, "appointments");
        appointment.put("status", input.status());
        if (input.clinicalNotes() != null) appointment.put("clinicalNotes", input.clinicalNotes());
        return enrichAppointment(appointment);
    }

    @GetMapping("/doctor/patients/{patientId}/history")
    public Map<String, Object> history(Authentication auth, @PathVariable String patientId) {
        Document doctor = doctor(auth);
        Criteria shared = Criteria.where("patientId").is(patientId).and("doctorId").is(doctor.getString("_id"));
        Document patient = mongo.findById(patientId, Document.class, "users");
        if (patient == null) throw new ApiException(HttpStatus.NOT_FOUND, "PATIENT_NOT_FOUND", "Patient not found");
        List<Document> appointments = mongo.find(Query.query(shared), Document.class, "appointments");
        List<Document> prescriptions = mongo.find(Query.query(Criteria.where("patientId").is(patientId).and("doctorId").is(doctor.getString("_id"))), Document.class, "prescriptions");
        return Map.of("patient", DocumentMapper.publicUser(patient),
            "appointments", appointments.stream().map(this::enrichAppointment).toList(),
            "prescriptions", DocumentMapper.publicDocuments(prescriptions));
    }

    @GetMapping("/doctor/prescriptions")
    public List<Map<String, Object>> prescriptions(Authentication auth) {
        Document doctor = doctor(auth);
        return DocumentMapper.publicDocuments(mongo.find(Query.query(Criteria.where("doctorId").is(doctor.getString("_id"))).with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("issuedAt"))), Document.class, "prescriptions"));
    }

    public record PrescriptionRequest(@NotBlank String appointmentId, List<Map<String, Object>> medications,
                                      @NotBlank String instructions, String parentPrescriptionId, String amendmentReason) {}
    @PostMapping("/prescriptions")
    public Map<String, Object> issuePrescription(Authentication auth, @RequestBody PrescriptionRequest input) {
        Document doctor = doctor(auth);
        Document appointment = mongo.findById(input.appointmentId(), Document.class, "appointments");
        if (appointment == null || !doctor.getString("_id").equals(appointment.getString("doctorId")))
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Appointment not found");
        if (input.medications() == null || input.medications().isEmpty())
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "At least one medication is required");
        int revision = 1;
        if (input.parentPrescriptionId() != null) {
            Document parent = mongo.findById(input.parentPrescriptionId(), Document.class, "prescriptions");
            if (parent == null) throw new ApiException(HttpStatus.NOT_FOUND, "PRESCRIPTION_NOT_FOUND", "Parent prescription not found");
            if (!input.appointmentId().equals(parent.getString("appointmentId"))
                || !appointment.getString("patientId").equals(parent.getString("patientId"))
                || !doctor.getString("_id").equals(parent.getString("doctorId"))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PRESCRIPTION_AMENDMENT", "Parent prescription does not belong to this appointment");
            }
            revision = parent.getInteger("revision", 1) + 1;
        }
        Document prescription = new Document("_id", "rx_" + UUID.randomUUID())
            .append("appointmentId", input.appointmentId()).append("patientId", appointment.getString("patientId"))
            .append("doctorId", doctor.getString("_id")).append("parentPrescriptionId", input.parentPrescriptionId())
            .append("amendmentReason", input.amendmentReason()).append("medications", input.medications())
            .append("instructions", input.instructions()).append("issuedAt", new Date())
            .append("revision", revision).append("immutable", true);
        mongo.insert(prescription, "prescriptions");
        Document patient = mongo.findById(appointment.getString("patientId"), Document.class, "users");
        mongo.insert(new Document("_id", "not_" + UUID.randomUUID()).append("recipientId", appointment.getString("patientId"))
            .append("type", "PRESCRIPTION").append("title", "New prescription available")
            .append("message", "A prescription was issued for your appointment.")
            .append("relatedEntityId", prescription.getString("_id")).append("createdAt", new Date()).append("readAt", null), "notifications");
        return DocumentMapper.publicDocument(prescription);
    }

    @GetMapping("/doctor/availability")
    public Map<String, Object> availability(Authentication auth) {
        Document doctor = doctor(auth);
        List<Document> rules = mongo.find(Query.query(Criteria.where("doctorId").is(doctor.getString("_id"))), Document.class, "availability_rules");
        List<Document> exceptions = mongo.find(Query.query(Criteria.where("doctorId").is(doctor.getString("_id"))), Document.class, "availability_exceptions");
        return Map.of("rules", DocumentMapper.publicDocuments(rules), "exceptions", DocumentMapper.publicDocuments(exceptions));
    }

    public record AvailabilityRequest(List<Map<String, Object>> rules) {}
    @PutMapping("/doctor/availability")
    public List<Map<String, Object>> saveAvailability(Authentication auth, @RequestBody AvailabilityRequest input) {
        Document doctor = doctor(auth);
        if (input.rules() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Availability rules are required");
        }
        mongo.remove(Query.query(Criteria.where("doctorId").is(doctor.getString("_id"))), "availability_rules");
        List<Document> saved = new ArrayList<>();
        for (Map<String, Object> rule : input.rules()) {
            Number weekdayValue = (Number) rule.get("weekday");
            int weekday = weekdayValue == null ? -1 : weekdayValue.intValue();
            if (weekday < 0 || weekday > 6) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_WEEKDAY", "weekday must be between 0 and 6");
            }
            String startLocal = Objects.toString(rule.get("startLocal"), "");
            String endLocal = Objects.toString(rule.get("endLocal"), "");
            try {
                if (LocalTime.parse(startLocal).isBefore(LocalTime.parse(endLocal))) {
                    // valid range
                } else {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TIME_RANGE", "endLocal must be after startLocal");
                }
            } catch (DateTimeParseException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TIME", "Availability times must use HH:mm");
            }
            int duration = ((Number) rule.getOrDefault("slotDurationMinutes", 30)).intValue();
            if (duration < 15 || duration > 120) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SLOT_DURATION", "Slot duration must be between 15 and 120 minutes");
            }
            Document document = new Document("_id", "rule_" + UUID.randomUUID())
                .append("doctorId", doctor.getString("_id")).append("weekday", weekday)
                .append("startLocal", startLocal).append("endLocal", endLocal)
                .append("timezone", rule.getOrDefault("timezone", "UTC"))
                .append("slotDurationMinutes", duration)
                .append("effectiveFrom", null).append("effectiveTo", null).append("active", rule.getOrDefault("active", true));
            mongo.insert(document, "availability_rules");
            saved.add(document);
        }
        return DocumentMapper.publicDocuments(saved);
    }

    public record ExceptionRequest(@NotBlank String startAt, @NotBlank String endAt, @NotBlank String reason) {}
    @PostMapping("/doctor/availability/exceptions")
    public Map<String, Object> addException(Authentication auth, @RequestBody ExceptionRequest input) {
        Document doctor = doctor(auth);
        Date start;
        Date end;
        try {
            start = Date.from(Instant.parse(input.startAt()));
            end = Date.from(Instant.parse(input.endAt()));
        } catch (DateTimeParseException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE", "Availability exception times must be ISO-8601 UTC instants");
        }
        if (!end.after(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE_RANGE", "endAt must be after startAt");
        }
        Document exception = new Document("_id", "exc_" + UUID.randomUUID()).append("doctorId", doctor.getString("_id"))
            .append("startAt", start).append("endAt", end).append("reason", input.reason()).append("createdAt", new Date());
        mongo.insert(exception, "availability_exceptions");
        return DocumentMapper.publicDocument(exception);
    }

    @DeleteMapping("/doctor/availability/exceptions/{id}")
    public void removeException(Authentication auth, @PathVariable String id) {
        Document doctor = doctor(auth);
        mongo.remove(Query.query(Criteria.where("_id").is(id).and("doctorId").is(doctor.getString("_id"))), "availability_exceptions");
    }

    @GetMapping("/doctor/leave")
    public Map<String, Object> leave(Authentication auth) {
        Document doctor = doctor(auth);
        List<Document> requests = mongo.find(Query.query(Criteria.where("doctorId").is(doctor.getString("_id"))), Document.class, "leave_requests");
        Document policy = mongo.findOne(Query.query(Criteria.where("scope").is("GLOBAL")), Document.class, "leave_policies");
        int allowance = policy == null ? 18 : policy.getInteger("allowanceDays", 18);
        int used = requests.stream().filter(r -> "APPROVED".equals(r.getString("status"))).mapToInt(r -> r.getInteger("daysRequested", 0)).sum();
        for (Document request : requests) {
            request.put("affectedAppointmentCount", affectedAppointments(request, doctor.getString("_id")));
            request.put("remainingAllowanceDays", allowance - used);
        }
        return Map.of("requests", DocumentMapper.publicDocuments(requests), "allowanceDays", allowance, "usedDays", used, "remainingDays", allowance - used);
    }

    public record LeaveRequest(@NotBlank String startDate, @NotBlank String endDate, @NotBlank String reason) {}
    @PostMapping("/doctor/leave")
    public Map<String, Object> submitLeave(Authentication auth, @RequestBody LeaveRequest input) {
        Document doctor = doctor(auth);
        LocalDate start = LocalDate.parse(input.startDate());
        LocalDate end = LocalDate.parse(input.endDate());
        if (end.isBefore(start)) throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE_RANGE", "End date must not be before start date");
        int days = (int) ChronoUnit.DAYS.between(start, end) + 1;
        Document policy = mongo.findOne(Query.query(Criteria.where("scope").is("GLOBAL")), Document.class, "leave_policies");
        if (policy == null) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "LEAVE_POLICY_NOT_FOUND", "Global leave policy is not configured");
        }
        int maxConsecutive = policy.getInteger("maxConsecutiveDays", 10);
        int allowance = policy.getInteger("allowanceDays", 18);
        if (days > maxConsecutive) throw new ApiException(HttpStatus.BAD_REQUEST, "MAX_CONSECUTIVE_DAYS", "Leave exceeds policy maximum");
        List<Document> approved = mongo.find(Query.query(Criteria.where("doctorId").is(doctor.getString("_id")).and("status").is("APPROVED")), Document.class, "leave_requests");
        int used = approved.stream().mapToInt(r -> r.getInteger("daysRequested", 0)).sum();
        if (used + days > allowance) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ALLOWANCE_EXCEEDED", "Leave request exceeds the remaining annual allowance");
        }
        Date now = new Date();
        Document leave = new Document("_id", "leave_" + UUID.randomUUID()).append("doctorId", doctor.getString("_id"))
            .append("startDate", Date.from(start.atStartOfDay(ZoneOffset.UTC).toInstant()))
            .append("endDate", Date.from(end.atTime(23,59,59).toInstant(ZoneOffset.UTC)))
            .append("daysRequested", days).append("status", "PENDING").append("reason", input.reason())
            .append("reviewedBy", null).append("reviewedAt", null).append("decisionReason", null)
            .append("policyVersion", policy.getInteger("version", 1)).append("createdAt", now).append("updatedAt", now);
        mongo.insert(leave, "leave_requests");
        return DocumentMapper.publicDocument(leave);
    }

    @PostMapping("/doctor/leave/{id}/cancel")
    public Map<String, Object> cancelLeave(Authentication auth, @PathVariable String id) {
        Document doctor = doctor(auth);
        Document leave = mongo.findById(id, Document.class, "leave_requests");
        if (leave == null || !doctor.getString("_id").equals(leave.getString("doctorId")))
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Leave request not found");
        if (!Set.of("PENDING","APPROVED").contains(leave.getString("status")))
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_STATE", "Leave request cannot be cancelled");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(id)), new Update().set("status","CANCELLED").set("updatedAt",new Date()), "leave_requests");
        leave.put("status", "CANCELLED");
        return DocumentMapper.publicDocument(leave);
    }

    private int affectedAppointments(Document leave, String doctorId) {
        Date start = leave.get("startDate", Date.class);
        Date end = leave.get("endDate", Date.class);
        long count = mongo.count(Query.query(Criteria.where("doctorId").is(doctorId).and("startAt").gte(start).lte(end).and("status").is("CONFIRMED")), "appointments");
        return (int) Math.min(count, Integer.MAX_VALUE);
    }

    private Map<String, Object> enrichAppointment(Document appointment) {
        Document patient = mongo.findById(appointment.getString("patientId"), Document.class, "users");
        Document doctor = mongo.findById(appointment.getString("doctorId"), Document.class, "doctors");
        Document department = mongo.findById(appointment.getString("departmentId"), Document.class, "departments");
        appointment.put("patientName", patient == null ? null : ((Document) patient.get("profile")).getString("fullName"));
        appointment.put("doctorName", doctor == null ? null : ((Document) mongo.findById(doctor.getString("userId"), Document.class, "users").get("profile")).getString("fullName"));
        appointment.put("departmentName", department == null ? null : department.getString("name"));
        if (appointment.get("treatmentId") != null) {
            Document treatment = mongo.findById(appointment.getString("treatmentId"), Document.class, "treatments");
            appointment.put("treatmentName", treatment == null ? null : treatment.getString("name"));
        }
        return DocumentMapper.publicDocument(appointment);
    }
}
