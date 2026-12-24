# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- Variables `slide_current`, `slide_next`, `service_count` and `screen_hidden`.
- Up to 50 service items and slides as variables (was 20).
- Hostnames can be used as the address.

### Changed

- Moved to the current Companion module API.
- `slide_1`, `slide_2`, … hold the full text of the slide instead of the first 19 characters.
- The password is stored as a secret, so it is no longer included in exported configurations.

### Fixed

- Reconnects by itself when OpenLP restarts or the network drops.
- `slide_tag` follows slide changes within a service item.
- Selecting a service item that doesn't exist no longer causes an error.

## [0.1.6]

- Switching between slides using tags: V1, C1, C2, P1, ...

## [0.1.5]

- Re-written to ES6.
- Allows switching between OpenLP 2.4.6 and 3.0.
- Fetches service items into variables.
- Allows jumping to a specific service item or slide.

## [0.1.2]

- New toggle action blank/show.
