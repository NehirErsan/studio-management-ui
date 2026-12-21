// React uygulamasını başlatır ve ortak stil dosyalarını yükler.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './studio-theme.css';
import './app-extensions.css'; // EKLENDİ: yeni ekranların stilleri

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
