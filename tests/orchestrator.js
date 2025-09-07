const TeacherTest = require('./teacher-test');
const { StudentBatch } = require('./student-test');
const config = require('../config/test-config');
const chalk = require('chalk');
const ProgressBar = require('progress');
const fs = require('fs-extra');
const path = require('path');

class TestOrchestrator {
  constructor(options = {}) {
    this.maxStudents = options.maxStudents || config.maxStudents;
    this.concurrentBatches = options.concurrentBatches || config.concurrentBatches;
    this.studentsPerBatch = options.studentsPerBatch || config.studentsPerBatch;
    this.teacher = null;
    this.studentBatches = [];
    this.results = {
      startTime: null,
      endTime: null,
      duration: 0,
      teacher: null,
      students: {
        total: 0,
        successful: 0,
        failed: 0,
        batches: []
      }
    };
  }

  async initialize() {
    try {
      console.log(chalk.blue.bold('🎯 LIVE STREAM CLASS AUTOMATION TEST'));
      console.log(chalk.blue('=' * 50));
      console.log(chalk.blue(`Target: ${this.maxStudents} students + 1 teacher`));
      console.log(chalk.blue(`Batch Configuration: ${this.concurrentBatches} batches of ${this.studentsPerBatch} students`));
      console.log(chalk.blue('=' * 50));

      // Ensure screenshot directory exists
      await fs.ensureDir(config.screenshotConfig.path);
      
      console.log(chalk.green('✓ Test orchestrator initialized'));
      return true;
    } catch (error) {
      console.error(chalk.red(`✗ Orchestrator initialization failed: ${error.message}`));
      return false;
    }
  }

  async runFullLoadTest() {
    try {
      this.results.startTime = new Date();
      console.log(chalk.blue(`🚀 Starting full load test at ${this.results.startTime.toISOString()}`));

      // Step 1: Initialize and start teacher
      console.log(chalk.blue('\n📍 Step 1: Setting up teacher...'));
      const teacherResult = await this.setupTeacher();
      if (!teacherResult.success) {
        throw new Error('Teacher setup failed');
      }

      // Step 2: Run student batches
      console.log(chalk.blue('\n📍 Step 2: Deploying student batches...'));
      await this.runStudentBatches(teacherResult.classId);

      // Step 3: Generate final report
      console.log(chalk.blue('\n📍 Step 3: Generating test report...'));
      await this.generateTestReport();

      this.results.endTime = new Date();
      this.results.duration = this.results.endTime - this.results.startTime;

      console.log(chalk.green.bold('\n🎉 LOAD TEST COMPLETED SUCCESSFULLY!'));
      this.printSummary();

      return this.results;

    } catch (error) {
      console.error(chalk.red.bold(`❌ LOAD TEST FAILED: ${error.message}`));
      await this.cleanup();
      return { success: false, error: error.message };
    }
  }

  async setupTeacher() {
    try {
      console.log(chalk.blue('👨‍🏫 Setting up teacher session...'));
      
      this.teacher = new TeacherTest();
      const result = await this.teacher.runFullTest();
      
      this.results.teacher = result;
      
      if (result.success) {
        console.log(chalk.green(`✅ Teacher ready! Class ID: ${result.classId}`));
        return { success: true, classId: result.classId };
      } else {
        throw new Error(`Teacher setup failed: ${result.error}`);
      }

    } catch (error) {
      console.error(chalk.red(`❌ Teacher setup error: ${error.message}`));
      return { success: false, error: error.message };
    }
  }

  async runStudentBatches(classId) {
    try {
      console.log(chalk.blue(`👥 Launching ${this.concurrentBatches} student batches...`));
      
      const progressBar = new ProgressBar('Students: [:bar] :current/:total (:percent) :etas', {
        complete: '█',
        incomplete: '░',
        width: 40,
        total: this.maxStudents
      });

      // Create batches
      for (let i = 0; i < this.concurrentBatches; i++) {
        const batchSize = Math.min(this.studentsPerBatch, this.maxStudents - (i * this.studentsPerBatch));
        if (batchSize > 0) {
          const batch = new StudentBatch(batchSize, `batch_${i + 1}`);
          this.studentBatches.push(batch);
        }
      }

      // Run batches concurrently
      const batchPromises = this.studentBatches.map(async (batch, index) => {
        try {
          const result = await batch.runBatch(classId);
          
          // Update progress
          progressBar.tick(result.successful + result.failed);
          
          return result;
        } catch (error) {
          console.error(chalk.red(`Batch ${index + 1} error: ${error.message}`));
          return { batchId: `batch_${index + 1}`, error: error.message, successful: 0, failed: batch.batchSize };
        }
      });

      const batchResults = await Promise.allSettled(batchPromises);
      
      // Process results
      this.results.students.batches = batchResults.map(result => 
        result.status === 'fulfilled' ? result.value : { error: result.reason.message }
      );

      // Calculate totals
      this.results.students.total = this.maxStudents;
      this.results.students.successful = this.results.students.batches.reduce((sum, batch) => sum + (batch.successful || 0), 0);
      this.results.students.failed = this.results.students.batches.reduce((sum, batch) => sum + (batch.failed || 0), 0);

      console.log(chalk.green(`\n✅ Student batches completed: ${this.results.students.successful}/${this.results.students.total} successful`));

    } catch (error) {
      console.error(chalk.red(`❌ Student batches error: ${error.message}`));
      throw error;
    }
  }

