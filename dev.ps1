# Run the whole RPM project with one command (Windows PowerShell):
#
#   $env:SPRING_DATASOURCE_PASSWORD = "your-mysql-password"
#   .\dev.ps1
#
# The backend reads its DB password and JWT secret from the environment
# (see application.properties), so nothing secret lives in the repo.

if (-not $env:SPRING_DATASOURCE_PASSWORD) {
    Write-Error "SPRING_DATASOURCE_PASSWORD is not set. Example: `$env:SPRING_DATASOURCE_PASSWORD = 'your-mysql-password'"
    exit 1
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Start-Process -PassThru -WorkingDirectory "$root\rpm_backend_v3_updated" `
    -FilePath "mvn" -ArgumentList "-q", "spring-boot:run"
$frontend = Start-Process -PassThru -WorkingDirectory "$root\rpm_frontend_v3_updated" `
    -FilePath "npm" -ArgumentList "run", "dev", "--", "--host", "localhost", "--port", "5173"

Write-Host "Backend  pid $($backend.Id) -> http://localhost:8080"
Write-Host "Frontend pid $($frontend.Id) -> http://localhost:5173"
Write-Host "Press Ctrl+C to stop."

try {
    Wait-Process -Id $backend.Id, $frontend.Id
} finally {
    Stop-Process -Id $backend.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $frontend.Id -ErrorAction SilentlyContinue
}
