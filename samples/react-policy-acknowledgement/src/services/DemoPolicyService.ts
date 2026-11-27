import { IAcknowledgement, IPerson, IPolicy } from '../models';
import { IPolicyService } from './IPolicyService';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number): string => new Date(Date.now() + days * DAY_MS).toISOString();

export const DEMO_USER: IPerson = { email: 'you@contoso.com', name: 'You (demo)' };

const COLLEAGUES: IPerson[] = [
  'Aiko Tanaka',
  'Ben Carter',
  'Chloe Martin',
  'Dev Patel',
  'Elena Rossi',
  'Femi Adeyemi',
  'Grace Liu',
  'Hamza Khan',
  'Isla Murphy',
  'Jonas Weber'
].map((name) => ({ name, email: `${name.toLowerCase().replace(' ', '.')}@contoso.com` }));

/** In-memory data so the sample runs with no tenant setup. Nothing is persisted. */
export class DemoPolicyService implements IPolicyService {
  private _policies: IPolicy[] = [
    { id: 1, title: 'Information Security Policy', version: '4.0', dueDate: daysFromNow(-7), fileUrl: '#', fileType: 'pdf' },
    { id: 2, title: 'Code of Conduct', version: '2.3', dueDate: daysFromNow(5), fileUrl: '#', fileType: 'docx' },
    { id: 3, title: 'Remote Working Guidelines', version: '1.2', dueDate: daysFromNow(18), fileUrl: '#', fileType: 'docx' },
    { id: 4, title: 'Health & Safety Handbook', version: '6.1', dueDate: daysFromNow(3), fileUrl: '#', fileType: 'pdf' },
    { id: 5, title: 'Acceptable Use of AI Tools', version: '1.0', fileUrl: '#', fileType: 'pdf' }
  ];

  private _acks: IAcknowledgement[] = this._seedAcks();
  private _nextId: number = 1000;

  public getPolicies(): Promise<IPolicy[]> {
    return Promise.resolve([...this._policies]);
  }

  public getAcknowledgements(): Promise<IAcknowledgement[]> {
    return Promise.resolve([...this._acks]);
  }

  public getPeople(): Promise<IPerson[]> {
    return Promise.resolve([DEMO_USER, ...COLLEAGUES]);
  }

  public acknowledge(policy: IPolicy, person: IPerson): Promise<IAcknowledgement> {
    const ack: IAcknowledgement = {
      id: this._nextId++,
      policyId: policy.id,
      version: policy.version,
      userEmail: person.email,
      userName: person.name,
      acknowledgedOn: new Date().toISOString()
    };
    this._acks.push(ack);
    return Promise.resolve(ack);
  }

  private _seedAcks(): IAcknowledgement[] {
    const acks: IAcknowledgement[] = [];
    let id = 1;
    const add = (policyId: number, version: string, p: IPerson): void => {
      acks.push({ id: id++, policyId, version, userEmail: p.email, userName: p.name, acknowledgedOn: daysFromNow(-10) });
    };
    // Health & Safety: everybody including the demo user has acknowledged.
    [DEMO_USER, ...COLLEAGUES].forEach((p) => add(4, '6.1', p));
    // Information Security: v4.0 is new, so most people only have v3.0 on record.
    COLLEAGUES.slice(0, 6).forEach((p) => add(2, '2.3', p));
    COLLEAGUES.slice(0, 4).forEach((p) => add(1, '4.0', p));
    add(1, '3.0', DEMO_USER);
    COLLEAGUES.slice(0, 8).forEach((p) => add(3, '1.2', p));
    return acks;
  }
}