  async generateTestReport() {
    try {
      const report = {
        testInfo: {
          timestamp: new Date().toISOString(),
          duration: this.results.duration,
          config: {
            maxStudents: this.maxStudents,
            concurrentBatches: this.concurrentBatches,
            studentsPerBatch: this.studentsPerBatch
          }
        },
        results: this.results,
        summary: {
          totalParticipants: this.results.students.total + 1, // +1 for teacher
          successRate: ((this.results.students.successful / this.results.students.total) * 100).toFixed(2) + '%',
          averageBatchDuration: this.results.students.batches.reduce((sum, batch) => sum + (batch.duration || 0), 0) / this.results.students.batches.length
        }
      };

      const reportPath = path.join(config.screenshotConfig.path, 'test-report.json');
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      
      console.log(chalk.green(`📊 Test report saved: ${reportPath}`));

    } catch (error) {
      console.error(chalk.red(`⚠ Report generation error: ${error.message}`));
    }
  }

  printSummary() {
    console.log(chalk.blue('\n' + '='.repeat(60)));
    console.log(chalk.blue.bold('📊 TEST SUMMARY'));
    console.log(chalk.blue('='.repeat(60)));
    console.log(chalk.white(`🎯 Target: ${this.maxStudents} students + 1 teacher`));
    console.log(chalk.white(`⏱️  Duration: ${Math.round(this.results.duration / 1000)}s`));
    console.log(chalk.white(`👨‍🏫 Teacher: ${this.results.teacher?.success ? '✅ Success' : '❌ Failed'}`));
    console.log(chalk.white(`👥 Students: ${this.results.students.successful}/${this.results.students.total} (${((this.results.students.successful / this.results.students.total) * 100).toFixed(1)}%)`));
    console.log(chalk.white(`📦 Batches: ${this.results.students.batches.length} concurrent batches`));
    console.log(chalk.blue('='.repeat(60)));
    
    if (this.results.students.successful >= this.maxStudents * 0.8) {
      console.log(chalk.green.bold('🎉 TEST PASSED - 80%+ success rate achieved!'));
    } else {
      console.log(chalk.yellow.bold('⚠️  TEST WARNING - Less than 80% success rate'));
    }
  }

  async cleanup() {
    try {
      console.log(chalk.blue('🧹 Cleaning up test environment...'));

      // Cleanup teacher
      if (this.teacher) {
        await this.teacher.cleanup();
      }

      // Cleanup student batches
      const cleanupPromises = this.studentBatches.map(batch => batch.cleanup());
      await Promise.allSettled(cleanupPromises);

      console.log(chalk.green('✓ Cleanup completed'));

    } catch (error) {
      console.error(chalk.red(`✗ Cleanup error: ${error.message}`));
    }
  }

  // Quick test with fewer students for validation
  async runQuickTest(studentCount = 10) {
    console.log(chalk.blue(`🏃‍♂️ Running quick test with ${studentCount} students...`));
    
    const originalConfig = {
      maxStudents: this.maxStudents,
      concurrentBatches: this.concurrentBatches,
      studentsPerBatch: this.studentsPerBatch
    };

    // Temporary config for quick test
    this.maxStudents = studentCount;
    this.concurrentBatches = 2;
    this.studentsPerBatch = Math.ceil(studentCount / 2);

    try {
      const result = await this.runFullLoadTest();
      
      // Restore original config
      Object.assign(this, originalConfig);
      
      return result;
    } catch (error) {
      // Restore original config
      Object.assign(this, originalConfig);
      throw error;
    }
  }
}

// Main execution
async function main() {
  const orchestrator = new TestOrchestrator();
  
  try {
    await orchestrator.initialize();
    
    // Check for command line arguments
    const args = process.argv.slice(2);
    if (args.includes('--quick')) {
      console.log(chalk.blue('Running in quick test mode...'));
      await orchestrator.runQuickTest(10);
    } else if (args.includes('--demo')) {
      console.log(chalk.blue('Running in demo mode...'));
      await orchestrator.runQuickTest(5);
    } else {
      // Full load test
      await orchestrator.runFullLoadTest();
    }

    console.log(chalk.green.bold('\n🎯 All tests completed! Check screenshots folder for captures.'));
    
  } catch (error) {
    console.error(chalk.red.bold(`❌ Test execution failed: ${error.message}`));
    process.exit(1);
  } finally {
    await orchestrator.cleanup();
  }
}

// Export for use as module
module.exports = TestOrchestrator;

// Run if called directly
if (require.main === module) {
  main();
}