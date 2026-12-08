'use client';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

export function PwaRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator && window.location.hostname !== 'localhost') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);
  return null;
}

export function InstallButton({ className = 'btn-secondary' }: { className?: string }) {
  const [prompt, setPrompt] = useState<any>(null);
  const [standalone, setStandalone] = useState(true);
  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    setStandalone(isStandalone);
    const handler = (e: any) => { e.preventDefault(); setPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);
  if (standalone) return null;
  async function install() {
    if (prompt) { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') setPrompt(null); return; }
    alert('To install ChickenOS:\n\niPhone (Safari): Share button → "Add to Home Screen"\nAndroid (Chrome): Menu (⋮) → "Install app / Add to Home screen"');
  }
  return <button type="button" onClick={install} className={className}><Download size={16} /> Install App</button>;
}
