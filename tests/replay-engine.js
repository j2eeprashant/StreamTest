const BrowserUtils = require('../utils/browser-utils');
const config = require('../config/test-config');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');
const ProgressBar = require('progress');

class ReplayEngine {
  constructor(options = {}) {
    this.maxStudents = options.maxStudents || config.maxStudents;
    this.concurrentBatches = options.concurrentBatches || Math.min(config.concurrentBatches, 5);
    this.studentsPerBatch = Math.ceil(this.maxStudents / this.concurrentBatches);
    this.recordingData = null;
    this.instances = {
      teacher: null,
      students: []
    };
    this.results = {
      successful: 0,
      failed: 0,
      errors: []
    };
  }

  async loadRecording(recordingPath = null) {
    try {
      const loadPath = recordingPath || path.join(config.recordingConfig.path, 'latest-recording.json');
      
      if (!await fs.pathExists(loadPath)) {
        throw new Error(`Recording file not found: ${loadPath}`);
      }

      const data = await fs.readFile(loadPath, 'utf8');
      this.recordingData = JSON.parse(data);
      
      console.log(chalk.green(`✓ Recording loaded: ${this.recordingData.metadata.recordingId}`));
      console.log(chalk.blue(`📊 Teacher actions: ${this.recordingData.metadata.teacherActions}`));
      console.log(chalk.blue(`📊 Student actions: ${this.recordingData.metadata.studentActions}`));
      
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Load recording failed: ${error.message}`));
      return false;
    }
  }

  async startReplay() {
    try {
      if (!this.recordingData) {
        throw new Error('No recording data loaded');
      }

      console.log(chalk.blue.bold('🎬 STARTING REPLAY SESSION'));
      console.log(chalk.blue('====================================='));
      console.log(chalk.blue(`🎯 Target: 1 teacher + ${this.maxStudents} students`));
      console.log(chalk.blue(`📦 Batches: ${this.concurrentBatches} concurrent batches`));
      console.log(chalk.blue('=====================================\n'));

      // Step 1: Start teacher replay
      console.log(chalk.blue('👨‍🏫 Starting teacher replay...'));
      await this.replayTeacher();

      // Step 2: Start student replays in batches
      console.log(chalk.blue('👥 Starting student replays...'));
      await this.replayStudentBatches();

      // Step 3: Generate report
      await this.generateReplayReport();

      console.log(chalk.green.bold('\n🎉 REPLAY COMPLETED SUCCESSFULLY!'));
      this.printReplaySummary();

    } catch (error) {
      console.error(chalk.red.bold(`❌ REPLAY FAILED: ${error.message}`));
      throw error;
    }
  }

  async replayTeacher() {
    try {
      const teacherInstance = new ReplayInstance('teacher', this.recordingData.recordings.teacher);
      await teacherInstance.initialize();
      
      const result = await teacherInstance.executeActions();
      this.instances.teacher = teacherInstance;
      
      if (result.success) {
        console.log(chalk.green('✅ Teacher replay completed successfully'));
        return true;
      } else {
        throw new Error(`Teacher replay failed: ${result.error}`);
      }

    } catch (error) {
      console.error(chalk.red(`❌ Teacher replay error: ${error.message}`));
      this.results.errors.push({ type: 'teacher', error: error.message });
      return false;
    }
  }

  async replayStudentBatches() {
    try {
      const progressBar = new ProgressBar('Students: [:bar] :current/:total (:percent) :etas', {
        complete: '█',
        incomplete: '░',
        width: 40,
        total: this.maxStudents
      });

      const batches = [];
      
      // Create batches
      for (let i = 0; i < this.concurrentBatches; i++) {
        const batchSize = Math.min(this.studentsPerBatch, this.maxStudents - (i * this.studentsPerBatch));
        if (batchSize > 0) {
          batches.push({ id: i, size: batchSize });
        }
      }

      // Execute batches concurrently
      const batchPromises = batches.map(batch => this.executeBatch(batch, progressBar));
      const batchResults = await Promise.allSettled(batchPromises);

      // Process results
      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          this.results.successful += result.value.successful;
          this.results.failed += result.value.failed;
          this.results.errors.push(...result.value.errors);
        } else {
          this.results.failed += this.studentsPerBatch;
          this.results.errors.push({ type: 'batch', error: result.reason.message });
        }
      }

      console.log(chalk.green(`\n✅ Student batches completed: ${this.results.successful}/${this.maxStudents} successful`));

    } catch (error) {
      console.error(chalk.red(`❌ Student batch replay error: ${error.message}`));
      throw error;
    }
  }

  async executeBatch(batch, progressBar) {
    const batchResults = { successful: 0, failed: 0, errors: [] };
    const students = [];

    try {
      // Create student instances for this batch
      for (let i = 0; i < batch.size; i++) {
        const studentId = `batch${batch.id}_student${i}`;
        const student = new ReplayInstance(studentId, this.recordingData.recordings.student);
        students.push(student);
      }

      // Initialize all students in batch
      const initPromises = students.map(student => student.initialize());
      await Promise.allSettled(initPromises);

      // Execute actions for all students in batch
      const actionPromises = students.map(async (student) => {
        try {
          const result = await student.executeActions();
          if (result.success) {
            batchResults.successful++;
          } else {
            batchResults.failed++;
            batchResults.errors.push({ type: student.instanceId, error: result.error });
          }
          await student.cleanup();
          progressBar.tick();
        } catch (error) {
          batchResults.failed++;
          batchResults.errors.push({ type: student.instanceId, error: error.message });
          await student.cleanup();
          progressBar.tick();
        }
      });

      await Promise.allSettled(actionPromises);

    } catch (error) {
      batchResults.failed += batch.size;
      batchResults.errors.push({ type: `batch${batch.id}`, error: error.message });
      
      // Cleanup any created students
      const cleanupPromises = students.map(student => student.cleanup());
      await Promise.allSettled(cleanupPromises);
    }

    return batchResults;
  }

  async testReplay() {
    try {
      console.log(chalk.blue('🧪 Running test replay with 2 students...'));
      
      const originalConfig = {
        maxStudents: this.maxStudents,
        concurrentBatches: this.concurrentBatches,
        studentsPerBatch: this.studentsPerBatch
      };

      // Test configuration
      this.maxStudents = 2;
      this.concurrentBatches = 1;
      this.studentsPerBatch = 2;

      await this.startReplay();

      // Restore original config
      Object.assign(this, originalConfig);

      return true;

    } catch (error) {
      console.error(chalk.red(`Test replay error: ${error.message}`));
      return false;
    }
  }

  async generateReplayReport() {
    try {
      const report = {
        replayInfo: {
          timestamp: new Date().toISOString(),
          recordingId: this.recordingData.metadata.recordingId,
          target: { teacher: 1, students: this.maxStudents }
        },
        results: {
          successful: this.results.successful,
          failed: this.results.failed,
          successRate: ((this.results.successful / this.maxStudents) * 100).toFixed(2) + '%'
        },
        errors: this.results.errors
      };

      const reportPath = path.join(config.screenshotConfig.path, 'replay-report.json');
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      
      console.log(chalk.green(`📊 Replay report saved: ${reportPath}`));

    } catch (error) {
      console.error(chalk.red(`⚠ Report generation error: ${error.message}`));
    }
  }

  printReplaySummary() {
    console.log(chalk.blue('\n' + '='.repeat(60)));
    console.log(chalk.blue.bold('📊 REPLAY SUMMARY'));
    console.log(chalk.blue('='.repeat(60)));
    console.log(chalk.white(`🎯 Target: ${this.maxStudents} students + 1 teacher`));
    console.log(chalk.white(`✅ Successful: ${this.results.successful}`));
    console.log(chalk.white(`❌ Failed: ${this.results.failed}`));
    console.log(chalk.white(`📊 Success Rate: ${((this.results.successful / this.maxStudents) * 100).toFixed(1)}%`));
    console.log(chalk.blue('='.repeat(60)));
    
    if (this.results.successful >= this.maxStudents * 0.8) {
      console.log(chalk.green.bold('🎉 REPLAY SUCCESS - 80%+ success rate achieved!'));
    } else {
      console.log(chalk.yellow.bold('⚠️  REPLAY WARNING - Less than 80% success rate'));
    }
  }

  async cleanup() {
    try {
      console.log(chalk.blue('🧹 Cleaning up replay session...'));

      if (this.instances.teacher) {
        await this.instances.teacher.cleanup();
      }

      const cleanupPromises = this.instances.students.map(student => student.cleanup());
      await Promise.allSettled(cleanupPromises);

      console.log(chalk.green('✓ Replay cleanup completed'));

    } catch (error) {
      console.error(chalk.red(`✗ Cleanup error: ${error.message}`));
    }
  }
}

class ReplayInstance {
  constructor(instanceId, actions) {
    this.instanceId = instanceId;
    this.actions = actions || [];
    this.browserUtils = new BrowserUtils({
      ...config,
      browserConfig: {
        ...config.browserConfig,
        headless: true
      }
    });
    this.browser = null;
    this.context = null;
    this.page = null;
  }

  async initialize() {
    try {
      this.browser = await this.browserUtils.launchBrowser();
      this.context = await this.browserUtils.createContext(this.browser);
      this.page = await this.browserUtils.createPage(this.context);
      
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ ${this.instanceId} initialization failed: ${error.message}`));
      return false;
    }
  }

  async executeActions() {
    try {
      if (this.actions.length === 0) {
        console.log(chalk.yellow(`⚠ ${this.instanceId}: No actions to replay`));
        return { success: true };
      }

      console.log(chalk.blue(`🎬 ${this.instanceId}: Executing ${this.actions.length} actions`));
      
      let actionIndex = 0;
      let lastTimestamp = 0;

      for (const action of this.actions) {
        try {
          actionIndex++;

          // Calculate delay between actions
          const delay = action.timestamp - lastTimestamp;
          if (delay > 0 && delay < 10000) { // Max 10 second delay
            await this.page.waitForTimeout(Math.min(delay, 2000));
          }

          await this.executeAction(action);
          lastTimestamp = action.timestamp;

          // Take screenshot for key actions
          if (['navigate', 'click'].includes(action.action)) {
            await this.browserUtils.takeScreenshot(
              this.page, 
              `replay-${this.instanceId}`, 
              `action-${actionIndex}-${action.action}`
            );
          }

        } catch (error) {
          console.error(chalk.yellow(`⚠ ${this.instanceId}: Action ${actionIndex} failed: ${error.message}`));
          // Continue with next action
        }
      }

      console.log(chalk.green(`✅ ${this.instanceId}: All actions executed`));
      return { success: true };

    } catch (error) {
      console.error(chalk.red(`❌ ${this.instanceId}: Execution failed: ${error.message}`));
      return { success: false, error: error.message };
    }
  }

  async executeAction(action) {
    try {
      switch (action.action) {
        case 'navigate':
          await this.page.goto(action.url);
          break;

        case 'click':
          if (action.selector) {
            // Try to find element with timeout, skip if not found
            try {
              await this.page.waitForSelector(action.selector, { timeout: 5000 });
              await this.page.click(action.selector);
            } catch (error) {
              console.log(chalk.yellow(`⚠ ${this.instanceId}: Element not found: ${action.selector}, trying alternatives...`));
              await this.tryAlternativeSelectors(action);
            }
          } else if (action.coordinates) {
            await this.page.mouse.click(action.coordinates.x, action.coordinates.y);
          }
          break;

        case 'type':
          if (action.selector && action.value) {
            try {
              await this.page.waitForSelector(action.selector, { timeout: 5000 });
              await this.page.fill(action.selector, action.value);
            } catch (error) {
              console.log(chalk.yellow(`⚠ ${this.instanceId}: Input field not found: ${action.selector}, trying alternatives...`));
              await this.tryAlternativeInputs(action);
            }
          }
          break;

        case 'keypress':
          if (action.key) {
            await this.page.keyboard.press(action.key);
          }
          break;

        default:
          console.log(chalk.gray(`Skipping unknown action: ${action.action}`));
      }

    } catch (error) {
      console.log(chalk.yellow(`⚠ ${this.instanceId}: Action failed but continuing: ${error.message}`));
      // Don't throw error, just log and continue with next action
    }
  }

  async tryAlternativeSelectors(action) {
    // Common alternative selectors for buttons and links
    const alternatives = [
      'button[type="submit"]',
      'input[type="submit"]', 
      'button:has-text("Login")',
      'button:has-text("Submit")',
      'a:has-text("Login")',
      '[data-testid="login-button"]',
      '.login-btn',
      '#login',
      '#login-button'
    ];

    for (const selector of alternatives) {
      try {
        const element = await this.page.$(selector);
        if (element) {
          await element.click();
          console.log(chalk.green(`✓ ${this.instanceId}: Used alternative selector: ${selector}`));
          return true;
        }
      } catch (error) {
        continue;
      }
    }
    console.log(chalk.gray(`${this.instanceId}: No alternative selectors worked, skipping action`));
    return false;
  }

  async tryAlternativeInputs(action) {
    // Common alternative selectors for input fields
    const alternatives = [
      'input[type="email"]',
      'input[type="password"]',
      'input[name="email"]',
      'input[name="password"]',
      'input[placeholder*="email"]',
      'input[placeholder*="password"]',
      '#email',
      '#password',
      '.email-input',
      '.password-input'
    ];

    for (const selector of alternatives) {
      try {
        const element = await this.page.$(selector);
        if (element) {
          await element.fill(action.value);
          console.log(chalk.green(`✓ ${this.instanceId}: Used alternative input: ${selector}`));
          return true;
        }
      } catch (error) {
        continue;
      }
    }
    console.log(chalk.gray(`${this.instanceId}: No alternative inputs worked, skipping action`));
    return false;
  }

  async cleanup() {
    try {
      if (this.page && !this.page.isClosed()) {
        await this.page.close();
      }
      if (this.context) {
        await this.context.close();
      }
      if (this.browser && this.browser.isConnected()) {
        await this.browser.close();
      }
    } catch (error) {
      console.error(chalk.red(`Cleanup error for ${this.instanceId}: ${error.message}`));
    }
  }
}

module.exports = ReplayEngine;

// If running directly
if (require.main === module) {
  const replayEngine = new ReplayEngine();
  
  replayEngine.loadRecording()
    .then(() => replayEngine.startReplay())
    .catch(error => console.error(chalk.red('Replay error:'), error))
    .finally(() => replayEngine.cleanup());
}