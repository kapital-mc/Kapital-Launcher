export namespace models {
	
	export class AddonState {
	    id: string;
	    name: string;
	    description: string;
	    enabled: boolean;
	    jars: string[];
	
	    static createFrom(source: any = {}) {
	        return new AddonState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.enabled = source["enabled"];
	        this.jars = source["jars"];
	    }
	}
	export class AppSettings {
	    theme: string;
	    prismExecutable: string;
	    prismRoot: string;
	    profileName: string;
	    playerName?: string;
	    offline: boolean;
	    offlineName: string;
	    lastChapter: string;
	    packOverrides?: Record<string, string>;
	    serverChoices?: Record<string, string>;
	    joinServers?: string[];
	    tailscaleServers?: string[];
	    disabledMods?: Record<string, Array<string>>;
	    enabledAddons?: Record<string, Array<string>>;
	    loadingSplash?: boolean;
	    loadingSplashAvailable?: boolean;
	    loadingSplashOn?: boolean;
	    heroArt?: string;
	    staticArt?: boolean;
	    wikiPictures?: number;
	    downloadLimit?: number;
	    mapIn?: string;
	    appIcon?: string;
	    sidebarCompact?: boolean;
	    launcherCompact?: boolean;
	    skipDeleteConfirm?: boolean;
	    seenVersion?: string;
	    openingBag?: string[];
	    openingFull?: string[];
	    openingLast?: string;
	
	    static createFrom(source: any = {}) {
	        return new AppSettings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.theme = source["theme"];
	        this.prismExecutable = source["prismExecutable"];
	        this.prismRoot = source["prismRoot"];
	        this.profileName = source["profileName"];
	        this.playerName = source["playerName"];
	        this.offline = source["offline"];
	        this.offlineName = source["offlineName"];
	        this.lastChapter = source["lastChapter"];
	        this.packOverrides = source["packOverrides"];
	        this.serverChoices = source["serverChoices"];
	        this.joinServers = source["joinServers"];
	        this.tailscaleServers = source["tailscaleServers"];
	        this.disabledMods = source["disabledMods"];
	        this.enabledAddons = source["enabledAddons"];
	        this.loadingSplash = source["loadingSplash"];
	        this.loadingSplashAvailable = source["loadingSplashAvailable"];
	        this.loadingSplashOn = source["loadingSplashOn"];
	        this.heroArt = source["heroArt"];
	        this.staticArt = source["staticArt"];
	        this.wikiPictures = source["wikiPictures"];
	        this.downloadLimit = source["downloadLimit"];
	        this.mapIn = source["mapIn"];
	        this.appIcon = source["appIcon"];
	        this.sidebarCompact = source["sidebarCompact"];
	        this.launcherCompact = source["launcherCompact"];
	        this.skipDeleteConfirm = source["skipDeleteConfirm"];
	        this.seenVersion = source["seenVersion"];
	        this.openingBag = source["openingBag"];
	        this.openingFull = source["openingFull"];
	        this.openingLast = source["openingLast"];
	    }
	}
	export class ReleaseNotesSection {
	    title: string;
	    items: string[];
	
	    static createFrom(source: any = {}) {
	        return new ReleaseNotesSection(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.items = source["items"];
	    }
	}
	export class ReleaseNotes {
	    tag: string;
	    date: string;
	    sections: ReleaseNotesSection[];
	
	    static createFrom(source: any = {}) {
	        return new ReleaseNotes(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.tag = source["tag"];
	        this.date = source["date"];
	        this.sections = this.convertValues(source["sections"], ReleaseNotesSection);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Changelog {
	    releases: ReleaseNotes[];
	    reason: string;
	    page: string;
	
	    static createFrom(source: any = {}) {
	        return new Changelog(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.releases = this.convertValues(source["releases"], ReleaseNotes);
	        this.reason = source["reason"];
	        this.page = source["page"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ChangelogEntry {
	    version: string;
	    summary: string;
	
	    static createFrom(source: any = {}) {
	        return new ChangelogEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.summary = source["summary"];
	    }
	}
	export class WikiTeaser {
	    title: string;
	    line: string;
	    path: string;
	
	    static createFrom(source: any = {}) {
	        return new WikiTeaser(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.line = source["line"];
	        this.path = source["path"];
	    }
	}
	export class ServerAddress {
	    label: string;
	    address: string;
	    tailscale?: boolean;
	    former?: string[];
	
	    static createFrom(source: any = {}) {
	        return new ServerAddress(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.label = source["label"];
	        this.address = source["address"];
	        this.tailscale = source["tailscale"];
	        this.former = source["former"];
	    }
	}
	export class Server {
	    addresses: ServerAddress[];
	    software: string;
	
	    static createFrom(source: any = {}) {
	        return new Server(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.addresses = this.convertValues(source["addresses"], ServerAddress);
	        this.software = source["software"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class WorldDownload {
	    url: string;
	    sha256: string;
	    bytes: number;
	
	    static createFrom(source: any = {}) {
	        return new WorldDownload(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.url = source["url"];
	        this.sha256 = source["sha256"];
	        this.bytes = source["bytes"];
	    }
	}
	export class PackAddon {
	    id: string;
	    name: string;
	    description: string;
	    packwiz: string;
	
	    static createFrom(source: any = {}) {
	        return new PackAddon(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.description = source["description"];
	        this.packwiz = source["packwiz"];
	    }
	}
	export class ModToggle {
	    name: string;
	    jarPrefix: string;
	    requires?: string;
	
	    static createFrom(source: any = {}) {
	        return new ModToggle(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.jarPrefix = source["jarPrefix"];
	        this.requires = source["requires"];
	    }
	}
	export class Pack {
	    type: string;
	    loader: string;
	    minecraft: string;
	    mods?: number;
	    memoryGb?: number;
	    memoryMinGb?: number;
	    version?: string;
	    packwiz?: string;
	    formerPackwiz?: string[];
	    mrpack?: string;
	    jvm?: string;
	    toggles?: ModToggle[];
	    addons?: PackAddon[];
	    dhSnapshot?: string;
	    world?: WorldDownload;
	
	    static createFrom(source: any = {}) {
	        return new Pack(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.type = source["type"];
	        this.loader = source["loader"];
	        this.minecraft = source["minecraft"];
	        this.mods = source["mods"];
	        this.memoryGb = source["memoryGb"];
	        this.memoryMinGb = source["memoryMinGb"];
	        this.version = source["version"];
	        this.packwiz = source["packwiz"];
	        this.formerPackwiz = source["formerPackwiz"];
	        this.mrpack = source["mrpack"];
	        this.jvm = source["jvm"];
	        this.toggles = this.convertValues(source["toggles"], ModToggle);
	        this.addons = this.convertValues(source["addons"], PackAddon);
	        this.dhSnapshot = source["dhSnapshot"];
	        this.world = this.convertValues(source["world"], WorldDownload);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Instance {
	    id: string;
	
	    static createFrom(source: any = {}) {
	        return new Instance(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	    }
	}
	export class Chapter {
	    id: string;
	    number: string;
	    name: string;
	    era: string;
	    kind: string;
	    blurb: string;
	    state: string;
	    instance: Instance;
	    pack: Pack;
	    server?: Server;
	    wiki: WikiTeaser;
	    changelog: ChangelogEntry[];
	    map?: string;
	    contraptions?: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Chapter(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.number = source["number"];
	        this.name = source["name"];
	        this.era = source["era"];
	        this.kind = source["kind"];
	        this.blurb = source["blurb"];
	        this.state = source["state"];
	        this.instance = this.convertValues(source["instance"], Instance);
	        this.pack = this.convertValues(source["pack"], Pack);
	        this.server = this.convertValues(source["server"], Server);
	        this.wiki = this.convertValues(source["wiki"], WikiTeaser);
	        this.changelog = this.convertValues(source["changelog"], ChangelogEntry);
	        this.map = source["map"];
	        this.contraptions = source["contraptions"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class GameSettingsItem {
	    id: string;
	    name: string;
	    files: string[];
	    keys: number;
	
	    static createFrom(source: any = {}) {
	        return new GameSettingsItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.files = source["files"];
	        this.keys = source["keys"];
	    }
	}
	export class ChapterGameSettings {
	    chapterId: string;
	    items: GameSettingsItem[];
	    running: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ChapterGameSettings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.items = this.convertValues(source["items"], GameSettingsItem);
	        this.running = source["running"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ModToggleState {
	    name: string;
	    jarPrefix: string;
	    requires?: string;
	    blocked: boolean;
	    jars: string[];
	    disabled: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ModToggleState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.jarPrefix = source["jarPrefix"];
	        this.requires = source["requires"];
	        this.blocked = source["blocked"];
	        this.jars = source["jars"];
	        this.disabled = source["disabled"];
	    }
	}
	export class ModFile {
	    name: string;
	    disabled: boolean;
	    size: number;
	
	    static createFrom(source: any = {}) {
	        return new ModFile(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.disabled = source["disabled"];
	        this.size = source["size"];
	    }
	}
	export class ChapterMods {
	    chapterId: string;
	    mods: ModFile[];
	    toggles: ModToggleState[];
	    addons: AddonState[];
	    running: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ChapterMods(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.mods = this.convertValues(source["mods"], ModFile);
	        this.toggles = this.convertValues(source["toggles"], ModToggleState);
	        this.addons = this.convertValues(source["addons"], AddonState);
	        this.running = source["running"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ChapterSettings {
	    maxMemoryMb: number;
	    jvm: string;
	    jvmArgs: string[];
	
	    static createFrom(source: any = {}) {
	        return new ChapterSettings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.maxMemoryMb = source["maxMemoryMb"];
	        this.jvm = source["jvm"];
	        this.jvmArgs = source["jvmArgs"];
	    }
	}
	export class ChapterSettingsInfo {
	    chapterId: string;
	    settings: ChapterSettings;
	    machineMemoryMb: number;
	    prismDefaultMb: number;
	    packMemoryMb: number;
	    packMinMemoryMb: number;
	    presets: string[];
	    running: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ChapterSettingsInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.settings = this.convertValues(source["settings"], ChapterSettings);
	        this.machineMemoryMb = source["machineMemoryMb"];
	        this.prismDefaultMb = source["prismDefaultMb"];
	        this.packMemoryMb = source["packMemoryMb"];
	        this.packMinMemoryMb = source["packMinMemoryMb"];
	        this.presets = source["presets"];
	        this.running = source["running"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class StorageItem {
	    kind: string;
	    name: string;
	    label: string;
	    bytes: number;
	    files: number;
	    lastModified: string;
	    icon?: string;
	
	    static createFrom(source: any = {}) {
	        return new StorageItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.name = source["name"];
	        this.label = source["label"];
	        this.bytes = source["bytes"];
	        this.files = source["files"];
	        this.lastModified = source["lastModified"];
	        this.icon = source["icon"];
	    }
	}
	export class ChapterStorage {
	    chapterId: string;
	    totalBytes: number;
	    freeBytes: number;
	    items: StorageItem[];
	    partial: boolean;
	    running: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ChapterStorage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.totalBytes = source["totalBytes"];
	        this.freeBytes = source["freeBytes"];
	        this.items = this.convertValues(source["items"], StorageItem);
	        this.partial = source["partial"];
	        this.running = source["running"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class MaterialCount {
	    id: string;
	    count: number;
	
	    static createFrom(source: any = {}) {
	        return new MaterialCount(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.count = source["count"];
	    }
	}
	export class Contraption {
	    kind: string;
	    file: string;
	    name: string;
	    bytes: number;
	    modified: number;
	    blocks: number;
	    blockTypes: number;
	    subLevels: number;
	    size?: number[];
	    materials: MaterialCount[];
	    items: MaterialCount[];
	    unread: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Contraption(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.file = source["file"];
	        this.name = source["name"];
	        this.bytes = source["bytes"];
	        this.modified = source["modified"];
	        this.blocks = source["blocks"];
	        this.blockTypes = source["blockTypes"];
	        this.subLevels = source["subLevels"];
	        this.size = source["size"];
	        this.materials = this.convertValues(source["materials"], MaterialCount);
	        this.items = this.convertValues(source["items"], MaterialCount);
	        this.unread = source["unread"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ContraptionRef {
	    kind: string;
	    file: string;
	
	    static createFrom(source: any = {}) {
	        return new ContraptionRef(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.file = source["file"];
	    }
	}
	export class DHSnapshotInfo {
	    chapterId: string;
	    available: boolean;
	    reason: string;
	    createdAt: string;
	    sizeBytes: number;
	    dimensions: number;
	    serverDhVersion: string;
	    clientDhVersion: string;
	    existingBytes: number;
	    partialBytes: number;
	    running: boolean;
	    downloading: boolean;
	
	    static createFrom(source: any = {}) {
	        return new DHSnapshotInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.available = source["available"];
	        this.reason = source["reason"];
	        this.createdAt = source["createdAt"];
	        this.sizeBytes = source["sizeBytes"];
	        this.dimensions = source["dimensions"];
	        this.serverDhVersion = source["serverDhVersion"];
	        this.clientDhVersion = source["clientDhVersion"];
	        this.existingBytes = source["existingBytes"];
	        this.partialBytes = source["partialBytes"];
	        this.running = source["running"];
	        this.downloading = source["downloading"];
	    }
	}
	export class EngineInfo {
	    found: boolean;
	    executable: string;
	    version: string;
	    root: string;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new EngineInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.found = source["found"];
	        this.executable = source["executable"];
	        this.version = source["version"];
	        this.root = source["root"];
	        this.source = source["source"];
	    }
	}
	
	export class GameState {
	    chapterId: string;
	    phase: string;
	    since: string;
	    startedAt: string;
	    exitCode?: number;
	    reason?: string;
	    splash?: boolean;
	    estimate?: Record<string, number>;
	    preview?: boolean;
	
	    static createFrom(source: any = {}) {
	        return new GameState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.phase = source["phase"];
	        this.since = source["since"];
	        this.startedAt = source["startedAt"];
	        this.exitCode = source["exitCode"];
	        this.reason = source["reason"];
	        this.splash = source["splash"];
	        this.estimate = source["estimate"];
	        this.preview = source["preview"];
	    }
	}
	
	export class InstanceReport {
	    root: string;
	    dir: string;
	    present: Record<string, boolean>;
	    packUrl: Record<string, string>;
	    sizeBytes: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new InstanceReport(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.root = source["root"];
	        this.dir = source["dir"];
	        this.present = source["present"];
	        this.packUrl = source["packUrl"];
	        this.sizeBytes = source["sizeBytes"];
	    }
	}
	export class Wiki {
	    baseUrl: string;
	
	    static createFrom(source: any = {}) {
	        return new Wiki(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.baseUrl = source["baseUrl"];
	    }
	}
	export class Manifest {
	    $schema?: string;
	    version: number;
	    wiki: Wiki;
	    chapters: Chapter[];
	
	    static createFrom(source: any = {}) {
	        return new Manifest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.$schema = source["$schema"];
	        this.version = source["version"];
	        this.wiki = this.convertValues(source["wiki"], Wiki);
	        this.chapters = this.convertValues(source["chapters"], Chapter);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class MapStatus {
	    url: string;
	    reachable: boolean;
	    reason: string;
	
	    static createFrom(source: any = {}) {
	        return new MapStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.url = source["url"];
	        this.reachable = source["reachable"];
	        this.reason = source["reason"];
	    }
	}
	
	
	
	
	
	
	export class PackChangelogEntry {
	    version: string;
	    date: string;
	    summary: string;
	    details: string;
	
	    static createFrom(source: any = {}) {
	        return new PackChangelogEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.date = source["date"];
	        this.summary = source["summary"];
	        this.details = source["details"];
	    }
	}
	export class PackChangelog {
	    chapterId: string;
	    checked: boolean;
	    entries: PackChangelogEntry[];
	
	    static createFrom(source: any = {}) {
	        return new PackChangelog(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.checked = source["checked"];
	        this.entries = this.convertValues(source["entries"], PackChangelogEntry);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	export class PackState {
	    chapterId: string;
	    installed: boolean;
	    checked: boolean;
	    upToDate: boolean;
	    version: string;
	    mods: number;
	
	    static createFrom(source: any = {}) {
	        return new PackState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.installed = source["installed"];
	        this.checked = source["checked"];
	        this.upToDate = source["upToDate"];
	        this.version = source["version"];
	        this.mods = source["mods"];
	    }
	}
	export class Panorama {
	    chapterId: string;
	    faces: string[];
	
	    static createFrom(source: any = {}) {
	        return new Panorama(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.faces = source["faces"];
	    }
	}
	export class PhaseTime {
	    phase: string;
	    ms: number;
	
	    static createFrom(source: any = {}) {
	        return new PhaseTime(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.phase = source["phase"];
	        this.ms = source["ms"];
	    }
	}
	export class PlayTime {
	    chapterId: string;
	    totalSeconds: number;
	    lastLaunchMs: number;
	
	    static createFrom(source: any = {}) {
	        return new PlayTime(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.totalSeconds = source["totalSeconds"];
	        this.lastLaunchMs = source["lastLaunchMs"];
	    }
	}
	export class PlayerProfile {
	    name: string;
	    uuid: string;
	    faceSrc: string;
	    status: string;
	
	    static createFrom(source: any = {}) {
	        return new PlayerProfile(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.uuid = source["uuid"];
	        this.faceSrc = source["faceSrc"];
	        this.status = source["status"];
	    }
	}
	export class PreviewSituation {
	    id: string;
	    label: string;
	    scope: string;
	    card: boolean;
	    playsInstall: boolean;
	    popup?: boolean;
	    page?: string;
	
	    static createFrom(source: any = {}) {
	        return new PreviewSituation(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.label = source["label"];
	        this.scope = source["scope"];
	        this.card = source["card"];
	        this.playsInstall = source["playsInstall"];
	        this.popup = source["popup"];
	        this.page = source["page"];
	    }
	}
	export class PreviewStart {
	    cardSkipped: boolean;
	
	    static createFrom(source: any = {}) {
	        return new PreviewStart(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.cardSkipped = source["cardSkipped"];
	    }
	}
	export class PrismRelease {
	    version: string;
	    asset: string;
	    url: string;
	    size: number;
	    digest: string;
	    page: string;
	    installed: string;
	    updateAvailable: boolean;
	
	    static createFrom(source: any = {}) {
	        return new PrismRelease(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.asset = source["asset"];
	        this.url = source["url"];
	        this.size = source["size"];
	        this.digest = source["digest"];
	        this.page = source["page"];
	        this.installed = source["installed"];
	        this.updateAvailable = source["updateAvailable"];
	    }
	}
	export class ReinstallResult {
	    instances: InstanceReport;
	    stash: string;
	
	    static createFrom(source: any = {}) {
	        return new ReinstallResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.instances = this.convertValues(source["instances"], InstanceReport);
	        this.stash = source["stash"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	export class RunLog {
	    kind: string;
	    name: string;
	    modifiedAt: string;
	    size: number;
	    crashed: boolean;
	
	    static createFrom(source: any = {}) {
	        return new RunLog(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.name = source["name"];
	        this.modifiedAt = source["modifiedAt"];
	        this.size = source["size"];
	        this.crashed = source["crashed"];
	    }
	}
	export class RunLogText {
	    kind: string;
	    name: string;
	    text: string;
	    offset: number;
	    size: number;
	    lines: number;
	    truncated: boolean;
	
	    static createFrom(source: any = {}) {
	        return new RunLogText(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.name = source["name"];
	        this.text = source["text"];
	        this.offset = source["offset"];
	        this.size = source["size"];
	        this.lines = source["lines"];
	        this.truncated = source["truncated"];
	    }
	}
	export class RunReport {
	    game: GameState;
	    phases: PhaseTime[];
	    logTail: string;
	    logLines: number;
	    logTruncated: boolean;
	    crashReport: string;
	    consoleAvailable: boolean;
	
	    static createFrom(source: any = {}) {
	        return new RunReport(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.game = this.convertValues(source["game"], GameState);
	        this.phases = this.convertValues(source["phases"], PhaseTime);
	        this.logTail = source["logTail"];
	        this.logLines = source["logLines"];
	        this.logTruncated = source["logTruncated"];
	        this.crashReport = source["crashReport"];
	        this.consoleAvailable = source["consoleAvailable"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	export class ServerStatus {
	    chapterId: string;
	    checked: boolean;
	    online: boolean;
	    players: number;
	    max: number;
	    version: string;
	    software: string;
	    motd: string;
	    latencyMs: number;
	    checkedAt: string;
	
	    static createFrom(source: any = {}) {
	        return new ServerStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.checked = source["checked"];
	        this.online = source["online"];
	        this.players = source["players"];
	        this.max = source["max"];
	        this.version = source["version"];
	        this.software = source["software"];
	        this.motd = source["motd"];
	        this.latencyMs = source["latencyMs"];
	        this.checkedAt = source["checkedAt"];
	    }
	}
	
	export class TailscaleInfo {
	    state: string;
	    version: string;
	    canInstall: boolean;
	    signingIn: boolean;
	    connected: string[];
	
	    static createFrom(source: any = {}) {
	        return new TailscaleInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.state = source["state"];
	        this.version = source["version"];
	        this.canInstall = source["canInstall"];
	        this.signingIn = source["signingIn"];
	        this.connected = source["connected"];
	    }
	}
	export class TailscaleRelease {
	    version: string;
	    file: string;
	    url: string;
	    size: number;
	    digest: string;
	
	    static createFrom(source: any = {}) {
	        return new TailscaleRelease(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.file = source["file"];
	        this.url = source["url"];
	        this.size = source["size"];
	        this.digest = source["digest"];
	    }
	}
	export class UpdateInfo {
	    current: string;
	    latest: string;
	    available: boolean;
	    page: string;
	    reason: string;
	    installable: boolean;
	    blocked: string;
	    ready: boolean;
	
	    static createFrom(source: any = {}) {
	        return new UpdateInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.current = source["current"];
	        this.latest = source["latest"];
	        this.available = source["available"];
	        this.page = source["page"];
	        this.reason = source["reason"];
	        this.installable = source["installable"];
	        this.blocked = source["blocked"];
	        this.ready = source["ready"];
	    }
	}
	export class WhatsNewHighlight {
	    title: string;
	    text?: string;
	    items?: string[];
	
	    static createFrom(source: any = {}) {
	        return new WhatsNewHighlight(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.text = source["text"];
	        this.items = source["items"];
	    }
	}
	export class WhatsNewRelease {
	    version: string;
	    highlights: WhatsNewHighlight[];
	
	    static createFrom(source: any = {}) {
	        return new WhatsNewRelease(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.highlights = this.convertValues(source["highlights"], WhatsNewHighlight);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class WhatsNew {
	    version: string;
	    releases: WhatsNewRelease[];
	
	    static createFrom(source: any = {}) {
	        return new WhatsNew(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.releases = this.convertValues(source["releases"], WhatsNewRelease);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	
	export class WikiArtStats {
	    avgBytes: number;
	    pools: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new WikiArtStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.avgBytes = source["avgBytes"];
	        this.pools = source["pools"];
	    }
	}
	export class WikiFact {
	    label: string;
	    value: string;
	
	    static createFrom(source: any = {}) {
	        return new WikiFact(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.label = source["label"];
	        this.value = source["value"];
	    }
	}
	export class WikiPage {
	    title: string;
	    line: string;
	    url: string;
	    eras: string[];
	    id: string;
	    related: string[];
	    type: string;
	    category: string;
	    facts: WikiFact[];
	
	    static createFrom(source: any = {}) {
	        return new WikiPage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.line = source["line"];
	        this.url = source["url"];
	        this.eras = source["eras"];
	        this.id = source["id"];
	        this.related = source["related"];
	        this.type = source["type"];
	        this.category = source["category"];
	        this.facts = this.convertValues(source["facts"], WikiFact);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class WikiShot {
	    era: string;
	    src: string;
	    subject: string;
	
	    static createFrom(source: any = {}) {
	        return new WikiShot(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.era = source["era"];
	        this.src = source["src"];
	        this.subject = source["subject"];
	    }
	}
	
	export class WindowChrome {
	    titlebarHeight: number;
	    controlsEnd: number;
	
	    static createFrom(source: any = {}) {
	        return new WindowChrome(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.titlebarHeight = source["titlebarHeight"];
	        this.controlsEnd = source["controlsEnd"];
	    }
	}
	
	export class WorldInfo {
	    chapterId: string;
	    available: boolean;
	    reason: string;
	    saveName: string;
	    sizeBytes: number;
	    exists: boolean;
	    partialBytes: number;
	    running: boolean;
	    downloading: boolean;
	
	    static createFrom(source: any = {}) {
	        return new WorldInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.chapterId = source["chapterId"];
	        this.available = source["available"];
	        this.reason = source["reason"];
	        this.saveName = source["saveName"];
	        this.sizeBytes = source["sizeBytes"];
	        this.exists = source["exists"];
	        this.partialBytes = source["partialBytes"];
	        this.running = source["running"];
	        this.downloading = source["downloading"];
	    }
	}

}

