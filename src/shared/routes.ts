/** Rotas do recorte E14 (hash). Centralizadas para evitar links divergentes entre ambientes. */
export const routes = {
  journey: '/jornada',
  e14: '/jornada/etapas/E14',
  academy: '/academia',
  lesson: '/academia/AC-14',
  explorer: '/explorador',
  explorerEntry: (slug: string) => `/explorador/${slug}`,
  labs: '/laboratorio',
  lab: '/laboratorio/LAB-14',
  labLine: (exampleId: string) => `/laboratorio/LAB-14/linhas/${exampleId}`,
  labEvidence: '/laboratorio/LAB-14/evidencias',
  audits: '/auditoria',
  audit: '/auditoria/AUD-14',
  auditLine: (exampleId: string) => `/auditoria/AUD-14/linhas/${exampleId}`,
  library: '/biblioteca',
  libraryResource: '/biblioteca/BIB-14-01',
  preferences: '/preferencias',
} as const;
