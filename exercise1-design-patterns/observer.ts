// Observer Pattern
interface Observer {
    update(temp: number): void;
}

class Light implements Observer {
    constructor(public id: number) {}
    update(temp: number) {
        if (temp > 75) console.log(`Light ${this.id} turning OFF due to high temp`);
    }
}

class Thermostat {
    private observers: Observer[] = [];
    private temperature: number = 70;

    addObserver(obs: Observer) { this.observers.push(obs); }

    setTemperature(temp: number) {
        this.temperature = temp;
        console.log(`Thermostat set to ${temp}°F`);
        this.observers.forEach(obs => obs.update(temp));
    }
}

// Usage
const light1 = new Light(1);
const thermo = new Thermostat();
thermo.addObserver(light1);
thermo.setTemperature(80); // triggers light update
