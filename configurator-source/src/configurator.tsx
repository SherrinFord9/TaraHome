import React, {useEffect} from 'react';
import ReactDOM from 'react-dom/client';
import {ConfiguratorPage} from '../app/components/ConfiguratorPage';
import {initSiteAnalytics} from '../app/components/analytics';

function ConfiguratorApp() {
  useEffect(() => initSiteAnalytics(), []);
  return <ConfiguratorPage />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfiguratorApp />
  </React.StrictMode>,
);
