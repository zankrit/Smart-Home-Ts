// smart-home.ts
// Smart Home System - Console app demonstrating Factory, Observer, Proxy, Scheduling, Triggers
// Run with: npm run start  (configured to use: node --loader ts-node/esm ./smart-home.ts)

import readline from "readline";

/* -------------------- Device Base & Concrete Devices -------------------- */

abstract class Device {
  constructor(public id: number, public type: string) {}
  abstract getStatus(): string;
}

interface Observer {
  update(event: string, payload?: any): void;
}

class Light extends Device implements Observer {
  private status: "on" | "off" = "off";

  constructor(id: number) {
    super(id, "light");
  }

  turnOn() {
    this.status = "on";
    Logger.info(`Light ${this.id} turned ON`);
  }

  turnOff() {
    this.status = "off";
    Logger.info(`Light ${this.id} turned OFF`);
  }

  getStatus() {
    return `Light ${this.id} is ${this.status}`;
  }

  update(event: string) {
    if (event === "turnOffAll") this.turnOff();
    if (event === "turnOnAll") this.turnOn();
  }
}

class Thermostat extends Device implements Observer {
  private temperature: number;

  constructor(id: number, startTemp = 70) {
    super(id, "thermostat");
    this.temperature = startTemp;
  }

  setTemperature(temp: number) {
    this.temperature = temp;
    Logger.info(`Thermostat ${this.id} set to ${this.temperature}°F`);
  }

  getTemperature() {
    return this.temperature;
  }

  getStatus() {
    return `Thermostat ${this.id} is ${this.temperature}°F`;
  }

  update(event: string, payload?: any) {
    if (event === "syncTemp" && typeof payload === "number") {
      this.setTemperature(payload);
    }
  }
}

class DoorLock extends Device implements Observer {
  private locked = true;

  constructor(id: number) {
    super(id, "door");
    this.locked = true;
  }

  lock() {
    this.locked = true;
    Logger.info(`Door ${this.id} Locked`);
  }

  unlock() {
    this.locked = false;
    Logger.info(`Door ${this.id} Unlocked`);
  }

  getStatus() {
    return `Door ${this.id} is ${this.locked ? "Locked" : "Unlocked"}`;
  }

  update(event: string) {
    if (event === "lockAll") this.lock();
    if (event === "unlockAll") this.unlock();
  }
}

/* -------------------- Factory Pattern -------------------- */

class DeviceFactory {
  static createDevice(type: string, id: number, value?: number): Device {
    switch (type) {
      case "light":
        return new Light(id);
      case "thermostat":
        return new Thermostat(id, value ?? 70);
      case "door":
      case "doorlock":
        return new DoorLock(id);
      default:
        throw new Error(`Unknown device type: ${type}`);
    }
  }
}

/* -------------------- Proxy Pattern -------------------- */

class DeviceProxy {
  constructor(public device: Device, public role: "admin" | "user" = "user") {}

  execute(command: string, arg?: any) {
    const d = this.device;
    if (d instanceof Light) {
      if (command === "turnOn") return d.turnOn();
      if (command === "turnOff") return d.turnOff();
    } else if (d instanceof Thermostat) {
      if (command === "setTemp") {
        if (typeof arg !== "number") throw new Error("setTemp requires a numeric value");
        return d.setTemperature(arg);
      }
    } else if (d instanceof DoorLock) {
      if (command === "lock") return d.lock();
      if (command === "unlock") {
        if (this.role !== "admin") {
          Logger.warn(`Role '${this.role}' not permitted to unlock door ${d.id}`);
          return;
        }
        return d.unlock();
      }
    }

    throw new Error(`Command ${command} not supported for device type ${d.type}`);
  }

  getStatus() {
    return this.device.getStatus();
  }
}

/* -------------------- Observer: SmartHub -------------------- */

class SmartHub {
  private observers = new Map<number, Observer>();

  register(device: Device & Partial<Observer>) {
    if (typeof (device as any).update === "function") {
      this.observers.set(device.id, device as Observer);
      Logger.info(`Device ${device.id} registered to hub as observer`);
    }
  }

  unregister(deviceId: number) {
    if (this.observers.delete(deviceId)) {
      Logger.info(`Device ${deviceId} unregistered from hub`);
    }
  }

  notify(event: string, payload?: any) {
    Logger.info(`Hub broadcasting event: ${event}`);
    for (const obs of this.observers.values()) obs.update(event, payload);
  }
}

/* -------------------- Scheduler & Triggers -------------------- */

type Schedule = {
  id: number;
  deviceId: number;
  time: string; // "HH:MM"
  command: string;
  createdAt: Date;
};

