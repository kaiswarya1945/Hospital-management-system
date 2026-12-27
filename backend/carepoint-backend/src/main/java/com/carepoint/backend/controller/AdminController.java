package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.util.DocumentMapper;
import jakarta.validation.constraints.*;
import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.time.format.DateTimeParseException;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final MongoTemplate mongo;
    private final PasswordEncoder passwordEncoder;

    public AdminController(MongoTemplate mongo, PasswordEncoder passwordEncoder) {
        this.mongo = mongo;
        this.passwordEncoder = passwordEncoder;
    }

    public record CreateDoctor(@NotBlank String fullName, @Email @NotBlank String email, @NotBlank String departmentId,
                               @NotBlank String speciality, String qualifications, @Min(0) int experienceYears, String bio,
                               @NotBlank String licenceRef, @Min(0) int consultationFeeMinor, @Pattern(regexp="[A-Z]{3}") String currency) {}

    @PostMapping("/doctors")
    public Map<String, Object> createDoctor(@RequestBody CreateDoctor input) {
        if (mongo.exists(Query.query(Criteria.where("email").is(input.email().toLowerCase())), "users"))
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "Email already exists");
        if (mongo.exists(Query.query(Criteria.where("licenceRef").is(input.licenceRef())), "doctors"))
            throw new ApiException(HttpStatus.CONFLICT, "LICENCE_EXISTS", "Licence reference already exists");
        if (!mongo.exists(Query.query(Criteria.where("_id").is(input.departmentId())), "departments"))
            throw new ApiException(HttpStatus.NOT_FOUND, "DEPARTMENT_NOT_FOUND", "Department not found");
        Date now = new Date();
        String userId = "usr_" + UUID.randomUUID();
        Document user = new Document("_id", userId).append("email", input.email().toLowerCase())
            .append("passwordHash", passwordEncoder.encode("demo1234")).append("role","DOCTOR").append("status","ACTIVE")
            .append("profile", new Document("fullName",input.fullName()).append("phone",null).append("dateOfBirth",null)
                .append("gender",null).append("bloodGroup",null).append("allergies",List.of())
                .append("emergencyContact",null).append("address",null))
            .append("mustChangePassword",true).append("createdAt",now).append("updatedAt",now).append("version",1);
        mongo.insert(user, "users");
        Document doctor = new Document("_id","doc_"+UUID.randomUUID()).append("userId",userId)
            .append("departmentId",input.departmentId()).append("speciality",input.speciality())
            .append("qualifications",input.qualifications()).append("experienceYears",input.experienceYears())
            .append("bio",input.bio()).append("licenceRef",input.licenceRef())
            .append("consultationFeeMinor",input.consultationFeeMinor()).append("currency",input.currency())
            .append("active",true).append("createdAt",now).append("updatedAt",now).append("version",1);
        mongo.insert(doctor, "doctors");
        Document department = mongo.findById(input.departmentId(), Document.class, "departments");
        doctor.put("fullName", input.fullName());
        doctor.put("email", input.email().toLowerCase());
        doctor.put("departmentName", department == null ? null : department.getString("name"));
        return DocumentMapper.publicDocument(doctor);
    }

    @PatchMapping("/doctors/{id}")
    public Map<String, Object> updateDoctor(@PathVariable String id, @RequestBody Map<String,Object> patch) {
        Update update = new Update();
        for (String key : List.of("departmentId","speciality","qualifications","bio","licenceRef","currency")) {
            if (patch.containsKey(key)) update.set(key, patch.get(key));
        }
        if (patch.containsKey("experienceYears")) update.set("experienceYears", ((Number)patch.get("experienceYears")).intValue());
        if (patch.containsKey("consultationFeeMinor")) update.set("consultationFeeMinor", ((Number)patch.get("consultationFeeMinor")).intValue());
        if (patch.containsKey("active")) update.set("active", patch.get("active"));
        update.set("updatedAt", new Date());
        Document doctor = mongo.findAndModify(Query.query(Criteria.where("_id").is(id)), update,
            FindAndModifyOptions.options().returnNew(true), Document.class, "doctors");
        if (doctor == null) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Doctor not found");
        return enrichDoctor(doctor);
    }

    public record DepartmentRequest(@NotBlank String name, String description) {}
    @PostMapping("/departments")
    public Map<String, Object> createDepartment(@RequestBody DepartmentRequest input) {
        String slug = input.name().toLowerCase().replaceAll("[^a-z0-9]+","-").replaceAll("^-|-$","");
        if (mongo.exists(Query.query(Criteria.where("slug").is(slug)), "departments"))
            throw new ApiException(HttpStatus.CONFLICT, "SLUG_EXISTS", "Department already exists");
        Date now = new Date();
        Document department = new Document("_id","dept_"+UUID.randomUUID()).append("name",input.name())
            .append("slug",slug).append("description",input.description() == null ? "" : input.description())
            .append("headDoctorId",null).append("active",true).append("createdAt",now).append("updatedAt",now);
        mongo.insert(department, "departments");
        return DocumentMapper.publicDocument(department);
    }

    @PatchMapping("/departments/{id}")
    public Map<String, Object> updateDepartment(@PathVariable String id, @RequestBody Map<String,Object> patch) {
        Update update = new Update();
        if (patch.containsKey("name")) update.set("name", patch.get("name"));
        if (patch.containsKey("description")) update.set("description", patch.get("description"));
        if (patch.containsKey("headDoctorId")) update.set("headDoctorId", patch.get("headDoctorId"));
        if (patch.containsKey("active")) update.set("active", patch.get("active"));
        update.set("updatedAt", new Date());
        Document department = mongo.findAndModify(Query.query(Criteria.where("_id").is(id)), update,
            FindAndModifyOptions.options().returnNew(true), Document.class, "departments");
        if (department == null) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Department not found");
        return DocumentMapper.publicDocument(department);
    }

    @GetMapping("/appointments")
    public List<Map<String,Object>> appointments(@RequestParam(required=false) String status,
                                                 @RequestParam(required=false) String departmentId,
                                                 @RequestParam(required=false) String doctorId) {
        Criteria criteria = new Criteria();
        if (status != null) criteria.and("status").is(status);
        if (departmentId != null) criteria.and("departmentId").is(departmentId);
        if (doctorId != null) criteria.and("doctorId").is(doctorId);
        return mongo.find(Query.query(criteria).with(Sort.by(Sort.Order.desc("startAt"))), Document.class, "appointments")
            .stream().map(this::enrichAppointment).toList();
    }

    public record RescheduleRequest(@NotBlank String newSlotId, @NotBlank String reason) {}
    @PostMapping("/appointments/{appointmentId}/reschedule")
    @Transactional
    public Map<String,Object> reschedule(Authentication auth, @PathVariable String appointmentId, @RequestBody RescheduleRequest input) {
        Document appointment = mongo.findById(appointmentId, Document.class, "appointments");
        if (appointment == null) throw new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","Appointment not found");
        Document oldSlot = mongo.findById(appointment.getString("slotId"), Document.class, "appointment_slots");
        Document newSlot = mongo.findAndModify(Query.query(Criteria.where("_id").is(input.newSlotId())
                .and("doctorId").is(appointment.getString("doctorId")).and("state").is("AVAILABLE")),
            new Update().set("state","RESERVED").set("appointmentId",appointmentId),
            FindAndModifyOptions.options().returnNew(true), Document.class, "appointment_slots");
        if (newSlot == null) throw new ApiException(HttpStatus.CONFLICT,"SLOT_UNAVAILABLE","Slot unavailable");
        List<Document> history = new ArrayList<>(appointment.getList("rescheduleHistory", Document.class, List.of()));
        history.add(new Document("fromSlotId",appointment.getString("slotId")).append("toSlotId",input.newSlotId())
            .append("fromStartAt",appointment.get("startAt")).append("toStartAt",newSlot.get("startAt"))
            .append("changedBy",auth.getName()).append("changedAt",new Date()).append("reason",input.reason()));
        mongo.updateFirst(Query.query(Criteria.where("_id").is(appointmentId)),
            new Update().set("slotId",input.newSlotId()).set("startAt",newSlot.get("startAt")).set("endAt",newSlot.get("endAt"))
                .set("rescheduleHistory",history).set("updatedAt",new Date()).inc("version",1), "appointments");
        if (oldSlot != null) mongo.updateFirst(Query.query(Criteria.where("_id").is(oldSlot.getString("_id"))),
            new Update().set("state","AVAILABLE").set("appointmentId",null), "appointment_slots");
        appointment.put("slotId",input.newSlotId()); appointment.put("startAt",newSlot.get("startAt")); appointment.put("endAt",newSlot.get("endAt")); appointment.put("rescheduleHistory",history);
        audit(auth,"APPOINTMENT_RESCHEDULED","APPOINTMENT",appointmentId,"Rescheduled an appointment.");
        return enrichAppointment(appointment);
    }

    @GetMapping("/leave")
    public List<Map<String,Object>> leave(@RequestParam(required=false) String status) {
        Query query = status == null ? new Query() : Query.query(Criteria.where("status").is(status));
        List<Document> leave = mongo.find(query.with(Sort.by(Sort.Order.desc("createdAt"))), Document.class, "leave_requests");
        for (Document request : leave) {
            Document doctor = mongo.findById(request.getString("doctorId"), Document.class, "doctors");
            Document department = doctor == null ? null : mongo.findById(doctor.getString("departmentId"),Document.class,"departments");
            Document user = doctor == null ? null : mongo.findById(doctor.getString("userId"),Document.class,"users");
            request.put("doctorName", user == null ? null : ((Document)user.get("profile")).getString("fullName"));
            request.put("departmentName", department == null ? null : department.getString("name"));
        }
        return DocumentMapper.publicDocuments(leave);
    }

    public record DecisionRequest(@NotBlank String decision, @NotBlank String reason) {}
    @PostMapping("/leave/{leaveId}/decision")
    public Map<String,Object> decideLeave(Authentication auth, @PathVariable String leaveId, @RequestBody DecisionRequest input) {
        if (!Set.of("APPROVED","REJECTED").contains(input.decision()))
            throw new ApiException(HttpStatus.BAD_REQUEST,"INVALID_DECISION","Decision must be APPROVED or REJECTED");
        Document leave = mongo.findById(leaveId, Document.class, "leave_requests");
        if (leave == null) throw new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","Leave request not found");
        if (!"PENDING".equals(leave.getString("status"))) throw new ApiException(HttpStatus.CONFLICT,"INVALID_STATE","Leave request already decided");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(leaveId)), new Update()
            .set("status",input.decision()).set("reviewedBy",auth.getName()).set("reviewedAt",new Date())
            .set("decisionReason",input.reason()).set("updatedAt",new Date()), "leave_requests");
        leave.put("status",input.decision()); leave.put("reviewedBy",auth.getName()); leave.put("reviewedAt",new Date()); leave.put("decisionReason",input.reason());
        Document doctor=mongo.findById(leave.getString("doctorId"),Document.class,"doctors");
        String recipientId=doctor==null?leave.getString("doctorId"):doctor.getString("userId");
        mongo.insert(new Document("_id","not_"+UUID.randomUUID()).append("recipientId",recipientId)
            .append("type","LEAVE_DECISION").append("title","Leave request "+input.decision().toLowerCase())
            .append("message","Your leave request was "+input.decision().toLowerCase()+".").append("relatedEntityId",leaveId)
            .append("createdAt",new Date()).append("readAt",null),"notifications");
        audit(auth,"LEAVE_"+input.decision(),"LEAVE_REQUEST",leaveId,"Made a leave decision.");
        return DocumentMapper.publicDocument(leave);
    }

    @GetMapping("/analytics/visits")
    public Map<String,Object> analytics(@RequestParam(required=false) String fromDate,@RequestParam(required=false) String toDate,
                                        @RequestParam(required=false) String departmentId,@RequestParam(required=false) String doctorId) {
        Criteria criteria = new Criteria();
        if (fromDate != null) {
            try {
                Date from = Date.from(java.time.LocalDate.parse(fromDate).atStartOfDay(java.time.ZoneOffset.UTC).toInstant());
                criteria.and("startAt").gte(from);
            } catch (DateTimeParseException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FROM_DATE", "fromDate must be YYYY-MM-DD");
            }
        }
        if (toDate != null) {
            try {
                Date to = Date.from(java.time.LocalDate.parse(toDate).atTime(java.time.LocalTime.MAX).atZone(java.time.ZoneOffset.UTC).toInstant());
                criteria.and("startAt").lte(to);
            } catch (DateTimeParseException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TO_DATE", "toDate must be YYYY-MM-DD");
            }
        }
        if (departmentId != null) criteria.and("departmentId").is(departmentId);
        if (doctorId != null) criteria.and("doctorId").is(doctorId);
        List<Document> appointments = mongo.find(Query.query(criteria), Document.class, "appointments");
        int confirmed=0,completed=0,cancelled=0,noShow=0;
        Map<String,Integer> departments=new LinkedHashMap<>(), doctors=new LinkedHashMap<>(), days=new LinkedHashMap<>();
        for (Document appt: appointments) {
            switch(appt.getString("status")) { case "CONFIRMED" -> confirmed++; case "COMPLETED"->completed++; case "CANCELLED"->cancelled++; case "NO_SHOW"->noShow++; }
            departments.merge(appt.getString("departmentId"),1,Integer::sum);
            doctors.merge(appt.getString("doctorId"),1,Integer::sum);
            String day = appt.getDate("startAt").toInstant().atZone(java.time.ZoneOffset.UTC).toLocalDate().toString();
            days.merge(day,1,Integer::sum);
        }
        List<Map<String,Object>> byDepartment=new ArrayList<>();
        departments.forEach((id,count)->{Document d=mongo.findById(id,Document.class,"departments"); byDepartment.add(Map.of("departmentId",id,"departmentName",d==null?"":d.getString("name"),"count",count));});
        List<Map<String,Object>> byDoctor=new ArrayList<>();
        doctors.forEach((id,count)->{Document d=mongo.findById(id,Document.class,"doctors"); Document u=d==null?null:mongo.findById(d.getString("userId"),Document.class,"users"); Document dep=d==null?null:mongo.findById(d.getString("departmentId"),Document.class,"departments"); byDoctor.add(Map.of("doctorId",id,"doctorName",u==null?"":((Document)u.get("profile")).getString("fullName"),"departmentName",dep==null?"":dep.getString("name"),"count",count));});
        List<Map<String,Object>> byDay=new ArrayList<>();
        days.entrySet().stream().sorted(Map.Entry.comparingByKey()).forEach(e->byDay.add(Map.of("date",e.getKey(),"count",e.getValue())));
        return Map.of("totalVisits",appointments.size(),"confirmedCount",confirmed,"completedCount",completed,"cancelledCount",cancelled,"noShowCount",noShow,"byDepartment",byDepartment,"byDoctor",byDoctor,"byDay",byDay);
    }

    @GetMapping("/audit")
    public Map<String,Object> auditEvents(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size) {
        List<Document> items=mongo.find(Query.query(new Criteria()).with(Sort.by(Sort.Order.desc("at"))).skip((long)page*size).limit(size),Document.class,"audit_events");
        long total=mongo.count(new Query(),"audit_events");
        return Map.of("items",DocumentMapper.publicDocuments(items),"total",total,"page",page,"size",size);
    }

    @GetMapping("/settings/leave-policy")
    public Map<String,Object> leavePolicy() {
        Document policy=mongo.findOne(Query.query(Criteria.where("scope").is("GLOBAL")),Document.class,"leave_policies");
        if(policy==null) throw new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","Leave policy not found");
        return DocumentMapper.publicDocument(policy);
    }

    public record PolicyRequest(int allowanceDays, @NotBlank String period, boolean requireConflictResolution, int maxConsecutiveDays) {}
    @PutMapping("/settings/leave-policy")
    public Map<String,Object> updatePolicy(Authentication auth,@RequestBody PolicyRequest input) {
        Document policy=mongo.findOne(Query.query(Criteria.where("scope").is("GLOBAL")),Document.class,"leave_policies");
        if(policy==null) throw new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","Leave policy not found");
        int version=policy.getInteger("version",1)+1;
        Update update=new Update().set("allowanceDays",input.allowanceDays()).set("period",input.period())
            .set("requireConflictResolution",input.requireConflictResolution()).set("maxConsecutiveDays",input.maxConsecutiveDays())
            .set("version",version).set("updatedBy",auth.getName()).set("updatedAt",new Date());
        Document result=mongo.findAndModify(Query.query(Criteria.where("_id").is(policy.getString("_id"))),update,
            FindAndModifyOptions.options().returnNew(true),Document.class,"leave_policies");
        return DocumentMapper.publicDocument(result);
    }

    private Map<String,Object> enrichDoctor(Document doctor) {
        Document user=mongo.findById(doctor.getString("userId"),Document.class,"users");
        Document department=mongo.findById(doctor.getString("departmentId"),Document.class,"departments");
        doctor.put("fullName",user==null?null:((Document)user.get("profile")).getString("fullName"));
        doctor.put("email",user==null?null:user.getString("email"));
        doctor.put("departmentName",department==null?null:department.getString("name"));
        return DocumentMapper.publicDocument(doctor);
    }

    private Map<String,Object> enrichAppointment(Document appointment) {
        Document patient=mongo.findById(appointment.getString("patientId"),Document.class,"users");
        Document doctor=mongo.findById(appointment.getString("doctorId"),Document.class,"doctors");
        Document department=mongo.findById(appointment.getString("departmentId"),Document.class,"departments");
        Document doctorUser=doctor==null?null:mongo.findById(doctor.getString("userId"),Document.class,"users");
        appointment.put("patientName",patient==null?null:((Document)patient.get("profile")).getString("fullName"));
        appointment.put("doctorName",doctorUser==null?null:((Document)doctorUser.get("profile")).getString("fullName"));
        appointment.put("departmentName",department==null?null:department.getString("name"));
        return DocumentMapper.publicDocument(appointment);
    }

    private void audit(Authentication auth,String action,String type,String id,String summary) {
        mongo.insert(new Document("_id","aud_"+UUID.randomUUID()).append("actorId",auth.getName())
            .append("actorRole","SUPER_ADMIN").append("action",action).append("entityType",type).append("entityId",id)
            .append("at",new Date()).append("summary",summary),"audit_events");
    }
}
