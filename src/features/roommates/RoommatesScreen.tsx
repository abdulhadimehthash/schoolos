import React from 'react';
import { SplitWorkspace } from '../shared/SplitWorkspace';

export const RoommatesScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <SplitWorkspace
    kind="roommates"
    title="Roommates · B-204"
    subtitle="Shared room bills & monthly settle-up"
    onBack={onBack}
  />
);
