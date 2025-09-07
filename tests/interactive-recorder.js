const BrowserUtils = require('../utils/browser-utils');
const config = require('../config/test-config');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');
const readline = require('readline');

class InteractiveRecorder {
  constructor() {
    this.browserUtils = new BrowserUtils({
      ...config,
      browserConfig: {
        ...config.browserConfig,
        headless: false, // Must be visible for user interaction
        slowMo: 0
      }
    });
    this.recordings = {
      teacher: [],
      student: []
    };
    this.pages = {
      teacher: null,
      student: null
    };
    this.isRecording = false;
    this.recordingStartTime = null;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  async initialize() {
    try {
      console.log(chalk.blue.bold('🎬 INTERACTIVE TEST RECORDER'));
      console.log(chalk.blue('====================================='));
      console.log(chalk.yellow('This tool will open browser windows for you to perform actions.'));
      console.log(chalk.yellow('Your actions will be recorded and can be replayed for load testing.'));
      console.log(chalk.blue('=====================================\n'));

      await fs.ensureDir(config.recordingConfig.path);
      console.log(chalk.green('✓ Recorder initialized'));
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Recorder initialization failed: ${error.message}`));
      return false;
    }
  }

  async startRecordingSession() {
    try {
      console.log(chalk.blue('🚀 Starting recording session...'));
      
      // Launch browsers for both teacher and student
      const teacherBrowser = await this.browserUtils.launchBrowser();
      const studentBrowser = await this.browserUtils.launchBrowser();
      
      const teacherContext = await this.browserUtils.createContext(teacherBrowser);
      const studentContext = await this.browserUtils.createContext(studentBrowser);
      
      this.pages.teacher = await this.browserUtils.createPage(teacherContext);
      this.pages.student = await this.browserUtils.createPage(studentContext);

      console.log(chalk.green('✓ Browser windows opened'));
      
      // Navigate to initial pages
      await this.pages.teacher.goto(config.teacherUrl);
      await this.pages.student.goto(config.studentUrl);
      
      console.log(chalk.green(`✓ Teacher window: ${config.teacherUrl}`));
      console.log(chalk.green(`✓ Student window: ${config.studentUrl}`));

      // Set up recording listeners
      await this.setupRecordingListeners();
      
      console.log(chalk.yellow('\n👀 Browser windows are now open and ready for recording.'));
      console.log(chalk.yellow('You can manually perform actions in both windows.'));
      
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Session start failed: ${error.message}`));
      return false;
    }
  }

  async setupRecordingListeners() {
    // Teacher page recording
    await this.setupPageRecording(this.pages.teacher, 'teacher');
    
    // Student page recording
    await this.setupPageRecording(this.pages.student, 'student');
    
    console.log(chalk.green('✓ Recording listeners activated'));
  }

  async setupPageRecording(page, userType) {
    const recordAction = (action, details = {}) => {
      if (!this.isRecording) return;
      
      const timestamp = Date.now() - this.recordingStartTime;
      const record = {
        timestamp,
        userType,
        action,
        url: page.url(),
        ...details
      };
      
      this.recordings[userType].push(record);
      console.log(chalk.cyan(`📹 ${userType}: ${action} ${details.selector || details.text || ''}`));
    };

    // Record navigation
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) {
        recordAction('navigate', { url: frame.url() });
      }
    });

    // Record clicks, inputs, and keyboard events
    await page.evaluate(() => {
      const recordAction = window.recordAction || function() {};
      
      // Click recording
      document.addEventListener('click', (event) => {
        const selector = generateSelector(event.target);
        window.recordAction?.('click', { 
          selector,
          coordinates: { x: event.clientX, y: event.clientY },
          text: event.target.innerText?.substring(0, 50) || ''
        });
      });

      // Input recording
      document.addEventListener('input', (event) => {
        const selector = generateSelector(event.target);
        window.recordAction?.('type', { 
          selector,
          value: event.target.value,
          inputType: event.target.type
        });
      });

      // Keyboard recording
      document.addEventListener('keydown', (event) => {
        if (['Enter', 'Tab', 'Escape'].includes(event.key)) {
          const selector = generateSelector(event.target);
          window.recordAction?.('keypress', { 
            selector,
            key: event.key,
            keyCode: event.keyCode
          });
        }
      });

      // Generate CSS selector for element
      function generateSelector(element) {
        if (element.id) {
          return `#${element.id}`;
        }
        
        if (element.className && typeof element.className === 'string') {
          const classes = element.className.split(' ').filter(c => c.trim());
          if (classes.length > 0) {
            return `.${classes.join('.')}`;
          }
        }
        
        // Fallback to tag name with attributes
        let selector = element.tagName.toLowerCase();
        
        if (element.getAttribute('name')) {
          selector += `[name="${element.getAttribute('name')}"]`;
        } else if (element.getAttribute('type')) {
          selector += `[type="${element.getAttribute('type')}"]`;
        } else if (element.getAttribute('placeholder')) {
          selector += `[placeholder="${element.getAttribute('placeholder')}"]`;
        }
        
        return selector;
      }
    });

    // Expose recording function to page
    await page.exposeFunction('recordAction', (action, details) => {
      recordAction(action, details);
    });
  }

  async startRecording() {
    this.isRecording = true;
    this.recordingStartTime = Date.now();
    this.recordings.teacher = [];
    this.recordings.student = [];
    
    console.log(chalk.green.bold('\n🔴 RECORDING STARTED'));
    console.log(chalk.yellow('Perform your test actions in the browser windows.'));
    console.log(chalk.yellow('All clicks, typing, and navigation will be recorded.'));
    console.log(chalk.white('Press ENTER when you finish recording...\n'));
  }

  async stopRecording() {
    this.isRecording = false;
    
    console.log(chalk.red.bold('\n⏹️  RECORDING STOPPED'));
    console.log(chalk.blue(`📊 Teacher actions recorded: ${this.recordings.teacher.length}`));
    console.log(chalk.blue(`📊 Student actions recorded: ${this.recordings.student.length}`));
    
    // Save recordings
    await this.saveRecordings();
  }

  async saveRecordings() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const recordingData = {
        metadata: {
          recordingId: `recording_${timestamp}`,
          createdAt: new Date().toISOString(),
          duration: Date.now() - this.recordingStartTime,
          teacherActions: this.recordings.teacher.length,
          studentActions: this.recordings.student.length
        },
        config: {
          teacherUrl: config.teacherUrl,
          studentUrl: config.studentUrl
        },
        recordings: this.recordings
      };

      const recordingPath = path.join(config.recordingConfig.path, `test-recording-${timestamp}.json`);
      await fs.writeFile(recordingPath, JSON.stringify(recordingData, null, 2));
      
      console.log(chalk.green(`✓ Recording saved: ${recordingPath}`));
      
      // Also save as latest recording
      const latestPath = path.join(config.recordingConfig.path, 'latest-recording.json');
      await fs.writeFile(latestPath, JSON.stringify(recordingData, null, 2));
      
      console.log(chalk.green('✓ Latest recording updated'));
      
      return recordingData;

    } catch (error) {
      console.error(chalk.red(`✗ Save recordings failed: ${error.message}`));
    }
  }

  async showRecordingSummary() {
    console.log(chalk.blue('\n' + '='.repeat(50)));
    console.log(chalk.blue.bold('📋 RECORDING SUMMARY'));
    console.log(chalk.blue('='.repeat(50)));
    
    console.log(chalk.white(`🎭 Teacher Actions: ${this.recordings.teacher.length}`));
    this.recordings.teacher.forEach((action, i) => {
      console.log(chalk.gray(`  ${i+1}. [${(action.timestamp/1000).toFixed(1)}s] ${action.action} ${action.selector || action.url || ''}`));
    });
    
    console.log(chalk.white(`\n👥 Student Actions: ${this.recordings.student.length}`));
    this.recordings.student.forEach((action, i) => {
      console.log(chalk.gray(`  ${i+1}. [${(action.timestamp/1000).toFixed(1)}s] ${action.action} ${action.selector || action.url || ''}`));
    });
    
    console.log(chalk.blue('='.repeat(50)));
  }

  async promptUser(question) {
    return new Promise((resolve) => {
      this.rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }

  async runInteractiveRecording() {
    try {
      if (!await this.initialize()) {
        throw new Error('Initialization failed');
      }

      if (!await this.startRecordingSession()) {
        throw new Error('Session start failed');
      }

      // Wait for user to start recording
      await this.promptUser(chalk.yellow('Press ENTER to start recording your actions...'));
      await this.startRecording();

      // Wait for user to finish recording
      await this.promptUser('');
      await this.stopRecording();

      // Show summary
      await this.showRecordingSummary();

      // Ask if user wants to test replay
      const testReplay = await this.promptUser(chalk.yellow('\nWould you like to test replay the recorded actions? (y/n): '));
      
      if (testReplay.toLowerCase().startsWith('y')) {
        console.log(chalk.blue('🔄 Testing replay functionality...'));
        
        const ReplayEngine = require('./replay-engine');
        const replayEngine = new ReplayEngine();
        await replayEngine.testReplay();
      }

      console.log(chalk.green.bold('\n🎉 Recording session completed successfully!'));
      console.log(chalk.blue('Your recorded actions can now be replayed for load testing.'));

    } catch (error) {
      console.error(chalk.red.bold(`❌ Recording session failed: ${error.message}`));
    } finally {
      await this.cleanup();
    }
  }

  async cleanup() {
    try {
      this.rl.close();
      await this.browserUtils.closeAll();
      console.log(chalk.green('✓ Recording session cleanup completed'));
    } catch (error) {
      console.error(chalk.red(`✗ Cleanup error: ${error.message}`));
    }
  }
}

module.exports = InteractiveRecorder;

// If running directly
if (require.main === module) {
  const recorder = new InteractiveRecorder();
  recorder.runInteractiveRecording();
}