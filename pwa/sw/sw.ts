import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope;

// O plugin troca __WB_MANIFEST pela lista de arquivos do build.
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
