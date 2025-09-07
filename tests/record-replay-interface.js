const InteractiveRecorder = require('./interactive-recorder');
const ReplayEngine = require('./replay-engine');
const chalk = require('chalk');
const readline = require('readline');
const fs = require('fs-extra');
const path = require('path');
const config = require('../config/test-config');

class RecordReplayInterface {
  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  async showMainMenu() {
    console.clear();
    console.log(chalk.blue.bold('🎬 LIVE STREAM CLASS - RECORD & REPLAY AUTOMATION'));
    console.log(chalk.blue('=' * 60));
    console.log(chalk.white('Choose an option:'));
    console.log(chalk.green('1. 📹 Record new test sequence'));
    console.log(chalk.green('2. 🎭 Replay recorded test (Load test with 1000 students)'));
    console.log(chalk.green('3. 🧪 Test replay (Quick test with 2 students)'));
    console.log(chalk.green('4. 📋 View existing recordings'));
    console.log(chalk.green('5. ⚙️  Configure test settings'));
    console.log(chalk.red('6. ❌ Exit'));
    console.log(chalk.blue('=' * 60));
    
    const choice = await this.promptUser('Enter your choice (1-6): ');
    return choice.trim();
  }

  async handleRecordNewTest() {
    try {
      console.log(chalk.blue.bold('\n🎬 STARTING RECORD MODE'));
      console.log(chalk.yellow('This will open browser windows for you to perform actions.'));
      console.log(chalk.yellow('Your steps will be recorded and can be replayed for load testing.\n'));

      const proceed = await this.promptUser('Continue? (y/n): ');
      if (!proceed.toLowerCase().startsWith('y')) {
        return;
      }

      const recorder = new InteractiveRecorder();
      await recorder.runInteractiveRecording();

    } catch (error) {
      console.error(chalk.red(`Recording failed: ${error.message}`));
    }
  }

  async handleFullReplay() {
    try {
      console.log(chalk.blue.bold('\n🎭 STARTING FULL LOAD TEST REPLAY'));
      
      // Check if recording exists
      const latestRecording = path.join(config.recordingConfig.path, 'latest-recording.json');
      if (!await fs.pathExists(latestRecording)) {
        console.log(chalk.yellow('⚠ No recorded test found. Please record a test sequence first.'));
        return;
      }

      // Show recording info
      const recordingData = JSON.parse(await fs.readFile(latestRecording, 'utf8'));
      console.log(chalk.blue(`📋 Recording: ${recordingData.metadata.recordingId}`));
      console.log(chalk.blue(`📊 Teacher actions: ${recordingData.metadata.teacherActions}`));
      console.log(chalk.blue(`📊 Student actions: ${recordingData.metadata.studentActions}`));
      
      console.log(chalk.yellow(`\n🎯 This will simulate 1 teacher + ${config.maxStudents} students`));
      console.log(chalk.yellow('⚠ This is a resource-intensive operation that may take several minutes.\n'));

      const proceed = await this.promptUser('Continue with full load test? (y/n): ');
      if (!proceed.toLowerCase().startsWith('y')) {
        return;
      }

      const replayEngine = new ReplayEngine();
      await replayEngine.loadRecording();
      await replayEngine.startReplay();
      await replayEngine.cleanup();

    } catch (error) {
      console.error(chalk.red(`Full replay failed: ${error.message}`));
    }
  }

  async handleTestReplay() {
    try {
      console.log(chalk.blue.bold('\n🧪 STARTING TEST REPLAY'));
      
      const latestRecording = path.join(config.recordingConfig.path, 'latest-recording.json');
      if (!await fs.pathExists(latestRecording)) {
        console.log(chalk.yellow('⚠ No recorded test found. Please record a test sequence first.'));
        return;
      }

      console.log(chalk.blue('This will test replay with 2 students only.'));
      
      const replayEngine = new ReplayEngine({ maxStudents: 2, concurrentBatches: 1 });
      await replayEngine.loadRecording();
      await replayEngine.startReplay();
      await replayEngine.cleanup();

    } catch (error) {
      console.error(chalk.red(`Test replay failed: ${error.message}`));
    }
  }

