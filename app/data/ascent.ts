/**
 * The home page story: skinning up from Rifugio Tuckett to the Bocca di
 * Tuckett, one stage per job. `at` is the fraction of the route (0 at the
 * hut, 1 at the pass) where the stage card shows.
 */
export interface Stage {
  id: string;
  at: number;
  kicker: string;
  title: string;
  meta?: string;
  text: string;
  /** What was in the pack on this stretch. */
  gear: string[];
}

export const stages: Stage[] = [
  {
    id: 'start',
    at: 0,
    kicker: 'Rifugio Tuckett · the start',
    title: 'Alessandro Rosà',
    meta: 'Tech lead · backend, cloud and infrastructure',
    text: 'I build cloud platforms for things that move, and spend the rest of my time in these mountains. Skins on: scroll to climb to the Bocca di Tuckett, one job at a time.',
    gear: ['Computer Engineering MSc, Padova'],
  },
  {
    id: 'leitner',
    at: 0.27,
    kicker: 'Jan 2012 – May 2014',
    title: 'Leitner',
    meta: 'Systems Engineer → SAP IT Infrastructure Manager · Sterzing',
    text: 'The first metres, at a company that builds cable cars. Servers, networks and virtualization: learning how the ground holds before trusting it.',
    gear: [
      'VMware ESXi',
      'Linux',
      'Windows Server',
      'SAP infrastructure',
      'Python',
      'Bash',
    ],
  },
  {
    id: 'trilogis',
    at: 0.52,
    kicker: 'May 2014 – Dec 2020',
    title: 'Trilogis',
    meta: 'Backend Engineer → Senior Backend Engineer · Rovereto',
    text: 'The long traverse, almost seven years. Enterprise APIs and integrations, identity providers, legacy systems moved to containers, the first workloads on Azure. The LiDAR under your skis comes from a provincial web map that runs on Trilogis software.',
    gear: [
      '.NET',
      'Java Spring',
      'Node.js',
      'OAuth2 / OIDC',
      'Docker',
      'Azure',
    ],
  },
  {
    id: 'sdf',
    at: 0.77,
    kicker: 'May 2021 – today',
    title: 'Same Deutz-Fahr',
    meta: 'Software Engineer Team Lead · Rovereto',
    text: 'The steep part, with no track to follow: no team and no code at the start. Today the Digital Services platform connects 10,000+ vehicles and takes in 150 GB+ of telemetry a day, with a team of three engineers.',
    gear: [
      '.NET 8',
      'Kubernetes',
      'Kafka',
      'MQTT',
      'PostgreSQL',
      'ArgoCD',
      'OpenTelemetry',
      'IBM Cloud',
    ],
  },
  {
    id: 'crampons',
    at: 0.89,
    kicker: 'The last metres',
    title: 'Skis on the pack',
    meta: 'From writing the code to leading the team',
    text: 'When the ground steepens, the tools change: crampons and an ice axe instead of skins. Leading a team was the same switch. Less of my own code, more discovery, estimates, roadmaps, reviews and growing the people who write it.',
    gear: [
      'Team leadership',
      'Mentoring',
      'Roadmapping',
      'Estimation',
      'Stakeholders',
    ],
  },
  {
    id: 'pass',
    at: 1,
    kicker: 'Bocca di Tuckett · today',
    title: 'Skins off',
    meta: '12+ years in, still climbing',
    text: 'I like architectures that stay reliable as they scale, and teams that own what they ship. If that sounds like your route, radio the hut.',
    gear: [
      'Architecture',
      'Cloud platforms',
      'Kubernetes',
      'Event streaming',
      'Observability',
      'Team leadership',
    ],
  },
];
