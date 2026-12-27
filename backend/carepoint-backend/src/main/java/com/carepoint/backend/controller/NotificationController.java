package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.util.DocumentMapper;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {
    private final MongoTemplate mongo;

    public NotificationController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @GetMapping
    public List<Map<String,Object>> list(Authentication authentication) {
        return DocumentMapper.publicDocuments(mongo.find(Query.query(Criteria.where("recipientId").is(authentication.getName()))
            .with(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Order.desc("createdAt"))), Document.class, "notifications"));
    }

    @PostMapping("/{id}/read")
    public void read(Authentication authentication, @PathVariable String id) {
        Document notification=mongo.findById(id,Document.class,"notifications");
        if(notification==null) throw new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","Notification not found");
        if(!authentication.getName().equals(notification.getString("recipientId"))) throw new ApiException(HttpStatus.FORBIDDEN,"FORBIDDEN","Cannot read another user's notification");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(id)),new Update().set("readAt",new Date()),"notifications");
    }

    @PostMapping("/read-all")
    public void readAll(Authentication authentication) {
        mongo.updateMulti(Query.query(Criteria.where("recipientId").is(authentication.getName()).and("readAt").is(null)),
            new Update().set("readAt",new Date()),"notifications");
    }
}
