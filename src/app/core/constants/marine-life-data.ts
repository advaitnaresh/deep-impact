import { MarineSpecies } from '../models/enso.model';

export const MARINE_SPECIES: MarineSpecies[] = [
  {
    id: 'atlantic-cod',
    name: 'Atlantic Cod',
    latinName: 'Gadus morhua',
    icon: '🐟',
    lon: -67.5, lat: 42.0,
    thermalMax: 12,
    optimalRange: [4, 10],
    category: 'fish',
    iucnStatus: 'Vulnerable',
    notes: 'Cold-adapted; Gulf of Maine population declining'
  },
  {
    id: 'right-whale',
    name: 'North Atlantic Right Whale',
    latinName: 'Eubalaena glacialis',
    icon: '🐋',
    lon: -69.0, lat: 42.5,
    thermalMax: 16,
    optimalRange: [6, 14],
    category: 'mammal',
    iucnStatus: 'Critically Endangered',
    notes: 'Fewer than 350 remaining'
  },
  {
    id: 'american-lobster',
    name: 'American Lobster',
    latinName: 'Homarus americanus',
    icon: '🦞',
    lon: -68.0, lat: 43.5,
    thermalMax: 20.5,
    optimalRange: [12, 18],
    category: 'invertebrate',
    iucnStatus: 'Least Concern',
    notes: 'Shifting northward as Gulf of Maine warms'
  },
  {
    id: 'sea-scallop',
    name: 'Atlantic Sea Scallop',
    latinName: 'Placopecten magellanicus',
    icon: '🐚',
    lon: -67.0, lat: 41.5,
    thermalMax: 21,
    optimalRange: [10, 18],
    category: 'invertebrate',
    iucnStatus: 'Least Concern',
    notes: 'Georges Bank is primary habitat'
  },
  {
    id: 'loggerhead-turtle',
    name: 'Loggerhead Sea Turtle',
    latinName: 'Caretta caretta',
    icon: '🐢',
    lon: -75.5, lat: 35.5,
    thermalMax: 32,
    optimalRange: [18, 28],
    category: 'reptile',
    iucnStatus: 'Vulnerable',
    notes: 'Nesting range expanding northward'
  },
  {
    id: 'horseshoe-crab',
    name: 'Horseshoe Crab',
    latinName: 'Limulus polyphemus',
    icon: '🦀',
    lon: -75.1, lat: 39.0,
    thermalMax: 30,
    optimalRange: [20, 27],
    category: 'invertebrate',
    iucnStatus: 'Vulnerable',
    notes: 'Delaware Bay spawning critical for shorebirds'
  },
  {
    id: 'blue-crab',
    name: 'Blue Crab',
    latinName: 'Callinectes sapidus',
    icon: '🦀',
    lon: -76.0, lat: 37.5,
    thermalMax: 32,
    optimalRange: [19, 28],
    category: 'invertebrate',
    iucnStatus: 'Least Concern',
    notes: 'Chesapeake Bay keystone species'
  },
  {
    id: 'striped-bass',
    name: 'Striped Bass',
    latinName: 'Morone saxatilis',
    icon: '🐟',
    lon: -74.0, lat: 39.5,
    thermalMax: 25,
    optimalRange: [15, 22],
    category: 'fish',
    iucnStatus: 'Least Concern',
    notes: 'Migrates along entire East Coast'
  },
  {
    id: 'winter-flounder',
    name: 'Winter Flounder',
    latinName: 'Pseudopleuronectes americanus',
    icon: '🐟',
    lon: -71.0, lat: 41.0,
    thermalMax: 15,
    optimalRange: [2, 12],
    category: 'fish',
    iucnStatus: 'Least Concern',
    notes: 'Cold-adapted; Southern New England stock depleted'
  },
  {
    id: 'atlantic-sturgeon',
    name: 'Atlantic Sturgeon',
    latinName: 'Acipenser oxyrinchus',
    icon: '🐟',
    lon: -74.5, lat: 40.5,
    thermalMax: 28,
    optimalRange: [14, 24],
    category: 'fish',
    iucnStatus: 'Endangered',
    notes: 'Hudson River population is key'
  }
];

