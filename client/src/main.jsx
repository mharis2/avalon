import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // first, so that the styles of a screen win over the shared ones
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
