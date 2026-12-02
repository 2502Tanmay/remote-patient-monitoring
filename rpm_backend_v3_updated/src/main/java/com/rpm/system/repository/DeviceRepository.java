package com.rpm.system.repository;

import com.rpm.system.model.Device;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeviceRepository extends JpaRepository<Device, String> {
    Optional<Device> findByPatientId(String patientId);
    List<Device> findByStatus(String status);
    long countByStatus(String status);
}
