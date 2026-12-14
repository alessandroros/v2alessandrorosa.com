<script setup lang="ts">
import type { ContributionCalendar, Project } from '~~/github';
import type { WakatimeStatResponse } from '~~/wakatime';

const title = 'Alessandro Rosà — Software Engineer';

useHead({
  title,
});

useServerHead({
  title,
});

useSeoMeta({
  title,
});

useServerSeoMeta({
  title,
});

const { data: starred } = useFetch<Project[]>('/api/github/starred', {
  server: false,
});

//const { data: repositories } = useFetch<Project[]>('/api/github/repositories');

const { data: metrics } = useFetch<WakatimeStatResponse['data']>('/api/wakatime');

const { data: contributions } = useFetch<ContributionCalendar>(
  '/api/github/contributions',
  { server: false },
);

const lofi = useState('lofi', () => false);

type Panel = 'about' | 'route' | 'logbook' | 'projects' | 'stack' | 'contact';
const panel = ref<Panel | null>(null);

const PANEL_TITLES: Record<Panel, string> = {
  about: 'About',
  route: 'The route',
  logbook: 'Summit logbook',
  projects: 'Projects',
  stack: 'Stack',
  contact: 'Contact',
};

// Links such as /#blog from other pages open the matching panel.
const HASH_PANELS: Record<string, Panel> = {
  '#about': 'about',
  '#route': 'route',
  '#blog': 'logbook',
  '#projects': 'projects',
  '#stack': 'stack',
  '#contact': 'contact',
};
const route = useRoute();
watch(
  () => route.hash,
  (hash) => {
    const p = HASH_PANELS[hash];
    if (p && !lofi.value) panel.value = p;
  },
  { immediate: true },
);

const featuredProjects: Project[] = [
  {
    name: 'capitalquest.fun',
    description:
      'A platform to learn about capital markets through a fun and engaging experience.',
    homepageUrl: 'https://capitalquest.fun',
    url: 'https://capitalquest.fun',
    stargazerCount: 0,
    languages: [
      { name: 'TypeScript', color: '#007ACC' },
      { name: 'Angular', color: '#DD0230' },
      { name: 'Mapbox GL JS', color: '#FFFFFF' },
    ],
  },
];
</script>

<template>
  <ClientOnly v-if="!lofi">
    <!-- Scroll room: the page scroll moves the skier from the hut to the pass. -->
    <div class="h-[700vh]" aria-hidden="true" />
    <BrentaWorld :open="panel" @pick="panel = $event" @lofi="lofi = true" />
    <WorldPanel :open="!!panel" :title="panel ? PANEL_TITLES[panel] : ''" @close="panel = null">
      <Hero v-if="panel === 'about'" :languages="metrics?.languages" />
      <RouteTopo v-else-if="panel === 'route'" />
      <BlogPosts v-else-if="panel === 'logbook'" />
      <div v-else-if="panel === 'projects'" class="flex flex-col gap-16">
        <Projects :projects="featuredProjects" title="My Projects" />
        <Projects :projects="starred ?? []" title="Starred Projects" section-id="starred-projects" />
      </div>
      <TechStack v-else-if="panel === 'stack'" />
      <Contact v-else-if="panel === 'contact'" />
    </WorldPanel>
  </ClientOnly>

  <!-- The classic page: shown in lo-fi mode, and what crawlers read. -->
  <div v-show="lofi" class="flex w-full flex-col gap-24 pb-16">
    <button
      type="button"
      class="w-fit self-end rounded-full border border-surface-border px-4 py-1.5 font-mono text-xs tracking-[0.12em] uppercase hover:border-[color:var(--accent-link)]"
      @click="lofi = false"
    >
      ↑ Back to the mountains
    </button>

    <Hero :languages="metrics?.languages" />

    <RouteTopo />

    <TechStack />

    <section
      v-if="contributions?.weeks?.length"
      id="contributions"
      class="flex flex-col gap-6"
    >
      <SectionTitle eyebrow="GitHub">Commits</SectionTitle>

      <p
        class="max-w-[62ch] text-lg leading-relaxed text-black-primary/70 dark:text-white-primary/60"
      >
        GitHub is not where I work, so this counts personal projects only.
      </p>

      <ContributionGraph :calendar="contributions" />
    </section>

    <ProgrammingMetrics v-if="metrics" :metrics="metrics" />

    <Projects :projects="featuredProjects" title="My Projects" />

    <Projects
      :projects="starred ?? []"
      title="Starred Projects"
      section-id="starred-projects"
    />

    <BlogPosts />

    <Contact />
  </div>
</template>
