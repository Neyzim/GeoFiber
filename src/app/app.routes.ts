import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, networkEditorGuard, platformGuard, tenantGuard } from './core/auth/auth-guards';

export const routes: Routes = [
  {
    path: 'entrar',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/sign-in-page').then((module) => module.SignInPage),
    title: 'Geo Fiber — Entrar',
  },
  {
    path: '',
    pathMatch: 'full',
    // Dono da plataforma fora de um provedor não tem rede: o tenantGuard leva para /plataforma.
    canActivate: [authGuard, tenantGuard],
    loadComponent: () =>
      import('./features/network-map/network-map-page').then((module) => module.NetworkMapPage),
    title: 'Geo Fiber — Mapa da rede',
  },
  {
    path: 'caixas/:boxId/fusoes',
    canActivate: [authGuard, tenantGuard],
    loadComponent: () =>
      import('./features/box-splices/box-splices-page').then((module) => module.BoxSplicesPage),
    title: 'Geo Fiber — Fusões',
  },
  {
    path: 'olts/:oltId/ligacoes',
    canActivate: [authGuard, tenantGuard],
    loadComponent: () => import('./features/olt-links/olt-links-page').then((module) => module.OltLinksPage),
    title: 'Geo Fiber — Ligações da OLT',
  },
  {
    // Telas de apoio (RI-50): mesma barra do app, sólida, e a tela numa coluna. Cada filha mantém as
    // próprias guardas; o layout só exige sessão.
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/support-shell').then((module) => module.SupportShell),
    children: [
      {
        path: 'modelos',
        canActivate: [authGuard, networkEditorGuard],
        loadComponent: () =>
          import('./features/network-models/network-models-page').then(
            (module) => module.NetworkModelsPage,
          ),
        title: 'Geo Fiber — Modelos de caixas e cabos',
      },
      {
        path: 'importar',
        canActivate: [authGuard, tenantGuard],
        loadComponent: () =>
          import('./features/network-import/network-import-page').then(
            (module) => module.NetworkImportPage,
          ),
        title: 'Geo Fiber — Importar rede',
      },
      {
        path: 'usuarios',
        // A ordem importa: sem sessão o authGuard manda ao login antes do adminGuard mandar ao mapa.
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/users/users-page').then((module) => module.UsersPage),
        title: 'Geo Fiber — Usuários',
      },
      {
        path: 'relatorios',
        canActivate: [authGuard, tenantGuard],
        loadComponent: () => import('./features/reports/reports-page').then((module) => module.ReportsPage),
        title: 'Geo Fiber — Relatórios',
      },
      {
        path: 'modulos-pon',
        canActivate: [authGuard, adminGuard],
        loadComponent: () =>
          import('./features/pon-modules/pon-modules-page').then((module) => module.PonModulesPage),
        title: 'Geo Fiber — Módulos da porta PON',
      },
      {
        path: 'historico',
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/history/history-page').then((module) => module.HistoryPage),
        title: 'Geo Fiber — Histórico',
      },
      {
        path: 'plataforma',
        canActivate: [authGuard, platformGuard],
        loadComponent: () => import('./features/platform/platform-page').then((module) => module.PlatformPage),
        title: 'Geo Fiber — Provedores',
      },
      {
        path: 'plataforma/pessoas',
        canActivate: [authGuard, platformGuard],
        loadComponent: () => import('./features/platform/people-page').then((module) => module.PeoplePage),
        title: 'Geo Fiber — Pessoas',
      },
      {
        path: 'plataforma/provedores/:tenantId',
        canActivate: [authGuard, platformGuard],
        loadComponent: () => import('./features/platform/tenant-team-page').then((module) => module.TenantTeamPage),
        title: 'Geo Fiber — Equipe do provedor',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
