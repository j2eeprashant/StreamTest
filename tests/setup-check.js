const { chromium } = require('playwright');
const chalk = require('chalk');

class SetupChecker {
  async checkBrowserSetup() {
    console.log(chalk.blue('🔍 Checking browser setup...'));
    
    try {
      const browser = await chromium.launch({ headless: true });
      await browser.close();
      console.log(chalk.green('✅ Browser setup is working!'));
      return true;
    } catch (error) {
      console.log(chalk.red('❌ Browser setup needs fixing'));
      console.log(chalk.yellow('\nTo fix this:'));
      
      if (error.message.includes('Executable doesn\'t exist')) {
        console.log(chalk.white('1. Install Playwright browsers:'));
        console.log(chalk.cyan('   npx playwright install'));
      }
      
      if (error.message.includes('missing dependencies')) {
        console.log(chalk.white('2. Install system dependencies:'));
        console.log(chalk.cyan('   # On Ubuntu/Debian:'));
        console.log(chalk.cyan('   sudo apt-get install -y libglib2.0-0 libnss3 libatk-bridge2.0-0 libdrm2 libxss1 libasound2'));
        console.log(chalk.cyan('   '));
        console.log(chalk.cyan('   # On Mac:'));
        console.log(chalk.cyan('   brew install playwright'));
        console.log(chalk.cyan('   npx playwright install'));
        console.log(chalk.cyan('   '));
        console.log(chalk.cyan('   # On Replit:'));
        console.log(chalk.cyan('   The framework includes simulation mode for environments without full browser support'));
      }
      
      console.log(chalk.yellow('\n💡 Meanwhile, you can use simulation mode:'));
      console.log(chalk.cyan('   npm run simulate'));
      
      return false;
    }
  }

  async runDiagnostics() {
    console.log(chalk.blue.bold('🏥 AUTOMATION FRAMEWORK DIAGNOSTICS'));
    console.log(chalk.blue('=' * 50));
    
    // Check Node.js version
    console.log(chalk.blue(`Node.js version: ${process.version}`));
    
    // Check if Playwright is installed
    try {
      require('playwright');
      console.log(chalk.green('✅ Playwright is installed'));
    } catch (error) {
      console.log(chalk.red('❌ Playwright not found'));
      return false;
    }
    
    // Check browser setup
    const browserWorking = await this.checkBrowserSetup();
    
    if (browserWorking) {
      console.log(chalk.green.bold('\n🎉 Everything is ready! You can use:'));
      console.log(chalk.white('• npm run record - Record your test sequence'));
      console.log(chalk.white('• npm run replay - Run full load test'));
      console.log(chalk.white('• npm start - Interactive menu'));
    } else {
      console.log(chalk.yellow.bold('\n⚠️ Browser setup needed for full functionality'));
      console.log(chalk.white('• npm run simulate - Works without browsers'));
      console.log(chalk.white('• Follow setup instructions above for full features'));
    }
    
    console.log(chalk.blue('=' * 50));
    return browserWorking;
  }
}

module.exports = SetupChecker;

if (require.main === module) {
  const checker = new SetupChecker();
  checker.runDiagnostics();
}