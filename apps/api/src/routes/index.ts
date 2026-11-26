import { Router } from 'express';
import { appointmentsRouter } from './appointments';
import { authRouter } from './auth';
import { clientImportRouter } from './client-import';
import { clientPackagesRouter } from './client-packages';
import { clientsRouter } from './clients';
import { clinicSettingsRouter } from './clinic-settings';
import { exchangeRatesRouter } from './exchange-rates';
import { healthRouter } from './health';
import { meRouter } from './me';
import { packageTemplatesRouter } from './package-templates';
import { paymentsRouter } from './payments';
import { servicesRouter } from './services';
import { usersRouter } from './users';
import { visitNotesRouter } from './visit-notes';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(authRouter);
apiRouter.use(meRouter);
apiRouter.use(usersRouter);
apiRouter.use(clinicSettingsRouter);
apiRouter.use(servicesRouter);
// Before clientsRouter, so /clients/import is never read as /clients/:id
apiRouter.use(clientImportRouter);
apiRouter.use(clientPackagesRouter);
apiRouter.use(clientsRouter);
apiRouter.use(appointmentsRouter);
apiRouter.use(visitNotesRouter);
apiRouter.use(exchangeRatesRouter);
apiRouter.use(packageTemplatesRouter);
apiRouter.use(paymentsRouter);
