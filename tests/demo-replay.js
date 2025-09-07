const ReplayEngine = require('./replay-engine');
const chalk = require('chalk');

async function runDemoReplay() {
  console.log(chalk.blue.bold('🎬 DEMO REPLAY - Watch the browsers in action!'));
  console.log(chalk.yellow('This will open 1 teacher + 1 student browser (visible)'));
  console.log(chalk.yellow('You can watch the automation happen in real-time\n'));

  const replayEngine = new ReplayEngine({ 
    maxStudents: 1, 
    concurrentBatches: 1 
  });

  try {
    await replayEngine.loadRecording();
    await replayEngine.startReplay();
    await replayEngine.cleanup();
  } catch (error) {
    console.error(chalk.red('Demo replay error:'), error);
  }
}

if (require.main === module) {
  runDemoReplay();
}

module.exports = runDemoReplay;