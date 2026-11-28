import { useState } from 'react';
import { Bot, X, Maximize2, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { ChatThread, useChat } from './Chat';

/** Chatbot flutuante disponível em todas as páginas (carregado sob demanda). */
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const chat = useChat();
  return <>
    {open && <div className="fixed bottom-20 right-3 z-40 flex h-[min(620px,calc(100dvh-7rem))] w-[min(420px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-border bg-bg shadow-2xl animate-pop lg:bottom-24 lg:right-6">
      <div className="flex items-center gap-2 bg-gradient-to-r from-navy to-petrol px-4 py-3 text-white">
        <Bot className="size-5" /><p className="font-bold">Mentor IA</p>
        <div className="ml-auto flex gap-1">
          <button onClick={chat.reset} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Nova conversa"><RotateCcw className="size-4" /></button>
          <Link to="/mentor" onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Abrir em tela cheia"><Maximize2 className="size-4" /></Link>
          <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Fechar"><X className="size-4" /></button>
        </div>
      </div>
      <div className="min-h-0 flex-1"><ChatThread chat={chat} compact /></div>
    </div>}
    <button onClick={() => setOpen((o) => !o)} aria-label="Abrir Mentor IA"
      className="fixed bottom-20 right-4 z-40 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-xl shadow-emerald-900/30 transition hover:scale-105 lg:bottom-6 lg:right-6"
      style={open ? { display: 'none' } : undefined}><Bot className="size-6" /></button>
  </>;
}
