abstract class Device {
    constructor(public id: number, public status: string = "off") {}

    abstract turnOn(): void;
    abstract turnOff(): void;

    getStatus(): string {
        return `${this.constructor.name} ${this.id} is ${this.status}`;
    }
}
class Light extends Device {
    turnOn(): void {
        this.status = "on";
        console.log(`Light ${this.id} turned ON`);
    }
    turnOff(): void {
        this.status = "off";
        console.log(`Light ${this.id} turned OFF`);
    }
}

class Thermostat extends Device {
    temperature: number;

    constructor(id: number, temperature: number = 70) {
        super(id);
        this.temperature = temperature;
    }

    turnOn(): void {
        this.status = "on";
        console.log(`Thermostat ${this.id} turned ON at ${this.temperature}°F`);
    }

    turnOff(): void {
        this.status = "off";
        console.log(`Thermostat ${this.id} turned OFF`);
    }

    setTemperature(temp: number): void {
        this.temperature = temp;
        console.log(`Thermostat ${this.id} set to ${this.temperature}°F`);
    }
}

class DoorLock extends Device {
    turnOn(): void {
        this.status = "locked";
        console.log(`Door ${this.id} LOCKED`);
    }

    turnOff(): void {
        this.status = "unlocked";
        console.log(`Door ${this.id} UNLOCKED`);
    }
}
class DeviceFactory {
    static createDevice(type: string, id: number): Device {
        switch (type.toLowerCase()) {
            case "light":
                return new Light(id);
            case "thermostat":
                return new Thermostat(id);
            case "door":
                return new DoorLock(id);
            default:
                throw new Error("Unknown device type");
        }
    }
}
class SmartHomeSystem {
    private static instance: SmartHomeSystem;
    private devices: Map<number, Device> = new Map();

    private constructor() {}

    static getInstance(): SmartHomeSystem {
        if (!SmartHomeSystem.instance) {
            SmartHomeSystem.instance = new SmartHomeSystem();
        }
        return SmartHomeSystem.instance;
    }

    addDevice(device: Device): void {
        this.devices.set(device.id, device);
    }

    removeDevice(id: number): void {
        this.devices.delete(id);
    }

    turnOnDevice(id: number): void {
        const device = this.devices.get(id);
        device ? device.turnOn() : console.log("Device not found!");
    }

    turnOffDevice(id: number): void {
        const device = this.devices.get(id);
        device ? device.turnOff() : console.log("Device not found!");
    }

    showStatus(): void {
        this.devices.forEach(device => console.log(device.getStatus()));
    }
}
type Condition = (data: any) => boolean;

class Trigger {
    private subscribers: Array<{device: Device, condition: Condition, action: string}> = [];

    subscribe(device: Device, condition: Condition, action: string) {
        this.subscribers.push({device, condition, action});
    }

    notify(data: any) {
        this.subscribers.forEach(sub => {
            if (sub.condition(data)) {
                (sub.device as any)[sub.action]();
            }
        });
    }
}
const system = SmartHomeSystem.getInstance();

// Create devices using factory
const light1 = DeviceFactory.createDevice("light", 1);
const thermo1 = DeviceFactory.createDevice("thermostat", 2);
const door1 = DeviceFactory.createDevice("door", 3);

// Add devices to system
system.addDevice(light1);
system.addDevice(thermo1);
system.addDevice(door1);

// Operate devices
system.turnOnDevice(1);
(thermo1 as Thermostat).setTemperature(75);
system.turnOnDevice(2);
system.turnOnDevice(3);

console.log("\nDevice Status:");
system.showStatus();

// Observer Trigger Example: Turn off light if temperature > 74
const tempTrigger = new Trigger();
tempTrigger.subscribe(light1, (data: any) => data.temperature > 74, "turnOff");
tempTrigger.notify({temperature: 76});
