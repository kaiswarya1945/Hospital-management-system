package com.carepoint.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class SeedAccountConfig implements CommandLineRunner {
    private final MongoTemplate mongo;
    private final PasswordEncoder passwordEncoder;
    private final String password;

    public SeedAccountConfig(MongoTemplate mongo, PasswordEncoder passwordEncoder,
                             @Value("${app.dev.seed-password:demo1234}") String password) {
        this.mongo = mongo;
        this.passwordEncoder = passwordEncoder;
        this.password = password;
    }

    @Override
    public void run(String... args) {
        String hash = passwordEncoder.encode(password);
        mongo.findAll(org.bson.Document.class, "users").forEach(user -> {
            String value = user.getString("passwordHash");
            if (value == null || value.startsWith("$2b$12$SYNTHETIC") || !value.startsWith("$2")) {
                mongo.updateFirst(
                    Query.query(Criteria.where("_id").is(user.getString("_id"))),
                    new Update().set("passwordHash", hash).set("updatedAt", new java.util.Date()),
                    "users");
            }
        });
    }
}
