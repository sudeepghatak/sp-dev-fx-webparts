import * as React from 'react';
import { Checkbox, Dialog, DialogFooter, DialogType, DefaultButton, Link, MessageBar, MessageBarType, PrimaryButton } from '@fluentui/react';
import { IPolicy } from '../../../models';
import styles from './PolicyAcknowledgement.module.scss';

export interface IAcknowledgeDialogProps {
  policy: IPolicy;
  onDismiss: () => void;
  onConfirm: (policy: IPolicy) => Promise<void>;
}

const AcknowledgeDialog: React.FC<IAcknowledgeDialogProps> = ({ policy, onDismiss, onConfirm }) => {
  const [agreed, setAgreed] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>();

  const confirm = async (): Promise<void> => {
    setSaving(true);
    setError(undefined);
    try {
      await onConfirm(policy);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <Dialog
      hidden={false}
      onDismiss={saving ? undefined : onDismiss}
      dialogContentProps={{
        type: DialogType.normal,
        title: policy.title,
        subText: `Version ${policy.version}`
      }}
      minWidth={420}
    >
      <div className={styles.preview}>
        <Link href={policy.fileUrl} target="_blank" rel="noopener noreferrer">
          Open the full document
        </Link>{' '}
        and read it before you acknowledge.
      </div>
      {error && (
        <MessageBar messageBarType={MessageBarType.error} isMultiline>
          Your acknowledgement could not be saved. {error}
        </MessageBar>
      )}
      <Checkbox
        label="I have read and understood this policy and agree to comply with it."
        checked={agreed}
        onChange={(_, checked) => setAgreed(!!checked)}
      />
      <DialogFooter>
        <PrimaryButton text="Acknowledge" disabled={!agreed || saving} onClick={confirm} />
        <DefaultButton text="Cancel" disabled={saving} onClick={onDismiss} />
      </DialogFooter>
    </Dialog>
  );
};

export default AcknowledgeDialog;
