import { IPerson } from '../../../models';
import { IPolicyService } from '../../../services/IPolicyService';

export interface IPolicyAcknowledgementProps {
  service: IPolicyService;
  currentUser: IPerson;
  dueSoonDays: number;
  usingDemoData: boolean;
}
