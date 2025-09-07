module.exports = {
  // Application URLs
  teacherUrl: 'https://teacher.bharatschool.io/',
  studentUrl: 'https://student.bharatschool.io/',
  
  // Test configuration
  maxStudents: 1000,
  concurrentBatches: 10, // Run 10 batches of 100 students each
  studentsPerBatch: 100,
  
  // Browser configuration
  browserConfig: {
    headless: true, // Run headless for better compatibility
    viewport: { width: 1280, height: 720 },
    timeout: 30000,
    slowMo: 0,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox', 
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-gpu',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--no-first-run',
      '--disable-default-apps'
    ]
  },
  
  // Screenshot configuration
  screenshotConfig: {
    enabled: true,
    path: './screenshots',
    fullPage: true,
    quality: 80
  },
  
  // Socket configuration
  socketConfig: {
    timeout: 10000,
    reconnection: true,
    reconnectionAttempts: 3
  },
  
  // Test timeouts
  timeouts: {
    pageLoad: 30000,
    elementWait: 10000,
    socketConnect: 15000,
    classJoin: 20000
  },
  
  // Recording configuration
  recordingConfig: {
    enabled: false,
    path: './recordings',
    format: 'json'
  }
};