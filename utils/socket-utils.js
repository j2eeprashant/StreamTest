const io = require('socket.io-client');
const chalk = require('chalk');

class SocketUtils {
  constructor(config) {
    this.config = config;
    this.sockets = new Map();
  }

  async connectSocket(url, userId, userType = 'student') {
    return new Promise((resolve, reject) => {
      try {
        const socket = io(url, {
          timeout: this.config.socketConfig.timeout,
          reconnection: this.config.socketConfig.reconnection,
          reconnectionAttempts: this.config.socketConfig.reconnectionAttempts,
          query: {
            userId,
            userType
          }
        });

        const timeoutId = setTimeout(() => {
          reject(new Error(`Socket connection timeout for ${userId}`));
        }, this.config.timeouts.socketConnect);

        socket.on('connect', () => {
          clearTimeout(timeoutId);
          this.sockets.set(userId, socket);
          console.log(chalk.green(`✓ Socket connected: ${userId} (${userType})`));
          resolve(socket);
        });

        socket.on('connect_error', (error) => {
          clearTimeout(timeoutId);
          console.error(chalk.red(`✗ Socket connection error for ${userId}: ${error.message}`));
          reject(error);
        });

        socket.on('disconnect', (reason) => {
          console.log(chalk.yellow(`⚠ Socket disconnected: ${userId} - ${reason}`));
        });

        // Common event listeners for live class
        this.setupClassEventListeners(socket, userId);

      } catch (error) {
        reject(error);
      }
    });
  }

  setupClassEventListeners(socket, userId) {
    // Class join events
    socket.on('class-joined', (data) => {
      console.log(chalk.blue(`📚 ${userId} joined class: ${JSON.stringify(data)}`));
    });

    socket.on('class-left', (data) => {
      console.log(chalk.blue(`🚪 ${userId} left class: ${JSON.stringify(data)}`));
    });

    // Stream events
    socket.on('stream-started', (data) => {
      console.log(chalk.green(`🎥 Stream started for ${userId}: ${JSON.stringify(data)}`));
    });

    socket.on('stream-ended', (data) => {
      console.log(chalk.yellow(`⏹ Stream ended for ${userId}: ${JSON.stringify(data)}`));
    });

    // Interactive events
    socket.on('poll-created', (data) => {
      console.log(chalk.cyan(`📊 Poll created for ${userId}: ${JSON.stringify(data)}`));
    });

    socket.on('chat-message', (data) => {
      console.log(chalk.magenta(`💬 Chat message for ${userId}: ${JSON.stringify(data)}`));
    });

    // Error handling
    socket.on('error', (error) => {
      console.error(chalk.red(`❌ Socket error for ${userId}: ${error.message || error}`));
    });
  }

  async joinClass(userId, classId, role = 'student') {
    try {
      const socket = this.sockets.get(userId);
      if (!socket) {
        throw new Error(`Socket not found for user: ${userId}`);
      }

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error(`Join class timeout for ${userId}`));
        }, this.config.timeouts.classJoin);

        socket.emit('join-class', { classId, role }, (response) => {
          clearTimeout(timeout);
          if (response.success) {
            console.log(chalk.green(`✓ ${userId} successfully joined class ${classId}`));
            resolve(response);
          } else {
            console.error(chalk.red(`✗ ${userId} failed to join class: ${response.error}`));
            reject(new Error(response.error));
          }
        });
      });
    } catch (error) {
      console.error(chalk.red(`✗ Join class error for ${userId}: ${error.message}`));
      throw error;
    }
  }

  async sendChatMessage(userId, message, classId) {
    try {
      const socket = this.sockets.get(userId);
      if (!socket) {
        throw new Error(`Socket not found for user: ${userId}`);
      }

      socket.emit('send-chat', {
        message,
        classId,
        timestamp: new Date().toISOString()
      });

      console.log(chalk.blue(`💬 ${userId} sent message: ${message}`));
    } catch (error) {
      console.error(chalk.red(`✗ Send message error for ${userId}: ${error.message}`));
    }
  }

  async raiseLikehand(userId, classId) {
    try {
      const socket = this.sockets.get(userId);
      if (!socket) {
        throw new Error(`Socket not found for user: ${userId}`);
      }

      socket.emit('raise-hand', {
        classId,
        timestamp: new Date().toISOString()
      });

      console.log(chalk.blue(`✋ ${userId} raised hand`));
    } catch (error) {
      console.error(chalk.red(`✗ Raise hand error for ${userId}: ${error.message}`));
    }
  }

  async disconnectSocket(userId) {
    try {
      const socket = this.sockets.get(userId);
      if (socket) {
        socket.disconnect();
        this.sockets.delete(userId);
        console.log(chalk.yellow(`⚠ Socket disconnected: ${userId}`));
      }
    } catch (error) {
      console.error(chalk.red(`✗ Disconnect error for ${userId}: ${error.message}`));
    }
  }

  async disconnectAll() {
    try {
      for (const [userId, socket] of this.sockets) {
        socket.disconnect();
      }
      this.sockets.clear();
      console.log(chalk.green('✓ All sockets disconnected'));
    } catch (error) {
      console.error(chalk.red(`✗ Error disconnecting sockets: ${error.message}`));
    }
  }

  getConnectedUsers() {
    return Array.from(this.sockets.keys());
  }

  getSocketCount() {
    return this.sockets.size;
  }
}

module.exports = SocketUtils;