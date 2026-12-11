import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppProvider } from './context/AppContext';

// Import Modular Stylesheets
import './assets/css/theme.css';
import './assets/css/layout.css';
import './assets/css/components.css';
import './assets/css/modals.css';
import './assets/css/welcome.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>
);
