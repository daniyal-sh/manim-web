# Security Policy

Manim-Web is currently pre-1.0. Security reports are still welcome and will be handled with care.

## Supported Versions

Only the latest `main` branch is actively considered for security fixes until the first stable release.

## Reporting a Vulnerability

Please report suspected vulnerabilities privately through GitHub security advisories when available, or by opening a minimal issue that does not disclose exploit details.

Helpful details include:

- affected package or feature
- browser and operating system
- reproduction steps
- impact
- suggested mitigation, if known

## Scope

The browser-native core should not execute arbitrary Python, shell commands, system LaTeX packages, or FFmpeg commands. Bugs that accidentally introduce those capabilities are security-sensitive.
