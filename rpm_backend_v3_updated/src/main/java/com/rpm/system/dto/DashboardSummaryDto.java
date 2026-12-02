package com.rpm.system.dto;

public class DashboardSummaryDto {
    private long totalPatients;
    private long criticalPatients;
    private long stablePatients;
    private long activeDevices;
    private long todaysAlerts;
    private long highRiskPatients;
    private double avgHeartRate;
    private double avgOxygenLevel;
    private double avgTemperature;
    private String avgBloodPressure;

    public DashboardSummaryDto() {}

    public long getTotalPatients() { return totalPatients; }
    public void setTotalPatients(long totalPatients) { this.totalPatients = totalPatients; }

    public long getCriticalPatients() { return criticalPatients; }
    public void setCriticalPatients(long criticalPatients) { this.criticalPatients = criticalPatients; }

    public long getStablePatients() { return stablePatients; }
    public void setStablePatients(long stablePatients) { this.stablePatients = stablePatients; }

    public long getActiveDevices() { return activeDevices; }
    public void setActiveDevices(long activeDevices) { this.activeDevices = activeDevices; }

    public long getTodaysAlerts() { return todaysAlerts; }
    public void setTodaysAlerts(long todaysAlerts) { this.todaysAlerts = todaysAlerts; }

    public long getHighRiskPatients() { return highRiskPatients; }
    public void setHighRiskPatients(long highRiskPatients) { this.highRiskPatients = highRiskPatients; }

    public double getAvgHeartRate() { return avgHeartRate; }
    public void setAvgHeartRate(double avgHeartRate) { this.avgHeartRate = avgHeartRate; }

    public double getAvgOxygenLevel() { return avgOxygenLevel; }
    public void setAvgOxygenLevel(double avgOxygenLevel) { this.avgOxygenLevel = avgOxygenLevel; }

    public double getAvgTemperature() { return avgTemperature; }
    public void setAvgTemperature(double avgTemperature) { this.avgTemperature = avgTemperature; }

    public String getAvgBloodPressure() { return avgBloodPressure; }
    public void setAvgBloodPressure(String avgBloodPressure) { this.avgBloodPressure = avgBloodPressure; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final DashboardSummaryDto d = new DashboardSummaryDto();
        public Builder totalPatients(long v) { d.totalPatients = v; return this; }
        public Builder criticalPatients(long v) { d.criticalPatients = v; return this; }
        public Builder stablePatients(long v) { d.stablePatients = v; return this; }
        public Builder activeDevices(long v) { d.activeDevices = v; return this; }
        public Builder todaysAlerts(long v) { d.todaysAlerts = v; return this; }
        public Builder highRiskPatients(long v) { d.highRiskPatients = v; return this; }
        public Builder avgHeartRate(double v) { d.avgHeartRate = v; return this; }
        public Builder avgOxygenLevel(double v) { d.avgOxygenLevel = v; return this; }
        public Builder avgTemperature(double v) { d.avgTemperature = v; return this; }
        public Builder avgBloodPressure(String v) { d.avgBloodPressure = v; return this; }
        public DashboardSummaryDto build() { return d; }
    }
}
