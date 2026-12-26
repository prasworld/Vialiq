import 'reflect-metadata';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Import design system web components from npm package
import '@vialiq/web-components/button';
import '@vialiq/web-components/icons/vi-icon';
import '@vialiq/web-components/card';
import '@vialiq/web-components/badge';
import '@vialiq/web-components/tag';
import '@vialiq/web-components/alert';
import '@vialiq/web-components/input';
import '@vialiq/web-components/select';
import '@vialiq/web-components/spin';
import '@vialiq/web-components/modal';
import '@vialiq/web-components/sidebar';
import '@vialiq/web-components/tabs';
import '@vialiq/web-components/content-switcher';
import '@vialiq/web-components/data-grid';
import { registerIcons } from '@vialiq/web-components/icons/registry';

// Import SVG icon definitions from @vialiq/icons npm package
import { buildingIcon } from '@vialiq/icons/building';
import { usersIcon } from '@vialiq/icons/users';
import { boxIcon } from '@vialiq/icons/box';
import { clockIcon } from '@vialiq/icons/clock';
import { homeIcon } from '@vialiq/icons/home';
import { checkIcon } from '@vialiq/icons/check';
import { xIcon } from '@vialiq/icons/x';
import { plusIcon } from '@vialiq/icons/plus';
import { searchIcon } from '@vialiq/icons/search';
import { triangleWarningIcon } from '@vialiq/icons/triangle-warning';
import { lockIcon } from '@vialiq/icons/lock';
import { chevronLeftIcon } from '@vialiq/icons/chevron-left';
import { chevronRightIcon } from '@vialiq/icons/chevron-right';
import { chevronDownIcon } from '@vialiq/icons/chevron-down';
import { listFilterIcon } from '@vialiq/icons/list-filter';
import { userIcon } from '@vialiq/icons/user';
import { switchHorizontalIcon } from '@vialiq/icons/switch-horizontal';
import { queryIcon } from '@vialiq/icons/query';
import { pencilIcon } from '@vialiq/icons/pencil';
import { timePastIcon } from '@vialiq/icons/time-past';
import { repeatIcon } from '@vialiq/icons/repeat';
import { digitalSignatureIcon } from '@vialiq/icons/digital-signature';
import { circleDotIcon } from '@vialiq/icons/circle-dot';

// Register icons from @vialiq/icons before app bootstrap
registerIcons([
  buildingIcon,
  usersIcon,
  boxIcon,
  clockIcon,
  homeIcon,
  checkIcon,
  xIcon,
  plusIcon,
  searchIcon,
  triangleWarningIcon,
  lockIcon,
  chevronLeftIcon,
  chevronRightIcon,
  chevronDownIcon,
  listFilterIcon,
  userIcon,
  switchHorizontalIcon,
  queryIcon,
  pencilIcon,
  timePastIcon,
  repeatIcon,
  digitalSignatureIcon,
  circleDotIcon,
]);

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
