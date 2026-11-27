export interface IPolicy {
  id: number;
  title: string;
  version: string;
  /** ISO date string, or undefined when the policy has no deadline. */
  dueDate?: string;
  fileUrl: string;
  fileType: string;
}

export interface IAcknowledgement {
  id: number;
  policyId: number;
  /** The policy version that was acknowledged. A new version needs a new acknowledgement. */
  version: string;
  userEmail: string;
  userName: string;
  /** ISO date-time string. */
  acknowledgedOn: string;
}

export interface IPerson {
  email: string;
  name: string;
}

export type PolicyStatus = 'acknowledged' | 'overdue' | 'dueSoon' | 'pending';

export interface IPolicyRow {
  policy: IPolicy;
  status: PolicyStatus;
  /** Set when the user acknowledged an older version of this policy. */
  previousVersionAcknowledged: boolean;
  acknowledgedOn?: string;
}

export interface IPolicySummary {
  policy: IPolicy;
  acknowledgedCount: number;
  outstanding: IPerson[];
  percent: number;
  status: PolicyStatus;
}
