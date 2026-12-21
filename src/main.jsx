// React uygulamasını başlatır ve ortak stil dosyalarını yükler.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './studio-theme.css';
import './app-extensions.css'; // EKLENDİ: yeni ekranların stilleri
import './luxe-theme.css'; // EKLENDİ: iki temalı tasarım sistemi
import './platform.css';   // EKLENDİ: Denge Studio platform ekranları (en son yüklenir)

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
