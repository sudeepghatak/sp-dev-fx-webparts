import { IAcknowledgement, IPerson, IPolicy } from '../models';

export interface IPolicyService {
  getPolicies(): Promise<IPolicy[]>;
  getAcknowledgements(): Promise<IAcknowledgement[]>;
  /** The people who are expected to acknowledge policies (used by the dashboard). */
  getPeople(): Promise<IPerson[]>;
  acknowledge(policy: IPolicy, person: IPerson): Promise<IAcknowledgement>;
}
