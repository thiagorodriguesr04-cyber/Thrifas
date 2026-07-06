import React, { useState } from 'react';
import { X, User, Phone, Clock, AlertCircle } from 'lucide-react';

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  totalPrice: number;
  onConfirm: (name: string, phone: string) => void;
  isSubmitting: boolean;
}

export default function ReservationModal({
  isOpen,
  onClose,
  selectedCount,
  totalPrice,
  onConfirm,
  isSubmitting,
}: ReservationModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Por favor, digite seu nome completo.');
      return;
    }
    if (name.trim().split(' ').length < 2) {
      setError('Por favor, digite nome e sobrenome.');
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
      setError('Por favor, insira um número de WhatsApp válido.');
      return;
    }

    onConfirm(name, phone);
  };

  return (
    <div className="fixed inset-0 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-neutral-900 border border-neutral-800 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative animate-fade-in">
        {/* Header */}
        <div className="p-6 border-b border-neutral-800 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Quase lá! Reserve seus bilhetes</h2>
            <p className="text-neutral-400 text-xs mt-0.5">Informe seus dados para contato</p>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-750 p-2 rounded-xl transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Summary Box */}
          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-neutral-400 block">Bilhetes Selecionados</span>
              <span className="text-sm font-bold text-white">{selectedCount}x números</span>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold text-neutral-400 block">Valor Total</span>
              <span className="text-lg font-black text-amber-500">
                {totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
          </div>

          {/* Inputs */}
          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Nome Completo (Nome e Sobrenome)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-neutral-500">
                  <User size={16} />
                </span>
                <input
                  type="text"
                  placeholder="Ex: João Silva"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 hover:border-neutral-700 focus:border-amber-500 text-white pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 transition-all"
                  required
                />
              </div>
            </div>

            {/* WhatsApp Phone */}
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                WhatsApp / Celular
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-neutral-500">
                  <Phone size={16} />
                </span>
                <input
                  type="tel"
                  placeholder="Ex: (11) 99999-9999"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 hover:border-neutral-700 focus:border-amber-500 text-white pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 transition-all"
                  required
                />
              </div>
            </div>
          </div>

          {/* Expiration Note */}
          <div className="flex gap-2.5 bg-neutral-950/50 border border-neutral-850 p-3.5 rounded-xl text-xs text-neutral-400">
            <Clock size={16} className="text-amber-500 shrink-0 mt-0.5" />
            <p>
              Ao prosseguir, seus bilhetes ficarão reservados por exatamente <strong className="text-amber-500">20 minutos</strong>. Se o pagamento não for realizado nesse prazo, os números serão liberados.
            </p>
          </div>

          {error && (
            <div className="flex gap-2 bg-red-950/20 border border-red-900/40 p-3 rounded-xl text-xs text-red-400 items-center">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            id="btn-confirm-reservation"
            disabled={isSubmitting}
            className="w-full bg-amber-500 hover:bg-amber-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 py-3.5 rounded-xl font-bold text-sm shadow-lg shadow-amber-500/10 transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
          >
            {isSubmitting ? 'Reservando...' : 'Confirmar Reserva e Pagar'}
          </button>
        </form>
      </div>
    </div>
  );
}
