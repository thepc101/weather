import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './styles/base.css';
import './styles/background.css';
import './styles/sidebar.css';
import './styles/forecast.css';
import './styles/cards.css';
import './styles/overlays.css';
import './styles/detail.css';
import './styles/map.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
