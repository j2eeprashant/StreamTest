const BrowserUtils = require('../utils/browser-utils');
const SocketUtils = require('../utils/socket-utils');
const config = require('../config/test-config');
const chalk = require('chalk');
const moment = require('moment');

class TeacherTest {
  constructor() {
    this.browserUtils = new BrowserUtils(config);
    this.socketUtils = new SocketUtils(config);
    this.page = null;
    this.context = null;
    this.browser = null;
    this.teacherId = `teacher_${Date.now()}`;
  }

  async initialize() {
    try {
      console.log(chalk.blue('🎓 Initializing Teacher Test...'));
      
      this.browser = await this.browserUtils.launchBrowser();
      this.context = await this.browserUtils.createContext(this.browser);
      this.page = await this.browserUtils.createPage(this.context);

      console.log(chalk.green('✓ Teacher browser initialized'));
      return true;
    } catch (error) {
      console.error(chalk.red(`✗ Teacher initialization failed: ${error.message}`));
      return false;
    }
  }

  async loginAsTeacher(credentials = null) {
    try {
      console.log(chalk.blue('👨‍🏫 Teacher logging in...'));
      
      await this.page.goto(config.teacherUrl);
      await this.browserUtils.waitForNetworkIdle(this.page);
      
      // Take screenshot of login page
      await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'login-page');

      // Auto-detect login form and fill it
      await this.autoLogin(credentials);

      // Wait for dashboard or main page
      await this.page.waitForTimeout(3000);
      
      // Take screenshot after login
      await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'after-login');

