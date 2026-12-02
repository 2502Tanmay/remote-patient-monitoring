package com.rpm.system.controller;

import com.rpm.system.dto.AssignDoctorRequest;
import com.rpm.system.dto.CreateUserRequest;
import com.rpm.system.dto.UpdateUserRequest;
import com.rpm.system.model.Patient;
import com.rpm.system.model.User;
import com.rpm.system.repository.PatientRepository;
import com.rpm.system.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepository, PatientRepository patientRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/doctors")
    public List<Map<String, Object>> doctors() {
        List<User> nurses = userRepository.findByRole("NURSE");
        return userRepository.findByRole("DOCTOR").stream()
                .map(d -> {
                    long nurseCount = nurses.stream()
                            .filter(n -> d.getFullName().equals(n.getAssignedDoctor()))
                            .count();
                    Map<String, Object> m = new HashMap<>();
                    m.put("username", d.getUsername());
                    m.put("fullName", d.getFullName());
                    m.put("specialization", d.getSpecialization() == null ? "" : d.getSpecialization());
                    m.put("nurseCount", nurseCount);
                    return m;
                })
                .toList();
    }

    @GetMapping("/nurses")
    public List<Map<String, Object>> nurses() {
        return userRepository.findByRole("NURSE").stream()
                .map(n -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("username", n.getUsername());
                    m.put("fullName", n.getFullName());
                    m.put("assignedDoctor", n.getAssignedDoctor() == null ? "" : n.getAssignedDoctor());
                    return m;
                })
                .toList();
    }

    /** Quick counts for the Admin Overview page. */
    @GetMapping("/summary")
    public Map<String, Object> summary() {
        List<User> nurses = userRepository.findByRole("NURSE");
        long unassigned = nurses.stream()
                .filter(n -> n.getAssignedDoctor() == null || n.getAssignedDoctor().isBlank())
                .count();

        Map<String, Object> m = new HashMap<>();
        m.put("totalDoctors", userRepository.findByRole("DOCTOR").size());
        m.put("totalNurses", nurses.size());
        m.put("unassignedNurses", unassigned);
        m.put("totalPatients", patientRepository.count());
        return m;
    }

    /** Admin creates a new Doctor or Nurse login account. */
    @PostMapping
    public Map<String, Object> createUser(@Valid @RequestBody CreateUserRequest req) {
        if (req.getUsername() == null || req.getUsername().isBlank()
                || req.getPassword() == null || req.getPassword().isBlank()
                || req.getFullName() == null || req.getFullName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "username, password and fullName are required");
        }
        String role = req.getRole() == null ? "" : req.getRole().toUpperCase();
        if (!role.equals("DOCTOR") && !role.equals("NURSE")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "role must be DOCTOR or NURSE");
        }
        if (userRepository.existsByUsername(req.getUsername())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already taken: " + req.getUsername());
        }

        User user = User.builder()
                .username(req.getUsername())
                .password(passwordEncoder.encode(req.getPassword()))
                .fullName(req.getFullName())
                .role(role)
                .specialization(role.equals("DOCTOR") ? req.getSpecialization() : null)
                .createdAt(LocalDateTime.now())
                .build();
        userRepository.save(user);

        Map<String, Object> m = new HashMap<>();
        m.put("username", user.getUsername());
        m.put("fullName", user.getFullName());
        m.put("role", user.getRole());
        return m;
    }

    /**
     * Admin edits an existing Doctor/Nurse account's name, specialization
     * and/or password. If a doctor's full name changes, every nurse and
     * patient record that references them by that name (assignedDoctor) is
     * updated to match - those are plain string references, not a foreign
     * key, so they'd otherwise silently go stale.
     */
    @PatchMapping("/{username}")
    public Map<String, Object> updateUser(@PathVariable String username, @Valid @RequestBody UpdateUserRequest req) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No such user: " + username));
        if (!"DOCTOR".equals(user.getRole()) && !"NURSE".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only doctor/nurse accounts can be edited here");
        }

        String oldFullName = user.getFullName();

        if (req.getFullName() != null && !req.getFullName().isBlank()) {
            user.setFullName(req.getFullName());
        }
        if ("DOCTOR".equals(user.getRole()) && req.getSpecialization() != null) {
            user.setSpecialization(req.getSpecialization());
        }
        if (req.getPassword() != null && !req.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(req.getPassword()));
        }
        userRepository.save(user);

        if ("DOCTOR".equals(user.getRole()) && !user.getFullName().equals(oldFullName)) {
            userRepository.findByRole("NURSE").stream()
                    .filter(n -> oldFullName.equals(n.getAssignedDoctor()))
                    .forEach(n -> { n.setAssignedDoctor(user.getFullName()); userRepository.save(n); });

            List<Patient> patients = patientRepository.findAll();
            patients.stream()
                    .filter(p -> oldFullName.equals(p.getAssignedDoctor()))
                    .forEach(p -> { p.setAssignedDoctor(user.getFullName()); patientRepository.save(p); });
        }

        Map<String, Object> m = new HashMap<>();
        m.put("username", user.getUsername());
        m.put("fullName", user.getFullName());
        m.put("specialization", user.getSpecialization() == null ? "" : user.getSpecialization());
        return m;
    }

    /** Admin assigns (or reassigns / unassigns) a nurse to a doctor. */
    @PatchMapping("/nurses/{username}/assign-doctor")
    public Map<String, Object> assignDoctor(@PathVariable String username, @RequestBody AssignDoctorRequest req) {
        User nurse = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No such user: " + username));
        if (!"NURSE".equals(nurse.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, username + " is not a nurse account");
        }
        String doctorName = req.getDoctorFullName();
        if (doctorName != null && !doctorName.isBlank()) {
            boolean doctorExists = userRepository.findByRole("DOCTOR").stream()
                    .anyMatch(d -> d.getFullName().equals(doctorName));
            if (!doctorExists) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No such doctor: " + doctorName);
            }
        }
        nurse.setAssignedDoctor((doctorName == null || doctorName.isBlank()) ? null : doctorName);
        userRepository.save(nurse);

        Map<String, Object> m = new HashMap<>();
        m.put("username", nurse.getUsername());
        m.put("fullName", nurse.getFullName());
        m.put("assignedDoctor", nurse.getAssignedDoctor() == null ? "" : nurse.getAssignedDoctor());
        return m;
    }

    /** Admin removes a Doctor or Nurse account. */
    @DeleteMapping("/{username}")
    public void deleteUser(@PathVariable String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No such user: " + username));
        if ("ADMIN".equals(user.getRole()) || "SIMULATOR".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin and Simulator accounts can't be removed here");
        }
        userRepository.delete(user);
    }
}
