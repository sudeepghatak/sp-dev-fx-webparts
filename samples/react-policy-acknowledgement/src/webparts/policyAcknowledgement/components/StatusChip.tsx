import * as React from 'react';
import { PolicyStatus } from '../../../models';
import styles from './PolicyAcknowledgement.module.scss';

const LABELS: Record<PolicyStatus, string> = {
  overdue: 'Overdue',
  dueSoon: 'Due soon',
  pending: 'To do',
  acknowledged: 'Acknowledged'
};

export const formatDate = (iso?: string): string =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const StatusChip: React.FC<{ status: PolicyStatus; label?: string }> = ({ status, label }) => (
  <span className={`${styles.chip} ${styles[status]}`}>{label || LABELS[status]}</span>
);

export default StatusChip;
