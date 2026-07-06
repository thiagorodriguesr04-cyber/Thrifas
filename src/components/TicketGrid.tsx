import { Ticket } from '../types';
import { User, Check, Lock, Sparkles } from 'lucide-react';

interface TicketGridProps {
  tickets: Ticket[];
  selectedTickets: string[];
  onToggleTicket: (id: string) => void;
  onQuickSelect: (count: number) => void;
  onReserveClick: () => void;
  pricePerTicket: number;
}

export default function TicketGrid({
  tickets,
  selectedTickets,
  onToggleTicket,
  onQuickSelect,
  onReserveClick,
  pricePerTicket,
}: TicketGridProps) {
  const totalPrice = selectedTickets.length * pricePerTicket;

  return (
    <div className="space-y-6">
      {/* Legend / Legenda */}
      <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl flex flex-wrap justify-center items-center gap-6 text-xs font-semibold text-neutral-300">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-neutral-850 border-2 border-neutral-750" />
          <span>Disponível</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-amber-500 border-2 border-amber-400" />
          <span>Selecionado</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-amber-500/20 border-2 border-amber-500/50 flex items-center justify-center text-amber-500">
            <Lock size={10} />
          </div>
          <span>Reservado (20 min)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-red-950/40 border-2 border-red-800/60 flex items-center justify-center text-red-500">
            <Check size={10} />
          </div>
          <span>Pago / Vendido</span>
        </div>
      </div>

      {/* Quick Select Buttons / Compra Expressa */}
      <div className="bg-neutral-900/50 border border-neutral-800 p-5 rounded-2xl">
        <h3 className="text-neutral-300 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Sparkles size={14} className="text-amber-400" /> Escolha Rápida (Sorte)
        </h3>
        <div className="grid grid-cols-4 gap-2.5">
          {[3, 5, 10, 20].map((qty) => (
            <button
              key={qty}
              id={`quick-select-${qty}`}
              onClick={() => onQuickSelect(qty)}
              className="py-2.5 px-3 bg-neutral-900 hover:bg-amber-500 hover:text-neutral-950 text-neutral-300 border border-neutral-800 hover:border-amber-400 rounded-xl font-bold text-sm transition-all duration-200 active:scale-95"
            >
              +{qty}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Ticket Numbers */}
      <div className="bg-neutral-900 border border-neutral-800 p-6 rounded-3xl">
        <h3 className="text-neutral-400 text-xs font-bold uppercase tracking-wider mb-4">
          Selecione seus Bilhetes
        </h3>
        
        <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2.5">
          {tickets.map((ticket) => {
            const isSelected = selectedTickets.includes(ticket.id);
            const isReserved = ticket.status === 'reserved';
            const isSold = ticket.status === 'sold';
            
            let btnClass = "";
            let content = ticket.number;
            let icon = null;

            if (isSold) {
              btnClass = "bg-red-950/20 border-red-900/40 text-red-600 cursor-not-allowed";
              icon = <Check size={11} className="absolute bottom-1 right-1" />;
            } else if (isReserved) {
              btnClass = "bg-amber-500/10 border-amber-500/30 text-amber-500/60 cursor-not-allowed";
              icon = <Lock size={10} className="absolute bottom-1 right-1 text-amber-500/40" />;
            } else if (isSelected) {
              btnClass = "bg-amber-500 text-neutral-950 border-amber-400 font-black shadow-lg shadow-amber-500/10 scale-105";
            } else {
              btnClass = "bg-neutral-950 hover:bg-neutral-800 hover:border-neutral-700 text-neutral-300 border-neutral-850 active:scale-95";
            }

            return (
              <button
                key={ticket.id}
                id={`ticket-${ticket.id}`}
                disabled={isSold || isReserved}
                onClick={() => onToggleTicket(ticket.id)}
                className={`relative h-12 w-full border rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-150 ${btnClass}`}
                title={
                  isSold 
                    ? `Pago por ${ticket.buyerName || 'Comprador'}` 
                    : isReserved 
                    ? `Reservado por ${ticket.buyerName || 'Comprador'}` 
                    : `Disponível #${ticket.number}`
                }
              >
                <span>{content}</span>
                {icon}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating Bottom Action Bar if tickets are selected */}
      {selectedTickets.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-xl bg-neutral-950/90 backdrop-blur-xl border border-neutral-800 px-6 py-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4 z-40 animate-slide-up">
          <div>
            <div className="text-neutral-400 text-xs font-semibold">
              {selectedTickets.length} {selectedTickets.length === 1 ? 'bilhete selecionado' : 'bilhetes selecionados'}
            </div>
            <div className="text-amber-500 font-extrabold text-xl">
              {totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <div className="text-[10px] text-neutral-400 font-medium">
              Garantia de 20 minutos na reserva!
            </div>
          </div>
          
          <button
            id="btn-reserve-tickets"
            onClick={onReserveClick}
            className="bg-amber-500 hover:bg-amber-400 active:scale-95 text-neutral-950 px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-amber-500/20 transition-all duration-200"
          >
            Reservar Bilhetes
          </button>
        </div>
      )}
    </div>
  );
}
