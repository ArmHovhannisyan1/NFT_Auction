import { useState } from 'react';

type CreateCollectionFormProps = {
  onCreate: (name: string, symbol: string) => void;
};

export function CreateCollectionForm({ onCreate }: CreateCollectionFormProps) {
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  return (
    <div className="border border-rule bg-[#fcfbf6] p-6 rounded-sm">
      <h3 className="text-lg font-medium">Create New Collection</h3>
      <div className="mt-2 space-y-2">
        <input
          type="text"
          className="w-full rounded-sm border border-rule bg-paper px-3 py-3"
          aria-label="Collection name" placeholder="Collection name"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          type="text"
          className="w-full rounded-sm border border-rule bg-paper px-3 py-3"
          aria-label="Collection symbol" placeholder="Symbol (e.g., NFT)"
          value={symbol}
          onChange={e => setSymbol(e.target.value)}
        />
        <button
          onClick={() => onCreate(name, symbol)}
          className="mt-2 action"
          disabled={!name || !symbol}
        >
          Create Collection
        </button>
      </div>
    </div>
  );
}
