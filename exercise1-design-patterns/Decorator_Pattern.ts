// Decorator Pattern
class BasicLight {
    turnOn() { console.log("Light ON"); }
}

class DimLight {
    constructor(private light: BasicLight) {}
    turnOn() { this.light.turnOn(); console.log("Light dimmed"); }
}

// Usage
const light = new BasicLight();
light.turnOn();
const dimmedLight = new DimLight(light);
dimmedLight.turnOn();
