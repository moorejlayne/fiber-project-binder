// Every value here is meant for browsers. Row level security in the database protects the data.
const hostedProject = {
  url: 'https://dkxhfjyrjpkdkcwdfnoy.supabase.co',
  publishableKey: 'sb_publishable_v2wVhBsYOCzbvFAgRG-4Og_Pv19m0I9',
}

// The Supabase tools give every local copy this same address and key.
const localProject = {
  url: 'http://127.0.0.1:54321',
  publishableKey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
}

/** The published app uses the hosted project. Development uses the local copy, never real data. */
export function selectProject(isPublishedBuild: boolean) {
  return isPublishedBuild ? hostedProject : localProject
}
