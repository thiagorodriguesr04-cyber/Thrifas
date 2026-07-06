import { useState, FormEvent } from 'react';
import { Ticket, Raffle } from '../types';
import { 
  getTickets, 
  confirmPayment, 
  cancelReservation, 
  resetAllTickets,
  updateRaffleConfig
} from '../lib/dbService';
import { 
  Users, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  ShieldAlert, 
  Phone, 
  Clock, 
  Database,
  Search,
  Filter,
  Link,
  Copy,
  Settings
} from 'lucide-react';

interface AdminPanelProps {
  tickets: Ticket[];
  raffle: Raffle;
  onRefresh: () => void;
  isLoading: boolean;
}

export default function AdminPanel({
  tickets,
  raffle,
  onRefresh,
  isLoading,
}: AdminPanelProps) {
  const [filterType, setFilterType] = useState<'all' | 'reserved' | 'sold'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // States for raffle configuration form
  const [isEditingRaffle, setIsEditingRaffle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(raffle.title);
  const [editedSubtitle, setEditedSubtitle] = useState(raffle.subtitle);
  const [editedDescription, setEditedDescription] = useState(raffle.description);
  const [editedPrice, setEditedPrice] = useState(raffle.pricePerTicket);
  const [editedPrizeName, setEditedPrizeName] = useState(raffle.prizeName);
  const [editedPrizeDescription, setEditedPrizeDescription] = useState(raffle.prizeDescription);
  const [editedPixKey, setEditedPixKey] = useState(raffle.pixKey);
  const [editedPixReceiverName, setEditedPixReceiverName] = useState(raffle.pixReceiverName);
  const [editedPixCity, setEditedPixCity] = useState(raffle.pixCity);
  const [editedPixPaymentLink, setEditedPixPaymentLink] = useState(raffle.pixPaymentLink || 'https://nubank.com.br/cobrar/aupe43/6a4ae210-fe24-4aff-a4d8-214e79136e49');
  const [editedAdminPassword, setEditedAdminPassword] = useState(raffle.adminPassword || 'th123');
  const [editedImageUrl, setEditedImageUrl] = useState(raffle.imageUrl);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
 
  const handleSaveRaffleConfig = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      await updateRaffleConfig({
        title: editedTitle,
        subtitle: editedSubtitle,
        description: editedDescription,
        pricePerTicket: Number(editedPrice),
        prizeName: editedPrizeName,
        prizeDescription: editedPrizeDescription,
        pixKey: editedPixKey,
        pixReceiverName: editedPixReceiverName,
        pixCity: editedPixCity,
        pixPaymentLink: editedPixPaymentLink,
        adminPassword: editedAdminPassword,
        imageUrl: editedImageUrl,
      });
      alert("Configurações da rifa atualizadas com sucesso!");
      setIsEditingRaffle(false);
      onRefresh();
    } catch (err) {
      console.error("Error saving raffle config:", err);
      alert("Falha ao salvar as configurações.");
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Filter and search logic
  const filteredTickets = tickets.filter((t) => {
    // Type Filter
    if (filterType === 'reserved' && t.status !== 'reserved') return false;
    if (filterType === 'sold' && t.status !== 'sold') return false;

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const numMatch = t.number.toLowerCase().includes(q);
      const nameMatch = t.buyerName?.toLowerCase().includes(q) || false;
      const phoneMatch = t.buyerPhone?.includes(q) || false;
      return numMatch || nameMatch || phoneMatch;
    }

    return true;
  });

  const handleConfirmPay = async (id: string) => {
    try {
      await confirmPayment([id]);
      onRefresh();
    } catch (e) {
      console.error("Error confirming payment:", e);
      alert("Falha ao confirmar pagamento.");
    }
  };

  const handleCancelReserve = async (id: string) => {
    if (window.confirm(`Deseja realmente cancelar a reserva do bilhete #${id}?`)) {
      try {
        await cancelReservation([id]);
        onRefresh();
      } catch (e) {
        console.error("Error canceling reservation:", e);
        alert("Falha ao cancelar reserva.");
      }
    }
  };

  const handleResetRaffle = async () => {
    const confirm = window.confirm(
      "ATENÇÃO: Isso irá apagar todas as vendas e reservas e resetar todos os 100 bilhetes da rifa para 'Disponível'. Deseja continuar?"
    );
    if (confirm) {
      setIsResetting(true);
      try {
        await resetAllTickets(100);
        onRefresh();
        alert("Rifa resetada com sucesso!");
      } catch (e) {
        console.error("Error resetting raffle:", e);
        alert("Falha ao resetar rifa.");
      } finally {
        setIsResetting(false);
      }
    }
  };

  // Group active reservations by buyer for easier tracking
  const reservationsGrouped = tickets.reduce((acc: any[], current) => {
    if (current.status === 'reserved' && current.buyerName) {
      const existing = acc.find(
        (a) => a.name === current.buyerName && a.phone === current.buyerPhone
      );
      if (existing) {
        existing.ticketIds.push(current.id);
        // Take the earliest expiration
        if (current.expiresAt && current.expiresAt < existing.expiresAt) {
          existing.expiresAt = current.expiresAt;
        }
      } else {
        acc.push({
          name: current.buyerName,
          phone: current.buyerPhone,
          ticketIds: [current.id],
          expiresAt: current.expiresAt || 0,
        });
      }
    }
    return acc;
  }, []);

  const formatTimeLeft = (expiresAt: number) => {
    const diff = expiresAt - Date.now();
    if (diff <= 0) return 'Expirado';
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="space-y-6">
      {/* Admin Panel Header Banner */}
      <div className="bg-amber-500 text-neutral-950 p-6 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <ShieldAlert size={24} /> Painel de Controle do Organizador
          </h2>
          <p className="text-neutral-900 text-xs md:text-sm font-semibold">
            Gerencie reservas, confirme recebimentos de PIX e controle o sorteio.
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="bg-neutral-950 text-white hover:bg-neutral-900 font-bold text-xs px-4.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            Atualizar Dados
          </button>
          
          <button
            onClick={handleResetRaffle}
            disabled={isResetting}
            className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
          >
            <Database size={14} />
            {isResetting ? 'Resetando...' : 'Zerar Rifa'}
          </button>
        </div>
      </div>

      {/* Compartilhar Links Helper */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <h3 className="text-white font-bold text-base flex items-center gap-2 border-b border-neutral-800 pb-2">
          <Link size={18} className="text-amber-500" /> Links Oficiais da Rifa
        </h3>
        <p className="text-xs text-neutral-400 leading-relaxed">
          Utilize estes links para divulgar a rifa para seus clientes ou acessar o painel de administração. <strong>Atenção:</strong> Não adicione caminhos como <code className="text-amber-400 font-mono bg-neutral-950 px-1.5 py-0.5 rounded border border-neutral-800">/admin</code> ou <code className="text-amber-400 font-mono bg-neutral-950 px-1.5 py-0.5 rounded border border-neutral-800">/clientes</code> na barra de endereço, pois isso causará erro de página não encontrada. Use exatamente os links abaixo:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* Link dos Clientes */}
          <div className="bg-neutral-950 border border-neutral-850 p-4 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <span className="text-[10px] font-extrabold text-amber-500 uppercase tracking-widest block">Link para Clientes (Comprar Bilhetes)</span>
              <p className="text-xs text-neutral-400 mt-1">Este é o link público que você deve enviar para os seus clientes escolherem os números.</p>
            </div>
            <div className="flex gap-2 items-center">
              <input 
                type="text" 
                readOnly 
                value={window.location.origin} 
                className="bg-neutral-900 border border-neutral-800 text-neutral-300 px-3 py-2 rounded-xl text-xs flex-1 font-mono focus:outline-none"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.origin);
                  alert("Link dos clientes copiado com sucesso!");
                }}
                className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs px-3.5 py-2 rounded-xl transition-all active:scale-95 flex items-center gap-1.5 shrink-0"
              >
                <Copy size={13} /> Copiar
              </button>
            </div>
          </div>

          {/* Link do Administrador */}
          <div className="bg-neutral-950 border border-neutral-850 p-4 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <span className="text-[10px] font-extrabold text-amber-500 uppercase tracking-widest block">Link do Painel do Administrador (Apenas Você)</span>
              <p className="text-xs text-neutral-400 mt-1">Guarde este link com você para acessar este painel diretamente de qualquer dispositivo.</p>
            </div>
            <div className="flex gap-2 items-center">
              <input 
                type="text" 
                readOnly 
                value={`${window.location.origin}/?admin=true`} 
                className="bg-neutral-900 border border-neutral-800 text-neutral-300 px-3 py-2 rounded-xl text-xs flex-1 font-mono focus:outline-none"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/?admin=true`);
                  alert("Link do painel de administração copiado com sucesso!");
                }}
                className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs px-3.5 py-2 rounded-xl transition-all active:scale-95 flex items-center gap-1.5 shrink-0"
              >
                <Copy size={13} /> Copiar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Configurações da Rifa Card */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="flex justify-between items-center border-b border-neutral-800 pb-2">
          <h3 className="text-white font-bold text-base flex items-center gap-2">
            <Settings size={18} className="text-amber-500" /> Configurações do Sistema (Customização / Marca Branca)
          </h3>
          <button
            onClick={() => setIsEditingRaffle(!isEditingRaffle)}
            className="bg-neutral-850 hover:bg-neutral-800 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl border border-neutral-750 transition-all active:scale-95"
          >
            {isEditingRaffle ? 'Fechar Editor' : 'Abrir Editor de Rifa'}
          </button>
        </div>

        {!isEditingRaffle ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs text-neutral-400">
            <div>
              <span className="font-bold text-neutral-300 block">Título Atual:</span>
              <span className="text-white font-semibold">{raffle.title}</span>
            </div>
            <div>
              <span className="font-bold text-neutral-300 block">Preço por Bilhete:</span>
              <span className="text-amber-500 font-bold">R$ {raffle.pricePerTicket.toFixed(2)}</span>
            </div>
            <div>
              <span className="font-bold text-neutral-300 block">Chave PIX cadastrada:</span>
              <span className="font-mono text-neutral-300">{raffle.pixKey}</span>
            </div>
            <div className="overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="font-bold text-neutral-300 block">Link de Pagamento:</span>
              <span className="font-mono text-neutral-300">{raffle.pixPaymentLink || 'Usando fallback'}</span>
            </div>
            <div>
              <span className="font-bold text-neutral-300 block">Imagens da Rifa:</span>
              <span className="text-neutral-300">{raffle.imageUrl.includes('drill') ? '🛠️ Kit Ferramentas' : '🔥 Kit Churrasco'}</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveRaffleConfig} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Título da Rifa</label>
                <input
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  required
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Subtítulo / Slogan</label>
                <input
                  type="text"
                  value={editedSubtitle}
                  onChange={(e) => setEditedSubtitle(e.target.value)}
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold text-neutral-300 block">Descrição Principal</label>
                <textarea
                  value={editedDescription}
                  onChange={(e) => setEditedDescription(e.target.value)}
                  rows={2}
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Nome do Prêmio Principal</label>
                <input
                  type="text"
                  value={editedPrizeName}
                  onChange={(e) => setEditedPrizeName(e.target.value)}
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Preço por Bilhete (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editedPrice}
                  onChange={(e) => setEditedPrice(Number(e.target.value))}
                  required
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold text-neutral-300 block">Descrição Detalhada do Prêmio (O que o ganhador leva)</label>
                <textarea
                  value={editedPrizeDescription}
                  onChange={(e) => setEditedPrizeDescription(e.target.value)}
                  rows={2}
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Chave PIX para Recebimento</label>
                <input
                  type="text"
                  value={editedPixKey}
                  onChange={(e) => setEditedPixKey(e.target.value)}
                  required
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500 font-mono"
                  placeholder="CNPJ, Celular, CPF ou E-mail"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Nome do Beneficiário do PIX</label>
                <input
                  type="text"
                  value={editedPixReceiverName}
                  onChange={(e) => setEditedPixReceiverName(e.target.value)}
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Cidade do Beneficiário</label>
                <input
                  type="text"
                  value={editedPixCity}
                  onChange={(e) => setEditedPixCity(e.target.value)}
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Link de Pagamento Automático PIX (Nubank/MercadoPago)</label>
                <input
                  type="text"
                  value={editedPixPaymentLink}
                  onChange={(e) => setEditedPixPaymentLink(e.target.value)}
                  placeholder="https://nubank.com.br/cobrar/..."
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Senha do Painel do Organizador</label>
                <input
                  type="text"
                  value={editedAdminPassword}
                  onChange={(e) => setEditedAdminPassword(e.target.value)}
                  required
                  placeholder="Defina uma senha de acesso"
                  className="bg-neutral-950 border border-neutral-800 text-white px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-300 block">Escolha a Imagem Temática da Rifa</label>
                <select
                  value={editedImageUrl}
                  onChange={(e) => setEditedImageUrl(e.target.value)}
                  className="bg-neutral-950 border border-neutral-800 text-neutral-300 px-3.5 py-2.5 rounded-xl text-xs w-full focus:outline-none focus:border-amber-500"
                >
                  <option value="/src/assets/images/premium_barbecue_1783268188549.jpg">🔥 Kit Churrasco Gourmet Premium</option>
                  <option value="/src/assets/images/drill_kit_raffle_1783279782495.jpg">🛠️ Kit Furadeiras & Ferramentas (Drill Kit)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-800">
              <button
                type="button"
                onClick={() => setIsEditingRaffle(false)}
                className="bg-neutral-800 hover:bg-neutral-750 text-neutral-300 font-bold text-xs px-4 py-2 rounded-xl border border-neutral-700 transition-all"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSavingConfig}
                className="bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs px-4 py-2 rounded-xl transition-all active:scale-95 disabled:opacity-50"
              >
                {isSavingConfig ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Grid of details: active reservations */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6">
        <h3 className="text-white font-bold text-base mb-4 flex items-center gap-2 border-b border-neutral-850 pb-2">
          <Clock size={18} className="text-amber-500" /> Reservas Pendentes Ativas (Aguardando PIX)
        </h3>

        {reservationsGrouped.length === 0 ? (
          <div className="text-center py-10 text-neutral-500 text-sm">
            Nenhuma reserva ativa no momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 text-xs uppercase tracking-wider">
                  <th className="py-3 px-4 font-bold">Comprador</th>
                  <th className="py-3 px-4 font-bold">Contato (WhatsApp)</th>
                  <th className="py-3 px-4 font-bold">Bilhetes</th>
                  <th className="py-3 px-4 font-bold">Expira Em</th>
                  <th className="py-3 px-4 text-right font-bold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {reservationsGrouped.map((res: any, idx: number) => (
                  <tr key={idx} className="border-b border-neutral-850 hover:bg-neutral-950/20">
                    <td className="py-3.5 px-4 font-bold text-white">{res.name}</td>
                    <td className="py-3.5 px-4 text-neutral-300 font-mono">
                      <a 
                        href={`https://wa.me/${(() => {
                          const clean = res.phone.replace(/\D/g, '');
                          if (clean.length === 10 || clean.length === 11) {
                            return `55${clean}`;
                          }
                          return clean;
                        })()}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-amber-400 hover:underline flex items-center gap-1"
                      >
                        <Phone size={12} /> {res.phone}
                      </a>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {res.ticketIds.map((id: string) => (
                          <span key={id} className="bg-amber-500/10 text-amber-500 font-bold px-2 py-0.5 rounded text-xs border border-amber-500/20">
                            #{id}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-amber-500 font-mono font-bold">
                      {formatTimeLeft(res.expiresAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={async () => {
                          if (window.confirm(`Confirmar pagamento dos bilhetes: ${res.ticketIds.join(', ')}?`)) {
                            await confirmPayment(res.ticketIds);
                            onRefresh();
                          }
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition-all"
                      >
                        <CheckCircle2 size={12} /> Aprovar Pago
                      </button>
                      <button
                        onClick={async () => {
                          if (window.confirm(`Cancelar reserva e liberar bilhetes: ${res.ticketIds.join(', ')}?`)) {
                            await cancelReservation(res.ticketIds);
                            onRefresh();
                          }
                        }}
                        className="bg-neutral-850 hover:bg-red-950/30 text-neutral-400 hover:text-red-500 font-bold text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition-all border border-neutral-800"
                      >
                        <XCircle size={12} /> Liberar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Grid of all ticket statuses */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-850 pb-4 mb-4">
          <h3 className="text-white font-bold text-base flex items-center gap-2">
            <Users size={18} className="text-emerald-500" /> Lista Geral de Bilhetes
          </h3>
          
          <div className="flex flex-wrap gap-2">
            {/* Filter buttons */}
            <div className="bg-neutral-950 border border-neutral-800 p-1 rounded-xl flex">
              <button
                onClick={() => setFilterType('all')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${filterType === 'all' ? 'bg-amber-500 text-neutral-950' : 'text-neutral-400 hover:text-white'}`}
              >
                Todos
              </button>
              <button
                onClick={() => setFilterType('reserved')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${filterType === 'reserved' ? 'bg-amber-500 text-neutral-950' : 'text-neutral-400 hover:text-white'}`}
              >
                Reservados
              </button>
              <button
                onClick={() => setFilterType('sold')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${filterType === 'sold' ? 'bg-amber-500 text-neutral-950' : 'text-neutral-400 hover:text-white'}`}
              >
                Pagos
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-neutral-500">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="Nº ou nome do comprador"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-neutral-950 border border-neutral-800 text-white pl-8 pr-4 py-1.5 rounded-xl text-xs focus:outline-none focus:border-amber-500 w-44 transition-all"
              />
            </div>
          </div>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="text-center py-10 text-neutral-500 text-sm">
            Nenhum bilhete corresponde aos critérios de busca.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredTickets.map((t) => {
              const isReserved = t.status === 'reserved';
              const isSold = t.status === 'sold';
              
              let cardBg = "bg-neutral-950/40 border-neutral-850";
              let labelColor = "text-neutral-400";
              
              if (isSold) {
                cardBg = "bg-red-950/10 border-red-900/20";
                labelColor = "text-red-400";
              } else if (isReserved) {
                cardBg = "bg-amber-500/5 border-amber-500/20";
                labelColor = "text-amber-500";
              }

              return (
                <div key={t.id} className={`p-4 border rounded-2xl flex items-center justify-between gap-3 ${cardBg}`}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-white">#{t.number}</span>
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                        t.status === 'available' 
                          ? 'bg-neutral-800 text-neutral-400' 
                          : t.status === 'reserved' 
                          ? 'bg-amber-500/10 text-amber-500' 
                          : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {t.status === 'available' ? 'Livre' : t.status === 'reserved' ? 'Reservado' : 'Pago'}
                      </span>
                    </div>

                    {(isReserved || isSold) && (
                      <div className="mt-1">
                        <div className="text-xs font-bold text-white leading-tight">{t.buyerName}</div>
                        <div className="text-[10px] text-neutral-400 font-mono mt-0.5">{t.buyerPhone}</div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    {isReserved && (
                      <>
                        <button
                          onClick={() => handleConfirmPay(t.id)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] px-2.5 py-1.5 rounded-lg tracking-wider transition-all"
                        >
                          APROVAR
                        </button>
                        <button
                          onClick={() => handleCancelReserve(t.id)}
                          className="bg-neutral-900 hover:bg-red-950/20 text-neutral-400 hover:text-red-500 font-bold text-[10px] px-2.5 py-1.5 rounded-lg border border-neutral-800 transition-all"
                        >
                          LIBERAR
                        </button>
                      </>
                    )}

                    {isSold && (
                      <button
                        onClick={() => handleCancelReserve(t.id)}
                        className="bg-neutral-900 hover:bg-red-950/20 text-neutral-400 hover:text-red-500 font-bold text-[10px] px-2.5 py-1.5 rounded-lg border border-neutral-800 transition-all"
                      >
                        DEVOLVER
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
