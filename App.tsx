import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Package,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle
} from 'lucide-react';
import { CATALOGUE, CatalogueItem, getSavingsZar } from './lib/catalogue';
import {
  SALON_RULES,
  calculateDepositZar,
  canCancelOrReschedule,
  formatSastDate,
  generateReference,
  generateTimeSlots,
  getSastNow,
  validateBookingDate
} from './lib/rules';

interface BookingRecord {
  reference: string;
  customerName: string;
  itemId: string;
  itemName: string;
  priceZar: number;
  depositZar: number;
  date: string;
  time: string;
  status: 'Confirmed' | 'Cancelled';
  createdAt: string;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  quickPrompts?: { label: string; action: string }[];
  showCalendar?: boolean;
}

const STORAGE_KEYS = {
  BOOKINGS: 'vaultbot_bookings_v5',
};

export default function App() {
  const [bookings, setBookings] = useState<BookingRecord[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
    return raw ? JSON.parse(raw) : [];
  });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Booking & Management States
  const [selectedItem, setSelectedItem] = useState<CatalogueItem>(CATALOGUE[0]);
  const [bookingDate, setBookingDate] = useState<string>('');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => getSastNow());
  const [rescheduleRef, setRescheduleRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initial Boot Greeting
  useEffect(() => {
    setMessages([
      {
        id: 'init',
        sender: 'bot',
        text: 'Welcome to VaultBot – The Beauty Vault. Your Beauty. Your Time. Your Vault. How may I assist your beauty ritual today?',
        quickPrompts: [
          { label: '✨ Browse services', action: 'services' },
          { label: '📦 Explore packages', action: 'packages' },
          { label: '📅 Book an appointment', action: 'book' },
          { label: '🔍 Manage booking by reference', action: 'lookup_prompt' },
          { label: 'ℹ️ Salon info', action: 'info' },
        ],
      },
    ]);
  }, []);

  const addBotMessage = (
    text: string,
    quickPrompts?: { label: string; action: string }[],
    showCalendar?: boolean
  ) => {
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, sender: 'bot', text, quickPrompts, showCalendar },
    ]);
  };

  const addUserMessage = (text: string) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, sender: 'user', text }]);
  };

  const handleAction = (action: string, label: string) => {
    addUserMessage(label);

    if (action === 'menu') {
      addBotMessage('Main Menu — what would you like to explore?', [
        { label: '✨ Browse services', action: 'services' },
        { label: '📦 Explore packages', action: 'packages' },
        { label: '📅 Book an appointment', action: 'book' },
        { label: '🔍 Manage booking by reference', action: 'lookup_prompt' },
        { label: 'ℹ️ Salon info', action: 'info' },
      ]);
    } else if (action === 'services') {
      const servicePrompts = CATALOGUE.filter((c) => c.type === 'service').map((s) => ({
        label: `${s.name} (R${s.priceZar})`,
        action: `select_item:${s.id}`,
      }));
      servicePrompts.push({ label: '« Back to Main Menu', action: 'menu' });
      addBotMessage('Here are our individual luxury treatments. Click any treatment below to view details & book:', servicePrompts);
    } else if (action === 'packages') {
      const pkgPrompts = CATALOGUE.filter((c) => c.type === 'package').map((p) => {
        const savings = getSavingsZar(p);
        return {
          label: `${p.name} — R${p.priceZar} (Save R${savings})`,
          action: `select_item:${p.id}`,
        };
      });
      pkgPrompts.push({ label: '« Back to Main Menu', action: 'menu' });
      addBotMessage('Here are our curated Beauty Vault packages with exclusive combo savings:', pkgPrompts);
    } else if (action === 'book') {
      setRescheduleRef(null);
      const allPrompts = CATALOGUE.map((c) => ({
        label: `${c.type === 'package' ? '📦' : '✨'} ${c.name} — R${c.priceZar} (${c.durationMins}m)`,
        action: `select_item:${c.id}`,
      }));
      addBotMessage('Select the treatment or package you would like to book:', allPrompts);
    } else if (action.startsWith('select_item:')) {
      const itemId = action.split(':')[1];
      const found = CATALOGUE.find((c) => c.id === itemId);
      if (found) {
        setSelectedItem(found);
        const savings = getSavingsZar(found);
        addBotMessage(
          `🌸 **${found.name}**

• **Price:** R${found.priceZar}${found.originalPriceZar ? ` (Was R${found.originalPriceZar}, Save R${savings})` : ''}
• **Duration:** ${found.durationMins} mins
• **Description:** ${found.description}
• **Conditions:** ${found.conditions}

Please select your preferred date from the live calendar below (Open Mon–Sat, up to 30 days ahead):`,
          [{ label: '« Back to Menu', action: 'menu' }],
          true
        );
      }
    } else if (action.startsWith('date:')) {
      const dt = action.split(':')[1];
      const validation = validateBookingDate(dt);
      if (!validation.valid) {
        addBotMessage(`⚠️ ${validation.reason} Please select a valid date (Monday–Saturday):`);
        return;
      }
      setBookingDate(dt);
      const slots = generateTimeSlots(selectedItem.durationMins);
      const timePrompts = slots.map((slot) => ({
        label: `⏰ ${slot} SAST`,
        action: `time:${slot}`,
      }));
      timePrompts.push({ label: '« Back to Calendar', action: `select_item:${selectedItem.id}` });
      addBotMessage(`Date selected: **${dt}**. Now choose a 30-minute appointment time (09:00–21:00 SAST):`, timePrompts);
    } else if (action.startsWith('time:')) {
      const tm = action.split(':')[1];
      addBotMessage(
        `📋 **Booking Summary Review**

• **Treatment:** ${selectedItem.name}
• **Date & Time:** ${bookingDate} at ${tm} SAST
• **Duration:** ${selectedItem.durationMins} mins
• **Total Price:** R${selectedItem.priceZar.toFixed(2)}
• **30% Deposit Due Now (Simulated):** R${calculateDepositZar(selectedItem.priceZar).toFixed(2)}

Would you like to pay the simulated deposit and confirm?`,
        [
          { label: '✅ Confirm & Pay 30% Deposit', action: `confirm:${tm}` },
          { label: '❌ Cancel / Start Over', action: 'menu' },
        ]
      );
    } else if (action.startsWith('confirm:')) {
      const tm = action.split(':')[1];
      if (rescheduleRef) {
        setBookings((prev) =>
          prev.map((b) => (b.reference === rescheduleRef ? { ...b, date: bookingDate, time: tm } : b))
        );
        const ref = rescheduleRef;
        setRescheduleRef(null);
        addBotMessage(
          `🎉 **Booking Rescheduled Successfully!**

Your Booking Reference **${ref}** is now updated to **${bookingDate} at ${tm} SAST**.`,
          [
            { label: '🔍 Manage this booking', action: `inspect:${ref}` },
            { label: '✨ Main Menu', action: 'menu' },
          ]
        );
        return;
      }

      const newRef = generateReference('VB');
      const newBooking: BookingRecord = {
        reference: newRef,
        customerName: 'Valued Client',
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        priceZar: selectedItem.priceZar,
        depositZar: calculateDepositZar(selectedItem.priceZar),
        date: bookingDate,
        time: tm,
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
      };
      setBookings((prev) => [newBooking, ...prev]);
      addBotMessage(
        `🎉 **Booking Confirmed Successfully!**

Your unique Booking Reference is **${newRef}**.

Save this reference! You can use it anytime to view, reschedule, or cancel your appointment.`,
        [
          { label: `🔍 Manage Booking (${newRef})`, action: `inspect:${newRef}` },
          { label: '✨ Main Menu', action: 'menu' },
        ]
      );
    } else if (action === 'lookup_prompt') {
      addBotMessage('Please type your unique booking reference number (e.g. VB-XXXXXX) into the chat input below, or select from your recent active bookings below:', bookings.length > 0 ? bookings.map(b => ({ label: `${b.reference} (${b.itemName})`, action: `inspect:${b.reference}` })) : undefined);
    } else if (action.startsWith('inspect:')) {
      const ref = action.split(':')[1];
      const target = bookings.find((b) => b.reference === ref);
      if (!target) {
        addBotMessage(`⚠️ No booking found with reference **${ref}**.`);
        return;
      }
      addBotMessage(
        `📋 **Booking Details (${target.reference})**

• **Treatment:** ${target.itemName}
• **Client:** ${target.customerName}
• **Date & Time:** ${target.date} at ${target.time} SAST
• **Deposit Paid:** R${target.depositZar.toFixed(2)} (Non-refundable)
• **Status:** **${target.status}**`,
        target.status === 'Confirmed'
          ? [
              { label: '📅 Change Date / Reschedule', action: `reschedule_init:${target.reference}` },
              { label: '❌ Cancel Booking', action: `cancel:${target.reference}` },
              { label: '« Main Menu', action: 'menu' },
            ]
          : [{ label: '« Main Menu', action: 'menu' }]
      );
    } else if (action.startsWith('reschedule_init:')) {
      const ref = action.split(':')[1];
      const target = bookings.find((b) => b.reference === ref);
      if (!target) return;
      if (!canCancelOrReschedule(target.date, target.time)) {
        addBotMessage(`⚠️ Rescheduling for booking ${ref} is blocked. Salon policy requires at least 24 hours notice.`);
        return;
      }
      setRescheduleRef(ref);
      const item = CATALOGUE.find((c) => c.id === target.itemId) || CATALOGUE[0];
      setSelectedItem(item);
      addBotMessage(
        `📅 Rescheduling booking **${ref}** (${item.name}). Please select your new date from the live calendar below:`,
        [{ label: '« Cancel Reschedule', action: `inspect:${ref}` }],
        true
      );
    } else if (action.startsWith('cancel:')) {
      const ref = action.split(':')[1];
      const target = bookings.find((b) => b.reference === ref);
      if (!target) return;
      if (!canCancelOrReschedule(target.date, target.time)) {
        addBotMessage(`⚠️ Cancellation for booking ${ref} is blocked. Salon policy requires at least 24 hours notice.`);
        return;
      }
      setBookings((prev) =>
        prev.map((b) => (b.reference === ref ? { ...b, status: 'Cancelled' } : b))
      );
      addBotMessage(`Booking **${ref}** has been cancelled successfully. Per salon policy, your 30% deposit is non-refundable.`, [
        { label: '✨ Main Menu', action: 'menu' },
      ]);
    } else if (action === 'info') {
      addBotMessage(
        `ℹ️ **The Beauty Vault — Salon Information**

• **Hours:** Mon–Sat 09:00–21:00 SAST (Closed Sundays).
• **Location:** Suite 402, The Vault Quarter, Kloof Street, Cape Town.
• **Policies:** 30% non-refundable deposit required; 24h notice required for changes.`,
        [{ label: '✨ Main Menu', action: 'menu' }]
      );
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    addUserMessage(text);

    const upperText = text.toUpperCase();
    if (upperText.startsWith('VB-') || bookings.some((b) => b.reference.toUpperCase() === upperText)) {
      handleAction(`inspect:${upperText}`, `Lookup ${upperText}`);
      return;
    }

    const lower = text.toLowerCase();
    if (lower.includes('package')) handleAction('packages', text);
    else if (lower.includes('service') || lower.includes('facial') || lower.includes('nail') || lower.includes('massage') || lower.includes('lash')) handleAction('services', text);
    else if (lower.includes('book')) handleAction('book', text);
    else if (lower.includes('hour') || lower.includes('info') || lower.includes('location')) handleAction('info', text);
    else {
      addBotMessage('I didn’t quite catch that. You can type your reference number to manage a booking or choose an option below:', [
        { label: '✨ Browse services', action: 'services' },
        { label: '📦 Explore packages', action: 'packages' },
        { label: '📅 Book appointment', action: 'book' },
        { label: '🔍 Manage booking', action: 'lookup_prompt' },
      ]);
    }
  };

  const renderLiveCalendar = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<div key={`pad-${i}`} className="h-9 w-9" />);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dtObj = new Date(year, month, d);
      const dateStr = formatSastDate(dtObj);
      const validation = validateBookingDate(dateStr);
      const isClosedSunday = dtObj.getDay() === 0;

      days.push(
        <button
          key={dateStr}
          disabled={!validation.valid}
          onClick={() => handleAction(`date:${dateStr}`, `Selected Date: ${dateStr}`)}
          className={`h-9 w-9 rounded-xl text-xs font-semibold flex items-center justify-center transition ${
            validation.valid
              ? 'bg-neutral-900 hover:bg-pink-600 hover:text-white border border-pink-900/40 text-neutral-200 shadow-sm'
              : 'bg-neutral-950 text-neutral-600 cursor-not-allowed border border-neutral-900 line-through'
          }`}
          title={isClosedSunday ? 'Closed on Sundays' : ''}
        >
          {d}
        </button>
      );
    }

    return (
      <div className="p-4 rounded-2xl bg-neutral-900 border border-pink-900/40 max-w-sm space-y-3 shadow-lg my-2">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              const prev = new Date(calendarMonth);
              prev.setMonth(prev.getMonth() - 1);
              setCalendarMonth(prev);
            }}
            className="p-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-neutral-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-pink-400">
            {calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={() => {
              const next = new Date(calendarMonth);
              next.setMonth(next.getMonth() + 1);
              setCalendarMonth(next);
            }}
            className="p-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-neutral-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-neutral-400 font-medium">
          <span>Su</span>
          <span>Mo</span>
          <span>Tu</span>
          <span>We</span>
          <span>Th</span>
          <span>Fr</span>
          <span>Sa</span>
        </div>

        <div className="grid grid-cols-7 gap-1 justify-items-center">{days}</div>
        <p className="text-[10px] text-neutral-400 text-center"> Sundays closed • Up to 30 days ahead</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col max-w-4xl mx-auto border-x border-pink-950/40 shadow-2xl font-sans">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-neutral-950/95 backdrop-blur border-b border-pink-900/30 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-pink-400 to-pink-600 text-neutral-950 font-black text-xl flex items-center justify-center shadow">
            V
          </div>
          <div>
            <h1 className="font-bold tracking-wide text-base text-white">VaultBot</h1>
            <p className="text-xs text-pink-400">Your Beauty. Your Time. Your Vault.</p>
          </div>
        </div>

        <button
          onClick={() => handleAction('menu', 'Main menu')}
          className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-pink-900/40 text-xs font-semibold flex items-center gap-2 transition text-pink-300"
        >
          <LayoutGrid className="w-4 h-4 text-pink-400" />
          Main menu
        </button>
      </header>

      {/* Chat Stream */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-3">
            <div className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.sender === 'user'
                    ? 'bg-pink-600 text-white shadow'
                    : 'bg-neutral-900 border border-pink-900/30 text-neutral-200 shadow-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>

            {msg.showCalendar && renderLiveCalendar()}

            {msg.quickPrompts && msg.quickPrompts.length > 0 && (
              <div className="flex flex-wrap gap-2 pl-2">
                {msg.quickPrompts.map((qp, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAction(qp.action, qp.label)}
                    className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-pink-600 hover:text-white border border-pink-900/40 hover:border-pink-500 text-xs font-medium text-pink-300 transition shadow-sm flex items-center gap-1.5"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </main>

      {/* Chat Input */}
      <form
        onSubmit={handleSendChat}
        className="sticky bottom-0 bg-neutral-950 border-t border-pink-900/30 p-3 sm:p-4 flex gap-2"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder='Type booking ref (e.g. VB-K7X9W2) or prompt...'
          className="flex-1 bg-neutral-900 border border-pink-900/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pink-500"
        />
        <button
          type="submit"
          className="px-5 py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-medium flex items-center justify-center transition shadow"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
