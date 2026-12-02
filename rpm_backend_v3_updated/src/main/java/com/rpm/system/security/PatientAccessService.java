package com.rpm.system.security;

import com.rpm.system.model.Patient;
import com.rpm.system.model.User;
import com.rpm.system.repository.PatientRepository;
import com.rpm.system.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Central authorization rule for patient data.
 *
 * <p>ADMIN and SIMULATOR can see every patient. A DOCTOR can only see patients
 * whose {@code assignedDoctor} matches their own full name. A NURSE can only
 * see patients explicitly assigned to them by name, or - while no nurse has
 * been assigned yet - patients under the doctor they work for. Assignment is
 * name-based in the existing schema, so this deliberately reuses that.</p>
 */
@Service
public class PatientAccessService {

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    public PatientAccessService(PatientRepository patientRepository, UserRepository userRepository) {
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
    }

    public String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth instanceof AnonymousAuthenticationToken) return null;
        return auth.getName();
    }

    public String currentRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth instanceof AnonymousAuthenticationToken) return null;
        for (GrantedAuthority authority : auth.getAuthorities()) {
            String value = authority.getAuthority();
            if (value != null && value.startsWith("ROLE_")) {
                return value.substring("ROLE_".length());
            }
        }
        return null;
    }

    public boolean hasFullAccess() {
        String role = currentRole();
        return "ADMIN".equals(role) || "SIMULATOR".equals(role);
    }

    public boolean canAccess(Patient patient) {
        if (patient == null) return false;
        if (hasFullAccess()) return true;

        User user = currentUser();
        if (user == null) return false;

        if ("DOCTOR".equals(user.getRole())) {
            return notBlank(patient.getAssignedDoctor())
                    && patient.getAssignedDoctor().equals(user.getFullName());
        }

        if ("NURSE".equals(user.getRole())) {
            if (notBlank(patient.getAssignedNurse())
                    && patient.getAssignedNurse().equals(user.getFullName())) {
                return true;
            }
            // Patients not yet assigned to a specific nurse fall back to the
            // doctor this nurse works under.
            return !notBlank(patient.getAssignedNurse())
                    && notBlank(user.getAssignedDoctor())
                    && user.getAssignedDoctor().equals(patient.getAssignedDoctor());
        }

        return false;
    }

    public void requireAccess(String patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No such patient: " + patientId));
        if (!canAccess(patient)) {
            throw new AccessDeniedException(
                    "You are not assigned to patient " + patientId);
        }
    }

    public List<Patient> filterAccessible(List<Patient> patients) {
        if (hasFullAccess()) return patients;
        User user = currentUser();
        if (user == null) return List.of();
        return patients.stream().filter(this::canAccess).toList();
    }

    public Set<String> accessiblePatientIds() {
        return filterAccessible(patientRepository.findAll()).stream()
                .map(Patient::getPatientId)
                .collect(Collectors.toSet());
    }

    private User currentUser() {
        String username = currentUsername();
        if (username == null) return null;
        return userRepository.findByUsername(username).orElse(null);
    }

    private boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }
}