type Trigger = {
  id: number;
  description: string;
  condition: () => boolean;
  action: () => void;
};

class Scheduler {
  private schedules: Schedule[] = [];
  private nextScheduleId = 1;
  private intervalHandle: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private proxies: Map<number, DeviceProxy>;

  constructor(proxies: Map<number, DeviceProxy>) {
    this.proxies = proxies;
  }

  addSchedule(deviceId: number, time: string, command: string) {
    if (!/^\d{2}:\d{2}$/.test(time)) throw new Error("Time must be HH:MM");
    const s: Schedule = {
      id: this.nextScheduleId++,
      deviceId,
      time,
      command,
      createdAt: new Date(),
    };
    this.schedules.push(s);
    Logger.info(`Schedule added: ${JSON.stringify(s)}`);
    return s.id;
  }

  removeSchedule(scheduleId: number) {
    const before = this.schedules.length;
    this.schedules = this.schedules.filter((s) => s.id !== scheduleId);
    if (this.schedules.length < before) Logger.info(`Schedule ${scheduleId} removed`);
    else Logger.warn(`Schedule ${scheduleId} not found`);
  }

  listSchedules() {
    return [...this.schedules];
  }

  start() {
    if (this.running) {
      Logger.warn("Scheduler already running");
      return;
    }
    this.running = true;
    this.intervalHandle = setInterval(() => this.checkAndRun(), 1000);
    Logger.info("Scheduler started (checks every second)");
  }

  stop() {
    if (this.intervalHandle) clearInterval(this.intervalHandle);
    this.intervalHandle = null;
    this.running = false;
    Logger.info("Scheduler stopped");
  }

  private nowHHMM(): string {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }

  private checkAndRun() {
    const current = this.nowHHMM();
    const toRun = this.schedules.filter((s) => s.time === current);
    if (toRun.length === 0) return;
    for (const s of toRun) {
      const proxy = this.proxies.get(s.deviceId);
      if (!proxy) {
        Logger.warn(`Scheduled device ${s.deviceId} not found`);
        continue;
      }
      const parts = s.command.split(":");
      const cmd = parts[0] ?? "";
      const param = parts.length > 1 ? parts.slice(1).join(":") : undefined; // keep anything after first colon
      if (!cmd) {
        Logger.warn(`Invalid scheduled command for schedule ${s.id}`);
        continue;
      }
      try {
        if (param !== undefined && !isNaN(Number(param))) proxy.execute(cmd, Number(param));
        else proxy.execute(cmd);
        Logger.info(`Executed scheduled command ${s.command} for device ${s.deviceId}`);
      } catch (err: any) {
        Logger.error(`Failed executing schedule ${s.id}: ${err.message}`);
      }
    }
  }
}

class TriggerManager {
  private triggers: Trigger[] = [];
  private nextTriggerId = 1;
  private intervalHandle: ReturnType<typeof setInterval> | null = null;
  private running = false;

  addTrigger(description: string, condition: () => boolean, action: () => void) {
    const t: Trigger = { id: this.nextTriggerId++, description, condition, action };
    this.triggers.push(t);
    Logger.info(`Trigger added: ${t.id} - ${description}`);
    return t.id;
  }

  removeTrigger(triggerId: number) {
    const before = this.triggers.length;
    this.triggers = this.triggers.filter((t) => t.id !== triggerId);
    if (this.triggers.length < before) Logger.info(`Trigger ${triggerId} removed`);
    else Logger.warn(`Trigger ${triggerId} not found`);
  }

  listTriggers() {
    return [...this.triggers];
  }

  start(pollIntervalMs = 1000) {
    if (this.running) {
      Logger.warn("Trigger manager already running");
      return;
    }
    this.running = true;
    this.intervalHandle = setInterval(() => this.checkAll(), pollIntervalMs);
    Logger.info("Trigger manager started (polling every second)");
  }

  stop() {
    if (this.intervalHandle) clearInterval(this.intervalHandle);
    this.intervalHandle = null;
    this.running = false;
    Logger.info("Trigger manager stopped");
  }

  private checkAll() {
    for (const t of this.triggers) {
      try {
        if (t.condition()) {
          Logger.info(`Trigger fired: ${t.description}`);
          t.action();
        }
      } catch (err: any) {
        Logger.error(`Error evaluating trigger ${t.id}: ${err.message}`);
      }
    }
  }
}

/* -------------------- Simple Logger -------------------- */
class Logger {
  static info(msg: string) {
    console.log(`[INFO] ${new Date().toLocaleString()}: ${msg}`);
  }
  static warn(msg: string) {
    console.log(`[WARN] ${new Date().toLocaleString()}: ${msg}`);
  }
  static error(msg: string) {
    console.error(`[ERR ] ${new Date().toLocaleString()}: ${msg}`);
  }
}

