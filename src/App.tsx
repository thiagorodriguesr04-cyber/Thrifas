import { useState, useEffect, useRef, FormEvent } from 'react';
import { Ticket, Raffle } from './types';
import { 
  getTickets, 
  initializeRaffle, 
  reserveTickets,
  subscribeToTickets
} from './lib/dbService';
import RaffleHeader from './components/RaffleHeader';
import TicketGrid from './components/TicketGrid';
import ReservationModal from './components/ReservationModal';
import CheckoutView from './components/CheckoutView';
import AdminPanel from './components/AdminPanel';
import { 
  Shield, 
  Ticket as TicketIcon, 
  AlertTriangle, 
  Flame, 
  RefreshCw, 
  CheckCircle,
  Clock,
  Smartphone,
  Download,
  X,
  Lock
} from 'lucide-react';

// Safe storage helper to avoid crashes in private browsing or embedded iframe contexts
const safeStorage = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn("localStorage.getItem blocked:", e);
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("localStorage.setItem blocked:", e);
    }
  },
  removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("localStorage.removeItem blocked:", e);
    }
  },
  getSessionItem(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch (e) {
      console.warn("sessionStorage.getItem blocked:", e);
      return null;
    }
  },
  setSessionItem(key: string, value: string): void {
    try {
      sessionStorage.setItem(key, value);
    } catch (e) {
      console.warn("sessionStorage.setItem blocked:", e);
    }
  }
};

