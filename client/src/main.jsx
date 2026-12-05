import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';

import { ThemeProvider } from './context/ThemeContext';
import { LangProvider } from './context/LangContext';
import { ToastProvider } from './context/ToastContext';
import { SettingsProvider } from './context/SettingsContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { NotificationProvider } from './context/NotificationContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <LangProvider>
        <ToastProvider>
          <SettingsProvider>
            <AuthProvider>
              <CartProvider>
                <NotificationProvider>
                  <BrowserRouter>
                    <App />
                  </BrowserRouter>
                </NotificationProvider>
              </CartProvider>
            </AuthProvider>
          </SettingsProvider>
        </ToastProvider>
      </LangProvider>
    </ThemeProvider>
  </React.StrictMode>
);
