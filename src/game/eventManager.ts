import {
  AreaId,
  EmergencyDisasterEvent,
  NewsArticle,
  WorldEvent,
  WorldEventCategory,
} from '../types';

export interface EventTemplate {
  title: string;
  description: string;
  category: WorldEventCategory;
  emergencyType: EmergencyDisasterEvent['type'];
  district: AreaId;
  districtLabel: string;
  position: [number, number, number];
  severity: WorldEvent['severity'];
  responderUnits: string[];
  rewardPoints: number;
}

export const WORLD_EVENT_TEMPLATES: EventTemplate[] = [
  {
    title: 'Armed Bank Robbery Alert',
    description: 'Masked bandits spotted near the Oja Bank & Market Vault. Dispatching Police & Speedster intercept.',
    category: 'security',
    emergencyType: 'robbery',
    district: 'market_quarter',
    districtLabel: 'Oja Market Quarter',
    position: [26, 0, 12],
    severity: 'high',
    responderUnits: ['Aqualand Police Cruiser #1', 'Market Security Watch'],
    rewardPoints: 180,
  },
  {
    title: 'Savanna Brushfire Flare-Up',
    description: 'Harmattan dry winds ignited brush near the Savanna Acacia Ridge. Fire tenders en route.',
    category: 'emergency',
    emergencyType: 'fire',
    district: 'savanna_outpost',
    districtLabel: 'Savanna Wildlife Outpost',
    position: [74, 0, 14],
    severity: 'high',
    responderUnits: ['Aqualand Fire Truck #2', 'Ranger Binta Rescue Unit'],
    rewardPoints: 160,
  },
  {
    title: 'Displaced Savanna Wildlife Sighting',
    description: 'A pride of savanna lions and antelopes wandered near the outer irrigation canal seeking clean water.',
    category: 'wildlife',
    emergencyType: 'wildlife',
    district: 'greenfields',
    districtLabel: 'Greenfields Agricultural Belt',
    position: [52, 0, -48],
    severity: 'medium',
    responderUnits: ['Wildlife Ranger Van', 'Greenfields Agronomists'],
    rewardPoints: 140,
  },
  {
    title: 'High-Tide Pier Surge at Fisherman’s Haven',
    description: 'Heavy swells loosened harbor buoys and coastal freshwater hoses along the Southern Pier.',
    category: 'weather',
    emergencyType: 'sluice',
    district: 'fishermans_haven',
    districtLabel: "Fisherman's Haven Coast",
    position: [-26, 0, 110],
    severity: 'medium',
    responderUnits: ['Harbor Coast Boat #1', 'Delta Pump Squad'],
    rewardPoints: 150,
  },
  {
    title: 'Medical Supply Convoy Delay',
    description: 'Clinic ambulance requesting clear corridor and rapid water sterilizing delivery to West Bank Health Post.',
    category: 'community',
    emergencyType: 'medical',
    district: 'west_orchard',
    districtLabel: 'School & Orchard West',
    position: [-50, 0, -4],
    severity: 'medium',
    responderUnits: ['Health Post Ambulance', 'Nurse Funke Triage'],
    rewardPoints: 130,
  },
  {
    title: 'Highland Aqueduct Pressure Spike',
    description: 'Surge sensors at Highland Ridge detected rapid elevation pressure near the mountain bell tower.',
    category: 'infrastructure',
    emergencyType: 'turbine',
    district: 'highland_ridge',
    districtLabel: 'Highland Ridge Overlook',
    position: [64, 5, -72],
    severity: 'high',
    responderUnits: ['Hydro Engineering Van', 'Windmill Maintenance Crew'],
    rewardPoints: 175,
  },
  {
    title: 'Supersonic Time-Trial Challenge Callout',
    description: 'Rival speedsters have gathered near the Speed Dome demanding a live track showdown.',
    category: 'superhero',
    emergencyType: 'turbine',
    district: 'village_centre',
    districtLabel: 'Aqualand Village Centre',
    position: [0, 0, -16],
    severity: 'low',
    responderUnits: ['Speed Dome Marshal'],
    rewardPoints: 150,
  },
];