export default function App() {
  const [isAdminMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === 'true' || window.location.hash.includes('admin');
  });
  const [view, setView] = useState<'selection' | 'checkout' | 'admin'>('selection');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [selectedTickets, setSelectedTickets] = useState<string[]>([]);
  
  // Active reservation info for checkout
  const [activeReservation, setActiveReservation] = useState<{
    ticketIds: string[];
    buyerName: string;
    buyerPhone: string;
    expiresAt: number;
  } | null>(null);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExpiredOpen, setIsExpiredOpen] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);

  // Admin authentication state
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => safeStorage.getSessionItem('rifapro_admin_auth') === 'true');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');

  // Auto-refresh interval ref
  const refreshInterval = useRef<any>(null);

  // PWA & Installation state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallModal, setShowInstallModal] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User response to install: ${outcome}`);
      setDeferredPrompt(null);
    } else {
      // If no native prompt (iOS or already installed/iframe), show step-by-step modal
      setShowInstallModal(true);
    }
  };

  const handleAdminLogin = (e: FormEvent) => {
    e.preventDefault();
    const inputPwd = adminPasswordInput.trim();
    const dbPassword = (raffle?.adminPassword || '').trim();
    
    // Accept either the password stored in Firestore, 'th123', or the system default 'admin123'
    const isValid = (dbPassword && inputPwd === dbPassword) || 
                    (inputPwd === 'th123') || 
                    (inputPwd === 'admin123');

    if (isValid) {
      setIsAdminAuthenticated(true);
      safeStorage.setSessionItem('rifapro_admin_auth', 'true');
      setAdminAuthError('');
      setAdminPasswordInput('');
    } else {
      setAdminAuthError('Senha incorreta. Se necessário, use a senha padrão "th123" ou "admin123".');
    }
  };

  // 1. Initial Load & Seeding
  useEffect(() => {
    async function setupApp() {
      setIsLoading(true);
      try {
        const r = await initializeRaffle();
        setRaffle(r);
        const t = await getTickets();
        setTickets(t);

        // Check search params for admin mode
        const params = new URLSearchParams(window.location.search);
        if (params.get('admin') === 'true') {
          setView('admin');
        } else {
          // Check if there's an active reservation saved in localStorage
          const savedRes = safeStorage.getItem('churrasco_active_reservation');
          if (savedRes) {
            const parsed = JSON.parse(savedRes);
            // Check if it's still valid
            if (parsed.expiresAt > Date.now()) {
              setActiveReservation(parsed);
              setView('checkout');
            } else {
              safeStorage.removeItem('churrasco_active_reservation');
            }
          }
        }
      } catch (e) {
        console.error("Failed to setup app:", e);
      } finally {
        setIsLoading(false);
      }
    }

    setupApp();
  }, []);

  // 2. Setup Real-time Listener to keep tickets lists fresh instantly
  useEffect(() => {
    const unsubscribe = subscribeToTickets((freshTickets) => {
      setTickets(freshTickets);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleManualRefresh = async () => {
    setIsLoading(true);
    try {
      const freshTickets = await getTickets();
      setTickets(freshTickets);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Ticket Selection & Handlers
  const handleToggleTicket = (id: string) => {
    setSelectedTickets((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickSelect = (count: number) => {
    // Filter available tickets
    const available = tickets.filter(t => t.status === 'available' && !selectedTickets.includes(t.id));
    if (available.length === 0) {
      alert("Não há mais bilhetes disponíveis para seleção rápida.");
      return;
    }

    // Shuffle and pick
    const shuffled = [...available].sort(() => 0.5 - Math.random());
    const picked = shuffled.slice(0, Math.min(count, shuffled.length)).map(t => t.id);
    
    setSelectedTickets(prev => [...prev, ...picked]);
  };

  // 4. Reservation Flow
  const handleReserveSubmit = async (name: string, phone: string) => {
    if (!raffle) return;
    setIsSubmitting(true);
    try {
      const result = await reserveTickets(selectedTickets, name, phone);
      if (result.success && result.expiresAt) {
        const newReservation = {
          ticketIds: [...selectedTickets],
          buyerName: name,
          buyerPhone: phone,
          expiresAt: result.expiresAt
        };
        
        setActiveReservation(newReservation);
        // Persist reservation in localStorage in case of page reload
        safeStorage.setItem('churrasco_active_reservation', JSON.stringify(newReservation));
        
        setSelectedTickets([]);
        setIsModalOpen(false);
        setView('checkout');
        
        // Fetch fresh tickets
        const fresh = await getTickets();
        setTickets(fresh);
      } else {
        alert(result.error || "Ocorreu um erro ao reservar os bilhetes.");
      }
    } catch (e: any) {
      alert("Ocorreu uma falha na transação.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTimerExpired = () => {
    safeStorage.removeItem('churrasco_active_reservation');
    setActiveReservation(null);
    setIsExpiredOpen(true);
    setView('selection');
    handleManualRefresh();
  };

  const handlePaymentConfirmedSimulation = () => {
    safeStorage.removeItem('churrasco_active_reservation');
    setActiveReservation(null);
    setIsSuccessOpen(true);
    setView('selection');
    handleManualRefresh();
  };

  const handleBackToSelection = () => {
    safeStorage.removeItem('churrasco_active_reservation');
    setActiveReservation(null);
    setView('selection');
    handleManualRefresh();
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-amber-500 selection:text-neutral-950 pb-20">
      {/* Top Navbar */}
      <header className="border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-xl sticky top-0 z-30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div 
            onClick={() => { if (view !== 'checkout') setView('selection'); }} 
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="p-2 bg-amber-500 text-neutral-950 rounded-xl group-hover:scale-105 transition-transform duration-200">
              <Flame size={18} className="fill-neutral-950" />
            </div>
            <span className="font-black text-lg tracking-tight text-white uppercase">
              TH <span className="text-amber-500">Rifas</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* View Switching buttons only shown if in admin mode or currently viewing admin panel */}
            {(isAdminMode || view === 'admin') && (
              <button
                id="btn-goto-rifa"
                onClick={() => {
                  if (view === 'admin') {
                    setView('selection');
                  } else {
                    window.location.href = window.location.origin + window.location.pathname;
                  }
                }}
                className="bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-neutral-750 text-neutral-300 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95"
              >
                <TicketIcon size={14} /> Área do Cliente (Sair)
              </button>
            )}

            <button
              onClick={handleInstallApp}
              className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 shadow-md shadow-amber-500/10 cursor-pointer"
              title="Instalar como aplicativo no celular"
            >
              <Smartphone size={14} /> <span className="hidden sm:inline">Baixar App</span>
            </button>

            <button
              id="btn-refresh-data"
              onClick={handleManualRefresh}
              disabled={isLoading}
              className="p-2.5 bg-neutral-900 hover:bg-neutral-850 text-neutral-400 hover:text-white rounded-xl transition-all border border-neutral-800 hover:border-neutral-750 active:scale-95 disabled:opacity-50"
              title="Atualizar bilhetes"
            >
              <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 mt-8">
        {isLoading && tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-neutral-400 font-medium text-sm">Carregando dados da rifa...</p>
          </div>
        ) : (
          <>
            {/* VIEW: Selection Grid */}
            {view === 'selection' && raffle && (
              <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
                <RaffleHeader raffle={raffle} tickets={tickets} />
                <TicketGrid
                  tickets={tickets}
                  selectedTickets={selectedTickets}
                  onToggleTicket={handleToggleTicket}
                  onQuickSelect={handleQuickSelect}
                  onReserveClick={() => setIsModalOpen(true)}
                  pricePerTicket={raffle.pricePerTicket}
                />
              </div>
            )}

            {/* VIEW: Checkout view */}
            {view === 'checkout' && raffle && activeReservation && (
              <div className="animate-fade-in">
                <CheckoutView
                  raffle={raffle}
                  reservedTicketIds={activeReservation.ticketIds}
                  buyerName={activeReservation.buyerName}
                  buyerPhone={activeReservation.buyerPhone}
                  expiresAt={activeReservation.expiresAt}
                  onPaymentConfirmed={handlePaymentConfirmedSimulation}
                  onBackToSelection={handleBackToSelection}
                  onExpired={handleTimerExpired}
                />
              </div>
            )}

            {/* VIEW: Admin / Organizer Control Panel */}
            {view === 'admin' && raffle && (
              <div className="max-w-5xl mx-auto animate-fade-in">
                {isAdminAuthenticated ? (
                  <AdminPanel
                    tickets={tickets}
                    raffle={raffle}
                    onRefresh={handleManualRefresh}
                    isLoading={isLoading}
                  />
                ) : (
                  <div className="max-w-md mx-auto bg-neutral-900 border border-neutral-800 rounded-3xl p-8 shadow-2xl space-y-6 text-center">
                    <div className="p-4 bg-amber-500/10 text-amber-500 rounded-full w-16 h-16 flex items-center justify-center mx-auto border border-amber-500/20">
                      <Lock size={32} />
                    </div>
                    
                    <div className="space-y-2">
                      <h2 className="text-xl font-black tracking-tight text-white uppercase">Acesso Restrito</h2>
                      <p className="text-neutral-400 text-xs leading-relaxed">
                        Este painel de gerenciamento é reservado exclusivamente para o organizador da rifa. Por favor, insira a senha de acesso configurada.
                      </p>
                    </div>

                    <form onSubmit={handleAdminLogin} className="space-y-4">
                      <div className="space-y-1.5 text-left">
                        <label className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">Senha do Administrador</label>
                        <input
                          type="password"
                          required
                          placeholder="Digite a senha..."
                          value={adminPasswordInput}
                          onChange={(e) => {
                            setAdminPasswordInput(e.target.value);
                            if (adminAuthError) setAdminAuthError('');
                          }}
                          className="bg-neutral-950 border border-neutral-800 text-white px-4 py-3 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500 font-mono transition-all"
                        />
                      </div>

                      {adminAuthError && (
                        <div className="text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl text-left font-medium animate-pulse">
                          ⚠️ {adminAuthError}
                        </div>
                      )}

                      <div className="flex gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setView('selection')}
                          className="flex-1 bg-neutral-800 hover:bg-neutral-750 text-neutral-300 font-bold text-xs py-3 rounded-xl border border-neutral-700 transition-all cursor-pointer"
                        >
                          Voltar
                        </button>
                        <button
                          type="submit"
                          className="flex-1 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs py-3 rounded-xl transition-all active:scale-95 shadow-lg shadow-amber-500/10 cursor-pointer"
                        >
                          Acessar Painel
                        </button>
                      </div>
                    </form>

                    <div className="text-[10px] text-neutral-500 leading-relaxed pt-2 border-t border-neutral-850">
                      💡 <strong>Senha Padrão Inicial:</strong> Se esta é sua primeira vez acessando ou se você resetou os dados, use a senha padrão <code className="bg-neutral-950 text-amber-500 px-1 py-0.5 rounded font-mono">th123</code>. Você poderá alterá-la para outra de sua preferência dentro das configurações do painel.
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer / Copyright & Admin Access Gateway */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-neutral-900 mt-16 text-center text-neutral-500 text-xs select-none">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} TH Rifas. Todos os direitos reservados.</p>
          <button 
            onClick={() => setView(view === 'admin' ? 'selection' : 'admin')}
            className="flex items-center gap-1.5 hover:text-amber-500 text-neutral-400 font-medium transition-colors cursor-pointer py-1.5 px-3 rounded-lg hover:bg-neutral-900 border border-transparent hover:border-neutral-800"
          >
            <Shield size={14} /> 
            {view === 'admin' ? 'Ver Área do Cliente' : 'Área do Organizador'}
          </button>
        </div>
      </footer>

      {/* MODAL: Enter Name/WhatsApp for reserving */}
      {raffle && (
        <ReservationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          selectedCount={selectedTickets.length}
          totalPrice={selectedTickets.length * raffle.pricePerTicket}
          onConfirm={handleReserveSubmit}
          isSubmitting={isSubmitting}
        />
      )}

      {/* EXPIRED RESIDUAL POPUP NOTIFICATION (Warn users that 5-minutes passed) */}
      {isExpiredOpen && (
        <div className="fixed inset-0 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-neutral-900 border border-neutral-800 w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center space-y-4 relative animate-fade-in">
            <div className="p-4 bg-red-500/10 text-red-500 rounded-full w-16 h-16 flex items-center justify-center mx-auto border border-red-500/20">
              <Clock size={32} className="animate-pulse" />
            </div>
            
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-white">Tempo Esgotado!</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                A sua reserva de <strong className="text-amber-500">20 minutos expirou</strong> antes que o pagamento fosse confirmado. Os seus bilhetes foram liberados automaticamente para outros compradores.
              </p>
            </div>

            <button
              id="btn-close-expired-modal"
              onClick={() => setIsExpiredOpen(false)}
              className="w-full bg-amber-500 hover:bg-amber-400 text-neutral-950 py-3 rounded-xl font-bold text-sm transition-all shadow-lg shadow-amber-500/10"
            >
              Entendido, escolher novos bilhetes
            </button>
          </div>
        </div>
      )}

      {/* SUCCESS POPUP NOTIFICATION (Simulated success) */}
      {isSuccessOpen && (
        <div className="fixed inset-0 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-neutral-900 border border-neutral-800 w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center space-y-4 relative animate-fade-in">
            <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-full w-16 h-16 flex items-center justify-center mx-auto border border-emerald-500/20">
              <CheckCircle size={32} />
            </div>
            
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-white">Pagamento Enviado!</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                Seu pagamento foi enviado para verificação. O organizador irá validar o recebimento do PIX. Você pode acompanhar a situação no Painel.
              </p>
            </div>

            <button
              id="btn-close-success-modal"
              onClick={() => setIsSuccessOpen(false)}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-neutral-950 py-3 rounded-xl font-bold text-sm transition-all"
            >
              Ótimo! Voltar ao início
            </button>
          </div>
        </div>
      )}

      {/* PWA INSTALLATION STEP-BY-STEP MODAL */}
      {showInstallModal && (
        <div className="fixed inset-0 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-neutral-900 border border-neutral-800 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 relative animate-fade-in text-neutral-200">
            <button
              onClick={() => setShowInstallModal(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-all p-1 hover:bg-neutral-800 rounded-lg"
            >
              <X size={18} />
            </button>

            <div className="text-center space-y-2">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-full w-14 h-14 flex items-center justify-center mx-auto border border-amber-500/20">
                <Smartphone size={28} />
              </div>
              <h3 className="text-lg font-bold text-white">Instalar como Aplicativo (PWA)</h3>
              <p className="text-neutral-400 text-xs leading-relaxed">
                Transforme este sistema em um aplicativo completo no seu celular, sem precisar da App Store ou Play Store! É livre de travamentos e funciona em tela cheia.
              </p>
            </div>

            <div className="space-y-4 pt-2 text-xs">
              {/* iOS instructions */}
              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-850 space-y-2">
                <div className="flex items-center gap-2 text-amber-500 font-bold">
                  <span>📱</span> No iPhone (Safari):
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-neutral-300">
                  <li>Abra o link do aplicativo no navegador <strong>Safari</strong>.</li>
                  <li>Clique no botão de <strong>Compartilhar</strong> (ícone de um quadrado com seta para cima).</li>
                  <li>Role a tela para baixo e toque em <strong>"Adicionar à Tela de Início"</strong>.</li>
                </ol>
              </div>

              {/* Android instructions */}
              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-850 space-y-2">
                <div className="flex items-center gap-2 text-amber-500 font-bold">
                  <span>🤖</span> No Android (Google Chrome):
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-neutral-300">
                  <li>Abra o link do aplicativo no navegador <strong>Google Chrome</strong>.</li>
                  <li>Toque nos <strong>três pontinhos</strong> no canto superior direito.</li>
                  <li>Toque em <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.</li>
                </ol>
              </div>

              {/* Important note */}
              <div className="bg-amber-500/5 border border-amber-500/10 p-3.5 rounded-2xl text-[11px] text-amber-500/90 leading-relaxed">
                <strong>💡 Dica de ouro para vendas:</strong> Sempre compartilhe o link direto com seus clientes para abrir no Chrome ou Safari. Evite que eles abram pelo navegador interno do WhatsApp/Instagram para garantir que as funções de pagamento e PIX funcionem sem restrições.
              </div>
            </div>

            <button
              onClick={() => setShowInstallModal(false)}
              className="w-full bg-neutral-800 hover:bg-neutral-750 text-white py-3 rounded-xl font-bold text-xs transition-all border border-neutral-700"
            >
              Fechar Instruções
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
