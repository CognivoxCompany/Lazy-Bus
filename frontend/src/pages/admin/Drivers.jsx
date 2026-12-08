import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { StaffPage } from '../../components/admin/StaffPage';
import { driversApi } from '../../api/fleet.api';

const cfg = { kind: 'driver', label: 'Driver', plural: 'Drivers', icon: ShieldCheck, api: driversApi };

export default function Drivers() {
  return <StaffPage cfg={cfg} />;
}
