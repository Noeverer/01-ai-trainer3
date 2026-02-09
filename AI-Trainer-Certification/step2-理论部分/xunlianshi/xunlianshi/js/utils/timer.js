// Timer class for exam mode countdown
class Timer {
  constructor(durationMinutes, onTick, onExpire) {
    this.duration = durationMinutes * 60; // Convert to seconds
    this.remaining = this.duration;
    this.onTick = onTick;
    this.onExpire = onExpire;
    this.intervalId = null;
    this.warningShown = false;
  }

  start() {
    this.intervalId = setInterval(() => {
      this.remaining--;
      this.onTick(this.formatTime());

      // Warning when 10 minutes left
      if (this.remaining === 600 && !this.warningShown) {
        this.warningShown = true;
        alert('提醒：还剩10分钟！');
      }

      if (this.remaining <= 0) {
        this.stop();
        this.onExpire();
      }
    }, 1000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  formatTime() {
    const minutes = Math.floor(this.remaining / 60);
    const seconds = this.remaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  getRemaining() {
    return this.remaining;
  }

  setRemaining(seconds) {
    this.remaining = seconds;
  }

  pause() {
    this.stop();
  }

  resume() {
    if (!this.intervalId) {
      this.start();
    }
  }
}
