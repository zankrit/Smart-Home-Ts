// Proxy Pattern
class RealLight {
    turnOn() { console.log("Light is ON"); }
    turnOff() { console.log("Light is OFF"); }
}

class LightProxy {
    constructor(private light: RealLight, private user: string) {}
    turnOn() {
        if(this.user === "admin") this.light.turnOn();
        else console.log("Access Denied");
    }
}

// Usage
const lightProxy = new LightProxy(new RealLight(), "guest");
lightProxy.turnOn(); // Access Denied
const adminLight = new LightProxy(new RealLight(), "admin");
adminLight.turnOn(); // Light is ON
