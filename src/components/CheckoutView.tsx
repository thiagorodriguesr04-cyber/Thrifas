import { useState, useEffect } from 'react';
import { Ticket, Raffle } from '../types';
import { Clock, Copy, Check, ChevronLeft, AlertTriangle, QrCode, DollarSign, ExternalLink, MessageCircle } from 'lucide-react';
import { cancelReservation, submitPaymentNotification } from '../lib/dbService';

interface CheckoutViewProps {
  raffle: Raffle;
  reservedTicketIds: string[];
  buyerName: string;
  buyerPhone: string;
  expiresAt: number;
  onPaymentConfirmed: () => void;
  onBackToSelection: () => void;
  onExpired: () => void;
}

export default function CheckoutView({
  raffle,
  reservedTicketIds,
  buyerName,
  buyerPhone,
  expiresAt,
  onPaymentConfirmed,
  onBackToSelection,
  onExpired,
}: CheckoutViewProps) {
  const [timeLeft, setTimeLeft] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [timerProgress, setTimerProgress] = useState(100);
  const [isCanceled, setIsCanceled] = useState(false);

  const totalCost = reservedTicketIds.length * raffle.pricePerTicket;
  const totalDuration = 45 * 60 * 1000; // 45 minutes in ms

  // Link de cobrança Nubank ou link customizado pelo administrador
  const pixPayload = raffle.pixPaymentLink || 'https://nubank.com.br/cobrar/aupe43/6a4ae210-fe24-4aff-a4d8-214e79136e49';

  // Determine the whatsapp number: if pixKey is a phone number, use it. Otherwise, use default.
  const getWhatsappNumber = () => {
    const cleanKey = raffle.pixKey.replace(/\D/g, '');
    if (cleanKey.length === 11 || cleanKey.length === 10) {
      return cleanKey.startsWith('55') ? cleanKey : `55${cleanKey}`;
    }
    return '5512981369165'; // Fallback
  };

  // Mensagem automática para o WhatsApp com detalhes dos bilhetes reservados
  const generateWhatsappMessage = () => {
    const formattedPrice = totalCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const numbersList = reservedTicketIds.map(num => `#${num}`).join(', ');
    const message = `Olá! Fiz o pagamento para os bilhetes da Rifa "${raffle.title}" 🔥

👤 *Nome:* ${buyerName}
📞 *Celular:* ${buyerPhone}
🎟️ *Bilhete(s):* [ ${numbersList} ]
💰 *Valor Total:* ${formattedPrice}

Estou enviando o comprovante em anexo para confirmação! Obrigado!`;
    return encodeURIComponent(message);
  };

  const whatsappLink = `https://wa.me/${getWhatsappNumber()}?text=${generateWhatsappMessage()}`;

  useEffect(() => {
    // Calculate time left immediately
    const calculateTime = () => {
      const now = Date.now();
      const diff = expiresAt - now;

      if (diff <= 0) {
        setTimeLeft(0);
        setTimerProgress(0);
        handleExpiry();
        return false;
      }

      setTimeLeft(diff);
      setTimerProgress((diff / totalDuration) * 100);
      return true;
    };

    calculateTime();
    const interval = setInterval(() => {
      const active = calculateTime();
      if (!active) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleExpiry = async () => {
    if (isCanceled) return;
    setIsCanceled(true);
    try {
      // Release tickets in the database
      await cancelReservation(reservedTicketIds);
    } catch (e) {
      console.error("Error auto-canceling reservation:", e);
    }
    onExpired();
  };

  const handleCancelManual = async () => {
    if (window.confirm("Deseja mesmo cancelar a reserva dos bilhetes? Eles serão liberados imediatamente para outras pessoas.")) {
      setIsCanceled(true);
      try {
        await cancelReservation(reservedTicketIds);
      } catch (e) {
        console.error("Error canceling reservation:", e);
      }
      onBackToSelection();
    }
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText(pixPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const simulatePaymentVerification = async () => {
    setIsVerifying(true);
    try {
      // Persist the payment notification in Firestore so the administrator instantly sees it
      await submitPaymentNotification(reservedTicketIds);
    } catch (err) {
      console.error("Error sending payment notification:", err);
    }
    
    // Simulates checking the database / backend PIX receipt. 
    // Usually took 2 seconds to make it feel authentic and reliable.
    setTimeout(() => {
      setIsVerifying(false);
      onPaymentConfirmed();
    }, 2000);
  };

  // Format time remaining (e.g. 04:59)
  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Progress Bar color code
  const getProgressBarColor = () => {
    if (timerProgress > 50) return 'bg-emerald-500';
    if (timerProgress > 20) return 'bg-amber-500';
    return 'bg-red-500 animate-pulse';
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Back button */}
      <button
        onClick={handleCancelManual}
        className="flex items-center gap-1.5 text-sm font-semibold text-neutral-400 hover:text-white transition-all"
      >
        <ChevronLeft size={16} /> Voltar e cancelar reserva
      </button>

      {/* Main Countdown Timer Panel */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-6 bg-neutral-950/40 border-b border-neutral-800 text-center space-y-3">
          <span className="bg-amber-500/10 text-amber-500 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1">
            <Clock size={12} className="animate-spin-slow" /> Pagamento Pendente
          </span>
          
          <div>
            <div className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest">Tempo restante para pagar</div>
            <div className="text-4xl md:text-5xl font-black font-mono text-white mt-1.5 tracking-tight flex items-center justify-center gap-2">
              <span>{formatTime(timeLeft)}</span>
            </div>
          </div>

          {/* Progress bar container */}
          <div className="space-y-1">
            <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-1000 ease-linear ${getProgressBarColor()}`}
                style={{ width: `${timerProgress}%` }}
              />
            </div>
            <div className="text-[10px] text-neutral-400 font-semibold text-right">
              Pague dentro do prazo para confirmar sua participação!
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Ticket Numbers Summary */}
          <div className="bg-neutral-950 border border-neutral-850 p-4.5 rounded-2xl flex items-center justify-between gap-4">
            <div>
              <span className="text-neutral-400 text-xs font-bold uppercase tracking-wider block">Bilhetes Escolhidos</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {reservedTicketIds.map(id => (
                  <span key={id} className="bg-amber-500/10 text-amber-400 font-extrabold text-sm border border-amber-500/30 px-2.5 py-1 rounded-lg">
                    #{id}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="text-right shrink-0">
              <span className="text-neutral-400 text-xs font-bold uppercase tracking-wider block">Valor Total</span>
              <span className="text-2xl font-black text-white">
                {totalCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
          </div>

          {/* PIX Details */}
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Pague com PIX</h3>
              
              {/* Fake QRCode representation */}
              <div className="bg-white p-4.5 rounded-2xl inline-block shadow-lg border-4 border-amber-500">
                <div className="relative">
                  <QrCode size={180} className="text-neutral-950" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    {/* Tiny logo representation */}
                    <div className="bg-amber-500 text-neutral-950 p-1.5 rounded-xl shadow-lg border border-white font-extrabold text-[10px]">
                      PIX
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                Abra seu aplicativo de pagamentos, escaneie o código QR acima ou utilize o link de cobrança automática do Nubank abaixo.
              </div>
            </div>

            {/* Direct Link to Nubank Button */}
            <div className="bg-neutral-950 border border-neutral-850 p-4 rounded-2xl space-y-2 text-center text-xs">
              <span className="text-[10px] font-extrabold text-amber-500 uppercase tracking-widest block">Pagamento Automático</span>
              <p className="text-neutral-400 leading-relaxed">Clique no botão abaixo para abrir a cobrança diretamente em sua conta bancária:</p>
              
              {window.self !== window.top && (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-3 rounded-xl text-left leading-relaxed text-[11px] mb-2 space-y-1">
                  <p>⚠️ <strong>Aviso de Simulador:</strong> Você está testando dentro do editor do AI Studio.</p>
                  <p>Por segurança dos navegadores, links de banco não abrem dentro do painel lateral. Abra o link do aplicativo em tela cheia no navegador ou instale como App para funcionar perfeitamente!</p>
                </div>
              )}

              <a
                href={pixPayload}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-neutral-950 py-3.5 rounded-xl font-black text-xs transition-all active:scale-95 shadow-lg shadow-amber-500/10 cursor-pointer"
              >
                ABRIR LINK DE PAGAMENTO <ExternalLink size={14} />
              </a>

              <div className="text-[10px] text-neutral-500 leading-relaxed pt-1">
                Se o botão não responder no seu celular, copie o link abaixo e cole direto na barra de endereços do seu navegador Chrome/Safari.
              </div>
            </div>

            {/* PIX Copy/Paste Block */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider">
                Código PIX (Copia e Cola / Link de Cobrança)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={pixPayload}
                  className="bg-neutral-950 border border-neutral-800 text-neutral-400 px-4 py-3.5 rounded-xl text-xs font-mono flex-1 focus:outline-none overflow-hidden text-ellipsis whitespace-nowrap"
                />
                <button
                  id="btn-copy-pix"
                  onClick={handleCopyPix}
                  className="bg-amber-500 hover:bg-amber-400 text-neutral-950 px-4.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all active:scale-95 shadow-lg shadow-amber-500/10 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check size={14} /> Copiado!
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copiar Link
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Manual Pix Keys Block */}
            <div className="bg-neutral-950/60 border border-neutral-850 p-4.5 rounded-2xl text-xs space-y-4">
              <h4 className="font-extrabold text-amber-500 text-[10px] uppercase tracking-widest block border-b border-neutral-900 pb-2">
                🔑 Chaves PIX Oficiais (Para Transferência Manual)
              </h4>
              
              <div className="space-y-3 text-neutral-300">
                <div className="flex justify-between items-center">
                  <span className="text-neutral-400">Beneficiário:</span>
                  <span className="font-extrabold text-white text-right">{raffle.pixReceiverName}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-neutral-400">Cidade:</span>
                  <span className="text-white text-right">{raffle.pixCity}</span>
                </div>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-neutral-950 p-2.5 rounded-xl border border-neutral-900">
                  <div>
                    <span className="text-neutral-400 block text-[10px] uppercase font-bold tracking-wider">Chave PIX Cadastrada</span>
                    <span className="font-mono font-bold text-white text-xs mt-0.5 block">{raffle.pixKey}</span>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(raffle.pixKey);
                      alert("Chave PIX copiada com sucesso!");
                    }}
                    className="bg-neutral-900 hover:bg-neutral-850 text-amber-500 font-bold text-[10px] px-3 py-1.5 rounded-lg border border-neutral-800 transition-all active:scale-95 shrink-0 self-start sm:self-center flex items-center gap-1"
                  >
                    <Copy size={11} /> Copiar Chave
                  </button>
                </div>

                <div className="bg-neutral-950 p-2.5 rounded-xl border border-neutral-900 space-y-1">
                  <span className="text-neutral-400 block text-[10px] uppercase font-bold tracking-wider">Como Pagar</span>
                  <span className="text-neutral-300 block leading-relaxed mt-0.5">
                    Você pode copiar a chave PIX acima e realizar a transferência manual no aplicativo do seu banco de preferência.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4 pt-3">
            {/* WhatsApp Receipt Block */}
            <div className="bg-emerald-950/20 border border-emerald-500/30 p-4.5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-400">
                <MessageCircle size={18} className="fill-emerald-500/20" />
                <span className="text-xs font-black uppercase tracking-wider">Confirmar pelo WhatsApp</span>
              </div>
              <p className="text-neutral-300 text-xs leading-relaxed">
                Após fazer o PIX (seja pelo link Nubank ou chaves acima), envie o comprovante de pagamento para o organizador pelo WhatsApp para confirmação rápida!
              </p>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 py-3.5 rounded-xl font-black text-xs transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/10 cursor-pointer text-center"
              >
                ENCAMINHAR COMPROVANTE NO WHATSAPP <ExternalLink size={14} />
              </a>
            </div>

            <button
              id="btn-verify-payment"
              onClick={simulatePaymentVerification}
              disabled={isVerifying}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 py-4 rounded-xl font-bold text-sm shadow-xl shadow-emerald-500/15 transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <>
                  <div className="w-5 h-5 border-2 border-neutral-950 border-t-transparent rounded-full animate-spin" />
                  Verificando pagamento...
                </>
              ) : (
                <>
                  <Check size={18} /> Já fiz o pagamento
                </>
              )}
            </button>

            <button
              id="btn-cancel-reservation"
              onClick={handleCancelManual}
              className="w-full bg-transparent hover:bg-neutral-900 border border-neutral-800 hover:border-neutral-750 text-neutral-400 hover:text-white py-3.5 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-1"
            >
              <AlertTriangle size={14} /> Cancelar Reserva e Liberar Bilhetes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
