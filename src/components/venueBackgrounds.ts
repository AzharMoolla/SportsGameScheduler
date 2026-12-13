export const venueBackgrounds = [
  { id: '02', name: 'Diagonal Program', load: (layout: 'desktop' | 'mobile') => layout === 'mobile' ? import('../assets/venue-previews/02-mobile.svg?raw') : import('../assets/venue-previews/02-desktop.svg?raw') },
  { id: '04', name: 'Touchline Closeups', load: (layout: 'desktop' | 'mobile') => layout === 'mobile' ? import('../assets/venue-previews/04-mobile.svg?raw') : import('../assets/venue-previews/04-desktop.svg?raw') },
  { id: '05', name: 'Fight Night', load: (layout: 'desktop' | 'mobile') => layout === 'mobile' ? import('../assets/venue-previews/05-mobile.svg?raw') : import('../assets/venue-previews/05-desktop.svg?raw') },
  { id: '06', name: 'Quiet Scorebook', load: (layout: 'desktop' | 'mobile') => layout === 'mobile' ? import('../assets/venue-previews/06-mobile.svg?raw') : import('../assets/venue-previews/06-desktop.svg?raw') },
] as const
