package com.rpm.system.service;

import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import com.itextpdf.text.pdf.draw.LineSeparator;
import com.rpm.system.model.HealthReport;
import com.rpm.system.model.MedicationReminder;
import com.rpm.system.model.Patient;
import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.HealthReportRepository;
import com.rpm.system.repository.MedicationReminderRepository;
import com.rpm.system.repository.PatientRepository;
import com.rpm.system.repository.VitalSignRepository;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class PdfReportService {

    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    private static final BaseColor BRAND = new BaseColor(30, 58, 138);
    private static final Font TITLE_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, BRAND);
    private static final Font SUBTITLE_FONT = FontFactory.getFont(FontFactory.HELVETICA, 10, BaseColor.GRAY);
    private static final Font SECTION_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, BRAND);
    private static final Font LABEL_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, BaseColor.DARK_GRAY);
    private static final Font VALUE_FONT = FontFactory.getFont(FontFactory.HELVETICA, 9, BaseColor.BLACK);
    private static final Font TABLE_HEADER_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, BaseColor.WHITE);
    private static final Font TABLE_CELL_FONT = FontFactory.getFont(FontFactory.HELVETICA, 9, BaseColor.BLACK);
    private static final Font FOOTER_FONT = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 8, BaseColor.GRAY);

    private final PatientRepository patientRepository;
    private final VitalSignRepository vitalSignRepository;
    private final HealthReportRepository healthReportRepository;
    private final MedicationReminderRepository medicationReminderRepository;

    public PdfReportService(PatientRepository patientRepository,
                             VitalSignRepository vitalSignRepository,
                             HealthReportRepository healthReportRepository,
                             MedicationReminderRepository medicationReminderRepository) {
        this.patientRepository = patientRepository;
        this.vitalSignRepository = vitalSignRepository;
        this.healthReportRepository = healthReportRepository;
        this.medicationReminderRepository = medicationReminderRepository;
    }

    public byte[] generatePatientReport(String patientId) throws DocumentException {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found: " + patientId));

        List<VitalSign> vitals = vitalSignRepository.findTop50ByPatientIdOrderByRecordedAtDesc(patientId);
        List<HealthReport> reports = healthReportRepository.findByPatientIdOrderByGeneratedAtDesc(patientId);
        List<MedicationReminder> reminders = medicationReminderRepository.findByPatientIdOrderByReminderTimeAsc(patientId);

        Document document = new Document(PageSize.A4, 40, 40, 50, 40);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(document, out);
        document.open();

        addHeader(document, patient);
        addPatientInfo(document, patient);
        addVitalsSection(document, vitals);
        addRiskSection(document, reports);
        addPrescriptionsSection(document, reminders);
        addFooter(document);

        document.close();
        return out.toByteArray();
    }

    private void addHeader(Document document, Patient patient) throws DocumentException {
        document.add(new Paragraph("Remote Patient Monitoring — Medical Report", TITLE_FONT));

        Paragraph sub = new Paragraph("Generated " + DT_FMT.format(LocalDateTime.now()), SUBTITLE_FONT);
        sub.setSpacingAfter(14);
        document.add(sub);

        document.add(new Chunk(new LineSeparator()));
        document.add(Chunk.NEWLINE);
    }

    private void addPatientInfo(Document document, Patient patient) throws DocumentException {
        document.add(sectionTitle("Patient Information"));

        PdfPTable table = new PdfPTable(4);
        table.setWidthPercentage(100);
        table.setSpacingBefore(6);
        table.setSpacingAfter(14);
        table.setWidths(new float[]{1.2f, 2f, 1.2f, 2f});

        addInfoRow(table, "Name", nullSafe(patient.getPatientName()), "Patient ID", nullSafe(patient.getPatientId()));
        addInfoRow(table, "Age / Gender", nullSafe(patient.getAge()) + " / " + nullSafe(patient.getGender()),
                "Bed No.", nullSafe(patient.getBedNumber()));
        addInfoRow(table, "Condition", nullSafe(patient.getDiseaseType()), "Blood Group", nullSafe(patient.getBloodGroup()));
        addInfoRow(table, "Attending Doctor", nullSafe(patient.getAssignedDoctor()),
                "Attending Nurse", nullSafe(patient.getAssignedNurse()));
        addInfoRow(table, "Status", nullSafe(patient.getStatus()), "Risk Level", nullSafe(patient.getRiskLevel()));

        document.add(table);
    }

    private void addVitalsSection(Document document, List<VitalSign> vitals) throws DocumentException {
        document.add(sectionTitle("Vital Signs"));

        if (vitals.isEmpty()) {
            Paragraph p = new Paragraph("No vital sign readings recorded yet.", VALUE_FONT);
            p.setSpacingAfter(10);
            document.add(p);
            return;
        }

        VitalSign latest = vitals.get(0);
        Paragraph latestP = new Paragraph();
        latestP.setSpacingBefore(4);
        latestP.setSpacingAfter(8);
        latestP.add(new Chunk("Latest reading (" + fmt(latest.getRecordedAt()) + "):  ", LABEL_FONT));
        latestP.add(new Chunk(
                "HR " + nullSafe(latest.getHeartRate()) + " bpm   |   BP " + nullSafe(latest.getBloodPressure())
                        + " mmHg   |   Temp " + nullSafe(latest.getTemperature()) + " °F   |   SpO2 "
                        + nullSafe(latest.getOxygenLevel()) + "%   |   Resp " + nullSafe(latest.getRespiratoryRate())
                        + "/min   |   Glucose " + nullSafe(latest.getBloodGlucose()) + " mg/dL",
                VALUE_FONT));
        document.add(latestP);

        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        table.setSpacingAfter(4);
        table.setWidths(new float[]{2.2f, 1f, 1.3f, 1f, 1f, 1.3f});
        addTableHeader(table, "Recorded At", "HR", "BP", "Temp", "SpO2", "Glucose");

        int max = Math.min(vitals.size(), 10);
        for (int i = 0; i < max; i++) {
            VitalSign v = vitals.get(i);
            table.addCell(bodyCell(fmt(v.getRecordedAt())));
            table.addCell(bodyCell(nullSafe(v.getHeartRate())));
            table.addCell(bodyCell(nullSafe(v.getBloodPressure())));
            table.addCell(bodyCell(nullSafe(v.getTemperature())));
            table.addCell(bodyCell(nullSafe(v.getOxygenLevel())));
            table.addCell(bodyCell(nullSafe(v.getBloodGlucose())));
        }
        document.add(table);

        Paragraph note = new Paragraph("Showing the most recent " + max + " of " + vitals.size() + " total readings.", FOOTER_FONT);
        note.setSpacingAfter(10);
        document.add(note);
    }

    private void addRiskSection(Document document, List<HealthReport> reports) throws DocumentException {
        document.add(sectionTitle("Risk Assessment & Health Advice"));

        if (reports.isEmpty()) {
            Paragraph p = new Paragraph("No risk assessment has been run for this patient yet.", VALUE_FONT);
            p.setSpacingAfter(10);
            document.add(p);
            return;
        }

        HealthReport latest = reports.get(0);
        Paragraph p = new Paragraph();
        p.setSpacingBefore(4);
        p.add(new Chunk("Risk Level: ", LABEL_FONT));
        p.add(new Chunk(nullSafe(latest.getRiskLevel()) + "\n", VALUE_FONT));
        p.add(new Chunk("Heart Rate Trend: ", LABEL_FONT));
        String trend = latest.getHeartRateTrend() != null
                ? (latest.getHeartRateTrend() > 0 ? "+" : "") + latest.getHeartRateTrend() + "%"
                : "—";
        p.add(new Chunk(trend + "\n", VALUE_FONT));
        p.add(new Chunk("Recommendation: ", LABEL_FONT));
        p.add(new Chunk(nullSafe(latest.getRecommendation()), VALUE_FONT));
        p.setSpacingAfter(4);
        document.add(p);

        Paragraph assessedAt = new Paragraph("Assessed " + fmt(latest.getGeneratedAt()), FOOTER_FONT);
        assessedAt.setSpacingAfter(10);
        document.add(assessedAt);
    }

    private void addPrescriptionsSection(Document document, List<MedicationReminder> reminders) throws DocumentException {
        document.add(sectionTitle("Prescriptions & Follow-ups"));

        if (reminders.isEmpty()) {
            document.add(new Paragraph("No prescriptions or follow-ups on file.", VALUE_FONT));
            return;
        }

        PdfPTable table = new PdfPTable(5);
        table.setWidthPercentage(100);
        table.setSpacingAfter(10);
        table.setWidths(new float[]{1f, 2f, 1.6f, 1f, 2.2f});
        addTableHeader(table, "Type", "Medication / Details", "Scheduled", "Status", "Instructions");

        for (MedicationReminder r : reminders) {
            table.addCell(bodyCell(nullSafe(r.getReminderType())));
            table.addCell(bodyCell(nullSafe(r.getMedicationName())));
            table.addCell(bodyCell(fmt(r.getReminderTime())));
            table.addCell(bodyCell(Boolean.TRUE.equals(r.getCompleted()) ? "Completed" : "Pending"));
            table.addCell(bodyCell(nullSafe(r.getMessage())));
        }
        document.add(table);
    }

    private void addFooter(Document document) throws DocumentException {
        document.add(new Chunk(new LineSeparator()));
        Paragraph disclaimer = new Paragraph(
                "This report was generated automatically by the RPM System based on recorded device data and " +
                        "clinician entries. It is intended to support, not replace, clinical judgement. Please " +
                        "consult the attending physician for any decisions regarding patient care.",
                FOOTER_FONT);
        disclaimer.setSpacingBefore(6);
        document.add(disclaimer);
    }

    private Paragraph sectionTitle(String text) {
        Paragraph p = new Paragraph(text, SECTION_FONT);
        p.setSpacingBefore(10);
        p.setSpacingAfter(4);
        return p;
    }

    private void addInfoRow(PdfPTable table, String label1, String value1, String label2, String value2) {
        table.addCell(labelCell(label1));
        table.addCell(valueCell(value1));
        table.addCell(labelCell(label2));
        table.addCell(valueCell(value2));
    }

    private void addTableHeader(PdfPTable table, String... headers) {
        for (String h : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(h, TABLE_HEADER_FONT));
            cell.setBackgroundColor(BRAND);
            cell.setPadding(5);
            table.addCell(cell);
        }
    }

    private PdfPCell labelCell(String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, LABEL_FONT));
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setPadding(4);
        cell.setBackgroundColor(new BaseColor(245, 247, 250));
        return cell;
    }

    private PdfPCell valueCell(String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, VALUE_FONT));
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setPadding(4);
        return cell;
    }

    private PdfPCell bodyCell(String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, TABLE_CELL_FONT));
        cell.setPadding(5);
        return cell;
    }

    private String fmt(LocalDateTime dt) {
        return dt == null ? "—" : DT_FMT.format(dt);
    }

    private String nullSafe(Object o) {
        return o == null ? "—" : o.toString();
    }
}
