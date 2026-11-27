import { SPHttpClient, SPHttpClientResponse, ISPHttpClientOptions } from '@microsoft/sp-http';
import { IAcknowledgement, IPerson, IPolicy } from '../models';
import { IPolicyService } from './IPolicyService';

interface IPolicyItem {
  Id: number;
  Title: string;
  PolicyVersion?: string;
  DueDate?: string;
  FileRef: string;
  File_x0020_Type?: string;
}

interface IAckItem {
  Id: number;
  PolicyId: number;
  PolicyVersion: string;
  UserEmail: string;
  UserName: string;
  Created: string;
}

interface ISiteUser {
  Title: string;
  Email: string;
}

const JSON_HEADERS: HeadersInit = {
  Accept: 'application/json;odata.metadata=none',
  'Content-Type': 'application/json;odata.metadata=none'
};

/**
 * Reads policies from a document library and writes acknowledgements to a list.
 * Everything runs as the signed-in user, so permissions on the two lists decide who can read and write what.
 */
export class SharePointPolicyService implements IPolicyService {
  private _policiesUrl: string;
  private _acksUrl: string;

  public constructor(
    private _http: SPHttpClient,
    private _webUrl: string,
    policiesLibraryTitle: string,
    acknowledgementsListTitle: string
  ) {
    this._policiesUrl = this._listUrl(policiesLibraryTitle);
    this._acksUrl = this._listUrl(acknowledgementsListTitle);
  }

  public async getPolicies(): Promise<IPolicy[]> {
    const select = 'Id,Title,PolicyVersion,DueDate,FileRef,File_x0020_Type';
    const items = await this._getAll<IPolicyItem>(
      `${this._policiesUrl}/items?$select=${select}&$filter=RequiresAck eq 1&$orderby=Title&$top=500`
    );
    return items.map((i) => ({
      id: i.Id,
      title: i.Title,
      version: i.PolicyVersion || '1.0',
      dueDate: i.DueDate || undefined,
      fileUrl: i.FileRef,
      fileType: (i.File_x0020_Type || '').toLowerCase()
    }));
  }

  public async getAcknowledgements(): Promise<IAcknowledgement[]> {
    const items = await this._getAll<IAckItem>(
      `${this._acksUrl}/items?$select=Id,PolicyId,PolicyVersion,UserEmail,UserName,Created&$top=5000`
    );
    return items.map((i) => ({
      id: i.Id,
      policyId: i.PolicyId,
      version: i.PolicyVersion,
      userEmail: i.UserEmail,
      userName: i.UserName,
      acknowledgedOn: i.Created
    }));
  }

  public async getPeople(): Promise<IPerson[]> {
    // PrincipalType 1 is an individual user; security groups and system accounts are skipped.
    const users = await this._getAll<ISiteUser>(
      `${this._webUrl}/_api/web/siteusers?$select=Title,Email&$filter=PrincipalType eq 1&$top=5000`
    );
    return users.filter((u) => !!u.Email).map((u) => ({ name: u.Title, email: u.Email }));
  }

  public async acknowledge(policy: IPolicy, person: IPerson): Promise<IAcknowledgement> {
    const options: ISPHttpClientOptions = {
      headers: JSON_HEADERS,
      body: JSON.stringify({
        Title: policy.title,
        PolicyId: policy.id,
        PolicyVersion: policy.version,
        UserEmail: person.email,
        UserName: person.name
      })
    };
    const response = await this._http.post(`${this._acksUrl}/items`, SPHttpClient.configurations.v1, options);
    const item = await this._read<IAckItem>(response);
    return {
      id: item.Id,
      policyId: policy.id,
      version: policy.version,
      userEmail: person.email,
      userName: person.name,
      acknowledgedOn: item.Created || new Date().toISOString()
    };
  }

  private _listUrl(title: string): string {
    // Single quotes are escaped by doubling them, as OData requires.
    const escaped = encodeURIComponent(title.replace(/'/g, "''"));
    return `${this._webUrl}/_api/web/lists/getbytitle('${escaped}')`;
  }

  private async _getAll<T>(firstUrl: string): Promise<T[]> {
    const all: T[] = [];
    let url: string | undefined = firstUrl;
    while (url) {
      const response: SPHttpClientResponse = await this._http.get(url, SPHttpClient.configurations.v1, {
        headers: { Accept: 'application/json;odata.metadata=none' }
      });
      const page: { value: T[]; 'odata.nextLink'?: string } = await this._read(response);
      all.push(...page.value);
      url = page['odata.nextLink'];
    }
    return all;
  }

  private async _read<T>(response: SPHttpClientResponse): Promise<T> {
    if (!response.ok) {
      let detail = response.statusText;
      try {
        const body = await response.json();
        detail = body?.error?.message?.value || body?.['odata.error']?.message?.value || detail;
      } catch {
        // keep the status text
      }
      throw new Error(`${response.status}: ${detail}`);
    }
    return response.json();
  }
}
