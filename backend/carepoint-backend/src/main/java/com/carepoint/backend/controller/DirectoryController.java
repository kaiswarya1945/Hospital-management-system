package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.util.DocumentMapper;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class DirectoryController {
    private final MongoTemplate mongo;

    public DirectoryController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @GetMapping("/departments")
    public List<Map<String, Object>> departments(@RequestParam(defaultValue = "false") boolean includeInactive) {
        Query query = includeInactive ? new Query() : Query.query(Criteria.where("active").is(true));
        return DocumentMapper.publicDocuments(mongo.find(query, Document.class, "departments"));
    }

    @GetMapping("/treatments")
    public List<Map<String, Object>> treatments(@RequestParam(required = false) String departmentId) {
        Criteria criteria = Criteria.where("active").is(true);
        if (departmentId != null) criteria.and("departmentId").is(departmentId);
        List<Document> treatments = mongo.find(Query.query(criteria), Document.class, "treatments");
        for (Document treatment : treatments) {
            Document department = mongo.findById(treatment.getString("departmentId"), Document.class, "departments");
            treatment.put("departmentName", department == null ? null : department.getString("name"));
        }
        return DocumentMapper.publicDocuments(treatments);
    }

    @GetMapping("/doctors")
    public List<Map<String, Object>> doctors(@RequestParam(required = false) String search,
                                             @RequestParam(required = false) String departmentId,
                                             @RequestParam(defaultValue = "false") boolean includeInactive) {
        Criteria criteria = new Criteria();
        if (!includeInactive) criteria.and("active").is(true);
        if (departmentId != null) criteria.and("departmentId").is(departmentId);
        Query query = Query.query(criteria);
        List<Document> doctors = mongo.find(query, Document.class, "doctors");
        List<Map<String, Object>> result = new ArrayList<>();
        String needle = search == null ? null : search.toLowerCase();
        for (Document doctor : doctors) {
            Document user = mongo.findById(doctor.getString("userId"), Document.class, "users");
            Document department = mongo.findById(doctor.getString("departmentId"), Document.class, "departments");
            String fullName = user == null ? null : ((Document) user.get("profile")).getString("fullName");
            if (needle != null && !(fullName != null && fullName.toLowerCase().contains(needle))
                && !(doctor.getString("speciality").toLowerCase().contains(needle))) continue;
            doctor.put("fullName", fullName);
            doctor.put("email", user == null ? null : user.getString("email"));
            doctor.put("departmentName", department == null ? null : department.getString("name"));
            result.add(DocumentMapper.publicDocument(doctor));
        }
        return result;
    }

    @GetMapping("/doctors/{doctorId}")
    public Map<String, Object> doctor(@PathVariable String doctorId) {
        Document doctor = mongo.findById(doctorId, Document.class, "doctors");
        if (doctor == null) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Doctor not found");
        Document user = mongo.findById(doctor.getString("userId"), Document.class, "users");
        Document department = mongo.findById(doctor.getString("departmentId"), Document.class, "departments");
        doctor.put("fullName", user == null ? null : ((Document) user.get("profile")).getString("fullName"));
        doctor.put("email", user == null ? null : user.getString("email"));
        doctor.put("departmentName", department == null ? null : department.getString("name"));
        return DocumentMapper.publicDocument(doctor);
    }

    @GetMapping("/doctors/{doctorId}/slots")
    public List<Map<String, Object>> slots(@PathVariable String doctorId,
                                           @RequestParam(required = false) String date) {
        Criteria criteria = Criteria.where("doctorId").is(doctorId);
        if (date != null) {
            java.time.LocalDate day = java.time.LocalDate.parse(date);
            java.time.Instant start = day.atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
            criteria.and("startAt").gte(Date.from(start)).lt(Date.from(start.plus(java.time.Duration.ofDays(1))));
        }
        return DocumentMapper.publicDocuments(mongo.find(Query.query(criteria).with(org.springframework.data.domain.Sort.by("startAt").ascending()), Document.class, "appointment_slots"));
    }
}