/* -------------------- Application & CLI -------------------- */

class SmartHomeApp {
  public proxyMap = new Map<number, DeviceProxy>();
  public deviceMap = new Map<number, Device>();
  private hub = new SmartHub();
  private scheduler: Scheduler;
  private triggerManager: TriggerManager;
  private rl: readline.Interface;

  constructor() {
    this.scheduler = new Scheduler(this.proxyMap);
    this.triggerManager = new TriggerManager();
    this.rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "> " });
  }

  // Public method to register a device to the hub (fixes previous private access issue)
  public registerDevice(device: Device & Partial<Observer>) {
    this.hub.register(device);
  }

  startCLI() {
    Logger.info("Smart Home Console started. Type 'help' for commands.");
    this.rl.prompt();
    this.rl.on("line", (line: string) => {
      const input = line.trim();
      if (!input) {
        this.rl.prompt();
        return;
      }
      this.handleCommand(input).catch((e) => Logger.error(String(e)));
      this.rl.prompt();
    });
  }

  async handleCommand(input: string) {
    try {
      const [cmd, ...rest] = splitArgs(input);
      switch (cmd) {
        case "help":
          printHelp();
          break;

        case "addDevice": {
          const [type, idStr, valueStr, role] = rest;
          const id = Number(idStr);
          const value = valueStr ? Number(valueStr) : undefined;
          if (!type || isNaN(id)) throw new Error("Usage: addDevice <type> <id> [startValue] [role]");
          const d = DeviceFactory.createDevice(type, id, value);
          this.deviceMap.set(id, d);
          this.registerDevice(d as Device & Partial<Observer>);
          const r: "admin" | "user" = role === "admin" ? "admin" : "user";
          const proxy = new DeviceProxy(d, r);
          this.proxyMap.set(id, proxy);
          Logger.info(`Device ${id} (${type}) added with role ${r}`);
          break;
        }

        case "removeDevice": {
          const id = Number(rest[0]);
          if (isNaN(id)) throw new Error("Usage: removeDevice <id>");
          this.proxyMap.delete(id);
          this.deviceMap.delete(id);
          this.hub.unregister(id);
          Logger.info(`Device ${id} removed`);
          break;
        }

        case "listDevices": {
          if (this.deviceMap.size === 0) Logger.info("No devices added");
          for (const [id, d] of this.deviceMap.entries()) {
            const proxy = this.proxyMap.get(id);
            const role = proxy ? (proxy as any).role : "unknown";
            console.log(`- ${d.type} ${id} (role=${role}) -> ${d.getStatus()}`);
          }
          break;
        }

        case "status": {
          for (const [, d] of this.deviceMap.entries()) console.log(d.getStatus());
          break;
        }

        case "turnOn": {
          const id = Number(rest[0]);
          this.execProxyCommand(id, "turnOn");
          break;
        }

        case "turnOff": {
          const id = Number(rest[0]);
          this.execProxyCommand(id, "turnOff");
          break;
        }

        case "setTemp": {
          const id = Number(rest[0]);
          const temp = Number(rest[1]);
          if (isNaN(temp)) throw new Error("Usage: setTemp <deviceId> <temperature>");
          this.execProxyCommand(id, "setTemp", temp);
          break;
        }

        case "lock": {
          const id = Number(rest[0]);
          this.execProxyCommand(id, "lock");
          break;
        }

        case "unlock": {
          const id = Number(rest[0]);
          this.execProxyCommand(id, "unlock");
          break;
        }

        case "setSchedule": {
          const deviceId = Number(rest[0]);
          const time = rest[1];
          const command = rest.slice(2).join(" ");
          if (!deviceId || !time || !command) throw new Error("Usage: setSchedule <deviceId> <HH:MM> <command>");
          this.scheduler.addSchedule(deviceId, time, command);
          break;
        }

        case "listSchedules": {
          const s = this.scheduler.listSchedules();
          console.log(JSON.stringify(s, null, 2));
          break;
        }

        case "removeSchedule": {
          const sid = Number(rest[0]);
          this.scheduler.removeSchedule(sid);
          break;
        }

        case "startScheduler": {
          this.scheduler.start();
          break;
        }

        case "stopScheduler": {
          this.scheduler.stop();
          break;
        }

        case "addTrigger": {
          const [left, op, valueStr, action, actionIdStr] = rest;
          if (left !== "temperature" || !["<", ">"].includes(op) || !valueStr || !action || !actionIdStr) {
            throw new Error("Usage: addTrigger temperature <|> value actionName actionDeviceId");
          }
          const threshold = Number(valueStr);
          const deviceId = Number(actionIdStr);
          const actionName = action;

          const thermostat = [...this.deviceMap.values()].find((d) => d.type === "thermostat") as Thermostat | undefined;
          if (!thermostat) throw new Error("No thermostat device found to monitor");

          const condition = () => {
            const temp = thermostat.getTemperature();
            if (op === ">") return temp > threshold;
            return temp < threshold;
          };

          const actionFn = () => {
            try {
              this.execProxyCommand(deviceId, actionName);
            } catch (e: any) {
              Logger.error(String(e));
            }
          };

          this.triggerManager.addTrigger(
            `temperature ${op} ${threshold} -> ${actionName} ${deviceId}`,
            condition,
            actionFn
          );
          break;
        }

        case "listTriggers": {
          console.log(JSON.stringify(this.triggerManager.listTriggers(), null, 2));
          break;
        }

        case "startTriggers": {
          this.triggerManager.start();
          break;
        }

        case "stopTriggers": {
          this.triggerManager.stop();
          break;
        }

        case "hubNotify": {
          const event = rest[0];
          const payload = rest[1] ? parseFloat(rest[1]) : undefined;
          if (!event) throw new Error("Usage: hubNotify <event> [payload]");
          this.hub.notify(event, payload);
          break;
        }

        case "exit": {
          Logger.info("Exiting...");
          this.scheduler.stop();
          this.triggerManager.stop();
          this.rl.close();
          process.exit(0);
        }

        default:
          Logger.warn(`Unknown command: ${cmd}. Type 'help'`);
      }
    } catch (err: any) {
      Logger.error(err.message || String(err));
    }
  }

  private execProxyCommand(id: number, command: string, arg?: any) {
    const proxy = this.proxyMap.get(id);
    if (!proxy) throw new Error(`Device ${id} not found`);
    proxy.execute(command, arg);
  }
}