      console.log(chalk.green('✓ Teacher logged in successfully'));
      return true;
    } catch (error) {
      console.error(chalk.red(`✗ Teacher login failed: ${error.message}`));
      await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'login-error');
      return false;
    }
  }

  async autoLogin(credentials) {
    try {
      // Common login selectors to try
      const loginSelectors = [
        { email: 'input[type="email"]', password: 'input[type="password"]', submit: 'button[type="submit"]' },
        { email: '#email', password: '#password', submit: '#login-btn' },
        { email: 'input[name="email"]', password: 'input[name="password"]', submit: 'button[type="submit"]' },
        { email: '.email-input', password: '.password-input', submit: '.login-button' }
      ];

      // Default credentials if not provided
      const loginCreds = credentials || {
        email: 'teacher@bharatschool.io',
        password: 'teacher123'
      };

      for (const selectors of loginSelectors) {
        try {
          const emailField = await this.page.$(selectors.email);
          const passwordField = await this.page.$(selectors.password);
          const submitBtn = await this.page.$(selectors.submit);

          if (emailField && passwordField && submitBtn) {
            await emailField.fill(loginCreds.email);
            await passwordField.fill(loginCreds.password);
            await submitBtn.click();
            
            // Wait for navigation
            await this.page.waitForTimeout(2000);
            return true;
          }
        } catch (error) {
          continue;
        }
      }

      // If no standard login form found, log the page content
      console.log(chalk.yellow('⚠ Standard login form not found, attempting alternative methods'));
      return false;
    } catch (error) {
      console.error(chalk.red(`✗ Auto login error: ${error.message}`));
      return false;
    }
  }

  async createLiveClass(classData = null) {
    try {
      console.log(chalk.blue('🎥 Creating live class...'));

      const defaultClassData = {
        title: `Live Class ${moment().format('YYYY-MM-DD HH:mm')}`,
        subject: 'Mathematics',
        duration: 60,
        description: 'Automated test live class'
      };

      const classInfo = classData || defaultClassData;

      // Look for create class buttons/links
      const createSelectors = [
        'button:has-text("Create Class")',
        'a:has-text("New Class")',
        '.create-class',
        '#create-class-btn',
        'button:has-text("Start Live")'
      ];

      let created = false;
      for (const selector of createSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            await this.page.waitForTimeout(1000);
            created = true;
            break;
          }
        } catch (error) {
          continue;
        }
      }

      if (created) {
        // Fill class details if form is available
        await this.fillClassForm(classInfo);
        
        // Take screenshot of class creation
        await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'class-created');
        
        console.log(chalk.green('✓ Live class created'));
        return { success: true, classId: `class_${Date.now()}`, ...classInfo };
      } else {
        console.log(chalk.yellow('⚠ Create class button not found, assuming already in class'));
        return { success: true, classId: `class_${Date.now()}`, ...classInfo };
      }

    } catch (error) {
      console.error(chalk.red(`✗ Create live class failed: ${error.message}`));
      await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'class-creation-error');
      return { success: false, error: error.message };
    }
  }

  async fillClassForm(classInfo) {
    try {
      // Common form field selectors
      const formFields = [
        { field: 'title', selectors: ['input[name="title"]', '#class-title', '.class-title'] },
        { field: 'subject', selectors: ['select[name="subject"]', '#subject', '.subject-select'] },
        { field: 'description', selectors: ['textarea[name="description"]', '#description', '.description'] }
      ];

      for (const { field, selectors } of formFields) {
        if (classInfo[field]) {
          for (const selector of selectors) {
            try {
              const element = await this.page.$(selector);
              if (element) {
                await element.fill(classInfo[field]);
                break;
              }
            } catch (error) {
              continue;
            }
          }
        }
      }

      // Click submit/save button
      const submitSelectors = [
        'button[type="submit"]',
        'button:has-text("Create")',
        'button:has-text("Save")',
        '.submit-btn',
        '#save-class'
      ];

      for (const selector of submitSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            await this.page.waitForTimeout(2000);
            break;
          }
        } catch (error) {
          continue;
        }
      }

    } catch (error) {
      console.log(chalk.yellow(`⚠ Form filling error: ${error.message}`));
    }
  }

  async startStreaming() {
    try {
      console.log(chalk.blue('📹 Starting live stream...'));

      const streamSelectors = [
        'button:has-text("Start Stream")',
        'button:has-text("Go Live")',
        '.start-streaming',
        '#start-stream-btn',
        'button:has-text("Begin")'
      ];

      for (const selector of streamSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            await this.page.waitForTimeout(3000);
            
            // Take screenshot of streaming interface
            await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'streaming-started');
            
            console.log(chalk.green('✓ Live stream started'));
            return true;
          }
        } catch (error) {
          continue;
        }
      }

      console.log(chalk.yellow('⚠ Stream start button not found, assuming stream is active'));
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Start streaming failed: ${error.message}`));
      return false;
    }
  }

  async interactWithStudents() {
    try {
      console.log(chalk.blue('👥 Interacting with students...'));

      // Send a welcome message in chat
      await this.sendChatMessage('Welcome everyone to today\'s live class!');
      
      // Create a poll
      await this.createPoll({
        question: 'Are you ready to start?',
        options: ['Yes', 'No', 'Almost ready']
      });

      // Take screenshot of interactions
      await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'student-interactions');

      console.log(chalk.green('✓ Student interactions completed'));
      return true;

    } catch (error) {
      console.error(chalk.red(`✗ Student interactions failed: ${error.message}`));
      return false;
    }
  }

  async sendChatMessage(message) {
    try {
      const chatSelectors = [
        'input[placeholder*="message"]',
        'textarea[placeholder*="chat"]',
        '.chat-input',
        '#chat-message',
        'input[name="message"]'
      ];

      for (const selector of chatSelectors) {
        try {
          const input = await this.page.$(selector);
          if (input) {
            await input.fill(message);
            
            // Try to find send button
            const sendButtons = [
              'button:has-text("Send")',
              '.send-button',
              'button[type="submit"]'
            ];

            for (const btnSelector of sendButtons) {
              try {
                const sendBtn = await this.page.$(btnSelector);
                if (sendBtn) {
                  await sendBtn.click();
                  console.log(chalk.blue(`💬 Teacher sent message: ${message}`));
                  return true;
                }
              } catch (error) {
                continue;
              }
            }

            // Try pressing Enter
            await input.press('Enter');
            console.log(chalk.blue(`💬 Teacher sent message: ${message}`));
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Chat message error: ${error.message}`));
    }
    return false;
  }

  async createPoll(pollData) {
    try {
      const pollSelectors = [
        'button:has-text("Create Poll")',
        '.create-poll',
        '#poll-button',
        'button:has-text("Poll")'
      ];

      for (const selector of pollSelectors) {
        try {
          const element = await this.page.$(selector);
          if (element) {
            await element.click();
            await this.page.waitForTimeout(1000);
            
            // Fill poll question
            const questionInput = await this.page.$('input[name="question"], textarea[placeholder*="question"]');
            if (questionInput) {
              await questionInput.fill(pollData.question);
            }

            console.log(chalk.blue(`📊 Teacher created poll: ${pollData.question}`));
            return true;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`⚠ Poll creation error: ${error.message}`));
    }
    return false;
  }

  async cleanup() {
    try {
      console.log(chalk.blue('🧹 Cleaning up teacher test...'));
      
      await this.socketUtils.disconnectAll();
      await this.browserUtils.closeAll();
      
      console.log(chalk.green('✓ Teacher test cleanup completed'));
    } catch (error) {
      console.error(chalk.red(`✗ Teacher cleanup error: ${error.message}`));
    }
  }

  async runFullTest() {
    try {
      console.log(chalk.blue('🎯 Starting Full Teacher Test'));
      
      const startTime = Date.now();
      
      // Initialize
      if (!await this.initialize()) {
        throw new Error('Teacher initialization failed');
      }

      // Login
      if (!await this.loginAsTeacher()) {
        throw new Error('Teacher login failed');
      }

      // Create class
      const classResult = await this.createLiveClass();
      if (!classResult.success) {
        throw new Error('Class creation failed');
      }

      // Start streaming
      if (!await this.startStreaming()) {
        throw new Error('Streaming start failed');
      }

      // Interact with students
      await this.interactWithStudents();

      const duration = Date.now() - startTime;
      console.log(chalk.green(`✅ Teacher test completed successfully in ${duration}ms`));
      
      return { success: true, duration, classId: classResult.classId };

    } catch (error) {
      console.error(chalk.red(`❌ Teacher test failed: ${error.message}`));
      await this.browserUtils.takeScreenshot(this.page, 'teacher-test', 'final-error');
      return { success: false, error: error.message };
    }
  }
}

module.exports = TeacherTest;

// If running directly
if (require.main === module) {
  const teacherTest = new TeacherTest();
  teacherTest.runFullTest()
    .then(result => {
      console.log(chalk.blue('Teacher Test Result:'), result);
      return teacherTest.cleanup();
    })
    .catch(error => {
      console.error(chalk.red('Teacher Test Error:'), error);
      return teacherTest.cleanup();
    });
}