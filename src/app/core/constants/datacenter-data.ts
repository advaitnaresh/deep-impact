import { CoastalDataCenter } from '../models/enso.model';

export const COASTAL_DATACENTERS: CoastalDataCenter[] = [
  {
    id: 'ashburn-va',
    name: 'Illustrative site A',
    operator: 'Illustrative Cluster',
    lon: -77.5, lat: 39.0,
    capacityMW: 450,
    PUE: 1.3,
    coolingType: 'open_loop',
    waterBody: 'Potomac → Chesapeake Bay',
    flowRateKgS: 2250 // 500 kg/s per 100 MW
  },
  {
    id: 'nyc-hudson',
    name: 'Illustrative site B',
    operator: 'Illustrative Cluster',
    lon: -74.0, lat: 40.7,
    capacityMW: 120,
    PUE: 1.4,
    coolingType: 'closed_loop',
    waterBody: 'Hudson River',
    flowRateKgS: 60 // 50 kg/s per 100 MW for closed-loop
  },
  {
    id: 'boston-128',
    name: 'Illustrative site C',
    operator: 'Illustrative Cluster',
    lon: -71.0, lat: 42.35,
    capacityMW: 80,
    PUE: 1.35,
    coolingType: 'closed_loop',
    waterBody: 'Massachusetts Bay',
    flowRateKgS: 40
  },
  {
    id: 'virginia-beach',
    name: 'Illustrative site D',
    operator: 'Illustrative Cluster',
    lon: -76.0, lat: 36.85,
    capacityMW: 200,
    PUE: 1.25,
    coolingType: 'open_loop',
    waterBody: 'Atlantic Ocean',
    flowRateKgS: 1000
  },
  {
    id: 'nj-shore',
    name: 'Illustrative site E',
    operator: 'Illustrative Cluster',
    lon: -74.2, lat: 40.5,
    capacityMW: 95,
    PUE: 1.45,
    coolingType: 'closed_loop',
    waterBody: 'Raritan Bay',
    flowRateKgS: 47.5
  }
];

