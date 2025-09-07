# Live Stream Class Automation - Record & Replay Testing

## 🎯 Overview

This automation framework allows you to:
1. **Record** your manual test steps on both teacher and student portals
2. **Replay** those exact steps simultaneously with 1 teacher + 1000 students
3. **Capture screenshots** of every test step for documentation
4. **Generate reports** with detailed test results

## 🚀 Quick Start

### Step 1: Record Your Test Sequence
```bash
npm run record
```
This will open browser windows for both:
- Teacher portal: https://teacher.bharatschool.io/
- Student portal: https://student.bharatschool.io/

Perform your test steps in both windows. All actions will be recorded automatically.

### Step 2: Replay for Load Testing
```bash
npm run replay
```
This replays your recorded steps with 1000 concurrent students.

### Step 3: Use Interactive Menu
```bash
npm start
```
Launches an interactive menu with all options.

## 📋 Available Commands

| Command | Description |
|---------|-------------|
| `npm start` | Interactive menu interface |
| `npm run record` | Record new test sequence |
| `npm run replay` | Full load test replay (1000 students) |
| `npm run test` | Quick demo test |
| `npm run load-test` | Full load test |

## 🎬 Recording Process

1. **Start Recording**: Run `npm run record`
2. **Browser Windows Open**: Two browser windows will open
   - Teacher window for https://teacher.bharatschool.io/
   - Student window for https://student.bharatschool.io/
3. **Perform Actions**: Manually perform your test sequence:
   - Login as teacher/student
   - Create/join live class
   - Use chat, polls, reactions
   - Any other interactions
4. **Stop Recording**: Press ENTER when finished
5. **Actions Saved**: Your sequence is saved for replay

## 🎭 Replay Process

1. **Load Recording**: System loads your recorded sequence
2. **Scale Up**: Creates 1 teacher + 1000 student browser instances
3. **Execute**: Replays all your recorded actions simultaneously
4. **Screenshots**: Captures screenshots at key points
5. **Report**: Generates detailed success/failure report

## 📸 Screenshots

Screenshots are automatically captured for:
- Login pages
- Class creation/joining
- Key interactions
- Error states
- Final results

Find screenshots in: `./screenshots/`

## ⚙️ Configuration

Edit `config/test-config.js` to customize:
- Number of students (default: 1000)
- Batch sizes
- Screenshot settings
- Timeouts
- URLs

## 🧪 Testing Options

### Quick Test (2 students)
```bash
npm run test
```

### Full Load Test (1000 students)
```bash
npm run load-test
```

### Record Only
```bash
npm run record
```

### Replay Only
```bash
npm run replay
```

## 📊 Reports

After each replay, check:
- `screenshots/replay-report.json` - Detailed results
- `screenshots/` - All captured screenshots
- Console output - Real-time progress

## 🔧 Troubleshooting

### Browser Issues
If browsers fail to launch, the system will show instructions for installing dependencies.

### Recording Issues
- Ensure both applications are accessible
- Check network connectivity
- Verify URLs in configuration

### Replay Issues
- Make sure recording file exists
- Check if applications changed their UI
- Adjust timeouts if needed

## 📁 File Structure

```
├── tests/
│   ├── record-replay-interface.js  # Interactive menu
│   ├── interactive-recorder.js     # Records user actions
│   ├── replay-engine.js           # Replays actions at scale
│   └── orchestrator.js            # Original load testing
├── config/
│   └── test-config.js             # Configuration settings
├── screenshots/                   # Captured screenshots
└── recordings/                    # Recorded test sequences
```

## 🎯 Use Cases

1. **Load Testing**: Test how your apps handle 1000 concurrent users
2. **Regression Testing**: Replay the same test sequence repeatedly
3. **Documentation**: Screenshots provide visual test evidence
4. **Performance Monitoring**: Track response times under load
5. **User Journey Testing**: Test complete user workflows

## ⚠️ Important Notes

- Record realistic test sequences
- Keep recording sessions focused (avoid long idle times)
- Test with small numbers first before full load testing
- Monitor system resources during large replays
- Applications should handle the load gracefully