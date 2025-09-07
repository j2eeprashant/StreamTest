# Overview

This is a Live Stream Class Automation framework that enables **interactive record-and-replay testing** for educational live streaming applications. The system allows users to manually perform test sequences on both teacher and student portals while recording every action, then replay those exact sequences simultaneously at massive scale with 1 teacher + 1000 concurrent students for comprehensive load testing. 

The framework features an **interactive recording interface** where users perform actual test steps in live browser windows, capturing all clicks, typing, navigation, and interactions. These recorded sequences are then replayed across hundreds of browser instances to simulate realistic classroom scenarios.

**Key Features:**
- **Interactive Recording**: Real browser windows for manual test creation
- **Massive Scale Replay**: 1000+ concurrent student simulations 
- **Exact Action Replay**: Reproduces recorded steps with precise timing
- **Comprehensive Screenshots**: Visual documentation of every test step
- **Load Testing**: Tests application performance under realistic load
- **User-Friendly Interface**: Simple menu-driven operation

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Testing Framework Architecture
The system uses a modular testing architecture built on Playwright for browser automation. It separates concerns between recording user actions and replaying them at scale:

- **Record Mode**: Opens interactive browser sessions for manual test creation
- **Replay Mode**: Executes recorded tests with configurable concurrent user loads
- **Orchestration Layer**: Manages test execution across multiple browser instances and user batches

## Browser Automation Strategy
Uses Playwright with support for Chromium, Firefox, and WebKit browsers. The framework is designed to run both in headless mode (for CI/CD) and headed mode (for interactive recording):

- **Headless Mode**: For automated testing and load testing scenarios
- **Interactive Mode**: For recording user workflows with visible browser windows
- **Multi-browser Support**: Cross-browser compatibility testing capabilities

## Load Testing Architecture
Implements a batch-based concurrent testing approach to simulate realistic load patterns:

- **Batch Processing**: Divides large numbers of concurrent users into manageable batches
- **Configurable Concurrency**: Supports up to 1000 concurrent students with adjustable batch sizes
- **Resource Management**: Manages browser instances and memory usage across test batches

## Real-time Communication Testing
Integrates Socket.IO client testing for live streaming functionality:

- **Socket Connection Management**: Handles real-time connections between teachers and students
- **Event-driven Testing**: Simulates live class interactions and communication patterns
- **Connection Resilience**: Tests reconnection scenarios and timeout handling

## Test Data Management
Implements a file-based recording and reporting system:

- **JSON-based Recordings**: Stores user actions in structured JSON format for replay
- **Screenshot Capture**: Automatically captures visual evidence at each test step
- **Comprehensive Reporting**: Generates detailed test results with success/failure metrics

## Configuration Management
Uses a centralized configuration system for test parameters and environment settings:

- **Environment-specific URLs**: Separate configurations for teacher and student portals
- **Scalable Test Parameters**: Configurable student counts, batch sizes, and timeout values
- **Browser Configuration**: Adjustable browser settings for different deployment environments

# External Dependencies

## Browser Automation
- **Playwright**: Primary browser automation framework for cross-browser testing
- **Chromium/Firefox/WebKit**: Browser engines for test execution

## Real-time Communication
- **Socket.IO Client**: For testing live streaming socket connections and real-time interactions

## HTTP Client
- **Axios**: For REST API testing and HTTP request handling

## Utility Libraries
- **fs-extra**: Enhanced file system operations for test data management
- **chalk**: Terminal output formatting and colored console messages
- **moment**: Date/time handling for timestamps and test duration tracking
- **progress**: Visual progress indicators for long-running test operations

## Target Applications
- **Teacher Portal**: https://teacher.bharatschool.io/ - Main teaching interface
- **Student Portal**: https://student.bharatschool.io/ - Student learning interface

## File System Dependencies
- Local file storage for screenshots, recordings, and test reports
- JSON-based configuration and test data persistence
- Automated directory creation for test artifacts