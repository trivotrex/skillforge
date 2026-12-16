export type Locale = 'en' | 'id';

export interface Dictionary {
  common: {
    loading: string;
    error: string;
    retry: string;
    cancel: string;
    save: string;
    close: string;
    clearSearch: string;
    resetFilters: string;
    viewAll: string;
    backToTop: string;
    language: string;
    donate: string;
    privacy: string;
    terms: string;
  };
  nav: {
    primary: string;
    footerLabel: string;
    mobileLabel: string;
    bottomLabel: string;
    openMenu: string;
    closeMenu: string;
    opportunities: string;
    talent: string;
    teammates: string;
    postProject: string;
    postShort: string;
    howItWorks: string;
    pricing: string;
    help: string;
    about: string;
    contact: string;
    dashboard: string;
    messages: string;
    settings: string;
    logIn: string;
    signUp: string;
    signOut: string;
    darkMode: string;
    lightMode: string;
    completeProfile: string;
    verifiedStudent: string;
    campusSquadBoard: string;
    tagline: string;
    promo: string;
    launchPromoLabel: string;
    launchPromoHeadline: string;
    launchPromoSubline: string;
    launchPromoCta: string;
    dismissPromo: string;
    closePanel: string;
    detailPanel: string;
  };
  home: {
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    browseRoles: string;
  };
  opportunities: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
  };
  talent: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
  };
  pricing: {
    title: string;
    subtitle: string;
  };
  help: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
  };
  dashboard: {
    title: string;
    emptyApplications: string;
    emptyApplied: string;
    emptyInvitations: string;
  };
  messages: {
    title: string;
    emptyTitle: string;
    emptyBody: string;
    noMatches: string;
  };
}
