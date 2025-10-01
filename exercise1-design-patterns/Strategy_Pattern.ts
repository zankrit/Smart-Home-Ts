// Strategy Pattern
interface UnlockStrategy {
    unlock(): void;
}

class PinUnlock implements UnlockStrategy {
    unlock() { console.log("Unlocked with PIN"); }
}

class RFIDUnlock implements UnlockStrategy {
    unlock() { console.log("Unlocked with RFID"); }
}

class DoorLock {
    constructor(private strategy: UnlockStrategy) {}
    setStrategy(strategy: UnlockStrategy) { this.strategy = strategy; }
    unlock() { this.strategy.unlock(); }
}

// Usage
const lock = new DoorLock(new PinUnlock());
lock.unlock();
lock.setStrategy(new RFIDUnlock());
lock.unlock();