  async handleViewRecordings() {
    try {
      console.log(chalk.blue.bold('\n📋 EXISTING RECORDINGS'));
      console.log(chalk.blue('=' * 40));

      const recordingsDir = config.recordingConfig.path;
      await fs.ensureDir(recordingsDir);
      
      const files = await fs.readdir(recordingsDir);
      const recordingFiles = files.filter(f => f.endsWith('.json'));

      if (recordingFiles.length === 0) {
        console.log(chalk.yellow('No recordings found. Create your first recording!'));
        return;
      }

      for (const file of recordingFiles) {
        try {
          const filePath = path.join(recordingsDir, file);
          const data = JSON.parse(await fs.readFile(filePath, 'utf8'));
          
          console.log(chalk.white(`\n📁 ${file}`));
          console.log(chalk.gray(`   Created: ${new Date(data.metadata.createdAt).toLocaleString()}`));
          console.log(chalk.gray(`   Duration: ${(data.metadata.duration / 1000).toFixed(1)}s`));
          console.log(chalk.gray(`   Teacher actions: ${data.metadata.teacherActions}`));
          console.log(chalk.gray(`   Student actions: ${data.metadata.studentActions}`));
          
        } catch (error) {
          console.log(chalk.red(`   Error reading ${file}: ${error.message}`));
        }
      }

      console.log(chalk.blue('\n=' * 40));

    } catch (error) {
      console.error(chalk.red(`View recordings failed: ${error.message}`));
    }
  }

  async handleConfigureSettings() {
    try {
      console.log(chalk.blue.bold('\n⚙️ CONFIGURATION SETTINGS'));
      console.log(chalk.blue('=' * 40));
      
      console.log(chalk.white('Current Settings:'));
      console.log(chalk.gray(`🎯 Max Students: ${config.maxStudents}`));
      console.log(chalk.gray(`📦 Concurrent Batches: ${config.concurrentBatches}`));
      console.log(chalk.gray(`👥 Students per Batch: ${config.studentsPerBatch}`));
      console.log(chalk.gray(`🎭 Teacher URL: ${config.teacherUrl}`));
      console.log(chalk.gray(`👥 Student URL: ${config.studentUrl}`));
      console.log(chalk.gray(`📸 Screenshots: ${config.screenshotConfig.enabled ? 'Enabled' : 'Disabled'}`));
      
      console.log(chalk.yellow('\nNote: To modify settings, edit config/test-config.js'));
      console.log(chalk.blue('=' * 40));

    } catch (error) {
      console.error(chalk.red(`Configuration display failed: ${error.message}`));
    }
  }

  async promptUser(question) {
    return new Promise((resolve) => {
      this.rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }

  async run() {
    try {
      console.log(chalk.green('🚀 Starting Record & Replay Interface...\n'));
      
      while (true) {
        const choice = await this.showMainMenu();
        
        switch (choice) {
          case '1':
            await this.handleRecordNewTest();
            break;
            
          case '2':
            await this.handleFullReplay();
            break;
            
          case '3':
            await this.handleTestReplay();
            break;
            
          case '4':
            await this.handleViewRecordings();
            break;
            
          case '5':
            await this.handleConfigureSettings();
            break;
            
          case '6':
            console.log(chalk.green('👋 Goodbye!'));
            return;
            
          default:
            console.log(chalk.red('Invalid choice. Please try again.'));
        }
        
        if (choice !== '6') {
          await this.promptUser('\nPress ENTER to continue...');
        }
      }

    } catch (error) {
      console.error(chalk.red(`Interface error: ${error.message}`));
    } finally {
      this.rl.close();
    }
  }
}

// Export for use as module
module.exports = RecordReplayInterface;

// Run if called directly
if (require.main === module) {
  const interface = new RecordReplayInterface();
  interface.run();
}