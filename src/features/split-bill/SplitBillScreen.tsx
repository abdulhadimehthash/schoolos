import React from 'react';
import { SplitWorkspace } from '../shared/SplitWorkspace';

export const SplitBillScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <SplitWorkspace
    kind="split"
    title="Split Bill"
    subtitle="Fair splits & minimum settlements"
    onBack={onBack}
  />
);
