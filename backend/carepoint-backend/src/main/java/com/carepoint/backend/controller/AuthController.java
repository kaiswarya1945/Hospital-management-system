package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.security.JwtService;
import com.carepoint.backend.util.DocumentMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final MongoTemplate mongo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String devPassword;

    public AuthController(MongoTemplate mongo, PasswordEncoder passwordEncoder, JwtService jwtService,
                          @Value("${app.dev.seed-password:demo1234}") String devPassword) {
        this.mongo = mongo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.devPassword = devPassword;
    }

    public record RegisterRequest(@NotBlank @Size(min = 2) String fullName, @Email @NotBlank String email,
                                  @NotBlank @Size(min = 8) String password, String phone) {}
    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password, @NotBlank String expectedRole) {}

    @PostMapping("/register")
    public Map<String, Object> register(@Valid @RequestBody RegisterRequest input) {
        String email = input.email().trim().toLowerCase();
        if (mongo.exists(Query.query(Criteria.where("email").is(email)), "users")) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "An account with this email already exists");
        }
        Date now = new Date();
        org.bson.Document profile = new org.bson.Document("fullName", input.fullName().trim())
            .append("phone", input.phone())
            .append("dateOfBirth", null).append("gender", null).append("bloodGroup", null)
            .append("allergies", java.util.List.of()).append("emergencyContact", null).append("address", null);
        org.bson.Document user = new org.bson.Document("_id", "usr_" + java.util.UUID.randomUUID())
            .append("email", email).append("passwordHash", passwordEncoder.encode(input.password()))
            .append("role", "PATIENT").append("status", "ACTIVE").append("profile", profile)
            .append("mustChangePassword", false).append("createdAt", now).append("updatedAt", now).append("version", 1);
        mongo.insert(user, "users");
        return session(user);
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest input) {
        org.bson.Document user = mongo.findOne(Query.query(Criteria.where("email").is(input.email().trim().toLowerCase())), org.bson.Document.class, "users");
        if (user == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password");
        if (!passwordEncoder.matches(input.password(), user.getString("passwordHash"))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password");
        }
        if (!"ACTIVE".equals(user.getString("status"))) throw new ApiException(HttpStatus.UNAUTHORIZED, "ACCOUNT_DISABLED", "This account is disabled");
        if (!input.expectedRole().equals(user.getString("role"))) throw new ApiException(HttpStatus.FORBIDDEN, "WRONG_PORTAL", "Please sign in using the correct portal");
        return session(user);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(Authentication authentication) {
        return Map.of();
    }

    private Map<String, Object> session(org.bson.Document user) {
        String userId = user.getString("_id");
        String role = user.getString("role");
        String token = jwtService.createToken(userId, role);
        Map<String, Object> session = new LinkedHashMap<>();
        session.put("accessToken", token);
        session.put("expiresAt", jwtService.expiresAt(token).toString());
        session.put("user", DocumentMapper.publicUser(user));
        if ("DOCTOR".equals(role)) {
            org.bson.Document doctor = mongo.findOne(Query.query(Criteria.where("userId").is(userId)), org.bson.Document.class, "doctors");
            if (doctor != null) session.put("doctorId", doctor.getString("_id"));
        }
        return session;
    }
}
