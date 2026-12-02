package com.rpm.system.config;

import com.rpm.system.model.MedicationReminder;
import com.rpm.system.model.Patient;
import com.rpm.system.model.User;
import com.rpm.system.repository.MedicationReminderRepository;
import com.rpm.system.repository.PatientRepository;
import com.rpm.system.repository.UserRepository;
import com.rpm.system.service.PatientService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Seeds demo login accounts (1 admin, 2 doctors, 2 nurses, 1 simulator operator)
 * and demo patients/reminders on first startup.
 *
 * Demo credentials (change/remove before any real deployment):
 *   Admin:     admin / admin123
 *   Doctors:   john.smith / doctor123     sarah.lee / doctor123
 *   Nurses:    alice / nurse123           bob / nurse123
 *   Simulator: simulator / sim123
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Value("${app.demo-data.enabled:true}")
    private boolean demoDataEnabled;

    @Value("${app.demo-data.admin-password:admin123}")
    private String adminPassword;

    @Value("${app.demo-data.doctor-password:doctor123}")
    private String doctorPassword;

    @Value("${app.demo-data.nurse-password:nurse123}")
    private String nursePassword;

    @Value("${app.demo-data.simulator-password:sim123}")
    private String simulatorPassword;

    private final PatientRepository patientRepository;
    private final PatientService patientService;
    private final MedicationReminderRepository reminderRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(PatientRepository patientRepository,
                       PatientService patientService,
                       MedicationReminderRepository reminderRepository,
                       UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.patientRepository = patientRepository;
        this.patientService = patientService;
        this.reminderRepository = reminderRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!demoDataEnabled) {
            log.info("Demo data seeding is disabled (app.demo-data.enabled=false)");
            return;
        }
        log.warn("Seeding demo accounts and patients. Set APP_DEMO_DATA_ENABLED=false "
                + "and override the demo passwords before exposing this instance.");
        seedUsers();
        seedPatientsAndReminders();
    }

    private void seedUsers() {
        if (userRepository.count() > 0) return;

        userRepository.save(User.builder()
                .username("admin").password(passwordEncoder.encode(adminPassword))
                .fullName("System Admin").role("ADMIN")
                .createdAt(LocalDateTime.now()).build());

        userRepository.save(User.builder()
                .username("john.smith").password(passwordEncoder.encode(doctorPassword))
                .fullName("Dr. John Smith").role("DOCTOR").specialization("Cardiologist")
                .createdAt(LocalDateTime.now()).build());

        userRepository.save(User.builder()
                .username("sarah.lee").password(passwordEncoder.encode(doctorPassword))
                .fullName("Dr. Sarah Lee").role("DOCTOR").specialization("Pulmonologist")
                .createdAt(LocalDateTime.now()).build());

        userRepository.save(User.builder()
                .username("alice").password(passwordEncoder.encode(nursePassword))
                .fullName("Nurse Alice").role("NURSE").assignedDoctor("Dr. John Smith")
                .createdAt(LocalDateTime.now()).build());

        userRepository.save(User.builder()
                .username("bob").password(passwordEncoder.encode(nursePassword))
                .fullName("Nurse Bob").role("NURSE").assignedDoctor("Dr. Sarah Lee")
                .createdAt(LocalDateTime.now()).build());

        userRepository.save(User.builder()
                .username("simulator").password(passwordEncoder.encode(simulatorPassword))
                .fullName("Data Simulator").role("SIMULATOR")
                .createdAt(LocalDateTime.now()).build());
    }

    private void seedPatientsAndReminders() {
        if (patientRepository.count() > 0) return;

        patientService.savePatient(Patient.builder()
                .patientId("PAT001").patientName("John Carter").age(58).gender("Male")
                .bedNumber("101").diseaseType("Hypertension").bloodGroup("O+")
                .phone("9876543210").address("New York, USA").assignedDoctor("Dr. John Smith")
                .deviceActive(true).activityStatus("RESTING").build());

        patientService.savePatient(Patient.builder()
                .patientId("PAT002").patientName("Maria Gomez").age(64).gender("Female")
                .bedNumber("102").diseaseType("Diabetes").bloodGroup("A+")
                .phone("9876500001").address("Austin, USA").assignedDoctor("Dr. John Smith")
                .deviceActive(true).activityStatus("WALKING").build());

        patientService.savePatient(Patient.builder()
                .patientId("PAT003").patientName("Amit Sharma").age(45).gender("Male")
                .bedNumber("103").diseaseType("Cardiac Arrhythmia").bloodGroup("B+")
                .phone("9876500002").address("Pune, India").assignedDoctor("Dr. Sarah Lee")
                .deviceActive(true).activityStatus("SLEEPING").build());

        patientService.savePatient(Patient.builder()
                .patientId("PAT004").patientName("Emily Chen").age(71).gender("Female")
                .bedNumber("104").diseaseType("COPD").bloodGroup("AB+")
                .phone("9876500003").address("San Jose, USA").assignedDoctor("Dr. Sarah Lee")
                .deviceActive(true).activityStatus("RESTING").build());

        reminderRepository.save(MedicationReminder.builder()
                .patientId("PAT001").medicationName("Amlodipine").reminderType("MEDICATION")
                .reminderTime(LocalDateTime.now().plusHours(2))
                .message("Take Blood Pressure Medication")
                .completed(false).build());

        reminderRepository.save(MedicationReminder.builder()
                .patientId("PAT002").medicationName("Metformin").reminderType("MEDICATION")
                .reminderTime(LocalDateTime.now().minusHours(1))
                .message("Take Metformin 500mg")
                .completed(false).build());

        reminderRepository.save(MedicationReminder.builder()
                .patientId("PAT003").medicationName("Cardiology Follow-up").reminderType("APPOINTMENT")
                .reminderTime(LocalDateTime.now().plusDays(2))
                .message("Follow-up appointment with cardiologist")
                .completed(false).build());
    }
}
