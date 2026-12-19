import {useEffect} from 'react';
import {LandingPageReimagined} from './LandingPage';
import {initSiteAnalytics} from './analytics';

export function App(_props: {year: number}) {
  useEffect(() => {
    if (location.hostname === 'tarahome.ai') return initSiteAnalytics();
  }, []);
  return <LandingPageReimagined />;
}
