package com.rpm.system.controller;

import com.itextpdf.text.DocumentException;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.PdfReportService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/patients")
public class PdfReportController {

    private final PdfReportService pdfReportService;
    private final PatientAccessService accessService;

    public PdfReportController(PdfReportService pdfReportService,
                               PatientAccessService accessService) {
        this.pdfReportService = pdfReportService;
        this.accessService = accessService;
    }

    @GetMapping("/{id}/report/pdf")
    public ResponseEntity<byte[]> downloadReport(@PathVariable String id) {
        accessService.requireAccess(id);
        byte[] pdf;
        try {
            pdf = pdfReportService.generatePatientReport(id);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (DocumentException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to build PDF: " + e.getMessage());
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentDisposition(
                ContentDisposition.attachment().filename("patient-report-" + id + ".pdf").build());
        headers.setContentType(MediaType.APPLICATION_PDF);

        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
