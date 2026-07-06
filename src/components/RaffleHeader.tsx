import { Ticket, Raffle } from '../types';
import { 
  Flame, 
  Clock, 
  Ticket as TicketIcon, 
  AlertTriangle, 
  Instagram, 
  MessageCircle, 
  CheckCircle2, 
  Sparkles, 
  HelpCircle,
  TrendingUp
} from 'lucide-react';
import barbecueImage from '../assets/images/premium_barbecue_1783268188549.jpg';
import drillImage from '../assets/images/drill_kit_raffle_1783279782495.jpg';

interface RaffleHeaderProps {
  raffle: Raffle;
  tickets: Ticket[];
}

export default function RaffleHeader({ raffle, tickets }: RaffleHeaderProps) {
  const total = tickets.length;
  const available = tickets.filter((t) => t.status === 'available').length;
  const reserved = tickets.filter((t) => t.status === 'reserved').length;
  const sold = tickets.filter((t) => t.status === 'sold').length;

  const availablePct = total > 0 ? (available / total) * 100 : 0;
  const reservedPct = total > 0 ? (reserved / total) * 100 : 0;
  const soldPct = total > 0 ? (sold / total) * 100 : 0;

  const kitItems = [
    { name: "1 Churrasqueira Pequena", desc: "Perfeita para grelhados rápidos e práticos" },
    { name: "5 Cervejas Heineken Long Neck 330ml", desc: "Gelada e de altíssima qualidade" },
    { name: "1 Peça de Carne Friboi (Contra Filé)", desc: "Carne reservada bovina suculenta sem osso" },
    { name: "1 Pacote de Pão de Alho Tradicional", desc: "Santa Massa delicioso e congelado" },
    { name: "1 Coca-Cola Original 2 Litros", desc: "Sabor original para acompanhar" },
    { name: "1 Saco de Carvão Vegetal 5kg", desc: "Acendimento rápido e alta durabilidade" },
  ];

  const currentImage = raffle.imageUrl.includes('drill') ? drillImage : barbecueImage;
  const isDefaultBarbecue = !raffle.imageUrl.includes('drill') && raffle.title.toLowerCase().includes('churrasco');
  
  const itemsToRender = isDefaultBarbecue 
    ? kitItems 
    : raffle.prizeDescription.split(/[,;\n]+/).map(item => ({ 
        name: item.trim(), 
        desc: "Item oficial incluso no prêmio sorteado" 
      })).filter(item => item.name);

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-neutral-900 border border-neutral-800 p-6 rounded-3xl">
        <div className="flex items-center gap-4">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-red-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-amber-500/10 shrink-0">
            🔥
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="bg-amber-500 text-neutral-950 text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                TH RIFAS
              </span>
            </div>
            <h2 className="text-lg font-black text-white tracking-tight">{raffle.title}</h2>
            <p className="text-xs text-neutral-400 font-medium">{raffle.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://wa.me/5512981369165"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/20 transition-all active:scale-95"
          >
            <MessageCircle size={14} /> WhatsApp: (12) 98136-9165
          </a>
        </div>
      </div>

      {/* Main Feature Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Image, Info and Title (7 cols) */}
        <div className="lg:col-span-7 bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col justify-between">
          <div className="relative h-64 md:h-80 w-full overflow-hidden shrink-0">
            <img
              src={currentImage}
              alt={raffle.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover brightness-75 scale-105 hover:scale-100 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-900/30 to-transparent" />
            
            {/* Badges */}
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <span className="bg-amber-500 text-neutral-950 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-lg">
                <Flame size={14} className="animate-pulse" /> Sorteio Ativo
              </span>
              <span className="bg-neutral-950/85 backdrop-blur-md text-white px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 border border-neutral-800">
                <TicketIcon size={14} /> {total} Bilhetes (01 a 100)
              </span>
              <span className="bg-amber-500 text-neutral-950 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1 shadow-lg animate-pulse">
                🎟️ R$ 10,00 cada
              </span>
            </div>

            {/* Title Overlay */}
            <div className="absolute bottom-6 left-6 right-6">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className="bg-amber-500 text-neutral-950 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest shadow-md">
                  TH RIFAS
                </span>
                <span className="text-amber-500 font-extrabold text-xs uppercase tracking-widest flex items-center gap-1">
                  <Sparkles size={12} className="animate-pulse" /> {raffle.subtitle}
                </span>
              </div>
              <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight drop-shadow-md uppercase">
                {raffle.title.replace('Rifa ', '')}
              </h1>
              <p className="text-neutral-300 text-sm mt-1.5 drop-shadow-sm font-medium">
                Você escolhe o prêmio que quer levar para casa!
              </p>
            </div>
          </div>

          {/* Winner choices banner */}
          <div className="p-6 bg-gradient-to-r from-amber-500/10 to-red-500/10 border-t border-neutral-800 space-y-4">
            <h3 className="text-neutral-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              💡 VOCÊ ESCOLHE, O PRÊMIO É SEU!
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-neutral-950/60 border border-amber-500/30 p-4.5 rounded-2xl relative overflow-hidden group hover:border-amber-500/60 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition-all" />
                <span className="block text-amber-500 font-black text-sm tracking-widest uppercase mb-1">OPÇÃO 1</span>
                <span className="block text-white font-extrabold text-lg">🏆 PRÊMIO COMPLETO</span>
                <p className="text-neutral-400 text-xs mt-1 leading-relaxed">
                  Leve o Kit Churrasco Gourmet Premium completo para a sua casa.
                </p>
              </div>

              <div className="bg-neutral-950/60 border border-emerald-500/30 p-4.5 rounded-2xl relative overflow-hidden group hover:border-emerald-500/60 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-all" />
                <span className="block text-emerald-400 font-black text-sm tracking-widest uppercase mb-1">OPÇÃO 2</span>
                <span className="block text-white font-extrabold text-lg">💸 PIX DE R$ 400,00</span>
                <p className="text-neutral-400 text-xs mt-1 leading-relaxed">
                  Receba o valor de R$ 400,00 diretamente na sua conta bancária na hora.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: O Kit Contém list & Progress Stats (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* VALOR DA RIFA PANEL */}
          <div className="bg-gradient-to-r from-amber-500 to-amber-600 rounded-3xl p-6 text-neutral-950 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
            <div className="flex justify-between items-center relative z-10">
              <div>
                <span className="block text-[11px] font-extrabold uppercase tracking-widest opacity-80">Valor do Bilhete</span>
                <span className="block text-4xl font-black tracking-tight mt-1">
                  R$ {raffle.pricePerTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="block text-xs font-bold opacity-75 mt-0.5">Participe e concorra! 🔥</span>
              </div>
              <div className="bg-neutral-950/15 p-3 rounded-2xl border border-white/20 shadow-inner">
                <TicketIcon size={32} className="text-neutral-950" />
              </div>
            </div>
          </div>

          {/* O Kit Contem Panel */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-amber-500/10 to-transparent rounded-full blur-2xl" />
            
            <h3 className="text-amber-500 font-black text-sm tracking-wider uppercase mb-4 pb-2 border-b border-neutral-800 flex items-center gap-2">
              🔥 O KIT CONTÉM:
            </h3>

            <div className="space-y-3.5">
              {itemsToRender.map((item, idx) => (
                <div key={idx} className="flex gap-3 items-start group">
                  <div className="mt-0.5 p-1 bg-amber-500/10 text-amber-500 rounded-lg group-hover:bg-amber-500/20 transition-all">
                    <CheckCircle2 size={14} className="shrink-0" />
                  </div>
                  <div>
                    <span className="block text-neutral-100 font-bold text-sm tracking-tight leading-none group-hover:text-amber-400 transition-all">
                      {item.name}
                    </span>
                    <span className="block text-neutral-400 text-[11px] mt-0.5 font-medium leading-none">
                      {item.desc}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real-time Sales Metrics & Progress */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-neutral-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp size={14} className="text-emerald-500" /> Progresso das Vendas
              </span>
              <span className="text-amber-400 text-xs font-extrabold tracking-wider">{sold} / {total} Pago ({Math.round(soldPct)}%)</span>
            </div>

            {/* Progress segment bar */}
            <div className="h-2.5 w-full bg-neutral-800 rounded-full overflow-hidden flex border border-neutral-950">
              <div style={{ width: `${soldPct}%` }} className="bg-emerald-500 h-full transition-all duration-500" title="Pago" />
              <div style={{ width: `${reservedPct}%` }} className="bg-amber-500 h-full transition-all duration-500" title="Reservado" />
              <div style={{ width: `${availablePct}%` }} className="bg-neutral-700 h-full transition-all duration-500" title="Livre" />
            </div>

            {/* Quick Stats Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center pt-1.5">
              <div className="bg-neutral-950 border border-neutral-850 p-2.5 rounded-xl hover:border-neutral-700 transition-colors">
                <span className="block text-xl font-black text-emerald-400 leading-none">{available}</span>
                <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider block mt-1">Livre</span>
              </div>
              <div className="bg-neutral-950 border border-neutral-850 p-2.5 rounded-xl hover:border-neutral-700 transition-colors">
                <span className="block text-xl font-black text-amber-500 leading-none">{reserved}</span>
                <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider block mt-1">Reservado</span>
              </div>
              <div className="bg-neutral-950 border border-neutral-850 p-2.5 rounded-xl hover:border-neutral-700 transition-colors">
                <span className="block text-xl font-black text-neutral-300 leading-none">{sold}</span>
                <span className="text-[9px] uppercase font-bold text-neutral-400 tracking-wider block mt-1">Pago</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* 20-Minute Timer Warning Banner (Extremely Clear Layout Accent) */}
      <div className="bg-amber-500/10 border border-amber-500/20 px-6 py-4 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-md">
        <div className="p-3 bg-amber-500/20 text-amber-500 rounded-2xl shrink-0">
          <Clock size={24} className="animate-spin-slow" />
        </div>
        <div className="flex-1">
          <h3 className="text-amber-400 font-extrabold text-sm uppercase tracking-wider flex items-center gap-1.5">
            <AlertTriangle size={15} /> REGRA AUTOMÁTICA DE RESERVA: EXPIRANDO EM 20 MINUTOS!
          </h3>
          <p className="text-neutral-300 text-xs md:text-sm mt-0.5 leading-relaxed">
            Ao escolher seus bilhetes, eles ficarão guardados por no máximo <strong className="text-amber-400">20 minutos</strong> aguardando confirmação do PIX. Se não for pago dentro do tempo, eles <strong className="text-white">são liberados automaticamente</strong> no sistema!
          </p>
        </div>
      </div>

      {/* Trust elements from Flyer */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-neutral-900 border border-neutral-800 px-4 py-3.5 rounded-2xl text-center space-y-1">
          <span className="block text-amber-500 text-xs font-bold uppercase tracking-wider">🔒 Compra Segura</span>
          <span className="block text-[10px] text-neutral-400">Ambiente 100% verificado</span>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 px-4 py-3.5 rounded-2xl text-center space-y-1">
          <span className="block text-amber-500 text-xs font-bold uppercase tracking-wider">📹 Sorteio ao Vivo</span>
          <span className="block text-[10px] text-neutral-400">Total transparência</span>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 px-4 py-3.5 rounded-2xl text-center space-y-1">
          <span className="block text-amber-500 text-xs font-bold uppercase tracking-wider">📣 Divulgação</span>
          <span className="block text-[10px] text-neutral-400">Nas redes sociais / WhatsApp</span>
        </div>
      </div>
    </div>
  );
}