/* -------------------- Helper functions -------------------- */

function splitArgs(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === " " && !inQuotes) {
      if (current) result.push(current), (current = "");
      continue;
    }
    current += ch;
  }
  if (current) result.push(current);
  return result;
}

function printHelp() {
  console.log(`
Smart Home Commands:
  help
  addDevice <type> <id> [startValue] [role]    Add a device (role: admin|user)
  removeDevice <id>
  listDevices
  status
  turnOn <id>
  turnOff <id>
  setTemp <id> <temperature>
  lock <id>
  unlock <id>
  setSchedule <deviceId> <HH:MM> <command>    e.g. setSchedule 1 06:00 turnOn
  listSchedules
  removeSchedule <scheduleId>
  startScheduler
  stopScheduler
  addTrigger temperature <| or > <value> <actionName> <actionDeviceId>
     e.g. addTrigger temperature > 75 turnOff 1
  listTriggers
  startTriggers
  stopTriggers
  hubNotify <event> [payload]   e.g. hubNotify turnOffAll
  exit
`);
}

/* -------------------- Bootstrapping with sample devices & help -------------------- */

const app = new SmartHomeApp();

try {
  const d1 = DeviceFactory.createDevice("light", 1);
  const p1 = new DeviceProxy(d1, "user");
  const d2 = DeviceFactory.createDevice("thermostat", 2, 72);
  const p2 = new DeviceProxy(d2, "admin");
  const d3 = DeviceFactory.createDevice("door", 3);
  const p3 = new DeviceProxy(d3, "admin");

  app.deviceMap.set(1, d1);
  app.deviceMap.set(2, d2);
  app.deviceMap.set(3, d3);
  app.proxyMap.set(1, p1);
  app.proxyMap.set(2, p2);
  app.proxyMap.set(3, p3);

  // Use the public registerDevice() method rather than accessing hub directly
  app.registerDevice(d1 as Device & Partial<Observer>);
  app.registerDevice(d2 as Device & Partial<Observer>);
  app.registerDevice(d3 as Device & Partial<Observer>);

  Logger.info("Sample devices added: Light(1,user), Thermostat(2,admin), Door(3,admin)");
} catch (e) {
  Logger.error("Failed to create sample devices: " + String(e));
}

app.startCLI();


//OUTPUT QUERY
/*help
listDevices
status
turnOn 1
setTemp 2 78
addTrigger temperature > 75 turnOff 1
startTriggers
startScheduler
setSchedule 1 06:00 turnOn
listSchedules
hubNotify turnOffAll
unlock 3
// unlock 3 will work because door 3 has admin role in the bootstrapped sample
 */