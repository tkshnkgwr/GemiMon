# Security Policy

## 1. Data Privacy
This application operates completely on the client side.
- No cookies or external telemetry trackers are used.
- All configuration and usage history remains strictly stored within local browser `localStorage`.

## 2. Google OAuth Integration
- Authentication sync utilizes Google's official Identity Services (GSI) client popup model.
- Client secrets are never requested or stored within the application.

## 3. Reporting Vulnerabilities
Please report security concerns directly to the project maintainer rather than opening public issue tickets.
