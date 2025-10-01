// Singleton Pattern
class SmartHub {
    private static instance: SmartHub;
    private constructor() {}
    static getInstance() {
        if(!SmartHub.instance) SmartHub.instance = new SmartHub();
        return SmartHub.instance;
    }
    showStatus() { console.log("SmartHub running"); }
}

// Usage
const hub1 = SmartHub.getInstance();
const hub2 = SmartHub.getInstance();
console.log(hub1 === hub2); // true
hub1.showStatus();
