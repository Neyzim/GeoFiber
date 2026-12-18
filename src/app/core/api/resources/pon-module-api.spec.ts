import { PonModuleRequest } from '../api-types';
import { PonModuleApi } from './pon-module-api';
import { describeEndpoints } from '../../../../testing/api-endpoints';

const module: PonModuleRequest = {
  name: 'Huawei C+ 4 dBm',
  technology: 'GPON',
  budgetClass: 'C_PLUS',
  txPowerDbm: 4,
  onuSensitivityDbm: -30,
};

describeEndpoints(PonModuleApi, [
  { name: 'list', call: (api) => api.list(), method: 'GET', path: '/pon-modules' },
  { name: 'create', call: (api) => api.create(module), method: 'POST', path: '/pon-modules', body: module },
  { name: 'update', call: (api) => api.update('m1', module), method: 'PUT', path: '/pon-modules/m1', body: module },
  { name: 'delete', call: (api) => api.delete('m1'), method: 'DELETE', path: '/pon-modules/m1' },
]);
