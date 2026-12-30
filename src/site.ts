export const site = {
  url: 'https://bulentturkmen.com',
  name: 'Bülent Türkmen',
  goatcounter: 'bulentturkmen',
  intro:
    "I'm a software engineer. I write about software, and sometimes about everything else.",
  about:
    "I started with Windows Phone, then built Android apps, and later moved to backend work, mostly in Java, Kotlin and Go.",
  links: [
    { label: 'GitHub', url: 'https://github.com/faranjit' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/bulentturkmen' },
    { label: 'Email', url: '' },
  ],
  projects: [
    {
      name: 'pgshard',
      url: 'https://github.com/faranjit/pgshard',
      text: 'a Postgres proxy in Go that guards a database against AI agents.',
    },
    {
      name: 'Jobplane',
      url: 'https://github.com/faranjit/jobplane',
      text: 'a job orchestrator in Go on top of PostgreSQL.',
    },
  ],
};

export const topics = {
  ai: { label: 'AI', color: '#dde7ff' },
  databases: { label: 'Databases', color: '#d6f2e4' },
  'not-tech': { label: 'Not tech', color: '#ffe5d3' },
};

export type Topic = keyof typeof topics;
