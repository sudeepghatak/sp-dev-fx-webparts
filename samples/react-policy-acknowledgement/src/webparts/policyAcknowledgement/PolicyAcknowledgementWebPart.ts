import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  type IPropertyPaneConfiguration,
  PropertyPaneSlider,
  PropertyPaneTextField,
  PropertyPaneToggle
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { IReadonlyTheme } from '@microsoft/sp-component-base';

import * as strings from 'PolicyAcknowledgementWebPartStrings';
import PolicyAcknowledgement from './components/PolicyAcknowledgement';
import { IPolicyAcknowledgementProps } from './components/IPolicyAcknowledgementProps';
import { IPolicyService } from '../../services/IPolicyService';
import { DemoPolicyService, DEMO_USER } from '../../services/DemoPolicyService';
import { SharePointPolicyService } from '../../services/SharePointPolicyService';

export interface IPolicyAcknowledgementWebPartProps {
  useDemoData: boolean;
  policiesLibraryTitle: string;
  acknowledgementsListTitle: string;
  dueSoonDays: number;
}

export default class PolicyAcknowledgementWebPart extends BaseClientSideWebPart<IPolicyAcknowledgementWebPartProps> {
  private _service: IPolicyService | undefined;
  private _serviceKey: string = '';

  /** Cached so the component's load effect only re-runs when the settings that affect data change. */
  private _getService(): IPolicyService {
    const demo = this.properties.useDemoData !== false;
    const key = `${demo}|${this.properties.policiesLibraryTitle}|${this.properties.acknowledgementsListTitle}`;
    if (!this._service || key !== this._serviceKey) {
      this._service = demo
        ? new DemoPolicyService()
        : new SharePointPolicyService(
            this.context.spHttpClient,
            this.context.pageContext.web.absoluteUrl,
            this.properties.policiesLibraryTitle || 'Policies',
            this.properties.acknowledgementsListTitle || 'Policy Acknowledgements'
          );
      this._serviceKey = key;
    }
    return this._service;
  }

  public render(): void {
    const demo = this.properties.useDemoData !== false;
    const user = this.context.pageContext.user;
    const element: React.ReactElement<IPolicyAcknowledgementProps> = React.createElement(PolicyAcknowledgement, {
      service: this._getService(),
      currentUser: demo ? DEMO_USER : { name: user.displayName, email: user.email || user.loginName },
      dueSoonDays: this.properties.dueSoonDays || 7,
      usingDemoData: demo
    });

    ReactDom.render(element, this.domElement);
  }

  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    const semanticColors = currentTheme?.semanticColors;
    if (semanticColors) {
      this.domElement.style.setProperty('--bodyText', semanticColors.bodyText || null);
    }
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.SourceGroupName,
              groupFields: [
                PropertyPaneToggle('useDemoData', {
                  label: strings.UseDemoDataFieldLabel,
                  onText: strings.DemoDataOn,
                  offText: strings.DemoDataOff
                }),
                PropertyPaneTextField('policiesLibraryTitle', {
                  label: strings.PoliciesLibraryFieldLabel,
                  disabled: this.properties.useDemoData !== false
                }),
                PropertyPaneTextField('acknowledgementsListTitle', {
                  label: strings.AcknowledgementsListFieldLabel,
                  disabled: this.properties.useDemoData !== false
                }),
                PropertyPaneSlider('dueSoonDays', {
                  label: strings.DueSoonDaysFieldLabel,
                  min: 1,
                  max: 30,
                  step: 1,
                  showValue: true
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
