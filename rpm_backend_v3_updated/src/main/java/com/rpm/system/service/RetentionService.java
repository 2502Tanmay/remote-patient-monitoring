package com.rpm.system.service;

import com.rpm.system.audit.AuditLogRepository;
import com.rpm.system.repository.AlertRepository;
import com.rpm.system.repository.VitalSignRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Keeps the time-series tables bounded. Vitals are the table that grows
 * fastest (one row per patient per simulator tick), so without this the
 * database grows forever and queries slow down.
 */
@Service
public class RetentionService {

    private static final Logger log = LoggerFactory.getLogger(RetentionService.class);

    private final VitalSignRepository vitalSignRepository;
    private final AlertRepository alertRepository;
    private final AuditLogRepository auditLogRepository;

    @Value("${app.retention.enabled:true}")
    private boolean enabled;

    @Value("${app.retention.vitals-days:30}")
    private int vitalsDays;

    @Value("${app.retention.alerts-days:90}")
    private int alertsDays;

    @Value("${app.retention.audit-days:365}")
    private int auditDays;

    public RetentionService(VitalSignRepository vitalSignRepository,
                            AlertRepository alertRepository,
                            AuditLogRepository auditLogRepository) {
        this.vitalSignRepository = vitalSignRepository;
        this.alertRepository = alertRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Scheduled(cron = "${app.retention.cron:0 0 3 * * *}")
    @Transactional
    public void purgeOldData() {
        if (!enabled) return;

        LocalDateTime now = LocalDateTime.now();
        long vitals = vitalSignRepository.deleteByRecordedAtBefore(now.minusDays(vitalsDays));
        long alerts = alertRepository.deleteByCreatedAtBefore(now.minusDays(alertsDays));
        long audits = auditLogRepository.deleteByCreatedAtBefore(now.minusDays(auditDays));

        if (vitals + alerts + audits > 0) {
            log.info("Retention purge removed {} vitals, {} alerts, {} audit rows",
                    vitals, alerts, audits);
        }
    }
}
