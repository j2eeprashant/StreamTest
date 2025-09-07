const BrowserUtils = require('../utils/browser-utils');
const config = require('../config/test-config');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');

class TestRecorder {
  constructor() {
    this.browserUtils = new BrowserUtils({
      ...config,
      recordingConfig: { ...config.recordingConfig, enabled: true }
    });
    this.recordings = [];
  }

  async recordTeacherFlow() {
    console.log(chalk.blue('🎬 Recording teacher flow...'));
    
    const browser = await this.browserUtils.launchBrowser();
    const context = await this.browserUtils.createContext(browser);
    const page = await this.browserUtils.createPage(context);

    // Record navigation
    await this.recordAction('navigate', config.teacherUrl);
    await page.goto(config.teacherUrl);
    
    // Take initial screenshot
    await this.browserUtils.takeScreenshot(page, 'recording', 'teacher-start');
    
    console.log(chalk.green('✓ Teacher flow recorded'));
    await this.browserUtils.closeAll();
  }

  async recordStudentFlow() {
    console.log(chalk.blue('🎬 Recording student flow...'));
    
    const browser = await this.browserUtils.launchBrowser();
    const context = await this.browserUtils.createContext(browser);
    const page = await this.browserUtils.createPage(context);

    // Record navigation
    await this.recordAction('navigate', config.studentUrl);
    await page.goto(config.studentUrl);
    
    // Take initial screenshot
    await this.browserUtils.takeScreenshot(page, 'recording', 'student-start');
    
    console.log(chalk.green('✓ Student flow recorded'));
    await this.browserUtils.closeAll();
  }

  async recordAction(action, target, value = null) {
    const recording = {
      timestamp: new Date().toISOString(),
      action,
      target,
      value
    };
    
    this.recordings.push(recording);
    console.log(chalk.cyan(`📹 Recorded: ${action} - ${target}`));
  }

  async saveRecordings() {
    try {
      await fs.ensureDir(config.recordingConfig.path);
      const recordingFile = path.join(config.recordingConfig.path, 'test-recordings.json');
      await fs.writeFile(recordingFile, JSON.stringify(this.recordings, null, 2));
      console.log(chalk.green(`✓ Recordings saved to ${recordingFile}`));
    } catch (error) {
      console.error(chalk.red(`✗ Save recordings error: ${error.message}`));
    }
  }
}

// If running directly
if (require.main === module) {
  const recorder = new TestRecorder();
  Promise.resolve()
    .then(() => recorder.recordTeacherFlow())
    .then(() => recorder.recordStudentFlow())
    .then(() => recorder.saveRecordings())
    .catch(error => console.error(chalk.red('Recording error:'), error));
}

module.exports = TestRecorder;