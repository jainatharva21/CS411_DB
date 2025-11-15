# Backend Setup Guide: Connecting to GCP Database

## Architecture Overview

```
Frontend (JavaScript) → Spring Boot REST API → GCP Database (Cloud SQL)
```

- **Frontend**: Makes HTTP requests using `fetch()` (already implemented in comments)
- **Spring Boot**: Provides REST API endpoints and connects to GCP database
- **GCP Database**: Stores user data (likely Cloud SQL - MySQL or PostgreSQL)

---

## Step 1: Spring Boot Configuration for GCP Cloud SQL

### Option A: Using Cloud SQL MySQL

#### 1. Add Dependencies (`pom.xml`)

```xml
<dependencies>
    <!-- Spring Boot Starter Web -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    
    <!-- Spring Data JPA -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    
    <!-- MySQL Connector -->
    <dependency>
        <groupId>com.mysql</groupId>
        <artifactId>mysql-connector-j</artifactId>
        <scope>runtime</scope>
    </dependency>
    
    <!-- Cloud SQL Socket Factory (for connecting to GCP Cloud SQL) -->
    <dependency>
        <groupId>com.google.cloud.sql</groupId>
        <artifactId>mysql-socket-factory</artifactId>
        <version>1.13.2</version>
    </dependency>
    
    <!-- GCP Cloud SQL JDBC Socket Factory -->
    <dependency>
        <groupId>com.google.cloud.sql</groupId>
        <artifactId>cloud-sql-connector-jdbc-mysql</artifactId>
        <version>1.17.1</version>
    </dependency>
</dependencies>
```

#### 2. Configure `application.properties` or `application.yml`

**For `application.properties`:**
```properties
# GCP Cloud SQL Connection
spring.datasource.url=jdbc:mysql:///${GOOGLE_CLOUD_SQL_INSTANCE}?cloudSqlInstance=${GOOGLE_CLOUD_SQL_INSTANCE}&socketFactory=com.google.cloud.sql.mysql.SocketFactory&useSSL=false

# Or if using public IP:
# spring.datasource.url=jdbc:mysql://<PUBLIC_IP>:3306/ecolens_db?useSSL=false

spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

# JPA Settings
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect

# Server Configuration
server.port=8080
```

**For `application.yml`:**
```yaml
spring:
  datasource:
    url: jdbc:mysql:///${GOOGLE_CLOUD_SQL_INSTANCE}?cloudSqlInstance=${GOOGLE_CLOUD_SQL_INSTANCE}&socketFactory=com.google.cloud.sql.mysql.SocketFactory&useSSL=false
    username: ${DB_USERNAME}
    password: ${DB_PASSWORD}
    driver-class-name: com.mysql.cj.jdbc.Driver
  
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: true
    properties:
      hibernate:
        dialect: org.hibernate.dialect.MySQLDialect

server:
  port: 8080
```

#### 3. Set Environment Variables

Create a `.env` file or set in your GCP Cloud Run/App Engine environment:

```bash
# GCP Cloud SQL Instance Connection Name
# Format: PROJECT_ID:REGION:INSTANCE_NAME
GOOGLE_CLOUD_SQL_INSTANCE=your-project-id:us-central1:ecolens-db-instance

# Database Credentials
DB_USERNAME=your_db_user
DB_PASSWORD=your_db_password
```

**To get your Cloud SQL instance name:**
1. Go to GCP Console → SQL → Your Instance
2. Copy the "Connection name" (format: `project:region:instance`)

---

### Option B: Using Cloud SQL PostgreSQL

#### 1. Add Dependencies

```xml
<dependency>
    <groupId>org.postgresql</groupId>
    <artifactId>postgresql</artifactId>
    <scope>runtime</scope>
</dependency>
<dependency>
    <groupId>com.google.cloud.sql</groupId>
    <artifactId>cloud-sql-connector-jdbc-postgres</artifactId>
    <version>1.17.1</version>
</dependency>
```

#### 2. Configuration

```properties
spring.datasource.url=jdbc:postgresql:///${GOOGLE_CLOUD_SQL_INSTANCE}?cloudSqlInstance=${GOOGLE_CLOUD_SQL_INSTANCE}&socketFactory=com.google.cloud.sql.postgres.SocketFactory
spring.datasource.driver-class-name=org.postgresql.Driver
```

---

## Step 2: Spring Boot Entity & Repository

### User Entity (`User.java`)

```java
package com.ecolens.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {
    @Id
    @Column(name = "user_id")
    private String userId;
    
    @Column(nullable = false, unique = true)
    private String email;
    
    @Column(nullable = false)
    private String password; // Should be hashed using BCrypt
    
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    
    // Constructors, getters, setters
    public User() {}
    
    public User(String userId, String email, String password) {
        this.userId = userId;
        this.email = email;
        this.password = password;
        this.createdAt = LocalDateTime.now();
    }
    
    // Getters and setters...
}
```

### Repository (`UserRepository.java`)

```java
package com.ecolens.repository;

import com.ecolens.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByUserId(String userId);
    Optional<User> findByEmail(String email);
    boolean existsByUserId(String userId);
    boolean existsByEmail(String email);
}
```

### Service (`UserService.java`)

