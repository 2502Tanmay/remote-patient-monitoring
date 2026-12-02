package com.rpm.system.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Hibernate's {@code ddl-auto=update} adds indexes when it creates a table,
 * but is not reliable about adding them to tables that already exist. This
 * makes sure the indexes behind the patient/history and alert queries exist
 * on an existing {@code rpm_db} too. Each check is idempotent.
 */
@Component
public class DatabaseIndexInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseIndexInitializer.class);

    private final JdbcTemplate jdbcTemplate;

    public DatabaseIndexInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        ensureIndex("vital_signs", "idx_vitals_patient_recorded", "(patient_id, recorded_at)");
        ensureIndex("vital_signs", "idx_vitals_recorded", "(recorded_at)");
        ensureIndex("alerts", "idx_alerts_patient_created", "(patient_id, created_at)");
        ensureIndex("alerts", "idx_alerts_acknowledged", "(acknowledged)");
        ensureIndex("alerts", "idx_alerts_created", "(created_at)");
        ensureIndex("audit_logs", "idx_audit_created_at", "(created_at)");
        ensureIndex("audit_logs", "idx_audit_username", "(username)");
    }

    private void ensureIndex(String table, String indexName, String columns) {
        try {
            Integer existing = jdbcTemplate.queryForObject(
                    "select count(*) from information_schema.statistics "
                            + "where table_schema = database() and table_name = ? and index_name = ?",
                    Integer.class, table, indexName);
            if (existing != null && existing > 0) return;
            jdbcTemplate.execute("CREATE INDEX " + indexName + " ON " + table + " " + columns);
            log.info("Created missing index {} on {}", indexName, table);
        } catch (Exception e) {
            // Never block startup over a missing optimisation.
            log.debug("Could not create index {} on {}: {}", indexName, table, e.getMessage());
        }
    }
}
