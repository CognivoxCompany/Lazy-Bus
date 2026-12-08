import React from 'react';
import { Users } from 'lucide-react';
import { StaffPage } from '../../components/admin/StaffPage';
import { conductorsApi } from '../../api/fleet.api';

const cfg = { kind: 'conductor', label: 'Conductor', plural: 'Conductors', icon: Users, api: conductorsApi };

export default function Conductors() {
  return <StaffPage cfg={cfg} />;
}
