export const venueBackgrounds = [
  { id: '02', name: 'Diagonal Program', load: () => Promise.all([import('../assets/venue-previews/02-desktop.svg?raw'), import('../assets/venue-previews/02-mobile.svg?raw')]) },
  { id: '04', name: 'Touchline Closeups', load: () => Promise.all([import('../assets/venue-previews/04-desktop.svg?raw'), import('../assets/venue-previews/04-mobile.svg?raw')]) },
  { id: '05', name: 'Fight Night', load: () => Promise.all([import('../assets/venue-previews/05-desktop.svg?raw'), import('../assets/venue-previews/05-mobile.svg?raw')]) },
  { id: '06', name: 'Quiet Scorebook', load: () => Promise.all([import('../assets/venue-previews/06-desktop.svg?raw'), import('../assets/venue-previews/06-mobile.svg?raw')]) },
] as const