```java
package com.ecolens.service;

import com.ecolens.entity.User;
import com.ecolens.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;

@Service
public class UserService {
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    public User registerUser(String userId, String email, String password) {
        // Check if user_id or email already exists
        if (userRepository.existsByUserId(userId)) {
            throw new RuntimeException("User ID already exists");
        }
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already registered");
        }
        
        // Hash password (IMPORTANT!)
        String hashedPassword = passwordEncoder.encode(password);
        
        // Create user with timestamp
        User user = new User(userId, email, hashedPassword);
        user.setCreatedAt(LocalDateTime.now());
        
        return userRepository.save(user);
    }
    
    public User loginUser(String email, String password) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new RuntimeException("Invalid credentials"));
        
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Invalid credentials");
        }
        
        return user;
    }
}
```

### Controller (`AuthController.java`)

```java
package com.ecolens.controller;

import com.ecolens.entity.User;
import com.ecolens.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*") // Adjust for production
public class AuthController {
    
    @Autowired
    private UserService userService;
    
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        try {
            User user = userService.registerUser(
                request.getUserId(),
                request.getEmail(),
                request.getPassword()
            );
            
            Map<String, Object> response = new HashMap<>();
            response.put("user_id", user.getUserId());
            response.put("email", user.getEmail());
            response.put("created_at", user.getCreatedAt());
            
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            User user = userService.loginUser(request.getEmail(), request.getPassword());
            
            Map<String, Object> response = new HashMap<>();
            response.put("user_id", user.getUserId());
            response.put("email", user.getEmail());
            response.put("name", user.getUserId());
            response.put("created_at", user.getCreatedAt());
            
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        }
    }
}

// DTOs
class RegisterRequest {
    private String userId;
    private String email;
    private String password;
    // getters and setters...
}

class LoginRequest {
    private String email;
    private String password;
    // getters and setters...
}
```

---

## Step 3: Update Frontend JavaScript

Replace the mock code in `script.js` with actual fetch calls:

### For Registration (around line 184-240):

```javascript
// Replace the entire block starting from line 184
fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
        user_id: userId,
        email: email,
        password: password 
    })
})
.then(res => {
    if (!res.ok) {
        return res.json().then(err => { throw new Error(err.error || "Registration failed"); });
    }
    return res.json();
})
.then(user => {
    alert(`Account created successfully!\nUser ID: ${user.user_id}\nCreated at: ${new Date(user.created_at).toLocaleString()}`);
    
    // Auto-login after registration
    const mockUser = {
        user_id: user.user_id,
        email: user.email,
        name: user.user_id,
        created_at: user.created_at
    };
    onLoginSuccess(mockUser);
    
    // Clear registration form
    document.getElementById("register-user-id").value = "";
    document.getElementById("register-email").value = "";
    document.getElementById("register-password").value = "";
})
.catch(err => alert(err.message));
```

### For Login (around line 109-153):

```javascript
fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
})
.then(res => {
    if (!res.ok) {
        return res.json().then(err => { throw new Error(err.error || "Invalid credentials"); });
    }
    return res.json();
})
.then(user => {
    const mockUser = {
        user_id: user.user_id,
        email: user.email,
        name: user.user_id || email.split("@")[0] || "User",
        created_at: user.created_at
    };
    onLoginSuccess(mockUser);
})
.catch(err => alert(err.message));
```

---

## Step 4: GCP Cloud SQL Setup Checklist

1. **Create Cloud SQL Instance** (if not done)
   - Go to GCP Console → SQL → Create Instance
   - Choose MySQL or PostgreSQL
   - Note the connection name

2. **Create Database**
   ```sql
   CREATE DATABASE ecolens_db;
   ```

3. **Create User**
   ```sql
   CREATE USER 'your_db_user'@'%' IDENTIFIED BY 'your_secure_password';
   GRANT ALL PRIVILEGES ON ecolens_db.* TO 'your_db_user'@'%';
   FLUSH PRIVILEGES;
   ```

4. **Configure Network Access**
   - For Cloud Run/App Engine: Use private IP with Cloud SQL Proxy
   - For local testing: Allow your IP address in authorized networks

5. **Security Configuration**
   - Never commit passwords to git
   - Use GCP Secret Manager for production
   - Enable SSL for production connections

---

## Step 5: Testing the Connection

1. **Test locally first:**
   ```bash
   # Set environment variables
   export GOOGLE_CLOUD_SQL_INSTANCE="your-project:region:instance"
   export DB_USERNAME="your_db_user"
   export DB_PASSWORD="your_password"
   
   # Run Spring Boot
   ./mvnw spring-boot:run
   ```

2. **Test the frontend:**
   - Open your frontend in a browser
   - Try registering a new user
   - Check GCP Console → SQL → Your Database → Tables to verify data

---

## Important Notes

1. **Password Security**: Always hash passwords using BCrypt (shown in UserService)
2. **CORS**: Configure CORS properly for production
3. **API Base URL**: If frontend and backend are on different domains, update fetch URLs:
   ```javascript
   const API_BASE_URL = 'https://your-backend-url.com';
   fetch(`${API_BASE_URL}/api/auth/register`, ...)
   ```
4. **Error Handling**: Improve error handling with try-catch and user-friendly messages
5. **Authentication Tokens**: For production, implement JWT tokens for session management

---

## Quick Reference: GCP Cloud SQL Connection Formats

### MySQL Socket Factory (Recommended for GCP)
```
jdbc:mysql:///${INSTANCE_CONNECTION_NAME}?cloudSqlInstance=${INSTANCE_CONNECTION_NAME}&socketFactory=com.google.cloud.sql.mysql.SocketFactory
```

### Public IP (for testing)
```
jdbc:mysql://<PUBLIC_IP>:3306/database_name
```

### Private IP (for VPC)
```
jdbc:mysql://<PRIVATE_IP>:3306/database_name
```

