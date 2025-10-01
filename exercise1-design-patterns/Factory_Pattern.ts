// Factory Pattern
abstract class Device { constructor(public id: number) {} abstract status(): void; }
class Light extends Device { status() { console.log(`Light ${this.id} is ON`); } }
class Thermostat extends Device { status() { console.log(`Thermostat ${this.id} is set`); } }

class DeviceFactory {
    static create(type: string, id: number): Device {
        if(type === "light") return new Light(id);
        if(type === "thermostat") return new Thermostat(id);
        throw new Error("Unknown device type");
    }
}

// Usage
const d1 = DeviceFactory.create("light", 1);
const d2 = DeviceFactory.create("thermostat", 2);
d1.status();
d2.status();
