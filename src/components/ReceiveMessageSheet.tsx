import { useState } from 'react';
import { X } from 'lucide-react';
import { type Contact, isDisconnectedNumber } from '../shared/messaging.ts';

interface ReceiveMessageSheetProps {
  contacts: Contact[];
  onClose: () => void;
  onSimulateIncoming: (payload: {
    senderNumber: string;
    senderName: string;
    body: string;
  }) => Promise<void>;
}

export function ReceiveMessageSheet({
  contacts,
  onClose,
  onSimulateIncoming,
}: ReceiveMessageSheetProps) {
  const connectedContacts = contacts.filter((c) => !c.isDisconnected);
  const [senderNumber, setSenderNumber] = useState(
    connectedContacts[0]?.phoneNumber || '+40 722 418 903'
  );
  const [senderName, setSenderName] = useState(connectedContacts[0]?.name || 'Elena Ionescu');
  const [body, setBody] = useState('Salut! Ești disponibil acum pentru un apel rapid?');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSelectContact = (contact: Contact) => {
    setSenderNumber(contact.phoneNumber);
    setSenderName(contact.name);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (isDisconnectedNumber(senderNumber)) {
      setError('Numerele 7000 și 7001 nu sunt conectate la mesagerie și nu pot trimite sau primi mesaje.');
      return;
    }
    if (!senderNumber.trim() || !body.trim()) {
      setError('Completează numărul expeditorului și textul mesajului.');
      return;
    }
    setSubmitting(true);
    try {
      await onSimulateIncoming({
        senderNumber: senderNumber.trim(),
        senderName: senderName.trim(),
        body: body.trim(),
      });
      onClose();
    } catch {
      setError('Nu am putut livra mesajul primit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receive-sheet-title"
    >
      <div className="w-full sm:max-w-md bg-white dark:bg-zinc-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
        <div className="w-10 h-1.5 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200/70 dark:border-zinc-800">
          <h3
            id="receive-sheet-title"
            className="text-base font-semibold text-zinc-950 dark:text-white"
          >
            Primește mesaj pe telefon
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
              Alege expeditor rapid
            </p>
            <div className="flex flex-wrap gap-2">
              {connectedContacts.map((c) => {
                const active = senderNumber === c.phoneNumber;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectContact(c)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                      active
                        ? 'bg-[#007AFF] text-white'
                        : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Număr expeditor
              </span>
              <input
                type="text"
                value={senderNumber}
                onChange={(e) => {
                  setSenderNumber(e.target.value);
                  setError('');
                }}
                placeholder="+40 7xx xxx xxx"
                className="mt-1 w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-950 dark:text-white font-mono-num focus:outline-2 focus:outline-[#007AFF]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Nume afișat
              </span>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Ex: Andrei"
                className="mt-1 w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-950 dark:text-white focus:outline-2 focus:outline-[#007AFF]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Mesaj primit
            </span>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-950 dark:text-white resize-none focus:outline-2 focus:outline-[#007AFF]"
            />
          </label>

          {error && (
            <p className="text-xs text-[#FF3B30] font-medium">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-11 rounded-xl text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-semibold disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {submitting ? 'Se livrează…' : 'Trimite către telefon'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
