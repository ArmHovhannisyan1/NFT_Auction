import { useState } from 'react';

type CreateCollectionFormProps = {
  onCreate: (name: string, symbol: string) => void;
};

export function CreateCollectionForm({ onCreate }: CreateCollectionFormProps) {
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');

  return (
    <form className="mt-6" onSubmit={(event) => {
      event.preventDefault();
      if (name && symbol) onCreate(name, symbol);
    }}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className="min-w-0 text-sm font-semibold">
          Collection name
          <input
            type="text"
            className="mt-2 w-full rounded-sm border border-rule bg-paper px-3 py-3 font-normal placeholder:text-muted"
            placeholder="e.g. Orbit Studies"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
        </label>
        <label className="min-w-0 text-sm font-semibold">
          Symbol
          <input
            type="text"
            className="mt-2 w-full rounded-sm border border-rule bg-paper px-3 py-3 font-normal placeholder:text-muted"
            placeholder="e.g. ORBIT"
            value={symbol}
            onChange={e => setSymbol(e.target.value)}
            required
          />
        </label>
      </div>
      <button type="submit" className="action mt-6" disabled={!name || !symbol}>
        Create collection
      </button>
    </form>
  );
}
