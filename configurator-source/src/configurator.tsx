import React, {useEffect} from 'react';
import ReactDOM from 'react-dom/client';
import {ConfiguratorPage} from '../app/components/ConfiguratorPage';
import {initSiteAnalytics} from '../app/components/analytics';

const planHash = location.hash.startsWith('#plan=') ? location.hash : '';
if (planHash) history.replaceState(history.state, '', location.pathname + location.search);

function ConfiguratorApp() {
  useEffect(() => {if (!planHash) return initSiteAnalytics();}, []);
  return <ConfiguratorPage planHash={planHash} />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfiguratorApp />
  </React.StrictMode>,
);