export class LiveWorldEventManager {
  private events: WorldEvent[] = [];
  private timerSec = 26;
  private counter = 1;

  public reset() {
    this.events = [];
    this.timerSec = 26;
    this.counter = 1;
  }

  public getEvents(): WorldEvent[] {
    return this.events;
  }

  public getActiveEvents(): WorldEvent[] {
    return this.events.filter((e) => e.status !== 'resolved');
  }

  public spawnRandomEvent(formatTime: () => string): {
    event: WorldEvent;
    news: NewsArticle;
    emergency: EmergencyDisasterEvent;
  } | null {
    const activeCount = this.getActiveEvents().length;
    if (activeCount >= 4) return null;

    // Pick template not currently active
    const activeTitles = new Set(this.getActiveEvents().map((e) => e.title));
    const candidates = WORLD_EVENT_TEMPLATES.filter((t) => !activeTitles.has(t.title));
    const pool = candidates.length > 0 ? candidates : WORLD_EVENT_TEMPLATES;
    const tpl = pool[Math.floor(Math.random() * pool.length)];

    return this.createEventFromTemplate(tpl, formatTime);
  }

  public spawnCustomEvent(
    tpl: EventTemplate,
    formatTime: () => string
  ): {
    event: WorldEvent;
    news: NewsArticle;
    emergency: EmergencyDisasterEvent;
  } {
    return this.createEventFromTemplate(tpl, formatTime);
  }

  private createEventFromTemplate(
    tpl: EventTemplate,
    formatTime: () => string
  ): {
    event: WorldEvent;
    news: NewsArticle;
    emergency: EmergencyDisasterEvent;
  } {
    const id = `evt_${Date.now()}_${this.counter++}`;
    const event: WorldEvent = {
      id,
      title: tpl.title,
      description: tpl.description,
      category: tpl.category,
      status: 'reported',
      district: tpl.district,
      districtLabel: tpl.districtLabel,
      position: [...tpl.position],
      severity: tpl.severity,
      createdAt: Date.now(),
      responderUnits: [...tpl.responderUnits],
      rewardPoints: tpl.rewardPoints,
    };

    this.events.unshift(event);
    if (this.events.length > 30) this.events.pop();

    const news: NewsArticle = {
      id: `news_${id}`,
      eventId: id,
      time: formatTime(),
      timestamp: Date.now(),
      category: tpl.category.toUpperCase(),
      title: `LIVE DISPATCH: ${tpl.title}`,
      content: `${tpl.description} Active units: ${tpl.responderUnits.join(', ')}.`,
      urgent: tpl.severity === 'high' || tpl.severity === 'critical',
      read: false,
    };

    const emergency: EmergencyDisasterEvent = {
      id,
      title: tpl.title,
      district: tpl.districtLabel,
      type: tpl.emergencyType,
      pos: [...tpl.position],
      description: tpl.description,
      resolved: false,
      category: tpl.category,
      severity: tpl.severity,
    };

    return { event, news, emergency };
  }

  public advanceTick(
    dt: number,
    formatTime: () => string
  ): { event: WorldEvent; news: NewsArticle; emergency: EmergencyDisasterEvent } | null {
    // Progress lifecycle transitions automatically
    const now = Date.now();
    for (const ev of this.events) {
      if (ev.status === 'reported' && now - ev.createdAt > 5000) {
        ev.status = 'dispatched';
      } else if (ev.status === 'dispatched' && now - ev.createdAt > 14000) {
        ev.status = 'in_progress';
      }
    }

    this.timerSec -= dt;
    if (this.timerSec <= 0) {
      this.timerSec = 52 + Math.random() * 25;
      return this.spawnRandomEvent(formatTime);
    }
    return null;
  }

  public resolveEvent(eventId: string): WorldEvent | null {
    const ev = this.events.find((e) => e.id === eventId);
    if (ev && ev.status !== 'resolved') {
      ev.status = 'resolved';
      return ev;
    }
    return null;
  }
}
