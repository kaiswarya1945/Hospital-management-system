package com.carepoint.backend.controller;

import com.carepoint.backend.exception.ApiException;
import com.carepoint.backend.security.JwtService;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AuthControllerTest {
    private MongoTemplate mongo;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthController controller;

    @BeforeEach
    void setUp() {
        mongo = mock(MongoTemplate.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        controller = new AuthController(mongo, passwordEncoder, jwtService, "demo1234");
    }

    @Test
    void loginRejectsUnknownAccount() {
        when(mongo.findOne(any(Query.class), eq(Document.class), eq("users"))).thenReturn(null);

        ApiException exception = assertThrows(ApiException.class,
            () -> controller.login(new AuthController.LoginRequest("missing@example.com", "bad-password", "PATIENT")));

        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
        assertEquals("INVALID_CREDENTIALS", exception.getCode());
    }

    @Test
    void loginRejectsWrongPortalRole() {
        Document user = new Document("_id", "usr_patient")
            .append("email", "patient@example.com")
            .append("passwordHash", "encoded")
            .append("role", "PATIENT")
            .append("status", "ACTIVE")
            .append("profile", new Document("fullName", "Test Patient"));
        when(mongo.findOne(any(Query.class), eq(Document.class), eq("users"))).thenReturn(user);
        when(passwordEncoder.matches("demo1234", "encoded")).thenReturn(true);

        ApiException exception = assertThrows(ApiException.class,
            () -> controller.login(new AuthController.LoginRequest("patient@example.com", "demo1234", "DOCTOR")));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals("WRONG_PORTAL", exception.getCode());
    }

    @Test
    void registrationRejectsExistingEmail() {
        when(mongo.exists(any(Query.class), eq("users"))).thenReturn(true);

        ApiException exception = assertThrows(ApiException.class,
            () -> controller.register(new AuthController.RegisterRequest(
                "Test Patient", "patient@example.com", "demo1234", null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        assertEquals("EMAIL_EXISTS", exception.getCode());
    }
}
