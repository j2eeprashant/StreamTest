const BrowserUtils = require('../utils/browser-utils');
const SocketUtils = require('../utils/socket-utils');
const config = require('../config/test-config');
const chalk = require('chalk');

class StudentTest {
  constructor(studentId) {
    this.studentId = studentId || `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.browserUtils = new BrowserUtils(config);
    this.socketUtils = new SocketUtils(config);
    this.page = null;
    this.context = null;
    this.browser = null;
  }

  async initialize() {
    try {
      this.browser = await this.browserUtils.launchBrowser('chromium', { headless: true });
      this.context = await this.browserUtils.createContext(this.browser);
      this.page = await this.browserUtils.createPage(this.context);

      console.log(chalk.green(`✓ Student ${this.studentId} initialized`));
      return true;
    } catch (error) {
      console.error(chalk.red(`✗ Student ${this.studentId} initialization failed: ${error.message}`));
      return false;
    }
  }

  async joinClass(classId = null) {
    try {
      console.log(chalk.blue(`🎓 Student ${this.studentId} joining class...`));
      
      await this.page.goto(config.studentUrl);
      await this.browserUtils.waitForNetworkIdle(this.page);

      // Auto-login as student
      await this.autoLogin();

      // Look for class join options
      if (classId) {
        await this.joinSpecificClass(classId);
      } else {
        await this.joinAvailableClass();
      }

      // Take screenshot after joining
      await this.browserUtils.takeScreenshot(this.page, 'student-test', `joined-${this.studentId}`);

      console.log(chalk.green(`✓ Student ${this.studentId} joined class`));
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Student ${this.studentId} join failed: ${error.message}`));
      return false;
    }
  }

  async autoLogin() {
    try {
      // Student login selectors
      const loginSelectors = [
        { email: 'input[type="email"]', password: 'input[type="password"]', submit: 'button[type="submit"]' },
        { email: '#email', password: '#password', submit: '#login-btn' },
        { email: 'input[name="email"]', password: 'input[name="password"]', submit: 'button[type="submit"]' }
      ];

      const studentEmail = `student${Math.floor(Math.random() * 10000)}@bharatschool.io`;
      const studentPassword = 'student123';

      for (const selectors of loginSelectors) {
        try {
          const emailField = await this.page.$(selectors.email);
          const passwordField = await this.page.$(selectors.password);
          const submitBtn = await this.page.$(selectors.submit);

          if (emailField && passwordField && submitBtn) {
            await emailField.fill(studentEmail);
            await passwordField.fill(studentPassword);
            await submitBtn.click();
            await this.page.waitForTimeout(2000);
            return true;
          }
        } catch (error) {
          continue;
        }
      }

      return false;
    } catch (error) {
      console.log(chalk.yellow(`⚠ Student login error: ${error.message}`));
      return false;
    }
  }

  async joinSpecificClass(classId) {
    try {
      const classSelectors = [
        `button:has-text("${classId}")`,
        `[data-class-id="${classId}"]`,
        `.class-${classId}`,
        `#class-${classId}`
      ];

      for (const selector of classSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            await this.page.waitForTimeout(2000);
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Join specific class error: ${error.message}`));
    }
    return false;
  }

  async joinAvailableClass() {
    try {
      const joinSelectors = [
        'button:has-text("Join Class")',
        'button:has-text("Enter Class")',
        '.join-class',
        '#join-class-btn',
        'a:has-text("Live")',
        'button:has-text("Join Live")'
      ];

      for (const selector of joinSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            await this.page.waitForTimeout(2000);
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Join available class error: ${error.message}`));
    }
    return false;
  }

  async participateInClass() {
    try {
      console.log(chalk.blue(`👋 Student ${this.studentId} participating...`));

      // Random student activities
      const activities = [
        () => this.sendChatMessage(`Hello from ${this.studentId}!`),
        () => this.raiseHand(),
        () => this.reactToContent('👍'),
        () => this.answerPoll(Math.floor(Math.random() * 3))
      ];

      // Perform random activities
      const numActivities = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < numActivities; i++) {
        const activity = activities[Math.floor(Math.random() * activities.length)];
        await activity();
        await this.page.waitForTimeout(Math.random() * 5000 + 1000);
      }

      console.log(chalk.green(`✓ Student ${this.studentId} participated`));
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Student ${this.studentId} participation failed: ${error.message}`));
      return false;
    }
  }

  async sendChatMessage(message) {
    try {
      const chatSelectors = [
        'input[placeholder*="message"]',
        'textarea[placeholder*="chat"]',
        '.chat-input',
        '#chat-message'
      ];

      for (const selector of chatSelectors) {
        try {
          const input = await this.page.$(selector);
          if (input) {
            await input.fill(message);
            await input.press('Enter');
            console.log(chalk.blue(`💬 ${this.studentId}: ${message}`));
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Chat error for ${this.studentId}: ${error.message}`));
    }
    return false;
  }

  async raiseHand() {
    try {
      const handSelectors = [
        'button:has-text("Raise Hand")',
        '.raise-hand',
        '#raise-hand-btn',
        'button[title*="hand"]'
      ];

      for (const selector of handSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            console.log(chalk.blue(`✋ ${this.studentId} raised hand`));
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Raise hand error for ${this.studentId}: ${error.message}`));
    }
    return false;
  }

  async reactToContent(reaction) {
    try {
      const reactionSelectors = [
        `button:has-text("${reaction}")`,
        `.reaction-${reaction}`,
        'button[title*="react"]',
        '.emoji-button'
      ];

      for (const selector of reactionSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            console.log(chalk.blue(`${reaction} ${this.studentId} reacted`));
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Reaction error for ${this.studentId}: ${error.message}`));
    }
    return false;
  }

  async answerPoll(optionIndex) {
    try {
      const pollSelectors = [
        `.poll-option:nth-child(${optionIndex + 1})`,
        `input[name="poll-answer"][value="${optionIndex}"]`,
        `.poll-choice-${optionIndex}`
      ];

      for (const selector of pollSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            console.log(chalk.blue(`📊 ${this.studentId} answered poll (option ${optionIndex})`));
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Poll answer error for ${this.studentId}: ${error.message}`));
    }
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
      console.log(chalk.green(`✓ Student ${this.studentId} cleanup completed`));
    } catch (error) {
      console.error(chalk.red(`✗ Student ${this.studentId} cleanup error: ${error.message}`));
    }
  }
}

class StudentBatch {
  constructor(batchSize = 100, batchId = null) {
    this.batchSize = batchSize;
    this.batchId = batchId || `batch_${Date.now()}`;
    this.students = [];
    this.results = [];
  }

  async runBatch(classId = null) {
    try {
      console.log(chalk.blue(`👥 Starting student batch ${this.batchId} with ${this.batchSize} students`));
      
      const startTime = Date.now();
      const promises = [];

      // Create and run students concurrently
      for (let i = 0; i < this.batchSize; i++) {
        const student = new StudentTest(`${this.batchId}_student_${i}`);
        this.students.push(student);
        
        const studentPromise = this.runSingleStudent(student, classId);
        promises.push(studentPromise);
      }

      // Wait for all students to complete
      this.results = await Promise.allSettled(promises);
      
      const duration = Date.now() - startTime;
      const successful = this.results.filter(r => r.status === 'fulfilled').length;
      const failed = this.results.filter(r => r.status === 'rejected').length;

      console.log(chalk.green(`✅ Batch ${this.batchId} completed: ${successful} successful, ${failed} failed in ${duration}ms`));
      
      return {
        batchId: this.batchId,
        successful,
        failed,
        duration,
        results: this.results
      };

    } catch (error) {
      console.error(chalk.red(`❌ Batch ${this.batchId} failed: ${error.message}`));
      return { batchId: this.batchId, error: error.message };
    }
  }

  async runSingleStudent(student, classId) {
    try {
      await student.initialize();
      await student.joinClass(classId);
      await student.participateInClass();
      await student.cleanup();
      return { studentId: student.studentId, success: true };
    } catch (error) {
      await student.cleanup();
      return { studentId: student.studentId, success: false, error: error.message };
    }
  }

  async cleanup() {
    try {
      const cleanupPromises = this.students.map(student => student.cleanup());
      await Promise.allSettled(cleanupPromises);
      console.log(chalk.green(`✓ Batch ${this.batchId} cleanup completed`));
    } catch (error) {
      console.error(chalk.red(`✗ Batch ${this.batchId} cleanup error: ${error.message}`));
    }
  }
}

module.exports = { StudentTest, StudentBatch };

// If running directly
if (require.main === module) {
  const batch = new StudentBatch(10); // Test with 10 students
  batch.runBatch()
    .then(result => {
      console.log(chalk.blue('Student Batch Result:'), result);
      return batch.cleanup();
    })
    .catch(error => {
      console.error(chalk.red('Student Batch Error:'), error);
      return batch.cleanup();
    });
}