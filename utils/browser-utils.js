const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const moment = require('moment');

class BrowserUtils {
  constructor(config) {
    this.config = config;
    this.browsers = [];
    this.contexts = [];
    this.pages = [];
  }

  async launchBrowser(browserType = 'chromium', options = {}) {
    try {
      const browserOptions = {
        ...this.config.browserConfig,
        ...options
      };

      let browser;
      switch (browserType) {
        case 'firefox':
          browser = await firefox.launch(browserOptions);
          break;
        case 'webkit':
          browser = await webkit.launch(browserOptions);
          break;
        default:
          browser = await chromium.launch(browserOptions);
      }

      this.browsers.push(browser);
      console.log(chalk.green(`✓ Browser launched: ${browserType}`));
      return browser;
    } catch (error) {
      console.error(chalk.red(`✗ Failed to launch browser: ${error.message}`));
      throw error;
    }
  }

  async createContext(browser, options = {}) {
    try {
      const context = await browser.newContext({
        viewport: this.config.browserConfig.viewport,
        ...options
      });
      this.contexts.push(context);
      return context;
    } catch (error) {
      console.error(chalk.red(`✗ Failed to create context: ${error.message}`));
      throw error;
    }
  }

  async createPage(context) {
    try {
      const page = await context.newPage();
      this.pages.push(page);
      
      // Set default timeout
      page.setDefaultTimeout(this.config.timeouts.pageLoad);
      
      return page;
    } catch (error) {
      console.error(chalk.red(`✗ Failed to create page: ${error.message}`));
      throw error;
    }
  }

  async takeScreenshot(page, testCase, stepName, customPath = null) {
    if (!this.config.screenshotConfig.enabled) return;

    try {
      const timestamp = moment().format('YYYY-MM-DD_HH-mm-ss-SSS');
      const fileName = `${testCase}_${stepName}_${timestamp}.png`;
      const screenshotPath = customPath || path.join(this.config.screenshotConfig.path, fileName);
      
      await fs.ensureDir(path.dirname(screenshotPath));
      
      await page.screenshot({
        path: screenshotPath,
        fullPage: this.config.screenshotConfig.fullPage,
        quality: this.config.screenshotConfig.quality
      });
      
      console.log(chalk.blue(`📸 Screenshot saved: ${fileName}`));
      return screenshotPath;
    } catch (error) {
      console.error(chalk.red(`✗ Screenshot failed: ${error.message}`));
    }
  }

  async waitForElement(page, selector, timeout = null) {
    try {
      const element = await page.waitForSelector(selector, {
        timeout: timeout || this.config.timeouts.elementWait
      });
      return element;
    } catch (error) {
      console.error(chalk.red(`✗ Element not found: ${selector}`));
      throw error;
    }
  }

  async waitForNetworkIdle(page, timeout = 30000) {
    try {
      await page.waitForLoadState('networkidle', { timeout });
    } catch (error) {
      console.warn(chalk.yellow(`⚠ Network idle timeout: ${error.message}`));
    }
  }

  async closeAll() {
    try {
      // Close all pages
      for (const page of this.pages) {
        if (!page.isClosed()) {
          await page.close();
        }
      }

      // Close all contexts
      for (const context of this.contexts) {
        await context.close();
      }

      // Close all browsers
      for (const browser of this.browsers) {
        if (browser.isConnected()) {
          await browser.close();
        }
      }

      console.log(chalk.green('✓ All browsers closed'));
    } catch (error) {
      console.error(chalk.red(`✗ Error closing browsers: ${error.message}`));
    }
  }

  async recordAction(page, action, selector = null, value = null) {
    if (!this.config.recordingConfig.enabled) return;

    const recording = {
      timestamp: moment().toISOString(),
      action,
      selector,
      value,
      url: page.url()
    };

    const recordingPath = path.join(this.config.recordingConfig.path, 'actions.json');
    await fs.ensureFile(recordingPath);
    
    let recordings = [];
    try {
      const existingData = await fs.readFile(recordingPath, 'utf8');
      recordings = JSON.parse(existingData);
    } catch (error) {
      // File doesn't exist or is empty
    }

    recordings.push(recording);
    await fs.writeFile(recordingPath, JSON.stringify(recordings, null, 2));
  }
}

module.exports = BrowserUtils;