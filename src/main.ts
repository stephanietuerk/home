// d3-transition adds selection.transition() to d3-selection as a side effect.
// d3 >= 7.9.2 marks itself side-effect free, so importing only from 'd3' lets
// production builds tree-shake that patch away and every chart transition
// throws. Import it directly so the bundler keeps it.
import 'd3-transition';

import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error(err)
);
