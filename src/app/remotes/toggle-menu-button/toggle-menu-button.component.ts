import { CommonModule, Location } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { Component, inject, Inject, Input, OnDestroy, OnInit, ChangeDetectorRef, APP_INITIALIZER } from '@angular/core'
import { RouterModule } from '@angular/router'
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy'
import { TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core'
import {
  BehaviorSubject,
  Observable,
  ReplaySubject,
  catchError,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  mergeMap,
  of,
  retry,
  shareReplay,
  withLatestFrom
} from 'rxjs'
import { MenuItem } from 'primeng/api'
import { PanelMenuModule } from 'primeng/panelmenu'

import {
  AngularRemoteComponentsModule,
  BASE_URL,
  RemoteComponentConfig,
  SLOT_SERVICE,
  SlotComponent,
  SlotService,
  ocxRemoteComponent,
  ocxRemoteWebcomponent,
  provideTranslateServiceForRoot
} from '@onecx/angular-remote-components'
import { EventsTopic, NavigatedEventPayload } from '@onecx/integration-interface'
import { AppStateService, Capability, ShellCapabilityService, UserService } from '@onecx/angular-integration-interface'
import { createRemoteComponentTranslateLoader } from '@onecx/angular-accelerator'
import { PortalCoreModule } from '@onecx/portal-integration-angular'

import { Configuration, MenuItemAPIService } from 'src/app/shared/generated'
import { MenuItemService } from 'src/app/shared/services/menu-item.service'
import { SharedModule } from 'src/app/shared/shared.module'
import { environment } from 'src/environments/environment'
import { MenuService } from 'src/app/shared/services/menu.service'

const MENU_MODE = 'static'

export function slotInitializer(slotService: SlotService) {
  return () => slotService.init()
}

@Component({
  selector: 'app-toggle-menu-button',
  templateUrl: './toggle-menu-button.component.html',
  styleUrl: './toggle-menu-button.component.scss',
  standalone: true,
  imports: [
    AngularRemoteComponentsModule,
    CommonModule,
    PortalCoreModule,
    RouterModule,
    TranslateModule,
    SharedModule,
    PanelMenuModule
  ],
  providers: [
    {
      provide: BASE_URL,
      useValue: new ReplaySubject<string>(1)
    },
    provideTranslateServiceForRoot({
      isolate: true,
      loader: {
        provide: TranslateLoader,
        useFactory: createRemoteComponentTranslateLoader,
        deps: [HttpClient, BASE_URL]
      }
    }),
    {
      provide: APP_INITIALIZER,
      useFactory: slotInitializer,
      deps: [SLOT_SERVICE],
      multi: true
    },
    {
      provide: SLOT_SERVICE,
      useExisting: SlotService
    }
  ]
})
@UntilDestroy()
export class OneCXToggleMenuButtonComponent implements ocxRemoteComponent, ocxRemoteWebcomponent, OnInit, OnDestroy {
  public isStaticMenuActive = true;
  public isStaticMenuVisible = true;
  private menuService = inject(MenuService);

  constructor(
    @Inject(BASE_URL) private readonly baseUrl: ReplaySubject<string>,
    private readonly userService: UserService,
    private readonly translateService: TranslateService,
    private readonly menuItemApiService: MenuItemAPIService,
  ) {
    this.userService.lang$.subscribe((lang) => this.translateService.use(lang))
  }

   @Input() set ocxRemoteComponentConfig(config: RemoteComponentConfig) {
    this.ocxInitRemoteComponent(config)
  }

  ocxInitRemoteComponent(remoteComponentConfig: RemoteComponentConfig) {
    this.baseUrl.next(remoteComponentConfig.baseUrl)
    this.menuItemApiService.configuration = new Configuration({
      basePath: Location.joinWithSlash(remoteComponentConfig.baseUrl, environment.apiPrefix)
    })
  }

  ngOnInit(): void {
    this.menuService.isActive(MENU_MODE).subscribe(value => {
      this.isStaticMenuActive = value;
    });
    this.menuService.isVisible(MENU_MODE).subscribe(value => {
      this.isStaticMenuVisible = value;
      console.log('[DEBUG] staticMenuVisible changed:', value);
    });
  }

  onMenuButtonClick(): void {
    const visibilityValue = !this.isStaticMenuVisible;
    this.menuService['staticMenuVisible$'].publish({ isVisible: visibilityValue });
    this.isStaticMenuVisible = visibilityValue;
    console.log('ToggleMenuButton clicked, new staticMenuVisible:', visibilityValue);
  }


  ngOnDestroy(): void {
  }
}
